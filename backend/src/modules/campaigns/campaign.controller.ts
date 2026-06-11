import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/async-handler";
import {
  apurarCampaignSchema,
  blockParticipantSchema,
  createCampaignSchema,
  updateCampaignSchema,
} from "./campaign.dto";
import type { CampaignService } from "./campaign.service";
import type { ApuracaoService } from "./apuracao.service";
import {
  createCampaignOptionSchema,
  updateCampaignOptionStatusSchema,
} from "../campaign-options/campaign-option.dto";
import type { CampaignOptionService } from "../campaign-options/campaign-option.service";

export class CampaignController {
  constructor(
    private readonly campaignService: CampaignService,
    private readonly optionService: CampaignOptionService,
    private readonly apuracaoService: ApuracaoService,
  ) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    const campaigns = await this.campaignService.list(req.user?.id);
    res.json(campaigns);
  });

  listMine = asyncHandler(async (req: Request, res: Response) => {
    const campaigns = await this.campaignService.listMine(req.user!.id);
    res.json(campaigns);
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const userId = req.user?.id;
    const campaign = await this.campaignService.getById(id, userId);

    if (campaign.status === "APURADA") {
      const apuracaoResumo = await this.apuracaoService.getResumo(id);
      res.json({ ...campaign, apuracaoResumo });
      return;
    }

    res.json(campaign);
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const dto = createCampaignSchema.parse(req.body);
    const campaign = await this.campaignService.create(req.user!.id, dto);
    res.status(201).json(campaign);
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const dto = updateCampaignSchema.parse(req.body);
    const campaign = await this.campaignService.update(id, dto);
    res.json(campaign);
  });

  encerrar = asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const campaign = await this.campaignService.encerrar(id);
    res.json(campaign);
  });

  addOption = asyncHandler(async (req: Request, res: Response) => {
    const campaignId = Number(req.params.id);
    const dto = createCampaignOptionSchema.parse(req.body);
    const option = await this.optionService.addOption(campaignId, dto);
    res.status(201).json(option);
  });

  updateOptionStatus = asyncHandler(async (req: Request, res: Response) => {
    const campaignId = Number(req.params.id);
    const optionId = Number(req.params.optionId);
    const dto = updateCampaignOptionStatusSchema.parse(req.body);
    const option = await this.optionService.updateStatus(campaignId, optionId, dto);
    res.json(option);
  });

  apurar = asyncHandler(async (req: Request, res: Response) => {
    const campaignId = Number(req.params.id);
    const dto = apurarCampaignSchema.parse(req.body);
    const resumo = await this.apuracaoService.apurar(campaignId, dto);
    res.json(resumo);
  });

  listParticipants = asyncHandler(async (req: Request, res: Response) => {
    const campaignId = Number(req.params.id);
    const participants = await this.campaignService.listParticipants(campaignId);
    res.json(participants);
  });

  blockParticipant = asyncHandler(async (req: Request, res: Response) => {
    const campaignId = Number(req.params.id);
    const dto = blockParticipantSchema.parse(req.body);
    await this.campaignService.blockParticipant(campaignId, dto.usuarioId);
    res.status(204).send();
  });

  unblockParticipant = asyncHandler(async (req: Request, res: Response) => {
    const campaignId = Number(req.params.id);
    const userId = Number(req.params.userId);
    await this.campaignService.unblockParticipant(campaignId, userId);
    res.status(204).send();
  });
}
