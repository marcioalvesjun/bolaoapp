import type { Decimal } from "@prisma/client/runtime/library";

export function decimalToNumber(value: Decimal | number | string): number {
  return typeof value === "number" ? value : Number(value);
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}
