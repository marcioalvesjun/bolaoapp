import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { env } from "../../config/env";

const app = createApp();

describe("auth integration", () => {
  it("GET /api/auth/me sem token retorna 401", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message");
  });

  it("GET /api/admin/ping com role USER retorna 403", async () => {
    const token = jwt.sign({ id: 1, role: "USER" }, env.jwtSecret);

    const res = await request(app)
      .get("/api/admin/ping")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toHaveProperty("message");
  });

  it("GET /api/admin/ping com role ADMIN retorna 200", async () => {
    const token = jwt.sign({ id: 1, role: "ADMIN" }, env.jwtSecret);

    const res = await request(app)
      .get("/api/admin/ping")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
