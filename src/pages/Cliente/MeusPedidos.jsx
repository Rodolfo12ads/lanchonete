import { useEffect, useState } from "react";
import { useAuth } from "../../auth/AuthProvider";
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
} from "firebase/firestore";
import { db } from "../../firebase";

export default function MeusPedidos() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "orders"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, [user]);

  const formatDate = (ts) => {
    if (!ts) return "";
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(date);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pendente":
        return "text-yellow-600 bg-yellow-100";
      case "em preparo":
        return "text-blue-600 bg-blue-100";
      case "entregue":
        return "text-green-600 bg-green-100";
      case "cancelado":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">📦 Meus pedidos</h1>

      {orders.length === 0 ? (
        <div className="text-center text-gray-500">Nenhum pedido ainda.</div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div
              key={o.id}
              className="bg-white p-5 rounded-2xl shadow hover:shadow-md transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="font-semibold text-gray-700">
                  Pedido #{o.id.slice(-6)}
                </div>
                <div
                  className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                    o.status
                  )}`}
                >
                  {o.status || "pendente"}
                </div>
              </div>

              <div className="text-sm text-gray-500 mt-1">
                {formatDate(o.createdAt)}
              </div>

              <ul className="mt-3 text-gray-700 text-sm space-y-1">
                {o.items?.map((it, idx) => (
                  <li key={idx}>
                    • {it.qty}x {it.name} — R$ {(it.price * it.qty).toFixed(2)}
                  </li>
                ))}
              </ul>

              <div className="mt-4 text-right font-bold text-green-600">
                Total: R$ {Number(o.total || 0).toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
