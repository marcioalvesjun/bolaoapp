import { z } from "zod";

export const updateProfileSchema = z.object({
  nome: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres"),
  email: z.string().trim().email("E-mail inválido"),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  senhaAtual: z.string().min(1, "Senha atual é obrigatória"),
  senhaNova: z.string().min(6, "Nova senha deve ter ao menos 6 caracteres"),
});

export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;

export const updateUserStatusSchema = z.object({
  status: z.enum(["ATIVO", "INATIVO"]),
});

export type UpdateUserStatusDto = z.infer<typeof updateUserStatusSchema>;
