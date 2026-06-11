import { z } from "zod";

export const createPaymentMethodSchema = z.object({
  descricao: z.string().trim().min(1, "Descrição é obrigatória"),
  comprovanteObrigatorio: z.coerce.boolean().default(false),
});

export type CreatePaymentMethodDto = z.infer<typeof createPaymentMethodSchema>;
