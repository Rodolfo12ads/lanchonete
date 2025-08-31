import { useAuth } from "../auth/AuthProvider";
import { Navigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";

export default function Login() {
  const { user, loginWithGoogle } = useAuth(); // <- nome correto

  // Se já estiver logado → manda direto para a home (Menu)
  if (user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-red-100 px-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-3">
          Bem-vindo(a) 🍔
        </h1>
        <p className="text-gray-500 mb-8">
          Faça login para acessar o cardápio e começar seu pedido.
        </p>

        <button
          onClick={loginWithGoogle} // <- aqui também
          className="w-full flex items-center justify-center gap-3 py-3 rounded-xl bg-white border border-gray-300 shadow-sm hover:shadow-md transition font-medium text-gray-700"
        >
          <FcGoogle className="text-2xl" />
          Entrar com Google
        </button>
      </div>
    </div>
  );
}
