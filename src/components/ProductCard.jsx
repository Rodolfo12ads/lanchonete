import PropTypes from "prop-types";

export default function ProductCard({ product, onAdd }) {
  return (
    <div className="bg-white rounded-2xl shadow-md overflow-hidden">
      <div className="h-44 w-full">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="object-cover w-full h-full"
        />
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg">{product.name}</h3>
          <div className="text-red-600 font-extrabold">
            R$ {Number(product.price).toFixed(2)}
          </div>
        </div>
        <p className="text-sm text-gray-600 mt-2">{product.description}</p>
        <button
          onClick={onAdd}
          className="mt-4 w-full py-2 rounded-xl text-white font-semibold bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dark)]"
        >
          Adicionar ao pedido
        </button>
      </div>
    </div>
  );
}

// Validação das props
ProductCard.propTypes = {
  product: PropTypes.shape({
    name: PropTypes.string.isRequired,
    price: PropTypes.number.isRequired,
    description: PropTypes.string,
    imageUrl: PropTypes.string.isRequired,
  }).isRequired,
  onAdd: PropTypes.func.isRequired,
};
