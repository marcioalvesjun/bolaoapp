import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import EditCampaignPage from "./EditCampaignPage";

vi.mock("../api/campaign-types", () => ({
  listCampaignTypes: vi.fn().mockResolvedValue([{ id: 1, descricao: "Esportes" }]),
}));

vi.mock("../api/bets", () => ({
  approveBet: vi.fn(),
  rejectBet: vi.fn(),
}));

vi.mock("../api/campaigns", () => ({
  getCampaign: vi.fn(),
  listCampaignParticipants: vi.fn().mockResolvedValue([]),
  listCampaignBets: vi.fn().mockResolvedValue([]),
  updateCampaign: vi.fn(),
  encerrarCampaign: vi.fn(),
  addCampaignOption: vi.fn(),
  updateCampaignOptionStatus: vi.fn(),
  apurarCampaign: vi.fn(),
  blockCampaignParticipant: vi.fn(),
  unblockCampaignParticipant: vi.fn(),
}));

import { approveBet } from "../api/bets";
import { apurarCampaign, getCampaign, listCampaignBets } from "../api/campaigns";

const baseCampaign = {
  id: 1,
  nome: "Copa do Mundo",
  dtInicio: "2026-06-01T00:00:00.000Z",
  dtFim: "2026-06-30T00:00:00.000Z",
  taxaOperacional: 0.1,
  valorBolao: 20,
  codigoCampanha: "COPA2026",
  tipoCampanhaId: 1,
  criadorId: 1,
  isOwner: true,
  opcoes: [
    {
      id: 10,
      campanhaId: 1,
      descricao: "Brasil campeão",
      status: "ATIVA" as const,
      ehResultadoFinal: false,
    },
  ],
};

function renderEditPage() {
  return render(
    <MemoryRouter initialEntries={["/my-campaigns/1/edit"]}>
      <Routes>
        <Route path="/my-campaigns/:id/edit" element={<EditCampaignPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("EditCampaignPage", () => {
  it("não exibe 'Marcar como final' quando campanha está ABERTA", async () => {
    vi.mocked(getCampaign).mockResolvedValue({
      ...baseCampaign,
      status: "ABERTA",
    });

    renderEditPage();

    await waitFor(() => {
      expect(screen.getByText("Brasil campeão")).toBeInTheDocument();
    });

    expect(screen.queryByTestId("mark-final-10")).not.toBeInTheDocument();
  });

  it("exibe 'Marcar como final' quando campanha está ENCERRADA", async () => {
    vi.mocked(getCampaign).mockResolvedValue({
      ...baseCampaign,
      status: "ENCERRADA",
    });

    renderEditPage();

    await waitFor(() => {
      expect(screen.getByTestId("mark-final-10")).toBeInTheDocument();
    });
  });

  it("exibe resumo de prêmio ao carregar campanha APURADA", async () => {
    vi.mocked(getCampaign).mockResolvedValue({
      ...baseCampaign,
      status: "APURADA",
      opcoes: [{ ...baseCampaign.opcoes[0], ehResultadoFinal: true }],
      apuracaoResumo: {
        apostasConfirmadas: 10,
        totalArrecadado: 200,
        valorTaxa: 20,
        premioLiquido: 180,
        vencedores: 2,
        premioPorVencedor: 90,
      },
    });

    renderEditPage();

    await waitFor(() => {
      expect(screen.getByText("Resumo do prêmio")).toBeInTheDocument();
      expect(screen.getByText(/R\$\s*90,00/)).toBeInTheDocument();
    });
  });

  it("exibe resumo de prêmio e status APURADA após apurar", async () => {
    const user = userEvent.setup();

    vi.mocked(getCampaign)
      .mockResolvedValueOnce({
        ...baseCampaign,
        status: "ENCERRADA",
      })
      .mockResolvedValueOnce({
        ...baseCampaign,
        status: "APURADA",
        opcoes: [{ ...baseCampaign.opcoes[0], ehResultadoFinal: true }],
        apuracaoResumo: {
          apostasConfirmadas: 10,
          totalArrecadado: 200,
          valorTaxa: 20,
          premioLiquido: 180,
          vencedores: 2,
          premioPorVencedor: 90,
        },
      });

    vi.mocked(apurarCampaign).mockResolvedValue({
      apostasConfirmadas: 10,
      totalArrecadado: 200,
      valorTaxa: 20,
      premioLiquido: 180,
      vencedores: 2,
      premioPorVencedor: 90,
    });

    renderEditPage();

    await waitFor(() => {
      expect(screen.getByTestId("mark-final-10")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("mark-final-10"));

    await waitFor(() => {
      expect(screen.getByText("Resumo do prêmio")).toBeInTheDocument();
      expect(screen.getByText(/R\$\s*90,00/)).toBeInTheDocument();
    });
  });

  it("exibe apostas pendentes com comprovante e permite aprovar", async () => {
    const user = userEvent.setup();

    vi.mocked(getCampaign).mockResolvedValue({
      ...baseCampaign,
      status: "ABERTA",
    });

    vi.mocked(listCampaignBets).mockResolvedValue([
      {
        id: 50,
        usuarioId: 2,
        campanhaOpcaoId: 10,
        meioPagamentoId: 1,
        dtCriacao: "2026-06-10T00:00:00.000Z",
        comprovante: "receipt.jpg",
        status: "PENDENTE",
        usuario: { id: 2, nome: "João Silva", email: "joao@test.com" },
        campanhaOpcao: { id: 10, descricao: "Brasil campeão" },
        meioPagamento: { id: 1, descricao: "PIX" },
      },
    ]);

    vi.mocked(approveBet).mockResolvedValue({
      id: 50,
      usuarioId: 2,
      campanhaOpcaoId: 10,
      meioPagamentoId: 1,
      dtCriacao: "2026-06-10T00:00:00.000Z",
      comprovante: "receipt.jpg",
      status: "CONFIRMADA",
    });

    renderEditPage();

    await waitFor(() => {
      expect(screen.getByText("João Silva")).toBeInTheDocument();
      expect(screen.getByText("Ver comprovante")).toBeInTheDocument();
      expect(screen.getByTestId("approve-bet-50")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("approve-bet-50"));

    await waitFor(() => {
      expect(approveBet).toHaveBeenCalledWith(50);
      expect(screen.getByText("Confirmada")).toBeInTheDocument();
      expect(screen.queryByTestId("approve-bet-50")).not.toBeInTheDocument();
    });
  });
});
