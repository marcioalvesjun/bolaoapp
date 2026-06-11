export type UserRole = "USER" | "ADMIN";
export type UserStatus = "ATIVO" | "INATIVO";
export type CampaignStatus = "RASCUNHO" | "ABERTA" | "ENCERRADA" | "APURADA" | "CANCELADA";
export type OptionStatus = "ATIVA" | "INATIVA";
export type BetStatus = "PENDENTE" | "CONFIRMADA" | "CANCELADA";

export interface SafeUser {
  id: number;
  nome: string;
  cpf: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuthTokenPayload {
  token: string;
  user: SafeUser;
}

export interface Campaign {
  id: number;
  nome: string;
  dtInicio: string;
  dtFim: string;
  taxaOperacional: number;
  valorBolao: number;
  codigoCampanha: string;
  status: CampaignStatus;
  tipoCampanhaId: number;
  criadorId: number;
}

export interface CampaignOption {
  id: number;
  campanhaId: number;
  descricao: string;
  status: OptionStatus;
  ehResultadoFinal: boolean;
}

export interface CampaignDetail extends Campaign {
  isOwner: boolean;
  opcoes: CampaignOption[];
  apuracaoResumo?: ApuracaoResumo;
}

export interface CampaignType {
  id: number;
  descricao: string;
}

export interface CampaignParticipant {
  id: number;
  nome: string;
  email: string;
  bloqueado: boolean;
}

export interface ApuracaoResumo {
  apostasConfirmadas: number;
  totalArrecadado: number;
  valorTaxa: number;
  premioLiquido: number;
  vencedores: number;
  premioPorVencedor: number;
}

export interface PaymentMethod {
  id: number;
  descricao: string;
  comprovanteObrigatorio: boolean;
}

export interface Bet {
  id: number;
  usuarioId: number;
  campanhaOpcaoId: number;
  meioPagamentoId: number;
  dtCriacao: string;
  comprovante: string | null;
  status: BetStatus;
}

export interface BetWithRelations extends Bet {
  campanhaOpcao: {
    id: number;
    descricao: string;
    campanha: {
      id: number;
      nome: string;
      codigoCampanha: string;
      status: string;
    };
  };
  meioPagamento: {
    id: number;
    descricao: string;
  };
}

export interface CampaignBet extends Bet {
  usuario: {
    id: number;
    nome: string;
    email: string;
  };
  campanhaOpcao: {
    id: number;
    descricao: string;
  };
  meioPagamento: {
    id: number;
    descricao: string;
  };
}
