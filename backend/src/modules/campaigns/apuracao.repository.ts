import type { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "../../config/prisma";
import { NotFoundError, ValidationError } from "../../shared/errors";

export interface ApuracaoTransactionResult {
  taxaOperacional: Decimal;
  valorBolao: Decimal;
  apostasConfirmadas: number;
  vencedores: number;
}

export interface ApuracaoStats {
  apostasConfirmadas: number;
  vencedores: number;
}

export interface IApuracaoRepository {
  executeApuracao(campaignId: number, winningOptionId: number): Promise<ApuracaoTransactionResult>;
  getApuracaoStats(campaignId: number, winningOptionId: number): Promise<ApuracaoStats>;
}

export class PrismaApuracaoRepository implements IApuracaoRepository {
  async executeApuracao(
    campaignId: number,
    winningOptionId: number,
  ): Promise<ApuracaoTransactionResult> {
    return prisma.$transaction(async (tx) => {
      const campaign = await tx.campanha.findUnique({
        where: { id: campaignId },
        include: { opcoes: true },
      });

      if (!campaign) {
        throw new NotFoundError("Campanha não encontrada");
      }

      if (campaign.status !== "ENCERRADA") {
        throw new ValidationError("Somente campanhas encerradas podem ser apuradas");
      }

      const winningOption = campaign.opcoes.find((opcao) => opcao.id === winningOptionId);
      if (!winningOption) {
        throw new ValidationError("Opção não pertence a esta campanha");
      }

      await tx.campanhaOpcao.updateMany({
        where: { campanhaId: campaignId },
        data: { ehResultadoFinal: false },
      });

      await tx.campanhaOpcao.update({
        where: { id: winningOptionId },
        data: { ehResultadoFinal: true },
      });

      await tx.campanha.update({
        where: { id: campaignId },
        data: { status: "APURADA" },
      });

      const apostasConfirmadas = await tx.aposta.count({
        where: {
          status: "CONFIRMADA",
          campanhaOpcao: { campanhaId: campaignId },
        },
      });

      const vencedores = await tx.aposta.count({
        where: {
          status: "CONFIRMADA",
          campanhaOpcaoId: winningOptionId,
        },
      });

      return {
        taxaOperacional: campaign.taxaOperacional,
        valorBolao: campaign.valorBolao,
        apostasConfirmadas,
        vencedores,
      };
    });
  }

  async getApuracaoStats(
    campaignId: number,
    winningOptionId: number,
  ): Promise<ApuracaoStats> {
    const apostasConfirmadas = await prisma.aposta.count({
      where: {
        status: "CONFIRMADA",
        campanhaOpcao: { campanhaId: campaignId },
      },
    });

    const vencedores = await prisma.aposta.count({
      where: {
        status: "CONFIRMADA",
        campanhaOpcaoId: winningOptionId,
      },
    });

    return { apostasConfirmadas, vencedores };
  }
}
