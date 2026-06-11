import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CampaignDetail, PaymentMethod } from "../types";
import CampaignBetForm, { requiresComprovante } from "./CampaignBetForm";

vi.mock("../api/bets", () => ({
  createBet: vi.fn(),
}));

const campaign: CampaignDetail = {
  id: 1,
  nome: "Copa do Mundo",
  dtInicio: "2026-06-01T00:00:00.000Z",
  dtFim: "2026-06-30T00:00:00.000Z",
  taxaOperacional: 0.1,
  valorBolao: 20,
  codigoCampanha: "COPA2026",
  status: "ABERTA",
  tipoCampanhaId: 1,
  criadorId: 2,
  isOwner: false,
  opcoes: [
    { id: 1, campanhaId: 1, descricao: "Brasil campeão", status: "ATIVA", ehResultadoFinal: false },
    { id: 2, campanhaId: 1, descricao: "Argentina campeão", status: "INATIVA", ehResultadoFinal: false },
  ],
};

const paymentMethods: PaymentMethod[] = [
  { id: 1, descricao: "PIX", comprovanteObrigatorio: true },
  { id: 2, descricao: "Dinheiro", comprovanteObrigatorio: false },
];

describe("requiresComprovante", () => {
  it("retorna true quando o meio exige comprovante", () => {
    expect(requiresComprovante(paymentMethods, "1")).toBe(true);
  });

  it("retorna false quando o meio não exige comprovante", () => {
    expect(requiresComprovante(paymentMethods, "2")).toBe(false);
  });
});

describe("CampaignBetForm", () => {
  it("exibe campo de comprovante apenas para meio que exige", async () => {
    const user = userEvent.setup();

    render(<CampaignBetForm campaign={campaign} paymentMethods={paymentMethods} />);

    expect(screen.queryByLabelText(/comprovante/i)).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/meio de pagamento/i), "1");
    expect(screen.getByLabelText(/comprovante/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/meio de pagamento/i), "2");
    expect(screen.queryByLabelText(/comprovante/i)).not.toBeInTheDocument();
  });

  it("lista somente opções ativas", () => {
    render(<CampaignBetForm campaign={campaign} paymentMethods={paymentMethods} />);

    expect(screen.getByText("Brasil campeão")).toBeInTheDocument();
    expect(screen.queryByText("Argentina campeão")).not.toBeInTheDocument();
  });

  it("desabilita aposta quando campanha não está aberta", () => {
    const closedCampaign = { ...campaign, status: "ENCERRADA" as const };
    render(<CampaignBetForm campaign={closedCampaign} paymentMethods={paymentMethods} />);

    expect(screen.getByRole("button", { name: /campanha não está aberta/i })).toBeDisabled();
  });

  it("reseta seleção ao trocar de campanha", async () => {
    const user = userEvent.setup();

    const otherCampaign: CampaignDetail = {
      ...campaign,
      id: 2,
      nome: "Libertadores",
      opcoes: [
        { id: 10, campanhaId: 2, descricao: "Flamengo", status: "ATIVA", ehResultadoFinal: false },
      ],
    };

    const { rerender } = render(
      <CampaignBetForm campaign={campaign} paymentMethods={paymentMethods} />,
    );

    await user.selectOptions(screen.getByLabelText(/meio de pagamento/i), "2");
    expect(screen.getByText("Brasil campeão")).toBeInTheDocument();

    rerender(<CampaignBetForm campaign={otherCampaign} paymentMethods={paymentMethods} />);

    expect(screen.getByText("Flamengo")).toBeInTheDocument();
    expect(screen.queryByText("Brasil campeão")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/meio de pagamento/i)).toHaveValue("");
  });
});
