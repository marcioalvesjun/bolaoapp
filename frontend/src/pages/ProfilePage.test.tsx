import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { setToken, clearToken } from "../api/token";
import { AuthProvider } from "../context/AuthContext";
import ProfilePage, { validatePasswordConfirmation } from "./ProfilePage";

vi.mock("../api/auth", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock("../api/users", () => ({
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
}));

import * as authApi from "../api/auth";
import * as usersApi from "../api/users";

const mockUser = {
  id: 1,
  nome: "Marcio",
  cpf: "12345678901",
  email: "marcio@email.com",
  role: "USER" as const,
  status: "ATIVO" as const,
};

function renderProfile() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ProfilePage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("validatePasswordConfirmation", () => {
  it("retorna erro quando senhas não conferem", () => {
    expect(validatePasswordConfirmation("abc123", "xyz789")).toBe(
      "A confirmação da senha não confere",
    );
  });

  it("retorna null quando senhas conferem", () => {
    expect(validatePasswordConfirmation("abc123", "abc123")).toBeNull();
  });
});

describe("ProfilePage", () => {
  beforeEach(() => {
    setToken("fake-token");
    vi.mocked(authApi.getMe).mockResolvedValue(mockUser);
  });

  afterEach(() => {
    clearToken();
    vi.clearAllMocks();
  });

  it("valida confirmação de senha no client antes de chamar a API", async () => {
    const user = userEvent.setup();

    renderProfile();

    await waitFor(() => {
      expect(screen.getByTestId("profile-name")).toHaveValue("Marcio");
    });

    await user.type(screen.getByTestId("current-password"), "atual123");
    await user.type(screen.getByTestId("new-password"), "nova123");
    await user.type(screen.getByTestId("confirm-password"), "outra123");
    await user.click(screen.getByTestId("save-password"));

    expect(screen.getByText("A confirmação da senha não confere")).toBeInTheDocument();
    expect(usersApi.changePassword).not.toHaveBeenCalled();
  });
});
