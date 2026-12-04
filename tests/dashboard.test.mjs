import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarizeOrders,newWaitingOrders,dateOf} from '../src/dashboard.mjs';
const now=new Date(2026,11,4,12);
const yesterday=new Date(2026,11,3,19);
const paid=(id,overrides={})=>({id,status:'entregue',paymentStatus:'confirmado_manual',totalCents:2000,createdAt:yesterday,paidAt:now,items:[{id:'x',name:'X-Burger',qty:2}],...overrides});
test('recebimentos usam data do pagamento; excluem cancelados, pendentes e sem data',()=>{
 const s=summarizeOrders([paid('a'),paid('b',{totalCents:1000,createdAt:now}),paid('c',{status:'cancelado'}),paid('d',{paymentStatus:'pendente',status:'aguardando',createdAt:now}),paid('e',{paidAt:undefined})],now);
 assert.equal(s.today,2);assert.equal(s.paidToday,2);assert.equal(s.revenueToday,3000);assert.equal(s.average,1500);assert.equal(s.pending,1);assert.equal(s.top[0].qty,4);assert.equal(s.days[6].cents,3000);
});
test('sete dias e virada de dia local; valores vazios',()=>{
 const s=summarizeOrders([paid('a',{paidAt:yesterday})],now);assert.equal(s.days.length,7);assert.equal(s.days[5].cents,2000);assert.equal(s.revenueToday,0);assert.equal(s.average,0);assert.equal(summarizeOrders([],now).pending,0);
});
test('aviso só para IDs novos aguardando',()=>assert.deepEqual(newWaitingOrders(new Set(['a']),[{id:'a',status:'aguardando'},{id:'b',status:'pronto'},{id:'c',status:'aguardando'}]).map(o=>o.id),['c']));
test('timestamps do Firestore e datas inválidas',()=>{assert.equal(dateOf({toDate:()=>now}),now);assert.equal(dateOf(null),null);assert.equal(dateOf(new Date('bad')),null);});
