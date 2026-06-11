import { NotFoundError, ValidationError } from "../../shared/errors";
import { decimalToNumber, roundCurrency } from "../../shared/decimal";
import type { ICampaignRepository } from "./campaign.repository";
import type { ApurarCampaignDto } from "./campaign.dto";
import type { ApuracaoTransactionResult, IApuracaoRepository } from "./apuracao.repository";

export interface ApuracaoResumo {
  apostasConfirmadas: number;
  totalArrecadado: number;
  valorTaxa: number;
  premioLiquido: number;
  vencedores: number;
  premioPorVencedor: number;
}

export class ApuracaoService {
  constructor(
    private readonly campaignRepository: ICampaignRepository,
    private readonly apuracaoRepository: IApuracaoRepository,
  ) {}

  async getResumo(campaignId: number): Promise<ApuracaoResumo> {
    const campaign = await this.campaignRepository.findById(campaignId);
    if (!campaign) {
      throw new NotFoundError("Campanha não encontrada");
    }

    if (campaign.status !== "APURADA") {
      throw new ValidationError("Campanha não está apurada");
    }

    const winningOption = campaign.opcoes.find((opcao) => opcao.ehResultadoFinal);
    if (!winningOption) {
      throw new ValidationError("Campanha apurada sem opção vencedora");
    }

    const stats = await this.apuracaoRepository.getApuracaoStats(
      campaignId,
      winningOption.id,
    );

    return this.calculatePrizeSummary({
      taxaOperacional: campaign.taxaOperacional,
      valorBolao: campaign.valorBolao,
      ...stats,
    });
  }

  async apurar(campaignId: number, dto: ApurarCampaignDto): Promise<ApuracaoResumo> {
    const campaign = await this.campaignRepository.findById(campaignId);
    if (!campaign) {
      throw new NotFoundError("Campanha não encontrada");
    }

    if (campaign.status !== "ENCERRADA") {
      throw new ValidationError("Somente campanhas encerradas podem ser apuradas");
    }

    const optionBelongsToCampaign = campaign.opcoes.some((opcao) => opcao.id === dto.opcaoId);
    if (!optionBelongsToCampaign) {
      throw new ValidationError("Opção não pertence a esta campanha");
    }

    const result = await this.apuracaoRepository.executeApuracao(campaignId, dto.opcaoId);
    return this.calculatePrizeSummary(result);
  }

  calculatePrizeSummary(result: ApuracaoTransactionResult): ApuracaoResumo {
    const valorBolao = decimalToNumber(result.valorBolao);
    const taxaOperacional = decimalToNumber(result.taxaOperacional);

    const totalArrecadado = roundCurrency(result.apostasConfirmadas * valorBolao);
    const valorTaxa = roundCurrency(totalArrecadado * taxaOperacional);
    const premioLiquido = roundCurrency(totalArrecadado - valorTaxa);
    const premioPorVencedor =
      result.vencedores > 0 ? roundCurrency(premioLiquido / result.vencedores) : 0;

    return {
      apostasConfirmadas: result.apostasConfirmadas,
      totalArrecadado,
      valorTaxa,
      premioLiquido,
      vencedores: result.vencedores,
      premioPorVencedor,
    };
  }
}
