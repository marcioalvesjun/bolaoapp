import { Router } from "express";
import { authMiddleware, roleMiddleware } from "../../middlewares/auth";
import { PrismaUserRepository } from "./user.repository";
import { UserController } from "./user.controller";
import { UserService } from "./user.service";

const repository = new PrismaUserRepository();
const service = new UserService(repository);
const controller = new UserController(service);

export const usersRouter = Router();

usersRouter.use(authMiddleware);

usersRouter.get("/", roleMiddleware("ADMIN"), controller.list);
usersRouter.put("/:id/status", roleMiddleware("ADMIN"), controller.updateStatus);
usersRouter.put("/me", controller.updateProfile);
usersRouter.put("/me/password", controller.changePassword);
