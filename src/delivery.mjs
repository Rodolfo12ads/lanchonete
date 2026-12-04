import { validId } from './domain.mjs';
export const DELIVERY_DEFAULTS = Object.freeze({enabled:false,minimumCents:0,etaMinutes:45});
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const text=(v,max,required=false)=>typeof v==='string'&&v.length<=max&&(!required||v.trim().length>0);
export function validDeliveryConfig(d){return !!d&&typeof d.enabled==='boolean'&&integer(d.minimumCents,0,10000000)&&integer(d.etaMinutes,5,180);}
export function deliveryConfigOf(d){return validDeliveryConfig(d)?{enabled:d.enabled,minimumCents:d.minimumCents,etaMinutes:d.etaMinutes}:{...DELIVERY_DEFAULTS};}
export function validZone(z){return !!z&&text(z.name,100,true)&&integer(z.feeCents,0,100000)&&typeof z.active==='boolean';}
export function normalizeAddress(d={}){
  const result={street:String(d.street??'').trim(),number:String(d.number??'').trim(),complement:String(d.complement??'').trim(),phone:String(d.phone??'').replace(/[\s()+.-]/g,'')};
  if(!text(result.street,160,true)||!text(result.number,30,true)||!text(result.complement,120)||!/^\d{10,15}$/.test(result.phone))throw Error('Informe rua, número (ou S/N) e telefone válido com DDD.');
  return result;
}
export function deliveryQuote({config,zone,subtotalCents}){
  if(!validDeliveryConfig(config)||!config.enabled||!validZone(zone)||!zone.active||!validId(zone.id))throw Error('Entrega indisponível para esse bairro.');
  if(!integer(subtotalCents,1,800000000)||subtotalCents<config.minimumCents)throw Error('O subtotal não atingiu o pedido mínimo para entrega.');
  return {feeCents:zone.feeCents,totalCents:subtotalCents+zone.feeCents,etaMinutes:config.etaMinutes};
}
export function deliverySnapshot({config,zone,subtotalCents,address}){
  const quote=deliveryQuote({config,zone,subtotalCents});
  return {zoneId:zone.id,zoneName:zone.name,feeCents:quote.feeCents,etaMinutes:quote.etaMinutes,...normalizeAddress(address)};
}
export function paymentLabel(method,fulfillment){return method==='cartao'?(fulfillment==='entrega'?'Cartão na entrega':'Cartão na retirada'):({pix:'Pix',dinheiro:'Dinheiro'}[method]||method);}
