import type { Prisma, TipoCampanha } from "@prisma/client";
import { prisma } from "../../config/prisma";

export interface ICampaignTypeRepository {
  findAll(): Promise<TipoCampanha[]>;
  findById(id: number): Promise<TipoCampanha | null>;
  create(data: Prisma.TipoCampanhaCreateInput): Promise<TipoCampanha>;
  update(id: number, data: Prisma.TipoCampanhaUpdateInput): Promise<TipoCampanha>;
}

export class PrismaCampaignTypeRepository implements ICampaignTypeRepository {
  findAll(): Promise<TipoCampanha[]> {
    return prisma.tipoCampanha.findMany({ orderBy: { descricao: "asc" } });
  }

  findById(id: number): Promise<TipoCampanha | null> {
    return prisma.tipoCampanha.findUnique({ where: { id } });
  }

  create(data: Prisma.TipoCampanhaCreateInput): Promise<TipoCampanha> {
    return prisma.tipoCampanha.create({ data });
  }

  update(id: number, data: Prisma.TipoCampanhaUpdateInput): Promise<TipoCampanha> {
    return prisma.tipoCampanha.update({ where: { id }, data });
  }
}
