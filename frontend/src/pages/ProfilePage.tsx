import { FormEvent, useEffect, useState } from "react";
import { getValidationFieldErrors, isSessionExpiredError } from "../api/client";
import { changePassword, updateProfile } from "../api/users";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import { useAuth } from "../context/AuthContext";

export function validatePasswordConfirmation(
  senhaNova: string,
  confirmarSenha: string,
): string | null {
  if (senhaNova !== confirmarSenha) {
    return "A confirmação da senha não confere";
  }
  return null;
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileFieldErrors, setProfileFieldErrors] = useState<Record<string, string>>({});
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [senhaAtual, setSenhaAtual] = useState("");
  const [senhaNova, setSenhaNova] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<Record<string, string>>({});
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setNome(user.nome);
      setEmail(user.email);
    }
  }, [user]);

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileFieldErrors({});
    setProfileSuccess(null);
    setProfileLoading(true);

    try {
      const updated = await updateProfile({ nome, email });
      updateUser(updated);
      setProfileSuccess("Perfil atualizado com sucesso!");
    } catch (err) {
      if (isSessionExpiredError(err)) return;
      setProfileFieldErrors(getValidationFieldErrors(err));
      setProfileError(err instanceof Error ? err.message : "Erro ao atualizar perfil");
    } finally {
      setProfileLoading(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordFieldErrors({});
    setPasswordSuccess(null);

    const confirmationError = validatePasswordConfirmation(senhaNova, confirmarSenha);
    if (confirmationError) {
      setPasswordError(confirmationError);
      return;
    }

    setPasswordLoading(true);

    try {
      await changePassword({ senhaAtual, senhaNova });
      setPasswordSuccess("Senha alterada com sucesso!");
      setSenhaAtual("");
      setSenhaNova("");
      setConfirmarSenha("");
    } catch (err) {
      if (isSessionExpiredError(err)) return;
      setPasswordFieldErrors(getValidationFieldErrors(err));
      setPasswordError(err instanceof Error ? err.message : "Erro ao alterar senha");
    } finally {
      setPasswordLoading(false);
    }
  }

  if (!user) {
    return null;
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Meu Perfil</h1>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Meus dados</h2>
        <form onSubmit={handleProfileSubmit}>
          <Input
            label="Nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            error={profileFieldErrors.nome}
            required
            data-testid="profile-name"
          />
          <Input
            label="E-mail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={profileFieldErrors.email}
            required
            data-testid="profile-email"
          />
          {profileError && (
            <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {profileError}
            </p>
          )}
          {profileSuccess && (
            <p className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
              {profileSuccess}
            </p>
          )}
          <Button type="submit" disabled={profileLoading} data-testid="save-profile">
            {profileLoading ? "Salvando..." : "Salvar perfil"}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Alterar senha</h2>
        <form onSubmit={handlePasswordSubmit}>
          <Input
            label="Senha atual"
            type="password"
            value={senhaAtual}
            onChange={(e) => setSenhaAtual(e.target.value)}
            error={passwordFieldErrors.senhaAtual}
            required
            data-testid="current-password"
          />
          <Input
            label="Nova senha"
            type="password"
            value={senhaNova}
            onChange={(e) => setSenhaNova(e.target.value)}
            error={passwordFieldErrors.senhaNova}
            required
            minLength={6}
            data-testid="new-password"
          />
          <Input
            label="Confirmar nova senha"
            type="password"
            value={confirmarSenha}
            onChange={(e) => setConfirmarSenha(e.target.value)}
            required
            data-testid="confirm-password"
          />
          {passwordError && (
            <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {passwordError}
            </p>
          )}
          {passwordSuccess && (
            <p className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
              {passwordSuccess}
            </p>
          )}
          <Button type="submit" disabled={passwordLoading} data-testid="save-password">
            {passwordLoading ? "Alterando..." : "Alterar senha"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
