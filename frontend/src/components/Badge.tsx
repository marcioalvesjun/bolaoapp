import type { BetStatus, CampaignStatus } from "../types";

type BadgeStatus = CampaignStatus | BetStatus | string;

interface BadgeProps {
  status: BadgeStatus;
}

const statusLabels: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ABERTA: "Aberta",
  ENCERRADA: "Encerrada",
  APURADA: "Apurada",
  CANCELADA: "Cancelada",
  PENDENTE: "Pendente",
  CONFIRMADA: "Confirmada",
  ATIVA: "Ativa",
  INATIVA: "Inativa",
  ATIVO: "Ativo",
  INATIVO: "Inativo",
};

const statusColors: Record<string, string> = {
  RASCUNHO: "bg-gray-100 text-gray-700",
  ABERTA: "bg-green-100 text-green-800",
  ENCERRADA: "bg-yellow-100 text-yellow-800",
  APURADA: "bg-blue-100 text-blue-800",
  CANCELADA: "bg-red-100 text-red-800",
  PENDENTE: "bg-yellow-100 text-yellow-800",
  CONFIRMADA: "bg-green-100 text-green-800",
  ATIVA: "bg-green-100 text-green-800",
  INATIVA: "bg-gray-100 text-gray-600",
  ATIVO: "bg-green-100 text-green-800",
  INATIVO: "bg-red-100 text-red-800",
};

export function getStatusLabel(status: string): string {
  return statusLabels[status] ?? status;
}

export default function Badge({ status }: BadgeProps) {
  const colorClass = statusColors[status] ?? "bg-gray-100 text-gray-700";
  const label = getStatusLabel(status);

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colorClass}`}
    >
      {label}
    </span>
  );
}
