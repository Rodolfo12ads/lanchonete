import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  doc,
} from "firebase/firestore";

const NEXT = {
  aguardando: "em preparo",
  "em preparo": "pronto",
  pronto: "entregue",
  entregue: "entregue",
};

export default function AdminPedidos() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const advance = async (o) => {
    const next = NEXT[o.status] || "em preparo";
    await updateDoc(doc(db, "orders", o.id), { status: next });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-4">Admin • Pedidos</h1>
      <div className="space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="bg-white p-4 rounded-xl shadow">
            <div className="flex items-center justify-between">
              <div className="font-semibold">
                #{o.id.slice(-6)} • {o.userName || o.userId}
              </div>
              <div className="font-bold">R$ {Number(o.total).toFixed(2)}</div>
            </div>
            <div className="text-sm text-gray-600">
              Status: <span className="font-semibold">{o.status}</span>
            </div>
            <ul className="mt-2 text-sm text-gray-700">
              {o.items?.map((it, idx) => (
                <li key={idx}>
                  • {it.qty}x {it.name}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => advance(o)}
                className="px-3 py-1 rounded bg-[var(--accent)] text-white"
              >
                Avançar status
              </button>
            </div>
          </div>
        ))}
        {orders.length === 0 && <div>Nenhum pedido.</div>}
      </div>
    </div>
  );
}
