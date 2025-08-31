import { useAuth } from "../auth/AuthProvider";
import { FcGoogle } from "react-icons/fc";
import Cardapio from "./Cliente/Cardapio";

export default function Home() {
  const { user, loginWithGoogle } = useAuth();

  return (
    <div className="flex flex-col items-center min-h-screen bg-gradient-to-b from-yellow-50 to-orange-100 p-6">
      {/* Área de boas-vindas */}
      <div className="text-center mb-8">
        {!user ? (
          <>
            <h1 className="text-3xl font-extrabold text-orange-700 mb-4">
              Bem-vindo à Lanchonete 🍔
            </h1>
            <p className="text-gray-600 mb-6">
              Conecte-se para salvar pedidos ou continue navegando pelo
              cardápio.
            </p>
            <button
              onClick={loginWithGoogle}
              className="flex items-center justify-center gap-2 bg-white shadow-lg px-6 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-all duration-200 mx-auto"
            >
              <FcGoogle className="text-2xl" />
              <span className="font-medium">Entrar com Google</span>
            </button>
          </>
        ) : (
          <h2 className="text-2xl font-bold text-green-700">
            Olá, {user.displayName}! 👋
          </h2>
        )}
      </div>

      {/* Cardápio sempre visível */}
      <div className="w-full max-w-4xl">
        <Cardapio />
      </div>
    </div>
  );
}
