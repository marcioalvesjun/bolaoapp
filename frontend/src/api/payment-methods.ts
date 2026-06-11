import type { PaymentMethod } from "../types";
import { apiFetch } from "./client";

export function listPaymentMethods(): Promise<PaymentMethod[]> {
  return apiFetch<PaymentMethod[]>("/payment-methods");
}

export function createPaymentMethod(
  descricao: string,
  comprovanteObrigatorio: boolean,
): Promise<PaymentMethod> {
  return apiFetch<PaymentMethod>("/payment-methods", {
    method: "POST",
    body: { descricao, comprovanteObrigatorio },
  });
}
