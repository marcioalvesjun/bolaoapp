import type { Usuario } from "@prisma/client";
import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ChangePasswordDto, UpdateProfileDto } from "./user.dto";
import type { IUserRepository } from "./user.repository";
import { UserService } from "./user.service";

const baseUser: Usuario = {
  id: 1,
  nome: "João Silva",
  cpf: "12345678901",
  email: "joao@example.com",
  senha: "$2a$10$hashedpassword",
  role: "USER",
  status: "ATIVO",
};

function createRepositoryMock(): IUserRepository {
  return {
    findById: vi.fn(),
    findAll: vi.fn(),
    findByEmail: vi.fn(),
    findByCpf: vi.fn(),
    findByEmailExcludingId: vi.fn(),
    create: vi.fn(),
    updateProfile: vi.fn(),
    updatePassword: vi.fn(),
    updateStatus: vi.fn(),
  };
}

describe("UserService", () => {
  let repository: IUserRepository;
  let service: UserService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = new UserService(repository);
    vi.spyOn(bcrypt, "compare").mockResolvedValue(true as never);
    vi.spyOn(bcrypt, "hash").mockResolvedValue("new-hash" as never);
  });

  describe("updateProfile (R9)", () => {
    const dto: UpdateProfileDto = {
      nome: "João Atualizado",
      email: "novo@example.com",
    };

    it("rejeita e-mail já usado por outro usuário", async () => {
      vi.mocked(repository.findById).mockResolvedValue(baseUser);
      vi.mocked(repository.findByEmailExcludingId).mockResolvedValue({
        ...baseUser,
        id: 2,
        email: "novo@example.com",
      });

      await expect(service.updateProfile(1, dto)).rejects.toMatchObject({
        name: "ConflictError",
        message: "E-mail já está em uso por outro usuário",
        statusCode: 409,
      });
    });

    it("atualiza perfil válido sem expor senha", async () => {
      const updated = { ...baseUser, ...dto };
      vi.mocked(repository.findById).mockResolvedValue(baseUser);
      vi.mocked(repository.findByEmailExcludingId).mockResolvedValue(null);
      vi.mocked(repository.updateProfile).mockResolvedValue(updated);

      const result = await service.updateProfile(1, dto);

      expect(result).toEqual({
        id: updated.id,
        nome: dto.nome,
        cpf: updated.cpf,
        email: dto.email,
        role: updated.role,
        status: updated.status,
      });
      expect(result).not.toHaveProperty("senha");
    });
  });

  describe("changePassword (R10)", () => {
    const dto: ChangePasswordDto = {
      senhaAtual: "senha-antiga",
      senhaNova: "senha-nova",
    };

    it("rejeita quando senha atual está incorreta", async () => {
      vi.mocked(repository.findById).mockResolvedValue(baseUser);
      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

      await expect(service.changePassword(1, dto)).rejects.toMatchObject({
        name: "ValidationError",
        message: "Senha atual incorreta",
        statusCode: 422,
      });
    });

    it("grava novo hash quando senha atual está correta", async () => {
      vi.mocked(repository.findById).mockResolvedValue(baseUser);

      await service.changePassword(1, dto);

      expect(bcrypt.hash).toHaveBeenCalledWith(dto.senhaNova, 10);
      expect(repository.updatePassword).toHaveBeenCalledWith(1, "new-hash");
    });
  });
});
