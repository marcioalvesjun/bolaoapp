import { FormEvent, useEffect, useMemo, useState } from "react";
import { createBet } from "../api/bets";
import { isUnauthorizedError } from "../api/client";
import type { CampaignDetail, PaymentMethod } from "../types";
import Button from "./Button";
import Card from "./Card";
import Input from "./Input";
import Select from "./Select";

interface CampaignBetFormProps {
  campaign: CampaignDetail;
  paymentMethods: PaymentMethod[];
  onSuccess?: () => void;
}

export function requiresComprovante(
  paymentMethods: PaymentMethod[],
  selectedPaymentMethodId: string,
): boolean {
  if (!selectedPaymentMethodId) return false;
  const method = paymentMethods.find((m) => m.id === Number(selectedPaymentMethodId));
  return method?.comprovanteObrigatorio ?? false;
}

export default function CampaignBetForm({
  campaign,
  paymentMethods,
  onSuccess,
}: CampaignBetFormProps) {
  const activeOptions = useMemo(
    () => campaign.opcoes.filter((o) => o.status === "ATIVA"),
    [campaign.opcoes],
  );

  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(
    activeOptions[0]?.id ?? null,
  );
  const [paymentMethodId, setPaymentMethodId] = useState("");
  const [comprovante, setComprovante] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedOptionId(activeOptions[0]?.id ?? null);
    setPaymentMethodId("");
    setComprovante(null);
    setFeedback(null);
  }, [campaign.id, activeOptions]);

  const comprovanteRequired = requiresComprovante(paymentMethods, paymentMethodId);
  const canBet = campaign.status === "ABERTA";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!selectedOptionId || !paymentMethodId) {
      setFeedback({ type: "error", message: "Selecione uma opção e um meio de pagamento" });
      return;
    }

    const optionBelongsToCampaign = activeOptions.some((option) => option.id === selectedOptionId);
    if (!optionBelongsToCampaign) {
      setFeedback({ type: "error", message: "Selecione uma opção válida para esta campanha" });
      return;
    }

    if (comprovanteRequired && !comprovante) {
      setFeedback({ type: "error", message: "Comprovante é obrigatório para este meio de pagamento" });
      return;
    }

    setSubmitting(true);

    try {
      await createBet({
        campanhaOpcaoId: selectedOptionId,
        meioPagamentoId: Number(paymentMethodId),
        comprovante: comprovante ?? undefined,
      });
      setFeedback({ type: "success", message: "Aposta registrada com sucesso!" });
      setComprovante(null);
      onSuccess?.();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Erro ao registrar aposta",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <h3 className="mb-3 text-lg font-semibold text-gray-900">Escolha sua opção</h3>

      {activeOptions.length === 0 ? (
        <p className="text-sm text-gray-500">Nenhuma opção ativa disponível.</p>
      ) : (
        <div className="mb-4 space-y-2">
          {activeOptions.map((option) => {
            const selected = selectedOptionId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setSelectedOptionId(option.id)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                  selected
                    ? "border-blue-500 bg-blue-50 text-blue-900"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <span>{option.descricao}</span>
                <span className="text-lg">{selected ? "●" : "○"}</span>
              </button>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <Select
          label="Meio de pagamento"
          placeholder="Selecione..."
          value={paymentMethodId}
          onChange={(e) => {
            setPaymentMethodId(e.target.value);
            setComprovante(null);
          }}
          options={paymentMethods.map((m) => ({
            value: m.id,
            label: m.comprovanteObrigatorio
              ? `${m.descricao} (comprovante obrigatório)`
              : m.descricao,
          }))}
        />

        {comprovanteRequired && (
          <Input
            label="Comprovante (imagem)"
            type="file"
            accept="image/*"
            onChange={(e) => setComprovante(e.target.files?.[0] ?? null)}
            required
          />
        )}

        {feedback && (
          <p
            className={`mb-3 rounded-md px-3 py-2 text-sm ${
              feedback.type === "success"
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {feedback.message}
          </p>
        )}

        <Button type="submit" fullWidth disabled={!canBet || submitting || activeOptions.length === 0}>
          {submitting ? "Enviando..." : canBet ? "Confirmar aposta" : "Campanha não está aberta"}
        </Button>
      </form>
    </Card>
  );
}
