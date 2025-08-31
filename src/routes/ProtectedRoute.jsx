// src/components/ProtectedRoute.jsx
import { Navigate } from "react-router-dom";
import { useAuthState } from "react-firebase-hooks/auth";
import { auth, db } from "../services/firebase";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";

// Rota protegida para qualquer usuário logado
export function ProtectedRoute({ children }) {
  const [user, loading] = useAuthState(auth);

  if (loading) return <p>Carregando...</p>;
  if (!user) return <Navigate to="/login" replace />;

  return children;
}

// Rota protegida apenas para admin
export function AdminRoute({ children }) {
  const [user, loading] = useAuthState(auth);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAdmin = async () => {
      if (user) {
        const snap = await getDoc(doc(db, "admins", user.uid));
        setIsAdmin(snap.exists());
      }
      setChecking(false);
    };
    checkAdmin();
  }, [user]);

  if (loading || checking) return <p>Carregando...</p>;
  if (!user || !isAdmin) return <Navigate to="/login" replace />;

  return children;
}
