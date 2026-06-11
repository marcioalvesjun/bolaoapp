import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../config/prisma", () => ({
  prisma: {
    aposta: {
      findMany: vi.fn(),
    },
    campanhaParticipanteBloqueado: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

import { prisma } from "../../config/prisma";
import { PrismaCampaignParticipantRepository } from "./campaign-participant.repository";

describe("PrismaCampaignParticipantRepository", () => {
  let repository: PrismaCampaignParticipantRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new PrismaCampaignParticipantRepository();
  });

  describe("listParticipants", () => {
    it("inclui usuário bloqueado sem apostas", async () => {
      vi.mocked(prisma.aposta.findMany).mockResolvedValue([]);
      vi.mocked(prisma.campanhaParticipanteBloqueado.findMany).mockResolvedValue([
        {
          usuario: {
            id: 42,
            nome: "Maria",
            email: "maria@example.com",
          },
        },
      ] as never);

      const participants = await repository.listParticipants(1);

      expect(participants).toEqual([
        {
          id: 42,
          nome: "Maria",
          email: "maria@example.com",
          bloqueado: true,
        },
      ]);
    });

    it("retorna união de apostadores e bloqueados sem duplicar", async () => {
      vi.mocked(prisma.aposta.findMany).mockResolvedValue([
        {
          usuario: {
            id: 10,
            nome: "Ana",
            email: "ana@example.com",
          },
        },
      ] as never);
      vi.mocked(prisma.campanhaParticipanteBloqueado.findMany).mockResolvedValue([
        {
          usuario: {
            id: 10,
            nome: "Ana",
            email: "ana@example.com",
          },
        },
        {
          usuario: {
            id: 42,
            nome: "Maria",
            email: "maria@example.com",
          },
        },
      ] as never);

      const participants = await repository.listParticipants(1);

      expect(participants).toEqual([
        {
          id: 10,
          nome: "Ana",
          email: "ana@example.com",
          bloqueado: true,
        },
        {
          id: 42,
          nome: "Maria",
          email: "maria@example.com",
          bloqueado: true,
        },
      ]);
    });
  });
});
