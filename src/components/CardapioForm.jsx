import { useState } from "react";

export default function CardapioForm({ onSubmit, item = {} }) {
  const [nome, setNome] = useState(item.nome || "");
  const [descricao, setDescricao] = useState(item.descricao || "");
  const [preco, setPreco] = useState(item.preco || "");
  const [categoria, setCategoria] = useState(item.categoria || "");
  const [imageUrl, setImageUrl] = useState(item.imageUrl || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      nome,
      descricao,
      preco: parseFloat(preco),
      categoria,
      imageUrl,
      ativo: true,
    });
    setNome("");
    setDescricao("");
    setPreco("");
    setCategoria("");
    setImageUrl("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 p-4 border rounded-lg shadow"
    >
      <input
        type="text"
        placeholder="Nome"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        className="border p-2 w-full"
        required
      />
      <textarea
        placeholder="Descrição"
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
        className="border p-2 w-full"
      />
      <input
        type="number"
        placeholder="Preço"
        value={preco}
        onChange={(e) => setPreco(e.target.value)}
        className="border p-2 w-full"
        required
      />
      <input
        type="text"
        placeholder="Categoria"
        value={categoria}
        onChange={(e) => setCategoria(e.target.value)}
        className="border p-2 w-full"
        required
      />
      <input
        type="url"
        placeholder="Link da Imagem"
        value={imageUrl}
        onChange={(e) => setImageUrl(e.target.value)}
        className="border p-2 w-full"
        required
      />
      <button
        type="submit"
        className="bg-blue-500 text-white px-4 py-2 rounded"
      >
        Salvar
      </button>
    </form>
  );
}
