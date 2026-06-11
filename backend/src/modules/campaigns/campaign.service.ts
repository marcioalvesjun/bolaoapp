import type { Campanha, CampaignStatus } from "@prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "../../shared/errors";
import { decimalToNumber } from "../../shared/decimal";
import type { ICampaignTypeRepository } from "../campaign-types/campaign-type.repository";
import type { IUserRepository } from "../users/user.repository";
import type { CreateCampaignDto, UpdateCampaignDto } from "./campaign.dto";
import type {
  CampaignParticipant,
  ICampaignParticipantRepository,
} from "./campaign-participant.repository";
import type { CampanhaWithOpcoes, ICampaignRepository } from "./campaign.repository";

export interface SerializedCampaign {
  id: number;
  nome: string;
  dtInicio: Date;
  dtFim: Date;
  taxaOperacional: number;
  valorBolao: number;
  codigoCampanha: string;
  status: CampaignStatus;
  tipoCampanhaId: number;
  criadorId: number;
}

export interface SerializedCampaignListItem extends SerializedCampaign {
  isOwner: boolean;
}

export interface SerializedCampaignDetail extends SerializedCampaign {
  isOwner: boolean;
  opcoes: Array<{
    id: number;
    campanhaId: number;
    descricao: string;
    status: string;
    ehResultadoFinal: boolean;
  }>;
}

function serializeCampaign(campaign: Campanha): SerializedCampaign {
  return {
    id: campaign.id,
    nome: campaign.nome,
    dtInicio: campaign.dtInicio,
    dtFim: campaign.dtFim,
    taxaOperacional: decimalToNumber(campaign.taxaOperacional),
    valorBolao: decimalToNumber(campaign.valorBolao),
    codigoCampanha: campaign.codigoCampanha,
    status: campaign.status,
    tipoCampanhaId: campaign.tipoCampanhaId,
    criadorId: campaign.criadorId,
  };
}

function serializeCampaignDetail(
  campaign: CampanhaWithOpcoes,
  userId?: number,
): SerializedCampaignDetail {
  return {
    ...serializeCampaign(campaign),
    isOwner: userId !== undefined && campaign.criadorId === userId,
    opcoes: campaign.opcoes.map((opcao) => ({
      id: opcao.id,
      campanhaId: opcao.campanhaId,
      descricao: opcao.descricao,
      status: opcao.status,
      ehResultadoFinal: opcao.ehResultadoFinal,
    })),
  };
}

export class CampaignService {
  constructor(
    private readonly repository: ICampaignRepository,
    private readonly campaignTypeRepository: ICampaignTypeRepository,
    private readonly participantRepository: ICampaignParticipantRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  async list(userId?: number): Promise<SerializedCampaignListItem[]> {
    const campaigns = await this.repository.findAll();
    return campaigns.map((campaign) => ({
      ...serializeCampaign(campaign),
      isOwner: userId !== undefined && campaign.criadorId === userId,
    }));
  }

  async listMine(criadorId: number): Promise<SerializedCampaign[]> {
    const campaigns = await this.repository.findByCreator(criadorId);
    return campaigns.map(serializeCampaign);
  }

  async getById(id: number, userId?: number): Promise<SerializedCampaignDetail> {
    const campaign = await this.repository.findById(id);
    if (!campaign) {
      throw new NotFoundError("Campanha não encontrada");
    }

    return serializeCampaignDetail(campaign, userId);
  }

  async create(criadorId: number, dto: CreateCampaignDto): Promise<SerializedCampaign> {
    this.assertValidDateRange(dto.dtInicio, dto.dtFim);
    this.assertCreatableStatus(dto.status);
    await this.assertTipoCampanhaExists(dto.tipoCampanhaId);

    const codigoExists = await this.repository.findByCodigo(dto.codigoCampanha);
    if (codigoExists) {
      throw new ConflictError("Código de campanha já cadastrado");
    }

    const campaign = await this.repository.create({
      nome: dto.nome,
      dtInicio: dto.dtInicio,
      dtFim: dto.dtFim,
      taxaOperacional: dto.taxaOperacional,
      valorBolao: dto.valorBolao,
      codigoCampanha: dto.codigoCampanha,
      status: dto.status,
      tipoCampanha: { connect: { id: dto.tipoCampanhaId } },
      criador: { connect: { id: criadorId } },
    });

    return serializeCampaign(campaign);
  }

  async update(id: number, dto: UpdateCampaignDto): Promise<SerializedCampaign> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError("Campanha não encontrada");
    }

    if (existing.status === "APURADA") {
      throw new ValidationError("Campanha apurada não pode ser alterada");
    }

    if (existing.status === "CANCELADA") {
      throw new ValidationError("Campanha cancelada não pode ser alterada");
    }

    const dtInicio = dto.dtInicio ?? existing.dtInicio;
    const dtFim = dto.dtFim ?? existing.dtFim;
    this.assertValidDateRange(dtInicio, dtFim);

    if (dto.codigoCampanha) {
      const codigoInUse = await this.repository.findByCodigoExcludingId(dto.codigoCampanha, id);
      if (codigoInUse) {
        throw new ConflictError("Código de campanha já cadastrado");
      }
    }

    if (dto.tipoCampanhaId !== undefined) {
      await this.assertTipoCampanhaExists(dto.tipoCampanhaId);
    }

    if (dto.status !== undefined) {
      this.assertStatusTransitionAllowed(existing.status, dto.status);
    }

    if (dto.status === "CANCELADA") {
      this.assertCancelamentoAllowed(existing.status, dto.status);
    }

    const campaign = await this.repository.update(id, {
      ...(dto.nome !== undefined ? { nome: dto.nome } : {}),
      ...(dto.dtInicio !== undefined ? { dtInicio: dto.dtInicio } : {}),
      ...(dto.dtFim !== undefined ? { dtFim: dto.dtFim } : {}),
      ...(dto.taxaOperacional !== undefined ? { taxaOperacional: dto.taxaOperacional } : {}),
      ...(dto.valorBolao !== undefined ? { valorBolao: dto.valorBolao } : {}),
      ...(dto.codigoCampanha !== undefined ? { codigoCampanha: dto.codigoCampanha } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.tipoCampanhaId !== undefined
        ? { tipoCampanha: { connect: { id: dto.tipoCampanhaId } } }
        : {}),
    });

    return serializeCampaign(campaign);
  }

  async encerrar(id: number): Promise<SerializedCampaign> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError("Campanha não encontrada");
    }

    if (existing.status !== "ABERTA") {
      throw new ValidationError("Somente campanhas abertas podem ser encerradas");
    }

    const campaign = await this.repository.updateStatus(id, "ENCERRADA");
    return serializeCampaign(campaign);
  }

  listParticipants(campaignId: number): Promise<CampaignParticipant[]> {
    return this.participantRepository.listParticipants(campaignId);
  }

  async blockParticipant(campaignId: number, userId: number): Promise<void> {
    const campaign = await this.repository.findById(campaignId);
    if (!campaign) {
      throw new NotFoundError("Campanha não encontrada");
    }

    if (userId === campaign.criadorId) {
      throw new ValidationError("O dono da campanha não pode ser bloqueado");
    }

    const targetUser = await this.userRepository.findById(userId);
    if (!targetUser) {
      throw new NotFoundError("Usuário não encontrado");
    }

    const alreadyBlocked = await this.participantRepository.isBlocked(campaignId, userId);
    if (alreadyBlocked) {
      throw new ConflictError("Participante já está bloqueado nesta campanha");
    }

    await this.participantRepository.blockUser(campaignId, userId);
  }

  async unblockParticipant(campaignId: number, userId: number): Promise<void> {
    const blocked = await this.participantRepository.isBlocked(campaignId, userId);
    if (!blocked) {
      throw new NotFoundError("Participante não está bloqueado nesta campanha");
    }

    await this.participantRepository.unblockUser(campaignId, userId);
  }

  private assertValidDateRange(dtInicio: Date, dtFim: Date): void {
    if (dtFim < dtInicio) {
      throw new ValidationError("Data fim deve ser maior ou igual à data início");
    }
  }

  private async assertTipoCampanhaExists(tipoCampanhaId: number): Promise<void> {
    const tipoCampanha = await this.campaignTypeRepository.findById(tipoCampanhaId);
    if (!tipoCampanha) {
      throw new NotFoundError("Tipo de campanha não encontrado");
    }
  }

  private assertCreatableStatus(status: CampaignStatus): void {
    if (status !== "RASCUNHO" && status !== "ABERTA") {
      throw new ValidationError(
        "Status inicial inválido. Somente RASCUNHO ou ABERTA são permitidos na criação",
      );
    }
  }

  private assertStatusTransitionAllowed(
    _currentStatus: CampaignStatus,
    nextStatus: CampaignStatus,
  ): void {
    if (nextStatus === "ENCERRADA") {
      throw new ValidationError(
        "Campanha só pode ser encerrada pelo endpoint de encerramento",
      );
    }

    if (nextStatus === "APURADA") {
      throw new ValidationError(
        "Campanha só pode ser apurada pelo endpoint de apuração",
      );
    }
  }

  private assertCancelamentoAllowed(
    currentStatus: CampaignStatus,
    nextStatus: CampaignStatus | undefined,
  ): void {
    if (nextStatus === "CANCELADA" && currentStatus === "APURADA") {
      throw new ValidationError("Campanha apurada não pode ser cancelada");
    }
  }
}
