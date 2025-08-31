import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Cardapio from "./pages/Cliente/Cardapio";
import MeusPedidos from "./pages/Cliente/MeusPedidos";
import Menu from "./pages/Cliente/Menu";
import { AdminRoute } from "./components/ProtectedRoute";
import AdminCardapio from "./pages/AdminCardapio";
import AdminPedidos from "./pages/AdminPedidos";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rotas públicas */}
        <Route path="/" element={<Home />} />
        <Route path="/cardapio" element={<Cardapio />} />
        <Route path="/meus-pedidos" element={<MeusPedidos />} />
        <Route path="/menu" element={<Menu />} />

        {/* Rotas Admin protegidas */}
        <Route
          path="/admin/cardapio"
          element={
            <AdminRoute>
              <AdminCardapio />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/pedidos"
          element={
            <AdminRoute>
              <AdminPedidos />
            </AdminRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
