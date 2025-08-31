// src/pages/Cliente/Cardapio.jsx
import { useState } from "react";

export default function Cardapio() {
  const [produtos] = useState([
    {
      id: 1,
      nome: "X-Burguer",
      descricao: "Pão, hambúrguer, queijo e alface",
      preco: 18.9,
      imagem: "https://source.unsplash.com/300x200/?burger",
    },
    {
      id: 2,
      nome: "Pizza de Calabresa",
      descricao: "Massa fina, molho especial e bastante calabresa",
      preco: 32.5,
      imagem: "https://source.unsplash.com/300x200/?pizza",
    },
    {
      id: 3,
      nome: "Batata Frita",
      descricao: "Crocante por fora e macia por dentro",
      preco: 12.0,
      imagem: "https://source.unsplash.com/300x200/?fries",
    },
    {
      id: 4,
      nome: "Refrigerante",
      descricao: "Lata 350ml",
      preco: 6.5,
      imagem: "https://source.unsplash.com/300x200/?soda",
    },
  ]);

  const handlePedido = (produto) => {
    alert(`✅ Você adicionou ${produto.nome} ao pedido!`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <h1 className="text-3xl font-bold text-center text-red-600 mb-8">
        Cardápio
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {produtos.map((produto) => (
          <div
            key={produto.id}
            className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition"
          >
            <img
              src={produto.imagem}
              alt={produto.nome}
              className="w-full h-40 object-cover"
            />
            <div className="p-4">
              <h2 className="text-xl font-semibold">{produto.nome}</h2>
              <p className="text-gray-600 text-sm mb-2">{produto.descricao}</p>
              <p className="text-lg font-bold text-green-600 mb-4">
                R$ {produto.preco.toFixed(2)}
              </p>
              <button
                onClick={() => handlePedido(produto)}
                className="w-full bg-red-500 text-white py-2 rounded-xl hover:bg-red-600 transition"
              >
                Fazer Pedido
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
