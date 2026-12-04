const test=require('node:test');const assert=require('node:assert/strict');const {validSlug,calculate,nextStatus}=require('./domain');
const products=new Map([['a',{name:'Lanche',priceCents:1290,active:true}],['b',{name:'Suco',priceCents:500,active:false}]]);
test('links exclusivos com formato seguro e nomes reservados',()=>{assert.equal(validSlug('burger-house'),true);for(const s of ['admin','plataforma','a/b','A B','../x','ab'])assert.equal(validSlug(s),false);});
test('calcula preço real e ignora preço informado pelo navegador',()=>{assert.deepEqual(calculate([{id:'a',qty:2,priceCents:1}],products),{items:[{id:'a',qty:2,name:'Lanche',priceCents:1290}],totalCents:2580});});
test('rejeita produto inexistente ou inativo',()=>{for(const id of ['b','outra-loja'])assert.throws(()=>calculate([{id,qty:1}],products));});
test('rejeita quantidade inválida e duplicidade',()=>{for(const qty of [0,-1,21,1.2])assert.throws(()=>calculate([{id:'a',qty}],products));assert.throws(()=>calculate([{id:'a',qty:1},{id:'a',qty:2}],products));});
test('não permite avançar pedido entregue ou cancelado',()=>{assert.deepEqual(nextStatus.entregue,[]);assert.deepEqual(nextStatus.cancelado,[]);});
