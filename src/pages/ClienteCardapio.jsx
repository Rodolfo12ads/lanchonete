import { useEffect, useState } from "react";
import { getCardapio } from "../services/cardapioService";

export default function ClienteCardapio() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    const data = await getCardapio();
    setItems(data.filter((item) => item.ativo));
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Cardápio</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.id} className="border rounded-lg shadow p-4">
            <img
              src={item.imageUrl}
              alt={item.nome}
              className="w-full h-40 object-cover rounded"
            />
            <h3 className="text-lg font-bold">{item.nome}</h3>
            <p>{item.descricao}</p>
            <p className="text-green-600 font-bold">
              R$ {item.preco.toFixed(2)}
            </p>
            <p className="text-sm text-gray-500">{item.categoria}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
