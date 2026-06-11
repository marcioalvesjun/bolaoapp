import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { setToken, clearToken } from "../api/token";
import { AuthProvider } from "../context/AuthContext";
import OwnerRoute from "./OwnerRoute";
import ProtectedRoute from "./ProtectedRoute";

vi.mock("../api/campaigns", () => ({
  getCampaign: vi.fn(),
}));

vi.mock("../api/auth", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
}));

import { ApiError } from "../api/client";
import { getCampaign } from "../api/campaigns";
import * as authApi from "../api/auth";

function renderOwnerRoute(campaignId = "1") {
  vi.mocked(authApi.getMe).mockResolvedValue({
    id: 1,
    nome: "Owner",
    cpf: "12345678901",
    email: "owner@test.com",
    role: "USER",
    status: "ATIVO",
  });

  return render(
    <MemoryRouter initialEntries={[`/my-campaigns/${campaignId}/edit`]}>
      <AuthProvider>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/my-campaigns/:id/edit" element={<OwnerRoute />}>
              <Route index element={<div data-testid="edit-page">Edit page</div>} />
            </Route>
          </Route>
          <Route path="/login" element={<div>Login</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("OwnerRoute", () => {
  beforeEach(() => {
    setToken("fake-token");
  });

  afterEach(() => {
    clearToken();
    vi.clearAllMocks();
  });

  it("renderiza a página quando isOwner é true", async () => {
    vi.mocked(getCampaign).mockResolvedValue({
      id: 1,
      nome: "Campanha",
      dtInicio: "2026-06-01T00:00:00.000Z",
      dtFim: "2026-06-30T00:00:00.000Z",
      taxaOperacional: 0.1,
      valorBolao: 20,
      codigoCampanha: "TEST",
      status: "ABERTA",
      tipoCampanhaId: 1,
      criadorId: 1,
      isOwner: true,
      opcoes: [],
    });

    renderOwnerRoute();

    await waitFor(() => {
      expect(getCampaign).toHaveBeenCalledWith(1);
    });

    await waitFor(() => {
      expect(screen.getByTestId("edit-page")).toBeInTheDocument();
    });
  });

  it("exibe 403 quando isOwner é false", async () => {
    vi.mocked(getCampaign).mockResolvedValue({
      id: 1,
      nome: "Campanha",
      dtInicio: "2026-06-01T00:00:00.000Z",
      dtFim: "2026-06-30T00:00:00.000Z",
      taxaOperacional: 0.1,
      valorBolao: 20,
      codigoCampanha: "TEST",
      status: "ABERTA",
      tipoCampanhaId: 1,
      criadorId: 2,
      isOwner: false,
      opcoes: [],
    });

    renderOwnerRoute();

    await waitFor(() => {
      expect(screen.getByText(/403 — Acesso negado/i)).toBeInTheDocument();
    });
    expect(screen.queryByTestId("edit-page")).not.toBeInTheDocument();
  });

  it("exibe 404 quando a campanha não existe", async () => {
    vi.mocked(getCampaign).mockRejectedValue(new ApiError("Campanha não encontrada", 404));

    renderOwnerRoute();

    await waitFor(() => {
      expect(screen.getByText(/404 — Campanha não encontrada/i)).toBeInTheDocument();
    });
    expect(screen.queryByTestId("edit-page")).not.toBeInTheDocument();
  });

  it("exibe erro genérico para falhas de carregamento", async () => {
    vi.mocked(getCampaign).mockRejectedValue(new ApiError("Erro interno do servidor", 500));

    renderOwnerRoute();

    await waitFor(() => {
      expect(screen.getByText(/Erro ao carregar campanha/i)).toBeInTheDocument();
      expect(screen.getByText(/Erro interno do servidor/i)).toBeInTheDocument();
    });
    expect(screen.queryByTestId("edit-page")).not.toBeInTheDocument();
    expect(screen.queryByText(/403 — Acesso negado/i)).not.toBeInTheDocument();
  });
});
