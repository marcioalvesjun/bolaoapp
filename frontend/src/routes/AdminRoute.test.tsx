import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { setToken, clearToken } from "../api/token";
import { AuthProvider } from "../context/AuthContext";
import AdminRoute from "./AdminRoute";

vi.mock("../api/auth", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
}));

import * as authApi from "../api/auth";

function renderAdminRoute() {
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <AuthProvider>
        <Routes>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<div data-testid="admin-page">Admin page</div>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("AdminRoute", () => {
  beforeEach(() => {
    setToken("fake-token");
  });

  afterEach(() => {
    clearToken();
    vi.clearAllMocks();
  });

  it("renderiza a página para usuário ADMIN", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue({
      id: 1,
      nome: "Admin",
      cpf: "12345678901",
      email: "admin@test.com",
      role: "ADMIN",
      status: "ATIVO",
    });

    renderAdminRoute();

    await waitFor(() => {
      expect(screen.getByTestId("admin-page")).toBeInTheDocument();
    });
  });

  it("exibe 403 para usuário sem role ADMIN", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue({
      id: 2,
      nome: "User",
      cpf: "98765432100",
      email: "user@test.com",
      role: "USER",
      status: "ATIVO",
    });

    renderAdminRoute();

    await waitFor(() => {
      expect(screen.getByText(/403 — Acesso negado/i)).toBeInTheDocument();
    });
    expect(screen.queryByTestId("admin-page")).not.toBeInTheDocument();
  });
});
