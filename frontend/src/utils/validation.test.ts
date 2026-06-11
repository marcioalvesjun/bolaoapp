import { describe, expect, it } from "vitest";
import { validateCampaignDates } from "./validation";

describe("validateCampaignDates", () => {
  it("retorna null quando dt_fim >= dt_inicio", () => {
    expect(validateCampaignDates("2026-06-01", "2026-06-30")).toBeNull();
    expect(validateCampaignDates("2026-06-01", "2026-06-01")).toBeNull();
  });

  it("retorna erro quando dt_fim < dt_inicio", () => {
    expect(validateCampaignDates("2026-06-30", "2026-06-01")).toBe(
      "Data fim deve ser maior ou igual à data início",
    );
  });

  it("retorna null quando alguma data está vazia", () => {
    expect(validateCampaignDates("", "2026-06-01")).toBeNull();
    expect(validateCampaignDates("2026-06-01", "")).toBeNull();
  });
});
