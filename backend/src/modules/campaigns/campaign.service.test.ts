import type { Campanha } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ICampaignTypeRepository } from "../campaign-types/campaign-type.repository";
import type { IUserRepository } from "../users/user.repository";
import type { CreateCampaignDto } from "./campaign.dto";
import type { CampanhaWithOpcoes, ICampaignRepository } from "./campaign.repository";
import { CampaignService } from "./campaign.service";

const baseCampaign: Campanha = {
  id: 1,
  nome: "Copa 2026",
  dtInicio: new Date("2026-06-01"),
  dtFim: new Date("2026-06-30"),
  taxaOperacional: new Decimal("0.1"),
  valorBolao: new Decimal("20"),
  codigoCampanha: "COPA2026",
  status: "RASCUNHO",
  tipoCampanhaId: 1,
  criadorId: 1,
};

function createRepositoryMock(): ICampaignRepository {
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

function createParticipantRepositoryMock() {
  return {
    listParticipants: vi.fn(),
    isBlocked: vi.fn(),
    blockUser: vi.fn(),
    unblockUser: vi.fn(),
  };
}

function createCampaignTypeRepositoryMock(): ICampaignTypeRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };
}

function createUserRepositoryMock(): IUserRepository {
  return {
    findById: vi.fn(),
    findAll: vi.fn(),
    findByEmail: vi.fn(),
    findByCpf: vi.fn(),
    findByEmailExcludingId: vi.fn(),
    create: vi.fn(),
    updateProfile: vi.fn(),
    updatePassword: vi.fn(),
    updateStatus: vi.fn(),
  };
}

describe("CampaignService", () => {
  let repository: ICampaignRepository;
  let campaignTypeRepository: ICampaignTypeRepository;
  let participantRepository: ReturnType<typeof createParticipantRepositoryMock>;
  let userRepository: IUserRepository;
  let service: CampaignService;

  beforeEach(() => {
    repository = createRepositoryMock();
    campaignTypeRepository = createCampaignTypeRepositoryMock();
    participantRepository = createParticipantRepositoryMock();
    userRepository = createUserRepositoryMock();
    vi.mocked(campaignTypeRepository.findById).mockResolvedValue({
      id: 1,
      descricao: "Bolão",
    });
    service = new CampaignService(
      repository,
      campaignTypeRepository,
      participantRepository,
      userRepository,
    );
  });

  describe("create", () => {
    const dto: CreateCampaignDto = {
      nome: "Copa 2026",
      dtInicio: new Date("2026-06-01"),
      dtFim: new Date("2026-06-30"),
      taxaOperacional: 0.1,
      valorBolao: 20,
      codigoCampanha: "COPA2026",
      tipoCampanhaId: 1,
      status: "RASCUNHO",
    };

    it("rejeita quando dt_fim é anterior a dt_inicio (R1)", async () => {
      await expect(
        service.create(1, {
          ...dto,
          dtInicio: new Date("2026-07-01"),
          dtFim: new Date("2026-06-01"),
        }),
      ).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Data fim deve ser maior ou igual à data início",
      });
    });

    it("rejeita código de campanha duplicado", async () => {
      vi.mocked(repository.findByCodigo).mockResolvedValue(baseCampaign);

      await expect(service.create(1, dto)).rejects.toMatchObject({
        name: "ConflictError",
        statusCode: 409,
        message: "Código de campanha já cadastrado",
      });
    });

    it("cria campanha válida com criador_id (R11)", async () => {
      vi.mocked(repository.findByCodigo).mockResolvedValue(null);
      vi.mocked(repository.create).mockResolvedValue(baseCampaign);

      const result = await service.create(1, dto);

      expect(result.codigoCampanha).toBe("COPA2026");
      expect(result.valorBolao).toBe(20);
      expect(result.criadorId).toBe(1);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          criador: { connect: { id: 1 } },
        }),
      );
    });
  });

  describe("update", () => {
    const campaignWithOptions: CampanhaWithOpcoes = {
      ...baseCampaign,
      opcoes: [],
    };

    it("rejeita atualização com intervalo de datas inválido (R1)", async () => {
      vi.mocked(repository.findById).mockResolvedValue(campaignWithOptions);

      await expect(
        service.update(1, {
          dtInicio: new Date("2026-08-01"),
          dtFim: new Date("2026-07-01"),
        }),
      ).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
      });
    });

    it("rejeita código duplicado na atualização", async () => {
      vi.mocked(repository.findById).mockResolvedValue(campaignWithOptions);
      vi.mocked(repository.findByCodigoExcludingId).mockResolvedValue({
        ...baseCampaign,
        id: 2,
      });

      await expect(
        service.update(1, { codigoCampanha: "OUTRO" }),
      ).rejects.toMatchObject({
        name: "ConflictError",
        statusCode: 409,
      });
    });

    it("rejeita edição de campanha cancelada", async () => {
      vi.mocked(repository.findById).mockResolvedValue({
        ...campaignWithOptions,
        status: "CANCELADA",
      });

      await expect(service.update(1, { nome: "Novo nome" })).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Campanha cancelada não pode ser alterada",
      });
    });

    it("rejeita reabertura de campanha cancelada", async () => {
      vi.mocked(repository.findById).mockResolvedValue({
        ...campaignWithOptions,
        status: "CANCELADA",
      });

      await expect(service.update(1, { status: "ABERTA" })).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Campanha cancelada não pode ser alterada",
      });
    });
  });

  describe("blockParticipant", () => {
    it("rejeita bloqueio de usuário inexistente", async () => {
      vi.mocked(repository.findById).mockResolvedValue({
        ...baseCampaign,
        opcoes: [],
      });
      vi.mocked(userRepository.findById).mockResolvedValue(null);

      await expect(service.blockParticipant(1, 999)).rejects.toMatchObject({
        name: "NotFoundError",
        statusCode: 404,
        message: "Usuário não encontrado",
      });
    });
  });

  describe("encerrar", () => {
    it("encerra campanha aberta", async () => {
      vi.mocked(repository.findById).mockResolvedValue({
        ...baseCampaign,
        status: "ABERTA",
        opcoes: [],
      });
      vi.mocked(repository.updateStatus).mockResolvedValue({
        ...baseCampaign,
        status: "ENCERRADA",
      });

      const result = await service.encerrar(1);

      expect(result.status).toBe("ENCERRADA");
      expect(repository.updateStatus).toHaveBeenCalledWith(1, "ENCERRADA");
    });

    it("rejeita encerrar campanha que não está aberta", async () => {
      vi.mocked(repository.findById).mockResolvedValue({
        ...baseCampaign,
        status: "RASCUNHO",
        opcoes: [],
      });

      await expect(service.encerrar(1)).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
      });
    });
  });
});
