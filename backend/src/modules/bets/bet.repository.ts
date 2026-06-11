import type { Aposta, BetStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

export type ApostaWithRelations = Aposta & {
  campanhaOpcao: {
    id: number;
    descricao: string;
    campanha: {
      id: number;
      nome: string;
      codigoCampanha: string;
      status: string;
    };
  };
  meioPagamento: {
    id: number;
    descricao: string;
  };
};

export type ApostaWithCampaignOwner = Aposta & {
  campanhaOpcao: {
    id: number;
    campanha: {
      id: number;
      criadorId: number;
      status: string;
    };
  };
};

export type ApostaForCampaignList = Aposta & {
  usuario: {
    id: number;
    nome: string;
    email: string;
  };
  campanhaOpcao: {
    id: number;
    descricao: string;
  };
  meioPagamento: {
    id: number;
    descricao: string;
  };
};

export interface IBetRepository {
  create(data: Prisma.ApostaCreateInput): Promise<Aposta>;
  findById(id: number): Promise<ApostaWithCampaignOwner | null>;
  findByUserId(userId: number): Promise<ApostaWithRelations[]>;
  findByCampaignId(campaignId: number): Promise<ApostaForCampaignList[]>;
  updateStatus(id: number, status: BetStatus): Promise<Aposta>;
  countConfirmedByCampaign(campaignId: number): Promise<number>;
  countWinnersByOption(optionId: number): Promise<number>;
}

export class PrismaBetRepository implements IBetRepository {
  create(data: Prisma.ApostaCreateInput): Promise<Aposta> {
    return prisma.aposta.create({ data });
  }

  findById(id: number): Promise<ApostaWithCampaignOwner | null> {
    return prisma.aposta.findUnique({
      where: { id },
      include: {
        campanhaOpcao: {
          include: {
            campanha: {
              select: {
                id: true,
                criadorId: true,
                status: true,
              },
            },
          },
        },
      },
    });
  }

  findByCampaignId(campaignId: number): Promise<ApostaForCampaignList[]> {
    return prisma.aposta.findMany({
      where: {
        campanhaOpcao: { campanhaId: campaignId },
      },
      include: {
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
          },
        },
        campanhaOpcao: {
          select: {
            id: true,
            descricao: true,
          },
        },
        meioPagamento: {
          select: {
            id: true,
            descricao: true,
          },
        },
      },
      orderBy: { dtCriacao: "desc" },
    });
  }

  updateStatus(id: number, status: BetStatus): Promise<Aposta> {
    return prisma.aposta.update({
      where: { id },
      data: { status },
    });
  }

  findByUserId(userId: number): Promise<ApostaWithRelations[]> {
    return prisma.aposta.findMany({
      where: { usuarioId: userId },
      include: {
        campanhaOpcao: {
          include: {
            campanha: {
              select: {
                id: true,
                nome: true,
                codigoCampanha: true,
                status: true,
              },
            },
          },
        },
        meioPagamento: {
          select: {
            id: true,
            descricao: true,
          },
        },
      },
      orderBy: { dtCriacao: "desc" },
    });
  }

  countConfirmedByCampaign(campaignId: number): Promise<number> {
    return prisma.aposta.count({
      where: {
        status: "CONFIRMADA" satisfies BetStatus,
        campanhaOpcao: { campanhaId: campaignId },
      },
    });
  }

  countWinnersByOption(optionId: number): Promise<number> {
    return prisma.aposta.count({
      where: {
        status: "CONFIRMADA" satisfies BetStatus,
        campanhaOpcaoId: optionId,
      },
    });
  }
}
