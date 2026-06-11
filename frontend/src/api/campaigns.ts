import type {
  ApuracaoResumo,
  Campaign,
  CampaignBet,
  CampaignDetail,
  CampaignOption,
  CampaignParticipant,
  CampaignStatus,
} from "../types";
import { apiFetch } from "./client";

export interface CreateCampaignInput {
  nome: string;
  dtInicio: string;
  dtFim: string;
  taxaOperacional: number;
  valorBolao: number;
  codigoCampanha: string;
  tipoCampanhaId: number;
  status?: CampaignStatus;
}

export type UpdateCampaignInput = Partial<CreateCampaignInput>;

export function listCampaigns(): Promise<Campaign[]> {
  return apiFetch<Campaign[]>("/campaigns");
}

export function listMyCampaigns(): Promise<Campaign[]> {
  return apiFetch<Campaign[]>("/campaigns/mine");
}

export function getCampaign(id: number): Promise<CampaignDetail> {
  return apiFetch<CampaignDetail>(`/campaigns/${id}`);
}

export function createCampaign(input: CreateCampaignInput): Promise<Campaign> {
  return apiFetch<Campaign>("/campaigns", { method: "POST", body: input });
}

export function updateCampaign(id: number, input: UpdateCampaignInput): Promise<Campaign> {
  return apiFetch<Campaign>(`/campaigns/${id}`, { method: "PUT", body: input });
}

export function encerrarCampaign(id: number): Promise<Campaign> {
  return apiFetch<Campaign>(`/campaigns/${id}/encerrar`, { method: "PUT" });
}

export function addCampaignOption(
  campaignId: number,
  descricao: string,
): Promise<CampaignOption> {
  return apiFetch<CampaignOption>(`/campaigns/${campaignId}/options`, {
    method: "POST",
    body: { descricao, status: "ATIVA" },
  });
}

export function updateCampaignOptionStatus(
  campaignId: number,
  optionId: number,
  status: "ATIVA" | "INATIVA",
): Promise<CampaignOption> {
  return apiFetch<CampaignOption>(`/campaigns/${campaignId}/options/${optionId}`, {
    method: "PUT",
    body: { status },
  });
}

export function apurarCampaign(campaignId: number, opcaoId: number): Promise<ApuracaoResumo> {
  return apiFetch<ApuracaoResumo>(`/campaigns/${campaignId}/apurar`, {
    method: "POST",
    body: { opcaoId },
  });
}

export function listCampaignParticipants(campaignId: number): Promise<CampaignParticipant[]> {
  return apiFetch<CampaignParticipant[]>(`/campaigns/${campaignId}/participants`);
}

export function listCampaignBets(campaignId: number): Promise<CampaignBet[]> {
  return apiFetch<CampaignBet[]>(`/campaigns/${campaignId}/bets`);
}

export function blockCampaignParticipant(campaignId: number, usuarioId: number): Promise<void> {
  return apiFetch<void>(`/campaigns/${campaignId}/block-user`, {
    method: "POST",
    body: { usuarioId },
  });
}

export function unblockCampaignParticipant(campaignId: number, userId: number): Promise<void> {
  return apiFetch<void>(`/campaigns/${campaignId}/block-user/${userId}`, {
    method: "DELETE",
  });
}
