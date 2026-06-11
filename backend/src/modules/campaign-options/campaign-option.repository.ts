import type { Campanha, CampanhaOpcao, OptionStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { rethrowUniqueAsConflict } from "../../shared/prisma-errors";

export interface ICampaignOptionRepository {
  findById(id: number): Promise<(CampanhaOpcao & { campanha: Campanha }) | null>;
  findByCampaignAndId(campaignId: number, optionId: number): Promise<CampanhaOpcao | null>;
  create(data: Prisma.CampanhaOpcaoCreateInput): Promise<CampanhaOpcao>;
  updateStatus(id: number, status: OptionStatus): Promise<CampanhaOpcao>;
  clearFinalResults(campaignId: number): Promise<void>;
  markAsFinal(optionId: number): Promise<CampanhaOpcao>;
}

export class PrismaCampaignOptionRepository implements ICampaignOptionRepository {
  findById(id: number): Promise<(CampanhaOpcao & { campanha: Campanha }) | null> {
    return prisma.campanhaOpcao.findUnique({
      where: { id },
      include: { campanha: true },
    });
  }

  findByCampaignAndId(campaignId: number, optionId: number): Promise<CampanhaOpcao | null> {
    return prisma.campanhaOpcao.findFirst({
      where: { id: optionId, campanhaId: campaignId },
    });
  }

  async create(data: Prisma.CampanhaOpcaoCreateInput): Promise<CampanhaOpcao> {
    try {
      return await prisma.campanhaOpcao.create({ data });
    } catch (error) {
      rethrowUniqueAsConflict(error, {
        campanhaId_descricao: "Já existe uma opção com esta descrição nesta campanha",
      });
    }
  }

  updateStatus(id: number, status: OptionStatus): Promise<CampanhaOpcao> {
    return prisma.campanhaOpcao.update({
      where: { id },
      data: { status },
    });
  }

  clearFinalResults(campaignId: number): Promise<void> {
    return prisma.campanhaOpcao
      .updateMany({
        where: { campanhaId: campaignId },
        data: { ehResultadoFinal: false },
      })
      .then(() => undefined);
  }

  markAsFinal(optionId: number): Promise<CampanhaOpcao> {
    return prisma.campanhaOpcao.update({
      where: { id: optionId },
      data: { ehResultadoFinal: true },
    });
  }
}
