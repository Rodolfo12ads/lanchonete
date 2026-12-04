const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { validSlug, validId, validPayment, nextStatus, calculate } = require('./domain');
initializeApp();
const db = getFirestore();
const fail = (code, message) => { throw new HttpsError(code, message); };
const requireUser = r => r.auth?.uid || fail('unauthenticated', 'Entre com sua conta.');
const string = (v, max, required = false) => {
  if (typeof v !== 'string' || v.length > max || (required && !v.trim())) fail('invalid-argument', 'Campo de texto inválido.');
  return v.trim();
};
const slugOf = d => validSlug(d?.slug) ? d.slug : fail('invalid-argument', 'Link de loja inválido.');
const store = s => db.doc(`stores/${s}`);
const owner = s => db.doc(`storeOwners/${s}`);
const isSuper = uid => db.doc(`platformAdmins/${uid}`).get().then(s => s.exists);
const guardSuper = async r => { if (!(await isSuper(requireUser(r)))) fail('permission-denied', 'Acesso restrito à plataforma.'); };
const ensureOwner = async (tx, slug, uid) => {
  const [a,b] = await Promise.all([tx.get(owner(slug)),tx.get(store(slug))]);
  if (!a.exists || a.data().uid !== uid) fail('permission-denied', 'Você não administra esta loja.');
  if (!b.exists || b.data().active !== true) fail('failed-precondition', 'Loja desativada.');
  return b.data();
};
const image = v => {
  const s = string(v, 2048);
  if (s && !/^https:\/\/[^\s]+$/i.test(s)) fail('invalid-argument', 'Use uma imagem HTTPS.');
  return s;
};
const options = { region: 'us-central1', maxInstances: 5 };
exports.createStore = onCall(options, async r => {
  await guardSuper(r);
  const d = r.data || {}, slug = slugOf(d), name = string(d.name, 100, true), email = string(d.email, 254, true);
  let user;
  try { user = await getAuth().getUserByEmail(email); } catch { fail('not-found', 'O proprietário precisa entrar com Google na plataforma primeiro.'); }
  if (user.disabled || !user.emailVerified) fail('failed-precondition', 'Conta do proprietário não verificada ou desativada.');
  await db.runTransaction(async tx => {
    const [a,b] = await Promise.all([tx.get(store(slug)),tx.get(owner(slug))]);
    if (a.exists || b.exists) fail('already-exists', 'Este link já existe.');
    tx.create(store(slug), { name, active: true, description: '', logoUrl: '', bannerUrl: '', color: '#b42318', whatsapp: '', address: '', hours: '', acceptingOrders: false, payments: ['dinheiro'], pixKey: '', createdAt: FieldValue.serverTimestamp() });
    tx.create(owner(slug), { uid: user.uid, email: user.email });
  });
  return { slug };
});
exports.setStoreActive = onCall(options, async r => {
  await guardSuper(r); const slug = slugOf(r.data);
  if (typeof r.data.active !== 'boolean') fail('invalid-argument', 'Status inválido.');
  await store(slug).update({ active: r.data.active }); return { ok: true };
});
exports.saveStore = onCall(options, async r => {
  const uid = requireUser(r), d = r.data || {}, slug = slugOf(d);
  if (!Array.isArray(d.payments) || !d.payments.length || d.payments.length > 3 || !d.payments.every(validPayment) || typeof d.acceptingOrders !== 'boolean' || !/^#[0-9a-f]{6}$/i.test(d.color)) fail('invalid-argument','Configurações inválidas.');
  const pixKey = string(d.pixKey, 254);
  if (d.payments.includes('pix') && !pixKey) fail('invalid-argument','Informe a chave Pix.');
  const whatsapp = string(d.whatsapp, 15);
  if (whatsapp && !/^\d{10,15}$/.test(whatsapp)) fail('invalid-argument','WhatsApp inválido. Use apenas números, incluindo DDI.');
  const settings = { name: string(d.name,100,true), description: string(d.description,500), logoUrl: image(d.logoUrl), bannerUrl: image(d.bannerUrl), color: d.color, whatsapp, address: string(d.address,300), hours: string(d.hours,200), acceptingOrders: d.acceptingOrders, payments: [...new Set(d.payments)], pixKey: d.payments.includes('pix') ? pixKey : '' };
  await db.runTransaction(async tx => { await ensureOwner(tx,slug,uid); tx.update(store(slug),settings); }); return { ok:true };
});
exports.saveProduct = onCall(options, async r => {
  const uid = requireUser(r), d = r.data || {}, slug = slugOf(d);
  if (!Number.isSafeInteger(d.priceCents) || d.priceCents < 1 || d.priceCents > 10000000 || typeof d.active !== 'boolean') fail('invalid-argument','Preço ou disponibilidade inválidos.');
  if (d.id && !validId(d.id)) fail('invalid-argument','Produto inválido.');
  const p = {name:string(d.name,120,true), description:string(d.description,500), category:string(d.category,80,true), imageUrl:image(d.imageUrl), priceCents:d.priceCents, active:d.active};
  const ref = d.id ? store(slug).collection('products').doc(d.id) : store(slug).collection('products').doc();
  await db.runTransaction(async tx => { await ensureOwner(tx,slug,uid); if (d.id) tx.update(ref,p); else tx.create(ref,p); }); return { id:ref.id };
});
exports.deleteProduct = onCall(options, async r => {
  const uid = requireUser(r), slug = slugOf(r.data), id = r.data.id;
  if (!validId(id)) fail('invalid-argument','Produto inválido.');
  await db.runTransaction(async tx => { await ensureOwner(tx,slug,uid); tx.delete(store(slug).collection('products').doc(id)); }); return {ok:true};
});
exports.placeOrder = onCall(options, async r => {
  const uid = requireUser(r), d = r.data || {}, slug = slugOf(d);
  if (!validPayment(d.payment) || (typeof d.requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.requestId)) || !Array.isArray(d.items) || d.items.length < 1 || d.items.length > 30 || d.items.some(i=>!i || !validId(i.id))) fail('invalid-argument','Pedido inválido.');
  const customerName = string(d.customerName,100,true), note = string(d.note,300);
  const order = store(slug).collection('orders').doc(`${uid}_${d.requestId}`);
  return db.runTransaction(async tx => {
    const existing = await tx.get(order);
    if (existing.exists) {
      if (existing.data().userId !== uid) fail('permission-denied','Pedido não pertence ao usuário.');
      return { id:order.id, totalCents:existing.data().totalCents, pixKey:existing.data().pixKey || '' };
    }
    const shop = await tx.get(store(slug));
    if (!shop.exists || shop.data().active !== true || shop.data().acceptingOrders !== true || !shop.data().payments.includes(d.payment)) fail('failed-precondition','Loja fechada ou pagamento indisponível.');
    const ids = [...new Set(d.items.map(i=>i.id))];
    const snaps = await Promise.all(ids.map(id=>tx.get(store(slug).collection('products').doc(id))));
    let result; try { result = calculate(d.items,new Map(snaps.filter(s=>s.exists).map(s=>[s.id,s.data()]))); } catch(e) { fail('invalid-argument',e.message); }
    if (d.expectedTotalCents !== result.totalCents) fail('failed-precondition','O preço mudou. Revise o carrinho e tente novamente.');
    const pixKey = d.payment === 'pix' ? shop.data().pixKey : '';
    tx.create(order,{ ...result, userId:uid, customerName, note, payment:d.payment, pixKey, paymentStatus:'pendente', status:'aguardando', fulfillment:'retirada', createdAt:FieldValue.serverTimestamp() });
    return { id:order.id,totalCents:result.totalCents,pixKey };
  });
});
exports.updateOrder = onCall(options, async r => {
  const uid = requireUser(r), d = r.data || {}, slug = slugOf(d);
  if (typeof d.id !== 'string' || !/^[A-Za-z0-9_-]{1,240}$/.test(d.id)) fail('invalid-argument','Pedido inválido.');
  const ref = store(slug).collection('orders').doc(d.id);
  await db.runTransaction(async tx => {
    await ensureOwner(tx,slug,uid); const s = await tx.get(ref);
    if (!s.exists) fail('not-found','Pedido inexistente.');
    const o = s.data();
    if (d.action === 'confirmPayment') {
      if (o.status === 'cancelado' || o.paymentStatus !== 'pendente') fail('failed-precondition','Pagamento não pode ser confirmado.');
      tx.update(ref,{ paymentStatus:'confirmado_manual', paidAt:FieldValue.serverTimestamp() });
    } else if (d.action === 'status' && nextStatus[o.status]?.includes(d.status)) {
      if (d.status === 'cancelado' && o.paymentStatus !== 'pendente') fail('failed-precondition','Pedido pago exige tratamento de reembolso fora do sistema.');
      if (d.status === 'entregue' && o.paymentStatus !== 'confirmado_manual') fail('failed-precondition','Confirme o recebimento antes de entregar.');
      tx.update(ref,{status:d.status,updatedAt:FieldValue.serverTimestamp()});
    } else fail('invalid-argument','Transição inválida.');
  }); return {ok:true};
});
