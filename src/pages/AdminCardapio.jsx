import { useEffect, useState } from "react";
import {
  addCardapio,
  getCardapio,
  deleteCardapio,
  updateCardapio,
} from "../services/cardapioService";
import CardapioForm from "../components/CardapioForm";
import CardapioList from "../components/CardapioList";

export default function AdminCardapio() {
  const [items, setItems] = useState([]);
  const [editItem, setEditItem] = useState(null);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    const data = await getCardapio();
    setItems(data);
  };

  const handleAdd = async (item) => {
    if (editItem) {
      await updateCardapio(editItem.id, item);
      setEditItem(null);
    } else {
      await addCardapio(item);
    }
    fetchItems();
  };

  const handleDelete = async (id) => {
    await deleteCardapio(id);
    fetchItems();
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Gerenciar Cardápio</h1>
      <CardapioForm onSubmit={handleAdd} item={editItem} />
      <CardapioList
        items={items}
        onDelete={handleDelete}
        onEdit={setEditItem}
      />
    </div>
  );
}
