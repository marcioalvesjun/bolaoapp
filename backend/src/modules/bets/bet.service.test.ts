import type { Aposta, Campanha, CampanhaOpcao, MeioPagamento, Usuario } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ICampaignOptionRepository } from "../campaign-options/campaign-option.repository";
import type { IPaymentMethodRepository } from "../payment-methods/payment-method.repository";
import type { IUserRepository } from "../users/user.repository";
import type { CreateBetDto } from "./bet.dto";
import type { ApostaWithCampaignOwner, IBetRepository } from "./bet.repository";
import { BetService } from "./bet.service";

const baseUser: Usuario = {
  id: 1,
  nome: "João",
  cpf: "12345678901",
  email: "joao@example.com",
  senha: "hash",
  role: "USER",
  status: "ATIVO",
};

const baseCampaign: Campanha = {
  id: 1,
  nome: "Copa",
  dtInicio: new Date(),
  dtFim: new Date(),
  taxaOperacional: new Decimal("0.1"),
  valorBolao: new Decimal("20"),
  codigoCampanha: "COPA",
  status: "ABERTA",
  tipoCampanhaId: 1,
  criadorId: 99,
};

const baseOption: CampanhaOpcao & { campanha: Campanha } = {
  id: 10,
  campanhaId: 1,
  descricao: "Brasil",
  status: "ATIVA",
  ehResultadoFinal: false,
  campanha: baseCampaign,
};

const basePaymentMethod: MeioPagamento = {
  id: 1,
  descricao: "PIX",
  comprovanteObrigatorio: true,
};

const baseBet: Aposta = {
  id: 1,
  usuarioId: 1,
  campanhaOpcaoId: 10,
  meioPagamentoId: 1,
  dtCriacao: new Date(),
  comprovante: "file.jpg",
  status: "PENDENTE",
};

const baseBetWithOwner: ApostaWithCampaignOwner = {
  ...baseBet,
  campanhaOpcao: {
    id: 10,
    campanha: {
      id: 1,
      criadorId: 99,
      status: "ABERTA",
    },
  },
};

function createBetRepositoryMock(): IBetRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByUserId: vi.fn(),
    findByCampaignId: vi.fn(),
    updateStatus: vi.fn(),
    countConfirmedByCampaign: vi.fn(),
    countWinnersByOption: vi.fn(),
  };
}

function createOptionRepositoryMock(): ICampaignOptionRepository {
  return {
    findById: vi.fn(),
    findByCampaignAndId: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
    clearFinalResults: vi.fn(),
    markAsFinal: vi.fn(),
  };
}

function createPaymentMethodRepositoryMock(): IPaymentMethodRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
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

function createParticipantRepositoryMock() {
  return {
    listParticipants: vi.fn(),
    isBlocked: vi.fn().mockResolvedValue(false),
    blockUser: vi.fn(),
    unblockUser: vi.fn(),
  };
}

describe("BetService", () => {
  let betRepository: IBetRepository;
  let optionRepository: ICampaignOptionRepository;
  let paymentMethodRepository: IPaymentMethodRepository;
  let userRepository: IUserRepository;
  let participantRepository: ReturnType<typeof createParticipantRepositoryMock>;
  let service: BetService;

  const dto: CreateBetDto = {
    campanhaOpcaoId: 10,
    meioPagamentoId: 1,
  };

  beforeEach(() => {
    betRepository = createBetRepositoryMock();
    optionRepository = createOptionRepositoryMock();
    paymentMethodRepository = createPaymentMethodRepositoryMock();
    userRepository = createUserRepositoryMock();
    participantRepository = createParticipantRepositoryMock();
    service = new BetService(
      betRepository,
      optionRepository,
      paymentMethodRepository,
      userRepository,
      participantRepository,
    );

    vi.mocked(userRepository.findById).mockResolvedValue(baseUser);
    vi.mocked(optionRepository.findById).mockResolvedValue(baseOption);
    vi.mocked(paymentMethodRepository.findById).mockResolvedValue(basePaymentMethod);
    vi.mocked(betRepository.create).mockResolvedValue(baseBet);
    vi.mocked(betRepository.findById).mockResolvedValue(baseBetWithOwner);
    vi.mocked(betRepository.updateStatus).mockImplementation(async (_id, status) => ({
      ...baseBet,
      status,
    }));
  });

  describe("create — R2", () => {
    it("rejeita aposta em campanha não aberta", async () => {
      vi.mocked(optionRepository.findById).mockResolvedValue({
        ...baseOption,
        campanha: { ...baseCampaign, status: "ENCERRADA" },
      });

      await expect(service.create(1, dto, "file.jpg")).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Apostas só são permitidas em campanhas abertas",
      });
    });

    it("rejeita aposta em opção inativa", async () => {
      vi.mocked(optionRepository.findById).mockResolvedValue({
        ...baseOption,
        status: "INATIVA",
      });

      await expect(service.create(1, dto, "file.jpg")).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Apostas só são permitidas em opções ativas",
      });
    });

    it("rejeita aposta de usuário inativo", async () => {
      vi.mocked(userRepository.findById).mockResolvedValue({
        ...baseUser,
        status: "INATIVO",
      });

      await expect(service.create(1, dto, "file.jpg")).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Usuário inativo não pode apostar",
      });
    });
  });

  describe("create — R5", () => {
    it("rejeita aposta sem comprovante quando meio exige", async () => {
      await expect(service.create(1, dto, undefined)).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Comprovante é obrigatório para este meio de pagamento",
      });
    });

    it("permite aposta sem comprovante quando meio não exige", async () => {
      vi.mocked(paymentMethodRepository.findById).mockResolvedValue({
        ...basePaymentMethod,
        comprovanteObrigatorio: false,
      });

      const result = await service.create(1, dto, undefined);

      expect(result.id).toBe(1);
      expect(betRepository.create).toHaveBeenCalled();
    });
  });

  describe("create — R13 e R15", () => {
    it("rejeita aposta de usuário bloqueado na campanha (R13)", async () => {
      vi.mocked(participantRepository.isBlocked).mockResolvedValue(true);

      await expect(service.create(1, dto, "file.jpg")).rejects.toMatchObject({
        name: "ForbiddenError",
        statusCode: 403,
        message: "Você está bloqueado nesta campanha e não pode apostar",
      });
    });

    it("permite aposta do dono da campanha na própria campanha", async () => {
      vi.mocked(optionRepository.findById).mockResolvedValue({
        ...baseOption,
        campanha: { ...baseCampaign, criadorId: 1 },
      });

      const result = await service.create(1, dto, "file.jpg");

      expect(result.id).toBe(1);
      expect(betRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ status: "PENDENTE" }),
      );
    });

    it("cria aposta com status PENDENTE (R15)", async () => {
      await service.create(1, dto, "file.jpg");

      expect(betRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ status: "PENDENTE" }),
      );
    });
  });

  describe("approve / reject — R15", () => {
    it("aprova aposta pendente pelo dono da campanha", async () => {
      const result = await service.approve(1, 99);

      expect(result.status).toBe("CONFIRMADA");
      expect(betRepository.updateStatus).toHaveBeenCalledWith(1, "CONFIRMADA");
    });

    it("rejeita aposta pendente pelo dono da campanha", async () => {
      const result = await service.reject(1, 99);

      expect(result.status).toBe("CANCELADA");
      expect(betRepository.updateStatus).toHaveBeenCalledWith(1, "CANCELADA");
    });

    it("rejeita approve por não-dono (R12)", async () => {
      await expect(service.approve(1, 1)).rejects.toMatchObject({
        name: "ForbiddenError",
        statusCode: 403,
        message: "Somente o dono da campanha pode aprovar ou rejeitar apostas",
      });
    });

    it("rejeita re-aprovação de aposta já confirmada", async () => {
      vi.mocked(betRepository.findById).mockResolvedValue({
        ...baseBetWithOwner,
        status: "CONFIRMADA",
      });

      await expect(service.approve(1, 99)).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Somente apostas pendentes podem ser aprovadas ou rejeitadas",
      });
    });

    it("rejeita rejeição de aposta já cancelada", async () => {
      vi.mocked(betRepository.findById).mockResolvedValue({
        ...baseBetWithOwner,
        status: "CANCELADA",
      });

      await expect(service.reject(1, 99)).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Somente apostas pendentes podem ser aprovadas ou rejeitadas",
      });
    });

    it("rejeita approve após apuração da campanha", async () => {
      vi.mocked(betRepository.findById).mockResolvedValue({
        ...baseBetWithOwner,
        campanhaOpcao: {
          ...baseBetWithOwner.campanhaOpcao,
          campanha: {
            ...baseBetWithOwner.campanhaOpcao.campanha,
            status: "APURADA",
          },
        },
      });

      await expect(service.approve(1, 99)).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Não é possível aprovar ou rejeitar apostas em campanha apurada",
      });
    });

    it("rejeita reject após apuração da campanha", async () => {
      vi.mocked(betRepository.findById).mockResolvedValue({
        ...baseBetWithOwner,
        campanhaOpcao: {
          ...baseBetWithOwner.campanhaOpcao,
          campanha: {
            ...baseBetWithOwner.campanhaOpcao.campanha,
            status: "APURADA",
          },
        },
      });

      await expect(service.reject(1, 99)).rejects.toMatchObject({
        name: "ValidationError",
        statusCode: 422,
        message: "Não é possível aprovar ou rejeitar apostas em campanha apurada",
      });
    });
  });
});
