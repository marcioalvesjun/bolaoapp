import { PrismaClient } from "@prisma/client";

// Traycer/Cursor may inject PRISMA_* env vars that break the generated client locally.
delete process.env.PRISMA_QUERY_ENGINE_BINARY;
delete process.env.PRISMA_CLIENT_ENGINE_TYPE;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
