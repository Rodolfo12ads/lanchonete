import { collection, doc, runTransaction, serverTimestamp, updateDoc, addDoc, deleteDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { MAX_LINES, validSlug, validId, validPayment, calculate, nextStatus, imageValue } from './domain.mjs';
import { deliverySnapshot } from './delivery.mjs';
import { validOffer } from './offers.mjs';
const store=s=>doc(db,'stores',s), owner=s=>doc(db,'storeOwners',s);
const uid=()=>{if(!auth.currentUser)throw Error('Entre com Google.');return auth.currentUser.uid;};
const text=(v,max,required=false)=>{if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error('Preencha os campos corretamente.');return v.trim();};
const image=v=>{if(!imageValue(v))throw Error('Imagem inválida. Use uma URL HTTPS ou envie um arquivo para compressão.');return v;};
const slugOf=d=>{if(!validSlug(d.slug))throw Error('Link inválido ou reservado.');return d.slug;};
const prod=(s,id)=>doc(db,'stores',s,'products',id);
const ord=(s,id)=>doc(db,'stores',s,'orders',id);
export async function call(action,d){
 const user=uid(),s=slugOf(d);
 switch(action){
 case 'createStore': {
   const ownerUid=text(d.ownerUid,128,true), name=text(d.name,100,true);
   if(!/^[A-Za-z0-9_-]{1,128}$/.test(ownerUid))throw Error('UID inválido. Copie o código da conta Google do proprietário.');
   await runTransaction(db,async tx=>{
     const [a,b]=await Promise.all([tx.get(store(s)),tx.get(owner(s))]);
     if(a.exists()||b.exists())throw Error('Este link já existe.');
     tx.set(store(s),{name,active:true,description:'',logoUrl:'',bannerUrl:'',color:'#b42318',whatsapp:'',address:'',hours:'',acceptingOrders:false,payments:['dinheiro'],pixKey:'',createdAt:serverTimestamp()});
     tx.set(owner(s),{uid:ownerUid});
   });return {slug:s};
 }
 case 'setStoreActive': return updateDoc(store(s),{active:d.active});
 case 'saveStore': {
   const payments=[...new Set(d.payments)];if(!payments.length||!payments.every(validPayment))throw Error('Escolha ao menos um pagamento.');
   const pixKey=payments.includes('pix')?text(d.pixKey,254,true):'';
   const whatsapp=text(d.whatsapp,15);if(whatsapp&&!/^\d{10,15}$/.test(whatsapp))throw Error('WhatsApp inválido.');
   return updateDoc(store(s),{name:text(d.name,100,true),description:text(d.description,500),logoUrl:image(d.logoUrl),bannerUrl:image(d.bannerUrl),color:d.color,whatsapp,address:text(d.address,300),hours:text(d.hours,200),acceptingOrders:d.acceptingOrders,payments,pixKey});
 }
 case 'saveProduct': {
   const p={name:text(d.name,120,true),description:text(d.description,500),category:text(d.category,80,true),imageUrl:image(d.imageUrl),priceCents:d.priceCents,active:d.active};
   if(!Number.isInteger(p.priceCents)||p.priceCents<1||p.priceCents>10000000)throw Error('Preço inválido.');
   if(d.offer!==undefined){if(!validOffer(d.offer,p.priceCents))throw Error('Configuração comercial inválida.');p.offer=d.offer;}
   if(d.id){if(!validId(d.id))throw Error('Produto inválido.');await updateDoc(prod(s,d.id),p);return {id:d.id};}
   const r=await addDoc(collection(db,'stores',s,'products'),p);return {id:r.id};
 }
 case 'deleteProduct': if(!validId(d.id))throw Error('Produto inválido.');return deleteDoc(prod(s,d.id));
 case 'placeOrder': {
   if(!Array.isArray(d.items)||!d.items.length||d.items.length>MAX_LINES||d.items.some(i=>!validId(i.id))||!/^[a-f0-9-]{36}$/i.test(d.requestId))throw Error('Pedido inválido.');
   const r=ord(s,`${user}_${d.requestId}`), customerName=text(d.customerName,100,true),note=text(d.note,300);
   return runTransaction(db,async tx=>{
     const existing=await tx.get(r);if(existing.exists()){const o=existing.data();return {id:r.id,totalCents:o.totalCents,pixKey:o.pixKey};}
     const shop=(await tx.get(store(s))).data();
     if(!shop?.active||!shop.acceptingOrders||!shop.payments.includes(d.payment))throw Error('Loja fechada ou pagamento indisponível.');
     const snaps=await Promise.all(d.items.map(i=>tx.get(prod(s,i.id))));
     const result=calculate(d.items,new Map(snaps.filter(p=>p.exists()).map(p=>[p.id,p.data()])));
     const fulfillment=d.fulfillment??'retirada';
     if(!['retirada','entrega'].includes(fulfillment))throw Error('Forma de recebimento inválida.');
     let delivery;
     if(fulfillment==='entrega'){
       if(!validId(d.zoneId))throw Error('Selecione um bairro válido.');
       const [cfg,z]=await Promise.all([tx.get(doc(db,'stores',s,'preferences','delivery')),tx.get(doc(db,'stores',s,'deliveryZones',d.zoneId))]);
       delivery=deliverySnapshot({config:cfg.data(),zone:z.exists()?{...z.data(),id:z.id}:null,subtotalCents:result.totalCents,address:d.address});
     }
     const totalCents=result.totalCents+(delivery?.feeCents??0);
     if(totalCents!==d.expectedTotalCents)throw Error('O preço ou a taxa de entrega mudou. Revise o carrinho.');
     const pixKey=d.payment==='pix'?shop.pixKey:'';
     tx.set(r,{...result,totalCents,userId:user,customerName,note,payment:d.payment,pixKey,paymentStatus:'pendente',status:'aguardando',fulfillment,...(delivery?{delivery}:{}),createdAt:serverTimestamp()});
     return {id:r.id,totalCents,pixKey};
   });
 }
 case 'updateOrder': {
   if(typeof d.id!=='string'||!/^[A-Za-z0-9_-]{1,240}$/.test(d.id))throw Error('Pedido inválido.');
   const r=ord(s,d.id);return runTransaction(db,async tx=>{
     const snap=await tx.get(r);if(!snap.exists())throw Error('Pedido inexistente.');const o=snap.data();
     if(d.action==='confirmPayment'&&o.status!=='cancelado'&&o.paymentStatus==='pendente')tx.update(r,{paymentStatus:'confirmado_manual',paidAt:serverTimestamp()});
     else if(d.action==='status'&&nextStatus[o.status]?.includes(d.status)&& (d.status!=='entregue'||o.paymentStatus==='confirmado_manual')&&(d.status!=='cancelado'||o.paymentStatus==='pendente'))tx.update(r,{status:d.status,updatedAt:serverTimestamp()});
     else throw Error('Alteração de pedido inválida.');
   });
 }
 default:throw Error('Operação desconhecida.');
 }
}
