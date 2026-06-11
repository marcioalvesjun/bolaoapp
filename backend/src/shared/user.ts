import type { Usuario } from "@prisma/client";

export type SafeUser = Omit<Usuario, "senha">;

export function toSafeUser(user: Usuario): SafeUser {
  const { senha: _senha, ...safe } = user;
  return safe;
}
