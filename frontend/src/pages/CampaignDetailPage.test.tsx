import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { CampaignDetail, PaymentMethod } from "../types";
import CampaignDetailPage from "./CampaignDetailPage";

vi.mock("../api/campaigns", () => ({
  getCampaign: vi.fn(),
}));

vi.mock("../api/payment-methods", () => ({
  listPaymentMethods: vi.fn(),
}));

import { getCampaign } from "../api/campaigns";
import { listPaymentMethods } from "../api/payment-methods";

const baseCampaign: CampaignDetail = {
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
  ],
};

const paymentMethods: PaymentMethod[] = [
  { id: 1, descricao: "PIX", comprovanteObrigatorio: false },
];

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={["/campaigns/1"]}>
      <Routes>
        <Route path="/campaigns/:id" element={<CampaignDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CampaignDetailPage", () => {
  beforeEach(() => {
    vi.mocked(listPaymentMethods).mockResolvedValue(paymentMethods);
  });

  it("exibe link de gerenciar campanha para o dono", async () => {
    vi.mocked(getCampaign).mockResolvedValue({ ...baseCampaign, isOwner: true });

    renderDetail();

    const link = await screen.findByRole("link", { name: /gerenciar campanha/i });
    expect(link).toHaveAttribute("href", "/my-campaigns/1/edit");
    expect(screen.getByText("Escolha sua opção")).toBeInTheDocument();
  });

  it("não exibe link de gerenciar campanha para visitante", async () => {
    vi.mocked(getCampaign).mockResolvedValue(baseCampaign);

    renderDetail();

    await screen.findByText("Copa do Mundo");
    expect(screen.queryByRole("link", { name: /gerenciar campanha/i })).not.toBeInTheDocument();
    expect(screen.getByText("Escolha sua opção")).toBeInTheDocument();
  });
});
