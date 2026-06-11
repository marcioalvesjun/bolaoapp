import { z } from "zod";

export const createBetSchema = z.object({
  campanhaOpcaoId: z.coerce.number().int().positive("Opção inválida"),
  meioPagamentoId: z.coerce.number().int().positive("Meio de pagamento inválido"),
});

export type CreateBetDto = z.infer<typeof createBetSchema>;
