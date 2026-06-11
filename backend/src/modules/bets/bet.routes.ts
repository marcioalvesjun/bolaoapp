import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { upload } from "../../middlewares/upload";
import { PrismaCampaignOptionRepository } from "../campaign-options/campaign-option.repository";
import { PrismaCampaignParticipantRepository } from "../campaigns/campaign-participant.repository";
import { PrismaPaymentMethodRepository } from "../payment-methods/payment-method.repository";
import { PrismaUserRepository } from "../users/user.repository";
import { BetController } from "./bet.controller";
import { PrismaBetRepository } from "./bet.repository";
import { BetService } from "./bet.service";

const betRepository = new PrismaBetRepository();
const optionRepository = new PrismaCampaignOptionRepository();
const paymentMethodRepository = new PrismaPaymentMethodRepository();
const userRepository = new PrismaUserRepository();
const participantRepository = new PrismaCampaignParticipantRepository();

const service = new BetService(
  betRepository,
  optionRepository,
  paymentMethodRepository,
  userRepository,
  participantRepository,
);
const controller = new BetController(service);

export const betsRouter = Router();

betsRouter.post("/", authMiddleware, upload.single("comprovante"), controller.create);
betsRouter.get("/me", authMiddleware, controller.listMine);
betsRouter.put("/:id/approve", authMiddleware, controller.approve);
betsRouter.put("/:id/reject", authMiddleware, controller.reject);
