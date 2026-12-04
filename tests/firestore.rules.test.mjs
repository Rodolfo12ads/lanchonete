// Execute somente com o emulador: firebase emulators:exec --only firestore --project demo-lanchonete "node --test tests/firestore.rules.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,updateDoc,collection,getDocs,query,where,serverTimestamp,writeBatch,Timestamp} from 'firebase/firestore';
const projectId='demo-lanchonete';
const store=(name,over={})=>({name,active:true,description:'',logoUrl:'',bannerUrl:'',color:'#b42318',whatsapp:'',address:'',hours:'',acceptingOrders:true,payments:['dinheiro','pix'],pixKey:'chave-exemplo',createdAt:Timestamp.fromMillis(1),...over});
const product=(name,priceCents,active=true)=>({name,priceCents,active,description:'',category:'Lanches',imageUrl:''});
const rid=n=>'12345678-1234-4123-8123-'+String(n).padStart(12,'0');
const oid=n=>'cliente_'+rid(n);
const line=(i=0)=>({id:'p'+i,name:'Produto '+i,priceCents:1000+i,qty:2});
const payload=(over={})=>({userId:'cliente',customerName:'Cliente',note:'',payment:'dinheiro',pixKey:'',paymentStatus:'pendente',status:'aguardando',fulfillment:'retirada',createdAt:serverTimestamp(),items:[line()],totalCents:2000,...over});
test('Regras reais: acesso, pedidos, isolamento e administração',async t=>{
 if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Emulador não conectado. Não execute contra produção.');
 const env=await initializeTestEnvironment({projectId,firestore:{rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
 try{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async ctx=>{
   const db=ctx.firestore();
   await setDoc(doc(db,'platformAdmins','super'),{role:'admin'});
   for(const [s,u] of [['loja-a','donoA'],['loja-b','donoB']]){await setDoc(doc(db,'stores',s),store(s));await setDoc(doc(db,'storeOwners',s),{uid:u});for(let i=0;i<9;i++)await setDoc(doc(db,'stores',s,'products','p'+i),product('Produto '+i,1000+i));}
   await setDoc(doc(db,'stores','loja-a','products','oculto'),product('Oculto',1000,false));
   await setDoc(doc(db,'tenants','antigo'),{name:'Preservado'});
 });
 const as=u=>env.authenticatedContext(u,{email:u+'@example.com',email_verified:true}).firestore();
 const a=as('donoA'),b=as('donoB'),c=as('cliente'),other=as('outro'),admin=as('super'),guest=env.unauthenticatedContext().firestore();
 const o=(db,n,s='loja-a')=>doc(db,'stores',s,'orders',oid(n));
 await t.test('cardápio público e produto oculto protegido',async()=>{await assertSucceeds(getDoc(doc(guest,'stores','loja-a')));await assertSucceeds(getDocs(query(collection(guest,'stores','loja-a','products'),where('active','==',true))));await assertFails(getDoc(doc(guest,'stores','loja-a','products','oculto')));await assertSucceeds(getDocs(collection(a,'stores','loja-a','products')));});
 await t.test('dono edita a sua loja e não a outra, nem papéis',async()=>{await assertSucceeds(updateDoc(doc(a,'stores','loja-a'),{name:'Minha loja'}));await assertFails(updateDoc(doc(b,'stores','loja-a'),{name:'Invadida'}));await assertFails(updateDoc(doc(a,'stores','loja-a'),{active:false}));await assertFails(setDoc(doc(a,'platformAdmins','donoA'),{}));await assertFails(updateDoc(doc(a,'storeOwners','loja-b'),{uid:'donoA'}));await assertFails(setDoc(doc(b,'stores','loja-a','products','novo'),product('Novo',500)));await assertSucceeds(setDoc(doc(a,'stores','loja-a','products','novo'),product('Novo',500)));});
 await t.test('criação atômica de loja só pelo superadmin',async()=>{const create=db=>{const batch=writeBatch(db);batch.set(doc(db,'stores','loja-c'),store('C',{acceptingOrders:false,createdAt:serverTimestamp()}));batch.set(doc(db,'storeOwners','loja-c'),{uid:'donoA'});return batch.commit();};await assertFails(create(a));await assertSucceeds(create(admin));await assertFails(setDoc(doc(admin,'stores','loja-d'),store('D',{acceptingOrders:false,createdAt:serverTimestamp()})));});
 await t.test('preço correto aceito e adulteração recusada',async()=>{await assertSucceeds(getDoc(o(c,1)));await assertSucceeds(setDoc(o(c,1),payload()));await assertFails(setDoc(o(c,2),payload({totalCents:1})));await assertFails(setDoc(o(c,3),payload({items:[{...line(),priceCents:1}],totalCents:2})));await assertFails(setDoc(o(c,4),payload({userId:'outro'})));await assertFails(setDoc(o(c,5),payload({paymentStatus:'confirmado_manual'})));await assertFails(setDoc(o(c,6),payload({items:[line(),line()],totalCents:4000})));});
 await t.test('uma a quatro linhas aceitas e cinco rejeitadas',async()=>{
   const total=items=>items.reduce((a,p)=>a+p.priceCents*p.qty,0);
   for(let n=1;n<=4;n++){const items=Array.from({length:n},(_,i)=>line(i));await assertSucceeds(setDoc(o(c,100+n),payload({items,totalCents:total(items)})));}
   const four=Array.from({length:4},(_,i)=>line(i));
   const five=[...four,line(4)];await assertFails(setDoc(o(c,120),payload({items:five,totalCents:total(five)})));
   const duplicate=[...four.slice(0,3),line(0)];await assertFails(setDoc(o(c,121),payload({items:duplicate,totalCents:total(duplicate)})));
   const fake=[...four.slice(0,3),{...line(3),priceCents:1}];await assertFails(setDoc(o(c,122),payload({items:fake,totalCents:total(fake)})));
   const wrongName=[...four.slice(0,3),{...line(3),name:'Nome falso'}];await assertFails(setDoc(o(c,123),payload({items:wrongName,totalCents:total(wrongName)})));
   const missing=[...four.slice(0,3),{...line(3),id:'nao-existe'}];await assertFails(setDoc(o(c,124),payload({items:missing,totalCents:total(missing)})));
   const invalidQty=[...four.slice(0,3),{...line(3),qty:21}];await assertFails(setDoc(o(c,125),payload({items:invalidQty,totalCents:total(invalidQty)})));
   const extra=[...four.slice(0,3),{...line(3),extra:true}];await assertFails(setDoc(o(c,126),payload({items:extra,totalCents:total(extra)})));
   await assertFails(setDoc(o(c,127),payload({items:four,totalCents:total(four)-1})));
   const maxQty=four.map(p=>({...p,qty:20}));
   await assertSucceeds(setDoc(o(c,128),payload({items:maxQty,totalCents:total(maxQty)})));
   const inactive=[...four.slice(0,3),{id:'oculto',name:'Oculto',priceCents:1000,qty:1}];
   await assertFails(setDoc(o(c,129),payload({items:inactive,totalCents:total(inactive)})));
 });
 await t.test('pagamento e status somente pelo dono correto',async()=>{await assertSucceeds(getDoc(o(c,1)));await assertFails(getDoc(o(other,1)));await assertFails(getDoc(o(b,1)));await assertFails(updateDoc(o(c,1),{paymentStatus:'confirmado_manual',paidAt:serverTimestamp()}));await assertFails(updateDoc(o(b,1),{status:'em preparo',updatedAt:serverTimestamp()}));await assertSucceeds(updateDoc(o(a,1),{status:'em preparo',updatedAt:serverTimestamp()}));await assertSucceeds(updateDoc(o(a,1),{status:'pronto',updatedAt:serverTimestamp()}));await assertFails(updateDoc(o(a,1),{status:'entregue',updatedAt:serverTimestamp()}));await assertSucceeds(updateDoc(o(a,1),{paymentStatus:'confirmado_manual',paidAt:serverTimestamp()}));await assertSucceeds(updateDoc(o(a,1),{status:'entregue',updatedAt:serverTimestamp()}));await assertFails(updateDoc(o(a,1),{totalCents:1}));});
 await t.test('V6: preferências públicas, escritas isoladas e dados validados',async()=>{
   const pref=(db,s='loja-a')=>doc(db,'stores',s,'preferences','appearance');
   const value={secondaryColor:'#123456',layout:'list',announcement:'Promoção da semana',categoryOrder:'Lanches\nBebidas',weeklyHours:{mon:'18:00-23:00',tue:'',wed:'',thu:'',fri:'',sat:'18:00-01:00',sun:'Fechado'}};
   await assertSucceeds(getDoc(pref(guest))); // Loja antiga sem preferências
   await assertFails(setDoc(pref(guest),value));
   await assertFails(setDoc(pref(b),value));
   await assertFails(setDoc(pref(admin),value));
   await assertSucceeds(setDoc(pref(a),value));
   await assertSucceeds(setDoc(pref(b,'loja-b'),{...value,layout:'grid'}));
   assert.equal((await assertSucceeds(getDoc(pref(guest)))).data().layout,'list');
   assert.equal((await assertSucceeds(getDoc(pref(guest,'loja-b')))).data().layout,'grid');
   await assertFails(updateDoc(pref(b),{layout:'grid'}));
   await assertFails(updateDoc(pref(a),{secondaryColor:'red'}));
   await assertFails(updateDoc(pref(a),{layout:'invalid'}));
   await assertFails(updateDoc(pref(a),{announcement:'x'.repeat(181)}));
   await assertFails(updateDoc(pref(a),{weeklyHours:{...value.weeklyHours,mon:'25:00-23:00'}}));
   await assertFails(updateDoc(pref(a),{active:true}));
   await assertSucceeds(updateDoc(pref(a),{announcement:'Nova mensagem'}));
 });
 await t.test('V7: variações, combos, ofertas e preços oficiais isolados',async()=>{
   const sku=(db,id,s='loja-a')=>doc(db,'stores',s,'products',id);
   const variant={...product('X-Burguer com bacon',2500),offer:{kind:'variant',group:'X-Burguer',regularPriceCents:3000}};
   const combo={...product('Combo com fritas',3500),offer:{kind:'combo',group:'',regularPriceCents:4000}};
   await assertFails(setDoc(sku(b,'variant'),variant));
   await assertFails(setDoc(sku(c,'variant'),variant));
   await assertFails(setDoc(sku(a,'variant'),{...variant,offer:{...variant.offer,group:''}}));
   await assertFails(setDoc(sku(a,'variant'),{...variant,offer:{...variant.offer,regularPriceCents:2000}}));
   await assertFails(setDoc(sku(a,'variant'),{...variant,offer:{...variant.offer,unknown:true}}));
   await assertFails(setDoc(sku(a,'combo'),{...combo,offer:{...combo.offer,group:'x'}}));
   await assertSucceeds(setDoc(sku(a,'variant'),variant));
   await assertSucceeds(setDoc(sku(a,'combo'),combo));
   await assertSucceeds(getDoc(sku(guest,'variant')));
   await assertFails(updateDoc(sku(b,'variant'),{priceCents:1}));
   const items=[line(0),line(1),{id:'variant',name:variant.name,priceCents:2500,qty:1},{id:'combo',name:combo.name,priceCents:3500,qty:1}];
   const sum=items=>items.reduce((n,p)=>n+p.qty*p.priceCents,0);
   await assertSucceeds(setDoc(o(c,201),payload({items,totalCents:sum(items)})));
   const fake=items.map(p=>p.id==='variant'?{...p,priceCents:1}:p);
   await assertFails(setDoc(o(c,202),payload({items:fake,totalCents:sum(fake)})));
   await assertFails(setDoc(o(c,203,'loja-b'),payload({items,totalCents:sum(items)})));
   await assertSucceeds(updateDoc(sku(a,'variant'),{priceCents:2600}));
   await assertFails(setDoc(o(c,204),payload({items,totalCents:sum(items)})));
   await assertSucceeds(updateDoc(sku(a,'variant'),{active:false}));
   await assertFails(getDoc(sku(guest,'variant')));
 });
 await t.test('V8: proprietário controla configuração e bairros somente da própria loja',async()=>{
   const cfg=(db,s='loja-a')=>doc(db,'stores',s,'preferences','delivery');
   const zone=(db,id='centro',s='loja-a')=>doc(db,'stores',s,'deliveryZones',id);
   const config={enabled:true,minimumCents:1500,etaMinutes:40};
   const centro={name:'Centro',feeCents:500,active:true};
   await assertSucceeds(getDoc(cfg(guest))); // Não existe em lojas antigas.
   await assertFails(setDoc(cfg(c),config));await assertFails(setDoc(cfg(b),config));
   await assertFails(setDoc(cfg(a),{...config,minimumCents:-1}));await assertFails(setDoc(cfg(a),{...config,etaMinutes:181}));
   await assertSucceeds(setDoc(cfg(a),config));await assertSucceeds(getDoc(cfg(guest)));
   await assertFails(setDoc(zone(b),centro));await assertFails(setDoc(zone(c),centro));
   await assertFails(setDoc(zone(a),{...centro,feeCents:-1}));await assertFails(setDoc(zone(a),{...centro,feeCents:1.5}));
   await assertSucceeds(setDoc(zone(a),centro));await assertSucceeds(setDoc(zone(a,'oculto'),{...centro,active:false}));
   await assertSucceeds(setDoc(zone(b,'outro','loja-b'),{...centro,name:'Outro',feeCents:900}));
   await assertSucceeds(getDocs(query(collection(guest,'stores','loja-a','deliveryZones'),where('active','==',true))));
   await assertFails(getDoc(zone(guest,'oculto')));await assertFails(updateDoc(zone(b),{feeCents:1}));
 });
 await t.test('V8: entrega com quatro itens, taxa, mínimo, privacidade e histórico',async()=>{
   const config=doc(a,'stores','loja-a','preferences','delivery');
   const zone=doc(a,'stores','loja-a','deliveryZones','centro');
   const delivery={zoneId:'centro',zoneName:'Centro',feeCents:500,etaMinutes:40,street:'Rua A',number:'10',complement:'',phone:'35999999999'};
   const items=Array.from({length:4},(_,i)=>line(i));
   const subtotal=items.reduce((n,p)=>n+p.qty*p.priceCents,0);
   const order=(over={})=>payload({fulfillment:'entrega',items,delivery,totalCents:subtotal+500,...over});
   await assertSucceeds(setDoc(o(c,301),order())); // caso máximo de quatro produtos + duas leituras de entrega
   await assertSucceeds(getDoc(o(c,301)));await assertSucceeds(getDoc(o(a,301)));
   // A V8.1 precisa aceitar todo o intervalo, sem depender de preços baixos.
   for(let n=1;n<=4;n++){
     const selected=Array.from({length:n},(_,i)=>({...line(i),qty:20}));
     const total=selected.reduce((sum,p)=>sum+p.priceCents*p.qty,0)+500;
     await assertSucceeds(setDoc(o(c,320+n),order({items:selected,totalCents:total})));
   }
   const {complement,...missingComplement}=delivery;
   await assertFails(setDoc(o(c,331),order({delivery:missingComplement})));
   await assertFails(setDoc(o(c,332),order({delivery:{...delivery,extra:true}})));
   await assertFails(setDoc(o(c,333),order({items:[...items.slice(0,3),{...line(3),extra:true}]})));
   await assertFails(setDoc(o(c,334),order({items:[...items.slice(0,3),{...line(3),name:'Nome adulterado'}]})));
   const duplicates=[...items.slice(0,3),line(0)];
   await assertFails(setDoc(o(c,335),order({items:duplicates,totalCents:duplicates.reduce((sum,p)=>sum+p.priceCents*p.qty,0)+500})));
   const five=[...items,line(4)];
   await assertFails(setDoc(o(c,336),order({items:five,totalCents:five.reduce((sum,p)=>sum+p.priceCents*p.qty,0)+500})));
   await assertFails(setDoc(o(c,337),order({delivery:{...delivery,feeCents:500.5},totalCents:subtotal+500})));
   await assertFails(setDoc(o(c,338),order({items:[...items.slice(0,3),{...line(3),qty:1.5}]})));
   await assertFails(setDoc(o(c,339),order({items:[...items.slice(0,3),{...line(3),id:'a/b'}]})));

   await assertFails(getDoc(o(other,301)));await assertFails(getDoc(o(b,301)));await assertFails(getDoc(o(guest,301)));
   await assertFails(updateDoc(o(a,301),{delivery:{...delivery,street:'Outra'}}));
   await assertFails(setDoc(o(c,302),order({totalCents:subtotal+1,delivery:{...delivery,feeCents:1}})));
   await assertFails(setDoc(o(c,303),order({totalCents:subtotal+499})));
   await assertFails(setDoc(o(c,304),order({delivery:{...delivery,zoneId:'outro',zoneName:'Outro',feeCents:900},totalCents:subtotal+900})));
   await assertFails(setDoc(o(c,305),order({delivery:{...delivery,zoneId:'oculto'}})));
   await assertFails(setDoc(o(c,306),order({delivery:{...delivery,street:''}})));
   await assertFails(setDoc(o(c,307),order({delivery:{...delivery,phone:'123'}})));
   await assertFails(setDoc(o(c,308),order({delivery:{...delivery,etaMinutes:5}})));
   await assertFails(setDoc(o(c,309),order({fulfillment:'retirada'})));
   await assertFails(setDoc(o(c,310),payload({fulfillment:'entrega'})));
   await assertFails(setDoc(o(c,311),order({items:[{...line(),qty:1}],totalCents:1500})));
   const fake=[...items.slice(0,3),{...line(3),priceCents:1}];
   await assertFails(setDoc(o(c,312),order({items:fake,totalCents:fake.reduce((n,p)=>n+p.qty*p.priceCents,0)+500})));
   await assertSucceeds(updateDoc(zone,{feeCents:700}));
   assert.equal((await assertSucceeds(getDoc(o(c,301)))).data().delivery.feeCents,500);
   await assertFails(setDoc(o(c,313),order()));
   await assertSucceeds(setDoc(o(c,314),order({totalCents:subtotal+700,delivery:{...delivery,feeCents:700}})));
   await assertSucceeds(updateDoc(config,{enabled:false}));
   await assertFails(setDoc(o(c,315),order({totalCents:subtotal+700,delivery:{...delivery,feeCents:700}})));
   await assertSucceeds(setDoc(o(c,316),payload())); // retirada continua funcionando
 });
 await t.test('bloqueio da loja e preservação de dados legados',async()=>{await assertSucceeds(updateDoc(doc(admin,'stores','loja-a'),{active:false}));await assertFails(getDoc(doc(guest,'stores','loja-a')));await assertFails(getDoc(doc(guest,'stores','loja-a','preferences','appearance')));await assertFails(getDoc(doc(guest,'stores','loja-a','preferences','delivery')));await assertFails(getDoc(doc(guest,'stores','loja-a','deliveryZones','centro')));await assertFails(updateDoc(doc(a,'stores','loja-a','deliveryZones','centro'),{feeCents:0}));await assertFails(updateDoc(doc(a,'stores','loja-a','preferences','appearance'),{layout:'grid'}));await assertSucceeds(getDoc(doc(guest,'stores','loja-b','preferences','appearance')));await assertFails(setDoc(o(c,9),payload()));await assertFails(updateDoc(doc(a,'stores','loja-a'),{name:'Bloqueada'}));await assertFails(getDoc(doc(admin,'tenants','antigo')));});
 }finally{await env.cleanup();}
});
