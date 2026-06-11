import bcrypt from "bcryptjs";
import { ConflictError, NotFoundError, ValidationError } from "../../shared/errors";
import { toSafeUser, type SafeUser } from "../../shared/user";
import type { ChangePasswordDto, UpdateProfileDto, UpdateUserStatusDto } from "./user.dto";
import type { IUserRepository } from "./user.repository";

const BCRYPT_ROUNDS = 10;

export class UserService {
  constructor(private readonly repository: IUserRepository) {}

  async updateProfile(userId: number, dto: UpdateProfileDto): Promise<SafeUser> {
    const existing = await this.repository.findById(userId);
    if (!existing) {
      throw new NotFoundError("Usuário não encontrado");
    }

    const emailInUse = await this.repository.findByEmailExcludingId(dto.email, userId);
    if (emailInUse) {
      throw new ConflictError("E-mail já está em uso por outro usuário");
    }

    const updated = await this.repository.updateProfile(userId, {
      nome: dto.nome,
      email: dto.email,
    });

    return toSafeUser(updated);
  }

  async changePassword(userId: number, dto: ChangePasswordDto): Promise<void> {
    const existing = await this.repository.findById(userId);
    if (!existing) {
      throw new NotFoundError("Usuário não encontrado");
    }

    const senhaCorreta = await bcrypt.compare(dto.senhaAtual, existing.senha);
    if (!senhaCorreta) {
      throw new ValidationError("Senha atual incorreta", {
        formErrors: [],
        fieldErrors: { senhaAtual: ["Senha atual incorreta"] },
      });
    }

    const senhaHash = await bcrypt.hash(dto.senhaNova, BCRYPT_ROUNDS);
    await this.repository.updatePassword(userId, senhaHash);
  }

  async listAll(): Promise<SafeUser[]> {
    const users = await this.repository.findAll();
    return users.map(toSafeUser);
  }

  async updateStatus(userId: number, dto: UpdateUserStatusDto): Promise<SafeUser> {
    const existing = await this.repository.findById(userId);
    if (!existing) {
      throw new NotFoundError("Usuário não encontrado");
    }

    const updated = await this.repository.updateStatus(userId, dto.status);
    return toSafeUser(updated);
  }
}
