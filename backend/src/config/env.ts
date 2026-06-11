import crypto from "node:crypto";
import dotenv from "dotenv";

dotenv.config();

function resolveJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) {
    return secret;
  }

  const nodeEnv = process.env.NODE_ENV ?? "development";
  if (nodeEnv === "development") {
    // Segredo efêmero por sessão — nunca commitar um valor fixo no código.
    // eslint-disable-next-line no-console
    console.warn(
      "JWT_SECRET não definido; usando segredo efêmero para desenvolvimento local.",
    );
    return crypto.randomBytes(32).toString("hex");
  }

  throw new Error("Variável de ambiente ausente: JWT_SECRET");
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3333),
  jwtSecret: resolveJwtSecret(),
  uploadDir: process.env.UPLOAD_DIR ?? "uploads",
  databaseUrl: process.env.DATABASE_URL ?? "",
};
