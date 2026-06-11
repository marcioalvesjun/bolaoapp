import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Button from "./Button";

export default function Layout() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      <nav className="flex items-center justify-between border-b border-gray-200 bg-white px-5 py-3">
        <Link to="/" className="text-lg font-semibold text-blue-600">
          Bolão App
        </Link>

        <div className="flex items-center gap-4">
          <Link to="/" className="text-sm text-gray-600 hover:text-gray-900">
            Campanhas
          </Link>

          {isAuthenticated ? (
            <>
              <Link to="/my-bets" className="text-sm text-gray-600 hover:text-gray-900">
                Minhas apostas
              </Link>
              <Link to="/my-campaigns" className="text-sm text-gray-600 hover:text-gray-900">
                Minhas campanhas
              </Link>
              <Link to="/profile" className="text-sm text-gray-600 hover:text-gray-900">
                Perfil
              </Link>
              {user?.role === "ADMIN" && (
                <Link to="/admin" className="text-sm text-gray-600 hover:text-gray-900">
                  Admin
                </Link>
              )}
              <span className="text-sm text-gray-500">
                Olá, <strong className="text-gray-700">{user?.nome}</strong>
              </span>
              <Button variant="secondary" onClick={handleLogout} data-testid="logout">
                Sair
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-gray-600 hover:text-gray-900">
                Entrar
              </Link>
              <Link to="/register">
                <Button variant="secondary">Cadastrar</Button>
              </Link>
            </>
          )}
        </div>
      </nav>
      <main className="mx-auto max-w-4xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
