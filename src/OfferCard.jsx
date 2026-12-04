import React, {useState} from 'react';
import {FiPlus,FiShoppingBag} from 'react-icons/fi';
import {offerOf,isPromotion} from './offers.mjs';
const money=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export default function OfferCard({group,canAdd,onAdd,cart}) {
  const [selected,setSelected]=useState('');
  const p=group.products.find(x=>x.id===selected)||group.products[0];
  const offer=offerOf(p);
  const multiple=group.products.length>1;
  return <article className="product offer-card">
    {p.imageUrl?<img src={p.imageUrl} alt="" loading="lazy"/>:<div className="product-placeholder"><FiShoppingBag/></div>}
    <div className="product-body">
      <div className="offer-tags"><small>{p.category}</small>{offer.kind==='combo'&&<span className="offer-tag">Combo</span>}{isPromotion(p)&&<span className="offer-tag promo">Oferta</span>}</div>
      <h3>{group.title}</h3>
      {multiple?<label>Escolha sua versão<select value={p.id} onChange={e=>setSelected(e.target.value)}>{group.products.map(x=><option key={x.id} value={x.id}>{x.name} — {money(x.priceCents)}</option>)}</select></label>:group.title!==p.name?<strong>{p.name}</strong>:null}
      <p>{p.description}</p>
      <div className="offer-price">{isPromotion(p)&&<del>{money(offer.regularPriceCents)}</del>}<strong className="product-price">{money(p.priceCents)}</strong></div>
      <button disabled={!canAdd(p)} onClick={()=>onAdd(p.id,1)}><FiPlus/> Adicionar{cart[p.id]?` (${cart[p.id]})`:''}</button>
    </div>
  </article>;
}
