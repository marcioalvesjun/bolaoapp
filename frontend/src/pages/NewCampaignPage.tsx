import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { listCampaignTypes } from "../api/campaign-types";
import { isUnauthorizedError, getValidationFieldErrors } from "../api/client";
import { createCampaign } from "../api/campaigns";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import Select from "../components/Select";
import type { CampaignType } from "../types";
import { toApiDate, validateCampaignDates } from "../utils/validation";

export default function NewCampaignPage() {
  const navigate = useNavigate();
  const [types, setTypes] = useState<CampaignType[]>([]);
  const [nome, setNome] = useState("");
  const [dtInicio, setDtInicio] = useState("");
  const [dtFim, setDtFim] = useState("");
  const [taxaOperacional, setTaxaOperacional] = useState("0.1");
  const [valorBolao, setValorBolao] = useState("");
  const [codigoCampanha, setCodigoCampanha] = useState("");
  const [tipoCampanhaId, setTipoCampanhaId] = useState("");
  const [status, setStatus] = useState<"RASCUNHO" | "ABERTA">("RASCUNHO");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    listCampaignTypes()
      .then(setTypes)
      .catch((err) => {
        if (isUnauthorizedError(err)) return;
        setError(err instanceof Error ? err.message : "Erro ao carregar tipos");
      });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const dateError = validateCampaignDates(dtInicio, dtFim);
    if (dateError) {
      setError(dateError);
      return;
    }

    if (!tipoCampanhaId) {
      setError("Selecione um tipo de campanha");
      return;
    }

    setLoading(true);

    try {
      const campaign = await createCampaign({
        nome,
        dtInicio: toApiDate(dtInicio),
        dtFim: toApiDate(dtFim),
        taxaOperacional: Number(taxaOperacional),
        valorBolao: Number(valorBolao),
        codigoCampanha,
        tipoCampanhaId: Number(tipoCampanhaId),
        status,
      });
      navigate(`/my-campaigns/${campaign.id}/edit`);
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setFieldErrors(getValidationFieldErrors(err));
      setError(err instanceof Error ? err.message : "Erro ao criar campanha");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <Link to="/my-campaigns" className="inline-block text-sm text-blue-600 hover:underline">
        ← Minhas campanhas
      </Link>

      <h1 className="text-2xl font-bold text-gray-900">Nova campanha</h1>

      <Card>
        <form onSubmit={handleSubmit}>
          <Input
            label="Nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            error={fieldErrors.nome}
            required
          />
          <Input
            label="Data início"
            type="date"
            value={dtInicio}
            onChange={(e) => setDtInicio(e.target.value)}
            error={fieldErrors.dtInicio}
            required
          />
          <Input
            label="Data fim"
            type="date"
            value={dtFim}
            onChange={(e) => setDtFim(e.target.value)}
            error={fieldErrors.dtFim}
            required
          />
          <Input
            label="Taxa operacional (ex: 0.10 = 10%)"
            type="number"
            step="0.0001"
            min="0"
            max="1"
            value={taxaOperacional}
            onChange={(e) => setTaxaOperacional(e.target.value)}
            error={fieldErrors.taxaOperacional}
            required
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
          />
          <Input
            label="Código da campanha"
            value={codigoCampanha}
            onChange={(e) => setCodigoCampanha(e.target.value)}
            error={fieldErrors.codigoCampanha}
            required
          />
          <Select
            label="Tipo de campanha"
            value={tipoCampanhaId}
            onChange={(e) => setTipoCampanhaId(e.target.value)}
            options={types.map((type) => ({ value: type.id, label: type.descricao }))}
            placeholder="Selecione..."
            error={fieldErrors.tipoCampanhaId}
            required
          />
          <Select
            label="Status inicial"
            value={status}
            onChange={(e) => setStatus(e.target.value as "RASCUNHO" | "ABERTA")}
            options={[
              { value: "RASCUNHO", label: "Rascunho" },
              { value: "ABERTA", label: "Aberta" },
            ]}
            error={fieldErrors.status}
          />

          {error && (
            <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <Button type="submit" disabled={loading}>
            {loading ? "Criando..." : "Criar campanha"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
