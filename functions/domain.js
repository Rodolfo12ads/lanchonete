const reserved = new Set(['admin','login','menu','cardapio','meus-pedidos','plataforma','api','assets','favicon','index','www','suporte']);
const validSlug = s => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length >= 3 && s.length <= 60 && !reserved.has(s);
const validId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(s);
const validPayment = s => ['pix','dinheiro','cartao'].includes(s);
const nextStatus = { aguardando: ['em preparo','cancelado'], 'em preparo': ['pronto','cancelado'], pronto: ['entregue','cancelado'], entregue: [], cancelado: [] };
function calculate(items, products) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) throw Error('Carrinho inválido.');
  const seen = new Set();
  let totalCents = 0;
  const lines = items.map(({ id, qty }) => {
    if (!validId(id) || !Number.isInteger(qty) || qty < 1 || qty > 20 || seen.has(id)) throw Error('Item ou quantidade inválida.');
    seen.add(id);
    const p = products.get(id);
    if (!p || p.active !== true || !Number.isSafeInteger(p.priceCents) || p.priceCents < 1 || p.priceCents > 10000000) throw Error('Produto indisponível.');
    totalCents += p.priceCents * qty;
    return { id, qty, name: p.name, priceCents: p.priceCents };
  });
  return { items: lines, totalCents };
}
module.exports = { validSlug, validId, validPayment, nextStatus, calculate };
