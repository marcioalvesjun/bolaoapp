import type { Prisma, Usuario } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { rethrowUniqueAsConflict } from "../../shared/prisma-errors";

export interface IUserRepository {
  findById(id: number): Promise<Usuario | null>;
  findAll(): Promise<Usuario[]>;
  findByEmail(email: string): Promise<Usuario | null>;
  findByCpf(cpf: string): Promise<Usuario | null>;
  findByEmailExcludingId(email: string, excludeId: number): Promise<Usuario | null>;
  create(data: Prisma.UsuarioCreateInput): Promise<Usuario>;
  updateProfile(id: number, data: Pick<Prisma.UsuarioUpdateInput, "nome" | "email">): Promise<Usuario>;
  updatePassword(id: number, senhaHash: string): Promise<void>;
  updateStatus(id: number, status: Prisma.UsuarioUpdateInput["status"]): Promise<Usuario>;
}

export class PrismaUserRepository implements IUserRepository {
  findById(id: number): Promise<Usuario | null> {
    return prisma.usuario.findUnique({ where: { id } });
  }

  findAll(): Promise<Usuario[]> {
    return prisma.usuario.findMany({ orderBy: { nome: "asc" } });
  }

  findByEmail(email: string): Promise<Usuario | null> {
    return prisma.usuario.findUnique({ where: { email } });
  }

  findByCpf(cpf: string): Promise<Usuario | null> {
    return prisma.usuario.findUnique({ where: { cpf } });
  }

  findByEmailExcludingId(email: string, excludeId: number): Promise<Usuario | null> {
    return prisma.usuario.findFirst({
      where: { email, NOT: { id: excludeId } },
    });
  }

  async create(data: Prisma.UsuarioCreateInput): Promise<Usuario> {
    try {
      return await prisma.usuario.create({ data });
    } catch (error) {
      rethrowUniqueAsConflict(error, {
        email: "E-mail já cadastrado",
        cpf: "CPF já cadastrado",
      });
    }
  }

  async updateProfile(
    id: number,
    data: Pick<Prisma.UsuarioUpdateInput, "nome" | "email">,
  ): Promise<Usuario> {
    try {
      return await prisma.usuario.update({ where: { id }, data });
    } catch (error) {
      rethrowUniqueAsConflict(error, {
        email: "E-mail já está em uso por outro usuário",
      });
    }
  }

  async updatePassword(id: number, senhaHash: string): Promise<void> {
    await prisma.usuario.update({
      where: { id },
      data: { senha: senhaHash },
    });
  }

  updateStatus(id: number, status: Prisma.UsuarioUpdateInput["status"]): Promise<Usuario> {
    return prisma.usuario.update({
      where: { id },
      data: { status },
    });
  }
}
