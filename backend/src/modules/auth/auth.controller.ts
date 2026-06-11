import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/async-handler";
import { loginSchema, registerSchema } from "./auth.dto";
import type { AuthService } from "./auth.service";

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = asyncHandler(async (req: Request, res: Response) => {
    const dto = registerSchema.parse(req.body);
    const result = await this.service.register(dto);
    res.status(201).json(result);
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const dto = loginSchema.parse(req.body);
    const result = await this.service.login(dto);
    res.json(result);
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.service.me(req.user!.id);
    res.json(user);
  });
}
