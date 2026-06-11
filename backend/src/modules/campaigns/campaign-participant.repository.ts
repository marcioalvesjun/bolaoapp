import { prisma } from "../../config/prisma";

export interface CampaignParticipant {
  id: number;
  nome: string;
  email: string;
  bloqueado: boolean;
}

export interface ICampaignParticipantRepository {
  listParticipants(campaignId: number): Promise<CampaignParticipant[]>;
  isBlocked(campaignId: number, userId: number): Promise<boolean>;
  blockUser(campaignId: number, userId: number): Promise<void>;
  unblockUser(campaignId: number, userId: number): Promise<void>;
}

export class PrismaCampaignParticipantRepository implements ICampaignParticipantRepository {
  async listParticipants(campaignId: number): Promise<CampaignParticipant[]> {
    const [bettors, blockedEntries] = await Promise.all([
      prisma.aposta.findMany({
        where: { campanhaOpcao: { campanhaId: campaignId } },
        distinct: ["usuarioId"],
        select: {
          usuario: {
            select: { id: true, nome: true, email: true },
          },
        },
      }),
      prisma.campanhaParticipanteBloqueado.findMany({
        where: { campanhaId: campaignId },
        select: {
          usuario: {
            select: { id: true, nome: true, email: true },
          },
        },
      }),
    ]);

    const blockedSet = new Set(blockedEntries.map((entry) => entry.usuario.id));
    const participantMap = new Map<number, CampaignParticipant>();

    for (const { usuario } of bettors) {
      participantMap.set(usuario.id, {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        bloqueado: blockedSet.has(usuario.id),
      });
    }

    for (const { usuario } of blockedEntries) {
      if (!participantMap.has(usuario.id)) {
        participantMap.set(usuario.id, {
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email,
          bloqueado: true,
        });
      }
    }

    return Array.from(participantMap.values()).sort((a, b) => a.nome.localeCompare(b.nome));
  }

  isBlocked(campaignId: number, userId: number): Promise<boolean> {
    return prisma.campanhaParticipanteBloqueado
      .findUnique({
        where: { campanhaId_usuarioId: { campanhaId: campaignId, usuarioId: userId } },
      })
      .then((entry) => entry !== null);
  }

  blockUser(campaignId: number, userId: number): Promise<void> {
    return prisma.campanhaParticipanteBloqueado
      .create({
        data: { campanhaId: campaignId, usuarioId: userId },
      })
      .then(() => undefined);
  }

  unblockUser(campaignId: number, userId: number): Promise<void> {
    return prisma.campanhaParticipanteBloqueado
      .deleteMany({
        where: { campanhaId: campaignId, usuarioId: userId },
      })
      .then(() => undefined);
  }
}
