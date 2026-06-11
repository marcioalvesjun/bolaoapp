import { Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-gray-500">
        Carregando...
      </div>
    );
  }

  if (user?.role !== "ADMIN") {
    return (
      <div className="py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900">403 — Acesso negado</h1>
        <p className="mt-2 text-gray-600">Somente administradores podem acessar esta área.</p>
      </div>
    );
  }

  return <Outlet />;
}
