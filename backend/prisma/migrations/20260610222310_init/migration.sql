-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('RASCUNHO', 'ABERTA', 'ENCERRADA', 'APURADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "OptionStatus" AS ENUM ('ATIVA', 'INATIVA');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ATIVO', 'INATIVO');

-- CreateEnum
CREATE TYPE "BetStatus" AS ENUM ('PENDENTE', 'CONFIRMADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateTable
CREATE TABLE "tipos_campanha" (
    "id" SERIAL NOT NULL,
    "descricao" TEXT NOT NULL,

    CONSTRAINT "tipos_campanha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campanhas" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "dt_inicio" TIMESTAMP(3) NOT NULL,
    "dt_fim" TIMESTAMP(3) NOT NULL,
    "taxa_operacional" DECIMAL(5,4) NOT NULL,
    "valor_bolao" DECIMAL(12,2) NOT NULL,
    "codigo_campanha" TEXT NOT NULL,
    "status" "CampaignStatus" NOT NULL DEFAULT 'RASCUNHO',
    "tipo_campanha_id" INTEGER NOT NULL,

    CONSTRAINT "campanhas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campanha_opcoes" (
    "id" SERIAL NOT NULL,
    "campanha_id" INTEGER NOT NULL,
    "descricao" TEXT NOT NULL,
    "status" "OptionStatus" NOT NULL DEFAULT 'ATIVA',
    "eh_resultado_final" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "campanha_opcoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "cpf" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "status" "UserStatus" NOT NULL DEFAULT 'ATIVO',

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meios_pagamento" (
    "id" SERIAL NOT NULL,
    "descricao" TEXT NOT NULL,
    "comprovante_obrigatorio" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "meios_pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "apostas" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "campanha_opcao_id" INTEGER NOT NULL,
    "meio_pagamento_id" INTEGER NOT NULL,
    "dt_criacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "comprovante" TEXT,
    "status" "BetStatus" NOT NULL DEFAULT 'PENDENTE',

    CONSTRAINT "apostas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "campanhas_codigo_campanha_key" ON "campanhas"("codigo_campanha");

-- CreateIndex
CREATE INDEX "campanhas_tipo_campanha_id_idx" ON "campanhas"("tipo_campanha_id");

-- CreateIndex
CREATE INDEX "campanha_opcoes_campanha_id_idx" ON "campanha_opcoes"("campanha_id");

-- CreateIndex
CREATE UNIQUE INDEX "campanha_opcoes_campanha_id_descricao_key" ON "campanha_opcoes"("campanha_id", "descricao");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_cpf_key" ON "usuarios"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "apostas_usuario_id_idx" ON "apostas"("usuario_id");

-- CreateIndex
CREATE INDEX "apostas_campanha_opcao_id_idx" ON "apostas"("campanha_opcao_id");

-- CreateIndex
CREATE INDEX "apostas_meio_pagamento_id_idx" ON "apostas"("meio_pagamento_id");

-- AddForeignKey
ALTER TABLE "campanhas" ADD CONSTRAINT "campanhas_tipo_campanha_id_fkey" FOREIGN KEY ("tipo_campanha_id") REFERENCES "tipos_campanha"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campanha_opcoes" ADD CONSTRAINT "campanha_opcoes_campanha_id_fkey" FOREIGN KEY ("campanha_id") REFERENCES "campanhas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apostas" ADD CONSTRAINT "apostas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apostas" ADD CONSTRAINT "apostas_campanha_opcao_id_fkey" FOREIGN KEY ("campanha_opcao_id") REFERENCES "campanha_opcoes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "apostas" ADD CONSTRAINT "apostas_meio_pagamento_id_fkey" FOREIGN KEY ("meio_pagamento_id") REFERENCES "meios_pagamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Índice único parcial: no máximo 1 opção marcada como resultado final por campanha.
-- O Prisma não modela índices parciais nativamente, então é criado via SQL crua.
CREATE UNIQUE INDEX "uniq_resultado_final" ON "campanha_opcoes" ("campanha_id") WHERE "eh_resultado_final" = true;
