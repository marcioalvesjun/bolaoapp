import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listCampaigns } from "../api/campaigns";
import Badge from "../components/Badge";
import Card from "../components/Card";
import type { Campaign } from "../types";
import { formatCurrency, formatDate } from "../utils/format";

export default function CampaignListPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listCampaigns()
      .then(setCampaigns)
      .catch((err) => setError(err instanceof Error ? err.message : "Erro ao carregar campanhas"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-gray-500">Carregando campanhas...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">Campanhas de Bolão</h1>

      {campaigns.length === 0 ? (
        <Card>
          <p className="text-gray-600">Nenhuma campanha disponível no momento.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {campaigns.map((campaign) => (
            <Link key={campaign.id} to={`/campaigns/${campaign.id}`} className="block">
              <Card className="transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">{campaign.nome}</h2>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                      <span>Código: {campaign.codigoCampanha}</span>
                      <span>Valor: {formatCurrency(campaign.valorBolao)}</span>
                      <span>Encerra: {formatDate(campaign.dtFim)}</span>
                    </div>
                  </div>
                  <Badge status={campaign.status} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
