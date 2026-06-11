import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { approveBet, rejectBet } from "../api/bets";
import { listCampaignTypes } from "../api/campaign-types";
import { getValidationFieldErrors, isUnauthorizedError } from "../api/client";
import {
  addCampaignOption,
  apurarCampaign,
  blockCampaignParticipant,
  encerrarCampaign,
  getCampaign,
  listCampaignBets,
  listCampaignParticipants,
  unblockCampaignParticipant,
  updateCampaign,
  updateCampaignOptionStatus,
} from "../api/campaigns";
import Badge from "../components/Badge";
import Button from "../components/Button";
import Card from "../components/Card";
import ComprovanteLink from "../components/ComprovanteLink";
import Input from "../components/Input";
import Select from "../components/Select";
import type {
  ApuracaoResumo,
  CampaignBet,
  CampaignDetail,
  CampaignParticipant,
  CampaignType,
} from "../types";
import { formatCurrency, formatDate } from "../utils/format";
import { toApiDate, toDateInputValue, validateCampaignDates } from "../utils/validation";

export default function EditCampaignPage() {
  const { id } = useParams<{ id: string }>();
  const campaignId = Number(id);

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [types, setTypes] = useState<CampaignType[]>([]);
  const [participants, setParticipants] = useState<CampaignParticipant[]>([]);
  const [bets, setBets] = useState<CampaignBet[]>([]);
  const [apuracaoResumo, setApuracaoResumo] = useState<ApuracaoResumo | null>(null);
  const [betActionId, setBetActionId] = useState<number | null>(null);

  const [nome, setNome] = useState("");
  const [dtInicio, setDtInicio] = useState("");
  const [dtFim, setDtFim] = useState("");
  const [taxaOperacional, setTaxaOperacional] = useState("");
  const [valorBolao, setValorBolao] = useState("");
  const [codigoCampanha, setCodigoCampanha] = useState("");
  const [tipoCampanhaId, setTipoCampanhaId] = useState("");
  const [status, setStatus] = useState<string>("RASCUNHO");

  const [newOptionDesc, setNewOptionDesc] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadCampaign = useCallback(async () => {
    const [campaignData, typesData, participantsData, betsData] = await Promise.all([
      getCampaign(campaignId),
      listCampaignTypes(),
      listCampaignParticipants(campaignId),
      listCampaignBets(campaignId),
    ]);

    setCampaign(campaignData);
    setTypes(typesData);
    setParticipants(participantsData);
    setBets(betsData);

    if (campaignData.apuracaoResumo) {
      setApuracaoResumo(campaignData.apuracaoResumo);
    } else if (campaignData.status !== "APURADA") {
      setApuracaoResumo(null);
    }

    setNome(campaignData.nome);
    setDtInicio(toDateInputValue(campaignData.dtInicio));
    setDtFim(toDateInputValue(campaignData.dtFim));
    setTaxaOperacional(String(campaignData.taxaOperacional));
    setValorBolao(String(campaignData.valorBolao));
    setCodigoCampanha(campaignData.codigoCampanha);
    setTipoCampanhaId(String(campaignData.tipoCampanhaId));
    setStatus(campaignData.status);
  }, [campaignId]);

  useEffect(() => {
    if (!campaignId) return;

    loadCampaign()
      .catch((err) => {
        if (isUnauthorizedError(err)) return;
        setActionError(err instanceof Error ? err.message : "Erro ao carregar campanha");
      })
      .finally(() => setLoading(false));
  }, [campaignId, loadCampaign]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const dateError = validateCampaignDates(dtInicio, dtFim);
    if (dateError) {
      setFormError(dateError);
      return;
    }

    setSaving(true);

    try {
      await updateCampaign(campaignId, {
        nome,
        dtInicio: toApiDate(dtInicio),
        dtFim: toApiDate(dtFim),
        taxaOperacional: Number(taxaOperacional),
        valorBolao: Number(valorBolao),
        codigoCampanha,
        tipoCampanhaId: Number(tipoCampanhaId),
        status: status as CampaignDetail["status"],
      });
      await loadCampaign();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setFieldErrors(getValidationFieldErrors(err));
      setFormError(err instanceof Error ? err.message : "Erro ao salvar campanha");
    } finally {
      setSaving(false);
    }
  }

  async function handleEncerrar() {
    setActionError(null);
    try {
      await encerrarCampaign(campaignId);
      await loadCampaign();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setActionError(err instanceof Error ? err.message : "Erro ao encerrar campanha");
    }
  }

  async function handleAddOption(e: FormEvent) {
    e.preventDefault();
    if (!newOptionDesc.trim()) return;

    setActionError(null);
    try {
      await addCampaignOption(campaignId, newOptionDesc.trim());
      setNewOptionDesc("");
      await loadCampaign();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setActionError(err instanceof Error ? err.message : "Erro ao adicionar opção");
    }
  }

  async function handleToggleOption(optionId: number, currentStatus: string) {
    setActionError(null);
    const nextStatus = currentStatus === "ATIVA" ? "INATIVA" : "ATIVA";

    try {
      await updateCampaignOptionStatus(
        campaignId,
        optionId,
        nextStatus as "ATIVA" | "INATIVA",
      );
      await loadCampaign();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setActionError(err instanceof Error ? err.message : "Erro ao atualizar opção");
    }
  }

  async function handleApurar(opcaoId: number) {
    setActionError(null);
    try {
      const resumo = await apurarCampaign(campaignId, opcaoId);
      setApuracaoResumo(resumo);
      await loadCampaign();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setActionError(err instanceof Error ? err.message : "Erro ao apurar campanha");
    }
  }

  async function handleToggleBlock(participant: CampaignParticipant) {
    setActionError(null);
    try {
      if (participant.bloqueado) {
        await unblockCampaignParticipant(campaignId, participant.id);
      } else {
        await blockCampaignParticipant(campaignId, participant.id);
      }
      const updated = await listCampaignParticipants(campaignId);
      setParticipants(updated);
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setActionError(err instanceof Error ? err.message : "Erro ao alterar bloqueio");
    }
  }

  async function handleApproveBet(betId: number) {
    setActionError(null);
    setBetActionId(betId);
    try {
      const updated = await approveBet(betId);
      setBets((current) =>
        current.map((bet) => (bet.id === betId ? { ...bet, status: updated.status } : bet)),
      );
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setActionError(err instanceof Error ? err.message : "Erro ao aprovar aposta");
    } finally {
      setBetActionId(null);
    }
  }

  async function handleRejectBet(betId: number) {
    setActionError(null);
    setBetActionId(betId);
    try {
      const updated = await rejectBet(betId);
      setBets((current) =>
        current.map((bet) => (bet.id === betId ? { ...bet, status: updated.status } : bet)),
      );
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setActionError(err instanceof Error ? err.message : "Erro ao rejeitar aposta");
    } finally {
      setBetActionId(null);
    }
  }

  if (loading) {
    return <p className="text-gray-500">Carregando campanha...</p>;
  }

  if (!campaign) {
    return (
      <div>
        <p className="text-red-600">{actionError ?? "Campanha não encontrada"}</p>
        <Link to="/my-campaigns" className="mt-2 inline-block text-sm text-blue-600 hover:underline">
          Voltar
        </Link>
      </div>
    );
  }

  const isApurada = campaign.status === "APURADA";
  const isCancelada = campaign.status === "CANCELADA";
  const isEncerrada = campaign.status === "ENCERRADA";
  const canEdit = !isApurada && !isCancelada;

  return (
    <div className="space-y-4">
      <Link to="/my-campaigns" className="inline-block text-sm text-blue-600 hover:underline">
        ← Minhas campanhas
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">{campaign.nome}</h1>
        <Badge status={campaign.status} />
      </div>

      {actionError && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>
      )}

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Dados da campanha</h2>
        <form onSubmit={handleSave}>
          <Input
            label="Nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            error={fieldErrors.nome}
            required
            disabled={!canEdit}
          />
          <Input
            label="Data início"
            type="date"
            value={dtInicio}
            onChange={(e) => setDtInicio(e.target.value)}
            error={fieldErrors.dtInicio}
            required
            disabled={!canEdit}
          />
          <Input
            label="Data fim"
            type="date"
            value={dtFim}
            onChange={(e) => setDtFim(e.target.value)}
            error={fieldErrors.dtFim}
            required
            disabled={!canEdit}
          />
          <Input
            label="Taxa operacional"
            type="number"
            step="0.0001"
            min="0"
            max="1"
            value={taxaOperacional}
            onChange={(e) => setTaxaOperacional(e.target.value)}
            error={fieldErrors.taxaOperacional}
            required
            disabled={!canEdit}
          />
          <Input
            label="Valor do bolão (R$)"
            type="number"
            step="0.01"
            min="0.01"
            value={valorBolao}
            onChange={(e) => setValorBolao(e.target.value)}
            error={fieldErrors.valorBolao}
            required
            disabled={!canEdit}
          />
          <Input
            label="Código"
            value={codigoCampanha}
            onChange={(e) => setCodigoCampanha(e.target.value)}
            error={fieldErrors.codigoCampanha}
            required
            disabled={!canEdit}
          />
          <Select
            label="Tipo"
            value={tipoCampanhaId}
            onChange={(e) => setTipoCampanhaId(e.target.value)}
            options={types.map((type) => ({ value: type.id, label: type.descricao }))}
            error={fieldErrors.tipoCampanhaId}
            disabled={!canEdit}
          />
          {canEdit && status !== "ENCERRADA" && (
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: "RASCUNHO", label: "Rascunho" },
                { value: "ABERTA", label: "Aberta" },
                { value: "CANCELADA", label: "Cancelada" },
              ]}
              error={fieldErrors.status}
            />
          )}

          {formError && (
            <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
          )}

          {canEdit && (
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Salvar alterações"}
            </Button>
          )}
        </form>

        {campaign.status === "ABERTA" && (
          <div className="mt-4 border-t border-gray-100 pt-4">
            <Button variant="secondary" onClick={handleEncerrar}>
              Encerrar campanha
            </Button>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Opções</h2>
        <div className="space-y-2">
          {campaign.opcoes.map((option) => (
            <div
              key={option.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span>{option.descricao}</span>
                <Badge status={option.status} />
                {option.ehResultadoFinal && (
                  <span className="text-xs font-medium text-green-700">Resultado final</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {isEncerrada && !isApurada && (
                  <Button
                    variant="secondary"
                    onClick={() => handleApurar(option.id)}
                    data-testid={`mark-final-${option.id}`}
                  >
                    Marcar como final
                  </Button>
                )}
                {canEdit && option.status !== "INATIVA" && !option.ehResultadoFinal && (
                  <Button
                    variant="secondary"
                    onClick={() => handleToggleOption(option.id, option.status)}
                  >
                    Inativar
                  </Button>
                )}
                {canEdit && option.status === "INATIVA" && (
                  <Button
                    variant="secondary"
                    onClick={() => handleToggleOption(option.id, option.status)}
                  >
                    Ativar
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {canEdit && (
          <form onSubmit={handleAddOption} className="mt-4 flex gap-2">
            <Input
              label=""
              placeholder="Nova opção..."
              value={newOptionDesc}
              onChange={(e) => setNewOptionDesc(e.target.value)}
              className="mb-0 flex-1"
            />
            <Button type="submit" variant="secondary" className="self-end">
              Adicionar
            </Button>
          </form>
        )}
      </Card>

      {(isEncerrada || isApurada) && apuracaoResumo && (
        <Card>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Resumo do prêmio</h2>
          <table className="w-full text-sm">
            <tbody>
              <tr className="border-b border-gray-100">
                <td className="py-2 text-gray-600">Apostas confirmadas</td>
                <td className="py-2 text-right">{apuracaoResumo.apostasConfirmadas}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-2 text-gray-600">Total arrecadado</td>
                <td className="py-2 text-right">
                  {formatCurrency(apuracaoResumo.totalArrecadado)}
                </td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-2 text-gray-600">Taxa operacional</td>
                <td className="py-2 text-right">- {formatCurrency(apuracaoResumo.valorTaxa)}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-2 text-gray-600">Vencedores</td>
                <td className="py-2 text-right">{apuracaoResumo.vencedores}</td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-gray-900">Prêmio por vencedor</td>
                <td className="py-2 text-right font-semibold">
                  {formatCurrency(apuracaoResumo.premioPorVencedor)}
                </td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Apostas</h2>
        {bets.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma aposta nesta campanha ainda.</p>
        ) : (
          <div className="space-y-2">
            {bets.map((bet) => (
              <div
                key={bet.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-gray-200 px-3 py-2"
                data-testid={`bet-row-${bet.id}`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-900">{bet.usuario.nome}</span>
                    <Badge status={bet.status} />
                  </div>
                  <p className="text-sm text-gray-500">{bet.usuario.email}</p>
                  <p className="text-sm text-gray-700">
                    Opção: <span className="font-medium">{bet.campanhaOpcao.descricao}</span>
                  </p>
                  <p className="text-sm text-gray-700">
                    Pagamento: {bet.meioPagamento.descricao}
                  </p>
                  {bet.comprovante && <ComprovanteLink filename={bet.comprovante} />}
                </div>
                {bet.status === "PENDENTE" && !isApurada && (
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => handleApproveBet(bet.id)}
                      disabled={betActionId === bet.id}
                      data-testid={`approve-bet-${bet.id}`}
                    >
                      {betActionId === bet.id ? "..." : "Aprovar"}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => handleRejectBet(bet.id)}
                      disabled={betActionId === bet.id}
                      data-testid={`reject-bet-${bet.id}`}
                    >
                      Rejeitar
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Participantes</h2>
        {participants.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum participante nesta campanha ainda.</p>
        ) : (
          <div className="space-y-2">
            {participants.map((participant) => (
              <div
                key={participant.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 px-3 py-2"
              >
                <div>
                  <p className="font-medium text-gray-900">{participant.nome}</p>
                  <p className="text-sm text-gray-500">{participant.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {participant.bloqueado && (
                    <span className="text-xs font-medium text-red-600">Bloqueado</span>
                  )}
                  <Button
                    variant="secondary"
                    onClick={() => handleToggleBlock(participant)}
                    data-testid={`block-${participant.id}`}
                  >
                    {participant.bloqueado ? "Desbloquear" : "Bloquear"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <p className="text-xs text-gray-400">
        Período: {formatDate(campaign.dtInicio)} — {formatDate(campaign.dtFim)}
      </p>
    </div>
  );
}
