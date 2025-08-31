import PropTypes from "prop-types";

export default function CartFooter({ cart, onFinish }) {
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
        <div className="font-semibold flex-1">
          🛒 {cart.length} itens — Total: R$ {total.toFixed(2)}
        </div>
        <button
          onClick={onFinish}
          className="py-2 px-4 rounded-xl bg-[var(--accent)] text-white font-bold"
        >
          Finalizar Pedido
        </button>
      </div>
    </div>
  );
}

// Validação das props
CartFooter.propTypes = {
  cart: PropTypes.arrayOf(
    PropTypes.shape({
      price: PropTypes.number.isRequired,
      qty: PropTypes.number.isRequired,
    })
  ).isRequired,
  onQty: PropTypes.func,
  onRemove: PropTypes.func,
  onFinish: PropTypes.func.isRequired,
};
