import type { Usuario } from "@prisma/client";
import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IUserRepository } from "../users/user.repository";
import type { LoginDto, RegisterDto } from "./auth.dto";
import { AuthService } from "./auth.service";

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

describe("AuthService", () => {
  let repository: IUserRepository;
  let service: AuthService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = new AuthService(repository);
    vi.spyOn(bcrypt, "hash").mockResolvedValue("hashed" as never);
    vi.spyOn(bcrypt, "compare").mockResolvedValue(true as never);
  });

  describe("register", () => {
    const dto: RegisterDto = {
      nome: "João Silva",
      cpf: "12345678901",
      email: "joao@example.com",
      senha: "senha123",
    };

    it("rejeita e-mail duplicado com ConflictError", async () => {
      vi.mocked(repository.findByEmail).mockResolvedValue(baseUser);
      vi.mocked(repository.findByCpf).mockResolvedValue(null);

      await expect(service.register(dto)).rejects.toMatchObject({
        name: "ConflictError",
        message: "E-mail já cadastrado",
        statusCode: 409,
      });
    });

    it("rejeita CPF duplicado com ConflictError", async () => {
      vi.mocked(repository.findByEmail).mockResolvedValue(null);
      vi.mocked(repository.findByCpf).mockResolvedValue(baseUser);

      await expect(service.register(dto)).rejects.toMatchObject({
        name: "ConflictError",
        message: "CPF já cadastrado",
        statusCode: 409,
      });
    });

    it("registra usuário válido e retorna token", async () => {
      vi.mocked(repository.findByEmail).mockResolvedValue(null);
      vi.mocked(repository.findByCpf).mockResolvedValue(null);
      vi.mocked(repository.create).mockResolvedValue(baseUser);

      const result = await service.register(dto);

      expect(result.token).toBeTypeOf("string");
      expect(result.user).toEqual({
        id: baseUser.id,
        nome: baseUser.nome,
        cpf: baseUser.cpf,
        email: baseUser.email,
        role: baseUser.role,
        status: baseUser.status,
      });
      expect(result.user).not.toHaveProperty("senha");
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          nome: dto.nome,
          cpf: dto.cpf,
          email: dto.email,
          role: "USER",
          status: "ATIVO",
        }),
      );
    });
  });

  describe("login", () => {
    const dto: LoginDto = {
      email: "joao@example.com",
      senha: "senha123",
    };

    it("rejeita credenciais inválidas quando usuário não existe", async () => {
      vi.mocked(repository.findByEmail).mockResolvedValue(null);

      await expect(service.login(dto)).rejects.toMatchObject({
        name: "UnauthorizedError",
        statusCode: 401,
      });
    });

    it("rejeita credenciais inválidas quando senha está incorreta", async () => {
      vi.mocked(repository.findByEmail).mockResolvedValue(baseUser);
      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

      await expect(service.login(dto)).rejects.toMatchObject({
        name: "UnauthorizedError",
        statusCode: 401,
      });
    });

    it("retorna token para login válido", async () => {
      vi.mocked(repository.findByEmail).mockResolvedValue(baseUser);

      const result = await service.login(dto);

      expect(result.token).toBeTypeOf("string");
      expect(result.user.email).toBe(baseUser.email);
      expect(result.user).not.toHaveProperty("senha");
    });
  });
});
