import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { BetWithRelations } from "../types";
import MyBetsPage from "./MyBetsPage";

vi.mock("../api/bets", () => ({
  listMyBets: vi.fn(),
}));

import { listMyBets } from "../api/bets";

const pendingBet: BetWithRelations = {
  id: 1,
  usuarioId: 1,
  campanhaOpcaoId: 1,
  meioPagamentoId: 1,
  dtCriacao: "2026-06-10T12:00:00.000Z",
  comprovante: "comprovante.jpg",
  status: "PENDENTE",
  campanhaOpcao: {
    id: 1,
    descricao: "Brasil campeão",
    campanha: { id: 1, nome: "Copa 2026", codigoCampanha: "COPA", status: "ABERTA" },
  },
  meioPagamento: { id: 1, descricao: "PIX" },
};

const confirmedBet: BetWithRelations = {
  ...pendingBet,
  id: 2,
  status: "CONFIRMADA",
};

describe("MyBetsPage", () => {
  it("exibe aviso para apostas pendentes", async () => {
    vi.mocked(listMyBets).mockResolvedValue([pendingBet, confirmedBet]);

    render(
      <MemoryRouter>
        <MyBetsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Aguardando aprovação do organizador")).toBeInTheDocument();
    expect(screen.getAllByText("Aguardando aprovação do organizador")).toHaveLength(1);
  });
});
