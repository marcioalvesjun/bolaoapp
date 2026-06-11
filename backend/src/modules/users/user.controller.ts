import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/async-handler";
import { changePasswordSchema, updateProfileSchema, updateUserStatusSchema } from "./user.dto";
import type { UserService } from "./user.service";

export class UserController {
  constructor(private readonly service: UserService) {}

  list = asyncHandler(async (_req: Request, res: Response) => {
    const users = await this.service.listAll();
    res.json(users);
  });

  updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const userId = Number(req.params.id);
    const dto = updateUserStatusSchema.parse(req.body);
    const user = await this.service.updateStatus(userId, dto);
    res.json(user);
  });

  updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const dto = updateProfileSchema.parse(req.body);
    const user = await this.service.updateProfile(req.user!.id, dto);
    res.json(user);
  });

  changePassword = asyncHandler(async (req: Request, res: Response) => {
    const dto = changePasswordSchema.parse(req.body);
    await this.service.changePassword(req.user!.id, dto);
    res.status(204).send();
  });
}
