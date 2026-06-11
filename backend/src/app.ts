import path from "node:path";
import cors from "cors";
import express, { type Application } from "express";
import { env } from "./config/env";
import { authMiddleware } from "./middlewares/auth";
import { errorHandler, notFoundHandler } from "./middlewares/error";
import { router } from "./routes";

export function createApp(): Application {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Comprovantes exigem autenticação (contrato: GET /uploads/:file)
  const uploadsPath = path.resolve(process.cwd(), env.uploadDir);
  app.use("/uploads", authMiddleware, express.static(uploadsPath));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", uptime: process.uptime() });
  });

  app.use("/api", router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
