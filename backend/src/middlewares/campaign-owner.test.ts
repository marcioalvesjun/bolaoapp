import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../config/prisma", () => ({
  prisma: {
    campanha: {
      findUnique: vi.fn(),
    },
  },
}));

import { createApp } from "../app";
import { env } from "../config/env";
import { prisma } from "../config/prisma";

const app = createApp();

describe("campaignOwnerMiddleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("repassa falha do Prisma ao errorHandler na rota PUT /api/campaigns/:id", async () => {
    vi.mocked(prisma.campanha.findUnique).mockRejectedValue(
      new Error("Database connection failed"),
    );

    const token = jwt.sign({ id: 1, role: "USER" }, env.jwtSecret);

    const res = await request(app)
      .put("/api/campaigns/1")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Campanha" });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: "Erro interno do servidor" });
  });
});
