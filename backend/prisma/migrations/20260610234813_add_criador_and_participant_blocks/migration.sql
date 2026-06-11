-- Add criador_id with backfill for existing campaigns
ALTER TABLE "campanhas" ADD COLUMN "criador_id" INTEGER;

UPDATE "campanhas"
SET "criador_id" = (
  SELECT "id" FROM "usuarios" ORDER BY CASE WHEN "role" = 'ADMIN' THEN 0 ELSE 1 END, "id" LIMIT 1
)
WHERE "criador_id" IS NULL;

ALTER TABLE "campanhas" ALTER COLUMN "criador_id" SET NOT NULL;

-- CreateTable
CREATE TABLE "campanha_participantes_bloqueados" (
    "id" SERIAL NOT NULL,
    "campanha_id" INTEGER NOT NULL,
    "usuario_id" INTEGER NOT NULL,

    CONSTRAINT "campanha_participantes_bloqueados_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "campanha_participantes_bloqueados_campanha_id_idx" ON "campanha_participantes_bloqueados"("campanha_id");

-- CreateIndex
CREATE INDEX "campanha_participantes_bloqueados_usuario_id_idx" ON "campanha_participantes_bloqueados"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "campanha_participantes_bloqueados_campanha_id_usuario_id_key" ON "campanha_participantes_bloqueados"("campanha_id", "usuario_id");

-- CreateIndex
CREATE INDEX "campanhas_criador_id_idx" ON "campanhas"("criador_id");

-- AddForeignKey
ALTER TABLE "campanhas" ADD CONSTRAINT "campanhas_criador_id_fkey" FOREIGN KEY ("criador_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campanha_participantes_bloqueados" ADD CONSTRAINT "campanha_participantes_bloqueados_campanha_id_fkey" FOREIGN KEY ("campanha_id") REFERENCES "campanhas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campanha_participantes_bloqueados" ADD CONSTRAINT "campanha_participantes_bloqueados_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
