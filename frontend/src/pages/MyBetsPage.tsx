import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listMyBets } from "../api/bets";
import { isUnauthorizedError } from "../api/client";
import Badge from "../components/Badge";
import Card from "../components/Card";
import ComprovanteLink from "../components/ComprovanteLink";
import type { BetWithRelations } from "../types";
import { formatDateTime } from "../utils/format";

export default function MyBetsPage() {
  const [bets, setBets] = useState<BetWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMyBets()
      .then(setBets)
      .catch((err) => {
        if (isUnauthorizedError(err)) return;
        setError(err instanceof Error ? err.message : "Erro ao carregar apostas");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-gray-500">Carregando apostas...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">Minhas Apostas</h1>

      {bets.length === 0 ? (
        <Card>
          <p className="text-gray-600">Você ainda não fez nenhuma aposta.</p>
          <Link to="/" className="mt-2 inline-block text-sm text-blue-600 hover:underline">
            Ver campanhas
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {bets.map((bet) => (
            <Card key={bet.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    {bet.campanhaOpcao.campanha.nome}
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    Opção: {bet.campanhaOpcao.descricao}
                  </p>
                  <p className="text-sm text-gray-500">
                    Pagamento: {bet.meioPagamento.descricao}
                  </p>
                  <p className="text-sm text-gray-500">
                    Data: {formatDateTime(bet.dtCriacao)}
                  </p>
                  {bet.comprovante && (
                    <div className="mt-2">
                      <ComprovanteLink filename={bet.comprovante} />
                    </div>
                  )}
                  {bet.status === "PENDENTE" && (
                    <p className="mt-2 text-sm text-yellow-700">
                      Aguardando aprovação do organizador
                    </p>
                  )}
                </div>
                <Badge status={bet.status} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
