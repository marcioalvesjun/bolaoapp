import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";

vi.mock("./api/campaigns", () => ({
  listCampaigns: vi.fn().mockResolvedValue([]),
}));

vi.mock("./api/auth", () => ({
  getMe: vi.fn().mockRejectedValue(new Error("no token")),
  login: vi.fn(),
  register: vi.fn(),
}));

function renderApp(initialRoute = "/") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("App", () => {
  it("renderiza a navegação e a listagem de campanhas", async () => {
    renderApp();

    expect(screen.getByText("Bolão App")).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /campanhas de bolão/i }),
      ).toBeInTheDocument();
    });
  });
});
