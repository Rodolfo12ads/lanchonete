export const MAX_LINES = 4;
export const MAX_IMAGE = 100000;
const reserved = ['admin','login','menu','cardapio','meus-pedidos','plataforma','api','assets','favicon','index','www','suporte'];
export const validSlug = s => typeof s==='string' && s.length>=3 && s.length<=60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && !reserved.includes(s);
export const validId = s => typeof s==='string' && /^[A-Za-z0-9_-]{1,100}$/.test(s);
export const validPayment = s => ['pix','dinheiro','cartao'].includes(s);
export const nextStatus = {aguardando:['em preparo','cancelado'],'em preparo':['pronto','cancelado'],pronto:['entregue','cancelado'],entregue:[],cancelado:[]};
export function calculate(items, products) {
  if(!Array.isArray(items)||!items.length||items.length>MAX_LINES) throw Error(`O pedido aceita até ${MAX_LINES} produtos diferentes.`);
  const seen=new Set(); let totalCents=0;
  const lines=items.map(({id,qty})=>{
    if(!validId(id)||!Number.isInteger(qty)||qty<1||qty>20||seen.has(id))throw Error('Item ou quantidade inválida.');
    seen.add(id); const p=products.get(id);
    if(!p||p.active!==true||!Number.isSafeInteger(p.priceCents)||p.priceCents<1||p.priceCents>10000000)throw Error('Produto indisponível.');
    totalCents+=p.priceCents*qty;
    return {id,qty,name:p.name,priceCents:p.priceCents};
  });return {items:lines,totalCents};
}
export function imageValue(v){return typeof v==='string'&&(v===''||(v.length<=2048&&/^https:\/\/[^\s]+$/.test(v))||(v.length<=MAX_IMAGE&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)));}
