import { FormEvent, useEffect, useState } from "react";
import { createCampaignType, listCampaignTypes } from "../api/campaign-types";
import { getValidationFieldErrors, isUnauthorizedError } from "../api/client";
import { createPaymentMethod, listPaymentMethods } from "../api/payment-methods";
import { listUsers, updateUserStatus } from "../api/users";
import Badge from "../components/Badge";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import type { CampaignType, PaymentMethod, SafeUser } from "../types";

export default function AdminPage() {
  const [types, setTypes] = useState<CampaignType[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [newTypeDesc, setNewTypeDesc] = useState("");
  const [newMethodDesc, setNewMethodDesc] = useState("");
  const [newMethodRequiresReceipt, setNewMethodRequiresReceipt] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFieldErrors, setTypeFieldErrors] = useState<Record<string, string>>({});
  const [methodFieldErrors, setMethodFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    const [typesData, methodsData, usersData] = await Promise.all([
      listCampaignTypes(),
      listPaymentMethods(),
      listUsers(),
    ]);
    setTypes(typesData);
    setMethods(methodsData);
    setUsers(usersData);
  }

  useEffect(() => {
    loadAll()
      .catch((err) => {
        if (isUnauthorizedError(err)) return;
        setError(err instanceof Error ? err.message : "Erro ao carregar painel admin");
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleCreateType(e: FormEvent) {
    e.preventDefault();
    if (!newTypeDesc.trim()) return;

    setError(null);
    setTypeFieldErrors({});
    try {
      await createCampaignType(newTypeDesc.trim());
      setNewTypeDesc("");
      await loadAll();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setTypeFieldErrors(getValidationFieldErrors(err));
      setError(err instanceof Error ? err.message : "Erro ao criar tipo");
    }
  }

  async function handleCreateMethod(e: FormEvent) {
    e.preventDefault();
    if (!newMethodDesc.trim()) return;

    setError(null);
    setMethodFieldErrors({});
    try {
      await createPaymentMethod(newMethodDesc.trim(), newMethodRequiresReceipt);
      setNewMethodDesc("");
      await loadAll();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setMethodFieldErrors(getValidationFieldErrors(err));
      setError(err instanceof Error ? err.message : "Erro ao criar meio de pagamento");
    }
  }

  async function handleToggleUserStatus(user: SafeUser) {
    setError(null);
    const nextStatus = user.status === "ATIVO" ? "INATIVO" : "ATIVO";

    try {
      await updateUserStatus(user.id, nextStatus);
      await loadAll();
    } catch (err) {
      if (isUnauthorizedError(err)) return;
      setError(err instanceof Error ? err.message : "Erro ao atualizar usuário");
    }
  }

  if (loading) {
    return <p className="text-gray-500">Carregando painel admin...</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Painel administrativo</h1>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Tipos de campanha</h2>
        <ul className="mb-4 space-y-1 text-sm text-gray-700">
          {types.map((type) => (
            <li key={type.id}>• {type.descricao}</li>
          ))}
        </ul>
        <form onSubmit={handleCreateType} className="flex gap-2">
          <Input
            label=""
            placeholder="Novo tipo..."
            value={newTypeDesc}
            onChange={(e) => setNewTypeDesc(e.target.value)}
            error={typeFieldErrors.descricao}
            className="mb-0 flex-1"
          />
          <Button type="submit" variant="secondary" className="self-end">
            Adicionar
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Meios de pagamento</h2>
        <ul className="mb-4 space-y-2 text-sm">
          {methods.map((method) => (
            <li key={method.id} className="flex items-center gap-2 text-gray-700">
              <span>{method.descricao}</span>
              {method.comprovanteObrigatorio && (
                <span className="text-xs text-gray-500">(comprovante obrigatório)</span>
              )}
            </li>
          ))}
        </ul>
        <form onSubmit={handleCreateMethod} className="space-y-2">
          <Input
            label="Descrição"
            value={newMethodDesc}
            onChange={(e) => setNewMethodDesc(e.target.value)}
            error={methodFieldErrors.descricao}
          />
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={newMethodRequiresReceipt}
              onChange={(e) => setNewMethodRequiresReceipt(e.target.checked)}
            />
            Comprovante obrigatório
          </label>
          {methodFieldErrors.comprovanteObrigatorio && (
            <p className="text-xs text-red-600">{methodFieldErrors.comprovanteObrigatorio}</p>
          )}
          <Button type="submit" variant="secondary">
            Adicionar meio
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Usuários</h2>
        <div className="space-y-2">
          {users.map((user) => (
            <div
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 px-3 py-2"
            >
              <div>
                <p className="font-medium text-gray-900">
                  {user.nome}{" "}
                  <span className="text-xs font-normal text-gray-500">({user.role})</span>
                </p>
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge status={user.status} />
                <Button variant="secondary" onClick={() => handleToggleUserStatus(user)}>
                  {user.status === "ATIVO" ? "Inativar" : "Ativar"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
