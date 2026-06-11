import type { Campanha, CampanhaOpcao, CampaignStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { rethrowUniqueAsConflict } from "../../shared/prisma-errors";

export type CampanhaWithOpcoes = Campanha & { opcoes: CampanhaOpcao[] };

export interface ICampaignRepository {
  findAll(): Promise<Campanha[]>;
  findByCreator(criadorId: number): Promise<Campanha[]>;
  findById(id: number): Promise<CampanhaWithOpcoes | null>;
  findByCodigo(codigoCampanha: string): Promise<Campanha | null>;
  findByCodigoExcludingId(codigoCampanha: string, excludeId: number): Promise<Campanha | null>;
  create(data: Prisma.CampanhaCreateInput): Promise<Campanha>;
  update(id: number, data: Prisma.CampanhaUpdateInput): Promise<Campanha>;
  updateStatus(id: number, status: CampaignStatus): Promise<Campanha>;
}

export class PrismaCampaignRepository implements ICampaignRepository {
  findAll(): Promise<Campanha[]> {
    return prisma.campanha.findMany({ orderBy: { dtInicio: "desc" } });
  }

  findByCreator(criadorId: number): Promise<Campanha[]> {
    return prisma.campanha.findMany({
      where: { criadorId },
      orderBy: { dtInicio: "desc" },
    });
  }

  findById(id: number): Promise<CampanhaWithOpcoes | null> {
    return prisma.campanha.findUnique({
      where: { id },
      include: { opcoes: { orderBy: { id: "asc" } } },
    });
  }

  findByCodigo(codigoCampanha: string): Promise<Campanha | null> {
    return prisma.campanha.findUnique({ where: { codigoCampanha } });
  }

  findByCodigoExcludingId(codigoCampanha: string, excludeId: number): Promise<Campanha | null> {
    return prisma.campanha.findFirst({
      where: { codigoCampanha, NOT: { id: excludeId } },
    });
  }

  async create(data: Prisma.CampanhaCreateInput): Promise<Campanha> {
    try {
      return await prisma.campanha.create({ data });
    } catch (error) {
      rethrowUniqueAsConflict(error, {
        codigoCampanha: "Código de campanha já cadastrado",
      });
    }
  }

  async update(id: number, data: Prisma.CampanhaUpdateInput): Promise<Campanha> {
    try {
      return await prisma.campanha.update({ where: { id }, data });
    } catch (error) {
      rethrowUniqueAsConflict(error, {
        codigoCampanha: "Código de campanha já cadastrado",
      });
    }
  }

  updateStatus(id: number, status: CampaignStatus): Promise<Campanha> {
    return prisma.campanha.update({
      where: { id },
      data: { status },
    });
  }
}
