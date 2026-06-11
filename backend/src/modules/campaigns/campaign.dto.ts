import { z } from "zod";

const creatableCampaignStatusSchema = z.enum(["RASCUNHO", "ABERTA"]);

const updatableCampaignStatusSchema = z.enum(["RASCUNHO", "ABERTA", "CANCELADA"]);

export const createCampaignSchema = z.object({
  nome: z.string().trim().min(1, "Nome é obrigatório"),
  dtInicio: z.coerce.date(),
  dtFim: z.coerce.date(),
  taxaOperacional: z.coerce.number().min(0).max(1),
  valorBolao: z.coerce.number().positive("Valor do bolão deve ser positivo"),
  codigoCampanha: z.string().trim().min(1, "Código da campanha é obrigatório"),
  tipoCampanhaId: z.coerce.number().int().positive(),
  status: creatableCampaignStatusSchema.optional().default("RASCUNHO"),
});

export type CreateCampaignDto = z.infer<typeof createCampaignSchema>;

export const updateCampaignSchema = createCampaignSchema
  .omit({ status: true })
  .partial()
  .extend({
    status: updatableCampaignStatusSchema.optional(),
  });

export type UpdateCampaignDto = z.infer<typeof updateCampaignSchema>;

export const apurarCampaignSchema = z.object({
  opcaoId: z.coerce.number().int().positive("Opção inválida"),
});

export type ApurarCampaignDto = z.infer<typeof apurarCampaignSchema>;

export const blockParticipantSchema = z.object({
  usuarioId: z.coerce.number().int().positive("Usuário inválido"),
});

export type BlockParticipantDto = z.infer<typeof blockParticipantSchema>;
