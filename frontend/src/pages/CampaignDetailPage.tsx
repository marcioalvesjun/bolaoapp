import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { isUnauthorizedError } from "../api/client";
import { getCampaign } from "../api/campaigns";
import { listPaymentMethods } from "../api/payment-methods";
import Badge from "../components/Badge";
import CampaignBetForm from "../components/CampaignBetForm";
import Card from "../components/Card";
import type { CampaignDetail, PaymentMethod } from "../types";
import { formatCurrency, formatDate } from "../utils/format";

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const campaignId = Number(id);
    if (!campaignId) {
      setError("Campanha inválida");
      setLoading(false);
      return;
    }

    Promise.all([getCampaign(campaignId), listPaymentMethods()])
      .then(([campaignData, methods]) => {
        setCampaign(campaignData);
        setPaymentMethods(methods);
      })
      .catch((err) => {
        if (isUnauthorizedError(err)) return;
        setError(err instanceof Error ? err.message : "Erro ao carregar campanha");
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <p className="text-gray-500">Carregando campanha...</p>;
  }

  if (error || !campaign) {
    return (
      <div>
        <p className="text-red-600">{error ?? "Campanha não encontrada"}</p>
        <Link to="/" className="mt-2 inline-block text-sm text-blue-600 hover:underline">
          Voltar para campanhas
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-block text-sm text-blue-600 hover:underline">
        ← Voltar para campanhas
      </Link>

      <Card>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold text-gray-900">{campaign.nome}</h1>
          <Badge status={campaign.status} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-gray-500">
          <span>Código: {campaign.codigoCampanha}</span>
          <span>Valor bolão: {formatCurrency(campaign.valorBolao)}</span>
          <span>Início: {formatDate(campaign.dtInicio)}</span>
          <span>Encerra: {formatDate(campaign.dtFim)}</span>
        </div>
        {campaign.isOwner && (
          <Link
            to={`/my-campaigns/${campaign.id}/edit`}
            className="mt-3 inline-block text-sm font-medium text-blue-600 hover:underline"
          >
            Gerenciar campanha
          </Link>
        )}
      </Card>

      <CampaignBetForm
        key={campaign.id}
        campaign={campaign}
        paymentMethods={paymentMethods}
      />
    </div>
  );
}
