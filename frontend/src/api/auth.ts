import type { AuthTokenPayload, SafeUser } from "../types";
import { apiFetch } from "./client";

export interface LoginInput {
  email: string;
  senha: string;
}

export interface RegisterInput {
  nome: string;
  cpf: string;
  email: string;
  senha: string;
}

export function login(input: LoginInput): Promise<AuthTokenPayload> {
  return apiFetch<AuthTokenPayload>("/auth/login", {
    method: "POST",
    body: input,
  });
}

export function register(input: RegisterInput): Promise<AuthTokenPayload> {
  return apiFetch<AuthTokenPayload>("/auth/register", {
    method: "POST",
    body: input,
  });
}

export function getMe(): Promise<SafeUser> {
  return apiFetch<SafeUser>("/auth/me");
}
