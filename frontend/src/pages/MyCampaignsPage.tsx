import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { isUnauthorizedError } from "../api/client";
import { listMyCampaigns } from "../api/campaigns";
import Badge from "../components/Badge";
import Button from "../components/Button";
import Card from "../components/Card";
import type { Campaign } from "../types";
import { formatCurrency, formatDate } from "../utils/format";

export default function MyCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMyCampaigns()
      .then(setCampaigns)
      .catch((err) => {
        if (isUnauthorizedError(err)) return;
        setError(err instanceof Error ? err.message : "Erro ao carregar campanhas");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-gray-500">Carregando suas campanhas...</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Minhas campanhas</h1>
        <Link to="/my-campaigns/new">
          <Button>Nova campanha</Button>
        </Link>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {campaigns.length === 0 ? (
        <Card>
          <p className="text-gray-600">Você ainda não criou nenhuma campanha.</p>
          <Link to="/my-campaigns/new" className="mt-3 inline-block">
            <Button variant="secondary">Criar primeira campanha</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {campaigns.map((campaign) => (
            <Card key={campaign.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-gray-900">{campaign.nome}</h2>
                    <Badge status={campaign.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                    <span>Código: {campaign.codigoCampanha}</span>
                    <span>Valor: {formatCurrency(campaign.valorBolao)}</span>
                    <span>Início: {formatDate(campaign.dtInicio)}</span>
                    <span>Fim: {formatDate(campaign.dtFim)}</span>
                  </div>
                </div>
                <Link to={`/my-campaigns/${campaign.id}/edit`}>
                  <Button variant="secondary">Gerenciar</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
