export default function CardapioList({ items, onDelete, onEdit }) {
  return (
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
          <p className="text-green-600 font-bold">R$ {item.preco.toFixed(2)}</p>
          <p className="text-sm text-gray-500">{item.categoria}</p>
          <div className="flex gap-2 mt-2">
            <button
              onClick={() => onEdit(item)}
              className="bg-yellow-500 text-white px-2 py-1 rounded"
            >
              Editar
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="bg-red-500 text-white px-2 py-1 rounded"
            >
              Excluir
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
