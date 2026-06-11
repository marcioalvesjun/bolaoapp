import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Input from "./Input";

describe("Input", () => {
  it("renderiza label e mensagem de erro", () => {
    render(<Input label="E-mail" error="E-mail inválido" />);

    expect(screen.getByLabelText("E-mail")).toBeInTheDocument();
    expect(screen.getByText("E-mail inválido")).toBeInTheDocument();
  });
});
