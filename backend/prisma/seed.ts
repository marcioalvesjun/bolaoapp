import { resolve } from "node:path";

import bcrypt from "bcryptjs";
import { config } from "dotenv";

// Traycer/Cursor may inject PRISMA_* env vars that break the generated client locally.
delete process.env.PRISMA_QUERY_ENGINE_BINARY;
delete process.env.PRISMA_CLIENT_ENGINE_TYPE;

config({ path: resolve(__dirname, "../.env") });

// Popula os dados iniciais do App de Bolão:
// - Tipos de campanha (ex: Esportes, Eventos)
// - Meios de pagamento (PIX com comprovante obrigatório, Dinheiro opcional)
// - Usuário ADMIN padrão (senha hasheada)
async function main(): Promise<void> {
  const { prisma } = await import("../src/config/prisma");

  const tiposCampanha = ["Esportes", "Eventos"];
  for (const descricao of tiposCampanha) {
    const existente = await prisma.tipoCampanha.findFirst({ where: { descricao } });
    if (!existente) {
      await prisma.tipoCampanha.create({ data: { descricao } });
    }
  }

  const meiosPagamento = [
    { descricao: "PIX", comprovanteObrigatorio: true },
    { descricao: "Dinheiro", comprovanteObrigatorio: false },
  ];
  for (const meio of meiosPagamento) {
    const existente = await prisma.meioPagamento.findFirst({
      where: { descricao: meio.descricao },
    });
    if (existente) {
      await prisma.meioPagamento.update({
        where: { id: existente.id },
        data: { comprovanteObrigatorio: meio.comprovanteObrigatorio },
      });
    } else {
      await prisma.meioPagamento.create({ data: meio });
    }
  }

  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@bolao.app";
  const adminCpf = process.env.ADMIN_CPF ?? "00000000000";
  const adminSenhaPlana = process.env.ADMIN_PASSWORD ?? "admin123";
  const senhaHash = await bcrypt.hash(adminSenhaPlana, 10);

  const adminData = {
    nome: "Administrador",
    cpf: adminCpf,
    email: adminEmail,
    senha: senhaHash,
    role: "ADMIN" as const,
    status: "ATIVO" as const,
  };

  const resetCredentials =
    process.env.ADMIN_RESET_CREDENTIALS === "true" ||
    process.env.ADMIN_RESET_CREDENTIALS === "1";

  const usuarioSeedAdmin = await prisma.usuario.findFirst({
    where: { email: adminEmail, cpf: adminCpf },
  });

  if (usuarioSeedAdmin) {
    if (resetCredentials) {
      await prisma.usuario.update({
        where: { id: usuarioSeedAdmin.id },
        data: adminData,
      });
    } else {
      await prisma.usuario.update({
        where: { id: usuarioSeedAdmin.id },
        data: { nome: adminData.nome },
      });
    }
  } else {
    const [usuarioPorEmail, usuarioPorCpf] = await Promise.all([
      prisma.usuario.findUnique({ where: { email: adminEmail } }),
      prisma.usuario.findUnique({ where: { cpf: adminCpf } }),
    ]);

    if (usuarioPorEmail && usuarioPorCpf && usuarioPorEmail.id !== usuarioPorCpf.id) {
      throw new Error(
        `Conflito no seed do ADMIN: o e-mail "${adminEmail}" pertence ao usuário id=${usuarioPorEmail.id} ` +
          `e o CPF "${adminCpf}" pertence ao usuário id=${usuarioPorCpf.id}. ` +
          "Resolva o conflito manualmente antes de executar o seed.",
      );
    }

    if (usuarioPorEmail ?? usuarioPorCpf) {
      const conflito = usuarioPorEmail ?? usuarioPorCpf!;
      const identificadores = [
        usuarioPorEmail ? `e-mail "${adminEmail}"` : null,
        usuarioPorCpf ? `CPF "${adminCpf}"` : null,
      ]
        .filter(Boolean)
        .join(" e ");

      throw new Error(
        `Conflito no seed do ADMIN: já existe um usuário (id=${conflito.id}) com ${identificadores} ` +
          "parcialmente correspondente. Ajuste ADMIN_EMAIL/ADMIN_CPF ou resolva o conflito manualmente " +
          "antes de executar o seed.",
      );
    }

    await prisma.usuario.create({ data: adminData });
  }

  // eslint-disable-next-line no-console
  console.log("Seed concluído: tipos de campanha, meios de pagamento e usuário ADMIN.");
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const { prisma } = await import("../src/config/prisma");
    await prisma.$disconnect();
  });
