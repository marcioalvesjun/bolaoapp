import { z } from "zod";

export const createCampaignOptionSchema = z.object({
  descricao: z.string().trim().min(1, "Descrição é obrigatória"),
  status: z.enum(["ATIVA", "INATIVA"]).optional().default("ATIVA"),
});

export type CreateCampaignOptionDto = z.infer<typeof createCampaignOptionSchema>;

export const updateCampaignOptionStatusSchema = z.object({
  status: z.enum(["ATIVA", "INATIVA"]),
});

export type UpdateCampaignOptionStatusDto = z.infer<typeof updateCampaignOptionStatusSchema>;
