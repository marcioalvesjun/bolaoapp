import type { Aposta } from "@prisma/client";
import { ForbiddenError, NotFoundError, ValidationError } from "../../shared/errors";
import type { ICampaignOptionRepository } from "../campaign-options/campaign-option.repository";
import type { ICampaignParticipantRepository } from "../campaigns/campaign-participant.repository";
import type { IPaymentMethodRepository } from "../payment-methods/payment-method.repository";
import type { IUserRepository } from "../users/user.repository";
import type { CreateBetDto } from "./bet.dto";
import type {
  ApostaForCampaignList,
  ApostaWithRelations,
  IBetRepository,
} from "./bet.repository";

export class BetService {
  constructor(
    private readonly betRepository: IBetRepository,
    private readonly optionRepository: ICampaignOptionRepository,
    private readonly paymentMethodRepository: IPaymentMethodRepository,
    private readonly userRepository: IUserRepository,
    private readonly participantRepository: ICampaignParticipantRepository,
  ) {}

  async create(
    userId: number,
    dto: CreateBetDto,
    comprovanteFilename: string | undefined,
  ): Promise<Aposta> {
    const [user, option, paymentMethod] = await Promise.all([
      this.userRepository.findById(userId),
      this.optionRepository.findById(dto.campanhaOpcaoId),
      this.paymentMethodRepository.findById(dto.meioPagamentoId),
    ]);

    if (!user) {
      throw new NotFoundError("Usuário não encontrado");
    }

    if (!option) {
      throw new NotFoundError("Opção não encontrada");
    }

    if (!paymentMethod) {
      throw new NotFoundError("Meio de pagamento não encontrado");
    }

    this.assertBetAllowed(user.status, option.campanha.status, option.status);
    await this.assertNotBlocked(option.campanha.id, userId);
    this.assertComprovanteRequired(
      paymentMethod.comprovanteObrigatorio,
      comprovanteFilename,
    );

    return this.betRepository.create({
      usuario: { connect: { id: userId } },
      campanhaOpcao: { connect: { id: dto.campanhaOpcaoId } },
      meioPagamento: { connect: { id: dto.meioPagamentoId } },
      comprovante: comprovanteFilename,
      status: "PENDENTE",
    });
  }

  listMine(userId: number): Promise<ApostaWithRelations[]> {
    return this.betRepository.findByUserId(userId);
  }

  listByCampaign(campaignId: number): Promise<ApostaForCampaignList[]> {
    return this.betRepository.findByCampaignId(campaignId);
  }

  async approve(betId: number, ownerUserId: number): Promise<Aposta> {
    const bet = await this.findBetForOwnerAction(betId, ownerUserId);
    this.assertPendingStatus(bet.status);
    this.assertCampaignAllowsBetModeration(bet.campanhaOpcao.campanha.status);
    return this.betRepository.updateStatus(betId, "CONFIRMADA");
  }

  async reject(betId: number, ownerUserId: number): Promise<Aposta> {
    const bet = await this.findBetForOwnerAction(betId, ownerUserId);
    this.assertPendingStatus(bet.status);
    this.assertCampaignAllowsBetModeration(bet.campanhaOpcao.campanha.status);
    return this.betRepository.updateStatus(betId, "CANCELADA");
  }

  private async findBetForOwnerAction(betId: number, ownerUserId: number) {
    const bet = await this.betRepository.findById(betId);
    if (!bet) {
      throw new NotFoundError("Aposta não encontrada");
    }

    if (bet.campanhaOpcao.campanha.criadorId !== ownerUserId) {
      throw new ForbiddenError("Somente o dono da campanha pode aprovar ou rejeitar apostas");
    }

    return bet;
  }

  private assertPendingStatus(status: string): void {
    if (status !== "PENDENTE") {
      throw new ValidationError("Somente apostas pendentes podem ser aprovadas ou rejeitadas");
    }
  }

  private assertCampaignAllowsBetModeration(campaignStatus: string): void {
    if (campaignStatus === "APURADA") {
      throw new ValidationError(
        "Não é possível aprovar ou rejeitar apostas em campanha apurada",
      );
    }
  }

  private assertBetAllowed(
    userStatus: string,
    campaignStatus: string,
    optionStatus: string,
  ): void {
    if (userStatus !== "ATIVO") {
      throw new ValidationError("Usuário inativo não pode apostar");
    }

    if (campaignStatus !== "ABERTA") {
      throw new ValidationError("Apostas só são permitidas em campanhas abertas");
    }

    if (optionStatus !== "ATIVA") {
      throw new ValidationError("Apostas só são permitidas em opções ativas");
    }
  }

  private async assertNotBlocked(campaignId: number, userId: number): Promise<void> {
    const blocked = await this.participantRepository.isBlocked(campaignId, userId);
    if (blocked) {
      throw new ForbiddenError("Você está bloqueado nesta campanha e não pode apostar");
    }
  }

  private assertComprovanteRequired(
    comprovanteObrigatorio: boolean,
    comprovanteFilename: string | undefined,
  ): void {
    if (comprovanteObrigatorio && !comprovanteFilename) {
      throw new ValidationError("Comprovante é obrigatório para este meio de pagamento");
    }
  }
}
