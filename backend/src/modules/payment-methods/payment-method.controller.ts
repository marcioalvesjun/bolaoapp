import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/async-handler";
import { createPaymentMethodSchema } from "./payment-method.dto";
import type { PaymentMethodService } from "./payment-method.service";

export class PaymentMethodController {
  constructor(private readonly service: PaymentMethodService) {}

  list = asyncHandler(async (_req: Request, res: Response) => {
    const methods = await this.service.list();
    res.json(methods);
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const dto = createPaymentMethodSchema.parse(req.body);
    const method = await this.service.create(dto);
    res.status(201).json(method);
  });
}
