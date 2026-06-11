import { Router } from "express";
import { authMiddleware, roleMiddleware } from "../../middlewares/auth";
import { PaymentMethodController } from "./payment-method.controller";
import { PrismaPaymentMethodRepository } from "./payment-method.repository";
import { PaymentMethodService } from "./payment-method.service";

const repository = new PrismaPaymentMethodRepository();
const service = new PaymentMethodService(repository);
const controller = new PaymentMethodController(service);

export const paymentMethodsRouter = Router();

paymentMethodsRouter.get("/", controller.list);
paymentMethodsRouter.post("/", authMiddleware, roleMiddleware("ADMIN"), controller.create);
