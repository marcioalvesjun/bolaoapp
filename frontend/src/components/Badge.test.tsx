import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Badge, { getStatusLabel } from "./Badge";

describe("Badge", () => {
  it("exibe o rótulo traduzido do status", () => {
    render(<Badge status="ABERTA" />);
    expect(screen.getByText("Aberta")).toBeInTheDocument();
  });

  it("getStatusLabel retorna rótulo conhecido", () => {
    expect(getStatusLabel("CONFIRMADA")).toBe("Confirmada");
  });
});
