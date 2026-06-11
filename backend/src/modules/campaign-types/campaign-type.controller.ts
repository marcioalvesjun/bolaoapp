import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/async-handler";
import { createCampaignTypeSchema, updateCampaignTypeSchema } from "./campaign-type.dto";
import type { CampaignTypeService } from "./campaign-type.service";

export class CampaignTypeController {
  constructor(private readonly service: CampaignTypeService) {}

  list = asyncHandler(async (_req: Request, res: Response) => {
    const types = await this.service.list();
    res.json(types);
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const dto = createCampaignTypeSchema.parse(req.body);
    const type = await this.service.create(dto);
    res.status(201).json(type);
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const dto = updateCampaignTypeSchema.parse(req.body);
    const type = await this.service.update(id, dto);
    res.json(type);
  });
}
