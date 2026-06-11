import type { CampaignType } from "../types";
import { apiFetch } from "./client";

export function listCampaignTypes(): Promise<CampaignType[]> {
  return apiFetch<CampaignType[]>("/campaign-types");
}

export function createCampaignType(descricao: string): Promise<CampaignType> {
  return apiFetch<CampaignType>("/campaign-types", {
    method: "POST",
    body: { descricao },
  });
}
