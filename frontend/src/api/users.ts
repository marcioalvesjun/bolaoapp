import type { SafeUser } from "../types";
import { apiFetch } from "./client";

export interface UpdateProfileInput {
  nome: string;
  email: string;
}

export interface ChangePasswordInput {
  senhaAtual: string;
  senhaNova: string;
}

export function updateProfile(input: UpdateProfileInput): Promise<SafeUser> {
  return apiFetch<SafeUser>("/users/me", {
    method: "PUT",
    body: input,
  });
}

export function changePassword(input: ChangePasswordInput): Promise<void> {
  return apiFetch<void>("/users/me/password", {
    method: "PUT",
    body: input,
  });
}

export function listUsers(): Promise<SafeUser[]> {
  return apiFetch<SafeUser[]>("/users");
}

export function updateUserStatus(
  userId: number,
  status: "ATIVO" | "INATIVO",
): Promise<SafeUser> {
  return apiFetch<SafeUser>(`/users/${userId}/status`, {
    method: "PUT",
    body: { status },
  });
}
