import type { Bet, BetWithRelations } from "../types";
import { apiFetch } from "./client";

export interface CreateBetInput {
  campanhaOpcaoId: number;
  meioPagamentoId: number;
  comprovante?: File;
}

export function createBet(input: CreateBetInput): Promise<Bet> {
  const formData = new FormData();
  formData.append("campanhaOpcaoId", String(input.campanhaOpcaoId));
  formData.append("meioPagamentoId", String(input.meioPagamentoId));
  if (input.comprovante) {
    formData.append("comprovante", input.comprovante);
  }

  return apiFetch<Bet>("/bets", {
    method: "POST",
    body: formData,
  });
}

export function listMyBets(): Promise<BetWithRelations[]> {
  return apiFetch<BetWithRelations[]>("/bets/me");
}

export function approveBet(betId: number): Promise<Bet> {
  return apiFetch<Bet>(`/bets/${betId}/approve`, { method: "PUT" });
}

export function rejectBet(betId: number): Promise<Bet> {
  return apiFetch<Bet>(`/bets/${betId}/reject`, { method: "PUT" });
}
