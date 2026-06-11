import { Router } from "express";
import { authMiddleware, roleMiddleware } from "../../middlewares/auth";
import { CampaignTypeController } from "./campaign-type.controller";
import { PrismaCampaignTypeRepository } from "./campaign-type.repository";
import { CampaignTypeService } from "./campaign-type.service";

const repository = new PrismaCampaignTypeRepository();
const service = new CampaignTypeService(repository);
const controller = new CampaignTypeController(service);

export const campaignTypesRouter = Router();

campaignTypesRouter.get("/", controller.list);
campaignTypesRouter.post("/", authMiddleware, roleMiddleware("ADMIN"), controller.create);
campaignTypesRouter.put("/:id", authMiddleware, roleMiddleware("ADMIN"), controller.update);
