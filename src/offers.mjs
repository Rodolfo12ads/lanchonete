// Metadados comerciais: o único preço cobrado continua sendo priceCents.
export const EMPTY_OFFER = Object.freeze({kind:'standard',group:'',regularPriceCents:0});
export function offerOf(product) {
  return product?.offer || EMPTY_OFFER;
}
export function validOffer(offer, priceCents) {
  if (!offer || typeof offer !== 'object' || Array.isArray(offer)) return false;
  const {kind,group,regularPriceCents}=offer;
  return Object.keys(offer).length===3 && ['standard','variant','combo'].includes(kind)
    && typeof group==='string' && group.length<=80 && group===group.trim()
    && (kind!=='variant'||group.length>0) && (kind!=='combo'||group==='')
    && Number.isSafeInteger(priceCents) && priceCents>=1 && priceCents<=10000000
    && Number.isSafeInteger(regularPriceCents) && (regularPriceCents===0 || (regularPriceCents>priceCents && regularPriceCents<=10000000));
}
export function centsFromInput(value) {
  if(typeof value!=='string'||!/^\d+(?:[.,]\d{1,2})?$/.test(value)) throw Error('Informe um preço com até duas casas decimais.');
  const [whole,decimal='']=value.replace(',','.').split('.');
  const cents=Number(whole)*100+Number(decimal.padEnd(2,'0'));
  if(!Number.isSafeInteger(cents)||cents<1||cents>10000000)throw Error('Preço fora do intervalo permitido.');
  return cents;
}
export function offerFromForm({kind,group,regularPrice},priceCents) {
  const offer={kind,group:kind==='combo'?'':group.trim(),regularPriceCents:regularPrice===''?0:centsFromInput(regularPrice)};
  if(!validOffer(offer,priceCents))throw Error('Informe o grupo da variação e um preço anterior maior que o preço atual (ou deixe-o vazio).');
  return offer;
}
export function groupOffers(products) {
  const groups=new Map();
  for(const p of products) {
    const offer=offerOf(p);
    const grouped=!!offer.group && offer.kind!=='combo';
    const key=JSON.stringify(grouped?['group',p.category,offer.group]:['product',p.id]);
    if(!groups.has(key))groups.set(key,{key,title:grouped?offer.group:p.name,category:p.category,products:[]});
    groups.get(key).products.push(p);
  }
  return [...groups.values()].map(g=>({...g,products:g.products.sort((a,b)=>a.priceCents-b.priceCents||a.name.localeCompare(b.name,'pt-BR'))}));
}
export function isPromotion(p) {return offerOf(p).regularPriceCents>p.priceCents;}
