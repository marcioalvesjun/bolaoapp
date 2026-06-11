import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

const app = createApp();

describe("app", () => {
  it("GET /health responde 200 com status ok", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok" });
  });

  it("GET /api responde com metadados da API", async () => {
    const res = await request(app).get("/api");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: "Bolão App API" });
  });

  it("rotas desconhecidas retornam 404 em JSON", async () => {
    const res = await request(app).get("/rota-inexistente");

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("message");
  });
});
