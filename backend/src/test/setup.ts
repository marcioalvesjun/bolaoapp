/**
 * Traycer/Cursor may inject PRISMA_* env vars that break Prisma Client in tests.
 * Reset them so the generated client uses its default library engine.
 */
delete process.env.PRISMA_QUERY_ENGINE_BINARY;
delete process.env.PRISMA_CLIENT_ENGINE_TYPE;
