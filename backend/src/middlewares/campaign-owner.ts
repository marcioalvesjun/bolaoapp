import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";
import { asyncHandler } from "../shared/async-handler";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "../shared/errors";

export const campaignOwnerMiddleware = asyncHandler(async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }

  const campaignId = Number(req.params.id);
  if (!campaignId) {
    next(new NotFoundError("Campanha não encontrada"));
    return;
  }

  const campaign = await prisma.campanha.findUnique({
    where: { id: campaignId },
    select: { id: true, criadorId: true },
  });

  if (!campaign) {
    next(new NotFoundError("Campanha não encontrada"));
    return;
  }

  if (campaign.criadorId !== req.user.id) {
    next(new ForbiddenError("Somente o dono da campanha pode realizar esta ação"));
    return;
  }

  next();
});
