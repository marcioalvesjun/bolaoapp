import type { CampanhaOpcao } from "@prisma/client";
import { NotFoundError, ValidationError } from "../../shared/errors";
import type { ICampaignRepository } from "../campaigns/campaign.repository";
import type { CreateCampaignOptionDto, UpdateCampaignOptionStatusDto } from "./campaign-option.dto";
import type { ICampaignOptionRepository } from "./campaign-option.repository";

export class CampaignOptionService {
  constructor(
    private readonly optionRepository: ICampaignOptionRepository,
    private readonly campaignRepository: ICampaignRepository,
  ) {}

  async addOption(campaignId: number, dto: CreateCampaignOptionDto): Promise<CampanhaOpcao> {
    const campaign = await this.campaignRepository.findById(campaignId);
    if (!campaign) {
      throw new NotFoundError("Campanha não encontrada");
    }

    if (campaign.status === "APURADA") {
      throw new ValidationError("Não é possível adicionar opções a uma campanha apurada");
    }

    return this.optionRepository.create({
      descricao: dto.descricao,
      status: dto.status,
      campanha: { connect: { id: campaignId } },
    });
  }

  async updateStatus(
    campaignId: number,
    optionId: number,
    dto: UpdateCampaignOptionStatusDto,
  ): Promise<CampanhaOpcao> {
    const option = await this.optionRepository.findByCampaignAndId(campaignId, optionId);
    if (!option) {
      throw new NotFoundError("Opção não encontrada nesta campanha");
    }

    return this.optionRepository.updateStatus(optionId, dto.status);
  }
}
