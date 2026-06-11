import { z } from "zod";

export const createCampaignTypeSchema = z.object({
  descricao: z.string().trim().min(1, "Descrição é obrigatória"),
});

export type CreateCampaignTypeDto = z.infer<typeof createCampaignTypeSchema>;

export const updateCampaignTypeSchema = z.object({
  descricao: z.string().trim().min(1, "Descrição é obrigatória"),
});

export type UpdateCampaignTypeDto = z.infer<typeof updateCampaignTypeSchema>;
