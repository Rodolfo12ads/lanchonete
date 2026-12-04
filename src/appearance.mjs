export const DAYS = [['mon','Segunda'],['tue','Terça'],['wed','Quarta'],['thu','Quinta'],['fri','Sexta'],['sat','Sábado'],['sun','Domingo']];
const color = v => typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
export const validHours = v => typeof v==='string' && (v==='' || v==='Fechado' || /^(?:[01][0-9]|2[0-3]):[0-5][0-9]-(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(v));
const exact = (o,keys) => !!o && typeof o==='object' && !Array.isArray(o) && Object.keys(o).length===keys.length && keys.every(k=>Object.hasOwn(o,k));
export function defaults() {return {secondaryColor:'#243346',layout:'grid',announcement:'',categoryOrder:'',weeklyHours:Object.fromEntries(DAYS.map(([id])=>[id,'']))};}
export function validAppearance(a) {
  return exact(a,Object.keys(defaults())) && color(a.secondaryColor) && ['grid','list'].includes(a.layout) && typeof a.announcement==='string' && a.announcement.length<=180 && typeof a.categoryOrder==='string' && a.categoryOrder.length<=1000 && exact(a.weeklyHours,DAYS.map(([id])=>id)) && DAYS.every(([id])=>validHours(a.weeklyHours[id]));
}
export function appearanceOf(a) {const clean=a&&Object.fromEntries(Object.keys(defaults()).map(k=>[k,a[k]]));return validAppearance(clean)?clean:defaults();}
export function sortCategories(categories,order='') {
  const unique=[...new Set(categories)];const preferred=[...new Set(order.split('\n').map(x=>x.trim()).filter(Boolean))];
  return [...preferred.filter(x=>unique.includes(x)),...unique.filter(x=>!preferred.includes(x)).sort((a,b)=>a.localeCompare(b,'pt-BR'))];
}
export function contrastText(hex) {
  if(!color(hex))return '#ffffff';
  const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  const l=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
  return (l+.05)/.05>=1.05/(l+.05)?'#000000':'#ffffff';
}
