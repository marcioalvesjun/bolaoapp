import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { campaignOwnerMiddleware } from "../../middlewares/campaign-owner";
import { optionalAuthMiddleware } from "../../middlewares/optional-auth";
import { BetController } from "../bets/bet.controller";
import { PrismaBetRepository } from "../bets/bet.repository";
import { BetService } from "../bets/bet.service";
import { PrismaCampaignOptionRepository } from "../campaign-options/campaign-option.repository";
import { CampaignOptionService } from "../campaign-options/campaign-option.service";
import { PrismaCampaignTypeRepository } from "../campaign-types/campaign-type.repository";
import { PrismaPaymentMethodRepository } from "../payment-methods/payment-method.repository";
import { PrismaUserRepository } from "../users/user.repository";
import { PrismaCampaignParticipantRepository } from "./campaign-participant.repository";
import { PrismaApuracaoRepository } from "./apuracao.repository";
import { ApuracaoService } from "./apuracao.service";
import { CampaignController } from "./campaign.controller";
import { PrismaCampaignRepository } from "./campaign.repository";
import { CampaignService } from "./campaign.service";

const campaignRepository = new PrismaCampaignRepository();
const campaignTypeRepository = new PrismaCampaignTypeRepository();
const optionRepository = new PrismaCampaignOptionRepository();
const apuracaoRepository = new PrismaApuracaoRepository();
const participantRepository = new PrismaCampaignParticipantRepository();

const userRepository = new PrismaUserRepository();

const campaignService = new CampaignService(
  campaignRepository,
  campaignTypeRepository,
  participantRepository,
  userRepository,
);
const optionService = new CampaignOptionService(optionRepository, campaignRepository);
const apuracaoService = new ApuracaoService(campaignRepository, apuracaoRepository);

const betRepository = new PrismaBetRepository();
const paymentMethodRepository = new PrismaPaymentMethodRepository();
const betService = new BetService(
  betRepository,
  optionRepository,
  paymentMethodRepository,
  userRepository,
  participantRepository,
);
const betController = new BetController(betService);

const controller = new CampaignController(campaignService, optionService, apuracaoService);

export const campaignsRouter = Router();

campaignsRouter.get("/", optionalAuthMiddleware, controller.list);
campaignsRouter.get("/mine", authMiddleware, controller.listMine);
campaignsRouter.get("/:id", optionalAuthMiddleware, controller.getById);
campaignsRouter.post("/", authMiddleware, controller.create);

campaignsRouter.put("/:id", authMiddleware, campaignOwnerMiddleware, controller.update);
campaignsRouter.put(
  "/:id/encerrar",
  authMiddleware,
  campaignOwnerMiddleware,
  controller.encerrar,
);
campaignsRouter.post(
  "/:id/options",
  authMiddleware,
  campaignOwnerMiddleware,
  controller.addOption,
);
campaignsRouter.put(
  "/:id/options/:optionId",
  authMiddleware,
  campaignOwnerMiddleware,
  controller.updateOptionStatus,
);
campaignsRouter.post(
  "/:id/apurar",
  authMiddleware,
  campaignOwnerMiddleware,
  controller.apurar,
);
campaignsRouter.get(
  "/:id/bets",
  authMiddleware,
  campaignOwnerMiddleware,
  betController.listByCampaign,
);
campaignsRouter.get(
  "/:id/participants",
  authMiddleware,
  campaignOwnerMiddleware,
  controller.listParticipants,
);
campaignsRouter.post(
  "/:id/block-user",
  authMiddleware,
  campaignOwnerMiddleware,
  controller.blockParticipant,
);
campaignsRouter.delete(
  "/:id/block-user/:userId",
  authMiddleware,
  campaignOwnerMiddleware,
  controller.unblockParticipant,
);
