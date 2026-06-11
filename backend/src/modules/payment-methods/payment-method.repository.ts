import type { MeioPagamento, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

export interface IPaymentMethodRepository {
  findAll(): Promise<MeioPagamento[]>;
  findById(id: number): Promise<MeioPagamento | null>;
  create(data: Prisma.MeioPagamentoCreateInput): Promise<MeioPagamento>;
}

export class PrismaPaymentMethodRepository implements IPaymentMethodRepository {
  findAll(): Promise<MeioPagamento[]> {
    return prisma.meioPagamento.findMany({ orderBy: { descricao: "asc" } });
  }

  findById(id: number): Promise<MeioPagamento | null> {
    return prisma.meioPagamento.findUnique({ where: { id } });
  }

  create(data: Prisma.MeioPagamentoCreateInput): Promise<MeioPagamento> {
    return prisma.meioPagamento.create({ data });
  }
}
