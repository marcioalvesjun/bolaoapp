import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/async-handler";
import { deleteUploadedFile } from "../../middlewares/upload";
import { createBetSchema } from "./bet.dto";
import type { BetService } from "./bet.service";

export class BetController {
  constructor(private readonly service: BetService) {}

  create = asyncHandler(async (req: Request, res: Response) => {
    try {
      const dto = createBetSchema.parse(req.body);
      const comprovanteFilename = req.file?.filename;
      const bet = await this.service.create(req.user!.id, dto, comprovanteFilename);
      res.status(201).json(bet);
    } catch (error) {
      deleteUploadedFile(req.file);
      throw error;
    }
  });

  listMine = asyncHandler(async (req: Request, res: Response) => {
    const bets = await this.service.listMine(req.user!.id);
    res.json(bets);
  });

  listByCampaign = asyncHandler(async (req: Request, res: Response) => {
    const campaignId = Number(req.params.id);
    const bets = await this.service.listByCampaign(campaignId);
    res.json(bets);
  });

  approve = asyncHandler(async (req: Request, res: Response) => {
    const betId = Number(req.params.id);
    const bet = await this.service.approve(betId, req.user!.id);
    res.json(bet);
  });

  reject = asyncHandler(async (req: Request, res: Response) => {
    const betId = Number(req.params.id);
    const bet = await this.service.reject(betId, req.user!.id);
    res.json(bet);
  });
}
