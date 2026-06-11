import type { CampanhaOpcao } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApuracaoTransactionResult, IApuracaoRepository } from "./apuracao.repository";
import { ApuracaoService } from "./apuracao.service";
import type { CampanhaWithOpcoes, ICampaignRepository } from "./campaign.repository";

const baseCampaign: CampanhaWithOpcoes = {
  id: 1,
  nome: "Copa",
  dtInicio: new Date(),
  dtFim: new Date(),
  taxaOperacional: new Decimal("0.1"),
  valorBolao: new Decimal("20"),
  codigoCampanha: "COPA",
  status: "ENCERRADA",
  tipoCampanhaId: 1,
  criadorId: 1,
  opcoes: [
    {
      id: 10,
      campanhaId: 1,
      descricao: "Brasil",
      status: "ATIVA",
      ehResultadoFinal: false,
    } satisfies CampanhaOpcao,
  ],
};

function createCampaignRepositoryMock(): ICampaignRepository {
  return {
    findAll: vi.fn(),
    findByCreator: vi.fn(),
    findById: vi.fn(),
    findByCodigo: vi.fn(),
    findByCodigoExcludingId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
  };
}

function createApuracaoRepositoryMock(): IApuracaoRepository {
  return {
    executeApuracao: vi.fn(),
    getApuracaoStats: vi.fn(),
  };
}

describe("ApuracaoService", () => {
  let campaignRepository: ICampaignRepository;
  let apuracaoRepository: IApuracaoRepository;
  let service: ApuracaoService;

  beforeEach(() => {
    campaignRepository = createCampaignRepositoryMock();
    apuracaoRepository = createApuracaoRepositoryMock();
    service = new ApuracaoService(campaignRepository, apuracaoRepository);
  });

  describe("getResumo", () => {
    it("calcula resumo para campanha apurada", async () => {
      vi.mocked(campaignRepository.findById).mockResolvedValue({
        ...baseCampaign,
        status: "APURADA",
        opcoes: [{ ...baseCampaign.opcoes[0], ehResultadoFinal: true }],
      });
      vi.mocked(apuracaoRepository.getApuracaoStats).mockResolvedValue({
        apostasConfirmadas: 10,
        vencedores: 2,
      });

      const summary = await service.getResumo(1);

      expect(apuracaoRepository.getApuracaoStats).toHaveBeenCalledWith(1, 10);
      expect(summary.totalArrecadado).toBe(200);
      expect(summary.premioPorVencedor).toBe(90);
    });
  });

  describe("apurar — R3", () => {
    it("rejeita apuração de campanha não encerrada", async () => {
      vi.mocked(campaignRepository.findById).mockResolvedValue({
        ...baseCampaign,
        status: "ABERTA",
      });

      await expect(service.apurar(1, { opcaoId: 10 })).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Somente campanhas encerradas podem ser apuradas",
      });
    });

    it("rejeita opção que não pertence à campanha", async () => {
      vi.mocked(campaignRepository.findById).mockResolvedValue(baseCampaign);

      await expect(service.apurar(1, { opcaoId: 999 })).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Opção não pertence a esta campanha",
      });
    });
  });

  describe("calculatePrizeSummary — R8", () => {
    it("calcula prêmio com vencedores e taxa aplicada", () => {
      const result: ApuracaoTransactionResult = {
        taxaOperacional: new Decimal("0.1"),
        valorBolao: new Decimal("20"),
        apostasConfirmadas: 150,
        vencedores: 30,
      };

      const summary = service.calculatePrizeSummary(result);

      expect(summary.apostasConfirmadas).toBe(150);
      expect(summary.totalArrecadado).toBe(3000);
      expect(summary.valorTaxa).toBe(300);
      expect(summary.premioLiquido).toBe(2700);
      expect(summary.vencedores).toBe(30);
      expect(summary.premioPorVencedor).toBe(90);
    });

    it("retorna prêmio zero quando não há vencedores", () => {
      const result: ApuracaoTransactionResult = {
        taxaOperacional: new Decimal("0.1"),
        valorBolao: new Decimal("20"),
        apostasConfirmadas: 50,
        vencedores: 0,
      };

      const summary = service.calculatePrizeSummary(result);

      expect(summary.premioPorVencedor).toBe(0);
      expect(summary.vencedores).toBe(0);
      expect(summary.totalArrecadado).toBe(1000);
      expect(summary.valorTaxa).toBe(100);
      expect(summary.premioLiquido).toBe(900);
    });

    it("executa apuração e delega transação ao repositório (R4)", async () => {
      vi.mocked(campaignRepository.findById).mockResolvedValue(baseCampaign);
      vi.mocked(apuracaoRepository.executeApuracao).mockResolvedValue({
        taxaOperacional: new Decimal("0.05"),
        valorBolao: new Decimal("10"),
        apostasConfirmadas: 10,
        vencedores: 2,
      });

      const summary = await service.apurar(1, { opcaoId: 10 });

      expect(apuracaoRepository.executeApuracao).toHaveBeenCalledWith(1, 10);
      expect(summary.totalArrecadado).toBe(100);
      expect(summary.valorTaxa).toBe(5);
      expect(summary.premioLiquido).toBe(95);
      expect(summary.premioPorVencedor).toBe(47.5);
    });
  });
});
