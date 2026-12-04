import test from 'node:test';
import assert from 'node:assert/strict';
import {deliveryConfigOf,validDeliveryConfig,validZone,normalizeAddress,deliveryQuote,deliverySnapshot,paymentLabel} from '../src/delivery.mjs';
const config={enabled:true,minimumCents:2000,etaMinutes:40};
const zone={id:'centro',name:'Centro',feeCents:500,active:true};
const address={street:' Rua A ',number:'10',complement:'Apto 1',phone:'(35) 99999-9999'};
test('lojas antigas começam com entrega desativada e valida configurações',()=>{
 assert.equal(deliveryConfigOf(null).enabled,false);
 assert.equal(validDeliveryConfig(config),true);
 for(const over of [{minimumCents:-1},{etaMinutes:181},{etaMinutes:4},{enabled:'sim'},{minimumCents:1.5}])assert.equal(validDeliveryConfig({...config,...over}),false);
});
test('taxas de bairro validadas, inclusive entrega gratuita',()=>{
 assert.equal(validZone(zone),true);assert.equal(validZone({...zone,feeCents:0}),true);
 for(const feeCents of [-1,1.5,100001])assert.equal(validZone({...zone,feeCents}),false);
 assert.equal(validZone({...zone,name:' '}),false);
});
test('calcula total e prazo pela taxa oficial, sem aceitar bairro indisponível',()=>{
 assert.deepEqual(deliveryQuote({config,zone,subtotalCents:2500}),{feeCents:500,totalCents:3000,etaMinutes:40});
 assert.equal(deliveryQuote({config,zone:{...zone,feeCents:0},subtotalCents:2000}).totalCents,2000);
 for(const z of [null,{...zone,active:false},{...zone,id:'../loja-b'}])assert.throws(()=>deliveryQuote({config,zone:z,subtotalCents:2500}));
 assert.throws(()=>deliveryQuote({config:{...config,enabled:false},zone,subtotalCents:2500}));
});
test('pedido mínimo usa subtotal sem contar a taxa',()=>{
 assert.throws(()=>deliveryQuote({config,zone,subtotalCents:1999}));
 assert.equal(deliveryQuote({config,zone,subtotalCents:2000}).totalCents,2500);
});
test('endereço e contato obrigatórios, com normalização de telefone',()=>{
 assert.deepEqual(normalizeAddress(address),{street:'Rua A',number:'10',complement:'Apto 1',phone:'35999999999'});
 for(const a of [{...address,street:' '},{...address,number:''},{...address,phone:'123'},{...address,complement:'a'.repeat(121)}])assert.throws(()=>normalizeAddress(a));
});
test('snapshot conserva taxa, bairro e prazo oficiais; cartão conforme modalidade',()=>{
 const saved=deliverySnapshot({config,zone,subtotalCents:2500,address:{...address,feeCents:1,zoneName:'Falso'}});
 assert.equal(saved.feeCents,500);assert.equal(saved.zoneName,'Centro');assert.equal(saved.etaMinutes,40);
 assert.equal(paymentLabel('cartao','entrega'),'Cartão na entrega');assert.equal(paymentLabel('cartao','retirada'),'Cartão na retirada');
});
