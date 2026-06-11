import type { UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "../../shared/errors";
import { toSafeUser, type SafeUser } from "../../shared/user";
import type { IUserRepository } from "../users/user.repository";
import type { LoginDto, RegisterDto } from "./auth.dto";

const BCRYPT_ROUNDS = 10;
const JWT_EXPIRES_IN = "7d";

export interface AuthTokenPayload {
  token: string;
  user: SafeUser;
}

export class AuthService {
  constructor(private readonly repository: IUserRepository) {}

  async register(dto: RegisterDto): Promise<AuthTokenPayload> {
    const [emailExists, cpfExists] = await Promise.all([
      this.repository.findByEmail(dto.email),
      this.repository.findByCpf(dto.cpf),
    ]);

    if (emailExists) {
      throw new ConflictError("E-mail já cadastrado");
    }

    if (cpfExists) {
      throw new ConflictError("CPF já cadastrado");
    }

    const senhaHash = await bcrypt.hash(dto.senha, BCRYPT_ROUNDS);

    const user = await this.repository.create({
      nome: dto.nome,
      cpf: dto.cpf,
      email: dto.email,
      senha: senhaHash,
      role: "USER",
      status: "ATIVO",
    });

    const token = this.signToken(user.id, user.role);

    return { token, user: toSafeUser(user) };
  }

  async login(dto: LoginDto): Promise<AuthTokenPayload> {
    const user = await this.repository.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedError("E-mail ou senha inválidos");
    }

    const senhaCorreta = await bcrypt.compare(dto.senha, user.senha);
    if (!senhaCorreta) {
      throw new UnauthorizedError("E-mail ou senha inválidos");
    }

    if (user.status !== "ATIVO") {
      throw new UnauthorizedError("Usuário inativo");
    }

    const token = this.signToken(user.id, user.role);

    return { token, user: toSafeUser(user) };
  }

  async me(userId: number): Promise<SafeUser> {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new NotFoundError("Usuário não encontrado");
    }

    return toSafeUser(user);
  }

  private signToken(id: number, role: UserRole): string {
    return jwt.sign({ id, role }, env.jwtSecret, { expiresIn: JWT_EXPIRES_IN });
  }
}
