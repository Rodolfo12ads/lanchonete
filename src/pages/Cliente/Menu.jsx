import { useEffect, useMemo, useState } from "react";
import ProductCard from "../../components/ProductCard";
import CartFooter from "../../components/CartFooter";
import { db } from "../../firebase";
import {
  collection,
  onSnapshot,
  query,
  where,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useAuth } from "../../auth/AuthProvider";

export default function Menu() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    const q = query(collection(db, "products"), where("active", "==", true));
    const unsub = onSnapshot(q, (snap) => {
      setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const categories = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.category))).sort();
  }, [products]);

  const [activeCat, setActiveCat] = useState("");

  useEffect(() => {
    if (!activeCat && categories[0]) setActiveCat(categories[0]);
  }, [categories, activeCat]);

  const add = (p) => {
    const idx = cart.findIndex((i) => i.id === p.id);
    if (idx >= 0) {
      const c = [...cart];
      c[idx].qty += 1;
      setCart(c);
    } else {
      setCart([
        ...cart,
        {
          id: p.id,
          name: p.name,
          price: Number(p.price),
          imageUrl: p.imageUrl,
          qty: 1,
        },
      ]);
    }
  };

  const finishOrder = async () => {
    if (!user) {
      alert("Faça login para finalizar.");
      return;
    }
    if (cart.length === 0) {
      alert("Seu carrinho está vazio.");
      return;
    }
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    await addDoc(collection(db, "orders"), {
      userId: user.uid,
      userName: user.displayName || "",
      items: cart,
      total,
      status: "aguardando",
      createdAt: serverTimestamp(),
    });
    setCart([]);
    alert("Pedido realizado! Acompanhe em 'Meus pedidos'.");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 pb-28">
      <h1 className="text-3xl font-bold mb-6 text-center text-gray-800">
        🍔 Cardápio
      </h1>

      {/* Categorias */}
      <div className="mb-8 flex gap-3 overflow-x-auto no-scrollbar px-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCat(cat)}
            className={`flex-shrink-0 px-5 py-2 rounded-full font-semibold transition-all duration-300 
              ${
                activeCat === cat
                  ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Produtos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {products
          .filter((p) => p.category === activeCat)
          .map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onAdd={() => add(p)}
              className="transition-transform hover:scale-105 duration-300"
            />
          ))}
      </div>

      {/* Carrinho */}
      <CartFooter cart={cart} onFinish={finishOrder} />
    </div>
  );
}
