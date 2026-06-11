import type { TipoCampanha } from "@prisma/client";
import { NotFoundError } from "../../shared/errors";
import type { CreateCampaignTypeDto, UpdateCampaignTypeDto } from "./campaign-type.dto";
import type { ICampaignTypeRepository } from "./campaign-type.repository";

export class CampaignTypeService {
  constructor(private readonly repository: ICampaignTypeRepository) {}

  list(): Promise<TipoCampanha[]> {
    return this.repository.findAll();
  }

  create(dto: CreateCampaignTypeDto): Promise<TipoCampanha> {
    return this.repository.create({ descricao: dto.descricao });
  }

  async update(id: number, dto: UpdateCampaignTypeDto): Promise<TipoCampanha> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError("Tipo de campanha não encontrado");
    }

    return this.repository.update(id, { descricao: dto.descricao });
  }
}
