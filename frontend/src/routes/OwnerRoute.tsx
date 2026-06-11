import { useEffect, useState } from "react";
import { Link, Outlet, useParams } from "react-router-dom";
import {
  isApiError,
  isForbiddenError,
  isNotFoundError,
  isUnauthorizedError,
} from "../api/client";
import { getCampaign } from "../api/campaigns";

type RouteState =
  | { kind: "loading" }
  | { kind: "authorized" }
  | { kind: "forbidden" }
  | { kind: "notFound" }
  | { kind: "error"; message: string };

export default function OwnerRoute() {
  const { id } = useParams<{ id: string }>();
  const campaignId = Number(id);
  const [state, setState] = useState<RouteState>({ kind: "loading" });

  useEffect(() => {
    if (!id || Number.isNaN(campaignId)) {
      setState({ kind: "notFound" });
      return;
    }

    getCampaign(campaignId)
      .then((campaign) => {
        if (campaign.isOwner) {
          setState({ kind: "authorized" });
        } else {
          setState({ kind: "forbidden" });
        }
      })
      .catch((err) => {
        if (isUnauthorizedError(err)) return;
        if (isForbiddenError(err)) {
          setState({ kind: "forbidden" });
          return;
        }
        if (isNotFoundError(err)) {
          setState({ kind: "notFound" });
          return;
        }
        const message = isApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : "Erro ao carregar campanha";
        setState({ kind: "error", message });
      });
  }, [campaignId, id]);

  if (state.kind === "loading") {
    return (
      <div className="flex items-center justify-center py-12 text-gray-500">
        Carregando...
      </div>
    );
  }

  if (state.kind === "forbidden") {
    return (
      <div className="py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900">403 — Acesso negado</h1>
        <p className="mt-2 text-gray-600">
          Somente o dono da campanha pode acessar esta página.
        </p>
      </div>
    );
  }

  if (state.kind === "notFound") {
    return (
      <div className="py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900">404 — Campanha não encontrada</h1>
        <p className="mt-2 text-gray-600">A campanha solicitada não existe ou foi removida.</p>
        <Link to="/my-campaigns" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          Voltar para minhas campanhas
        </Link>
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Erro ao carregar campanha</h1>
        <p className="mt-2 text-gray-600">{state.message}</p>
        <Link to="/my-campaigns" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          Voltar para minhas campanhas
        </Link>
      </div>
    );
  }

  return <Outlet />;
}
