import { Router } from "express";
import { authMiddleware, roleMiddleware } from "./middlewares/auth";
import { authRouter } from "./modules/auth/auth.routes";
import { betsRouter } from "./modules/bets/bet.routes";
import { campaignTypesRouter } from "./modules/campaign-types/campaign-type.routes";
import { campaignsRouter } from "./modules/campaigns/campaign.routes";
import { paymentMethodsRouter } from "./modules/payment-methods/payment-method.routes";
import { usersRouter } from "./modules/users/user.routes";

export const router = Router();

router.get("/", (_req, res) => {
  res.json({ name: "Bolão App API", version: "0.1.0" });
});

router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/campaign-types", campaignTypesRouter);
router.use("/campaigns", campaignsRouter);
router.use("/payment-methods", paymentMethodsRouter);
router.use("/bets", betsRouter);

// Rota de verificação de papéis (usada nos testes de integração)
router.get("/admin/ping", authMiddleware, roleMiddleware("ADMIN"), (_req, res) => {
  res.json({ ok: true });
});
