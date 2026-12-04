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
 await t.test('bloqueio da loja e preservação de dados legados',async()=>{await assertSucceeds(updateDoc(doc(admin,'stores','loja-a'),{active:false}));await assertFails(getDoc(doc(guest,'stores','loja-a')));await assertFails(setDoc(o(c,9),payload()));await assertFails(updateDoc(doc(a,'stores','loja-a'),{name:'Bloqueada'}));await assertFails(getDoc(doc(admin,'tenants','antigo')));});
 }finally{await env.cleanup();}
});
