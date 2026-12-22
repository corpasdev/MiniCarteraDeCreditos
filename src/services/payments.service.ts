import { randomBytes } from "node:crypto";
import type { CreatePaymentInput, Installment, Payment } from "../types";
import { calculateBalance } from "./status.rules";

export function generatePaymentReference(creditId: number, paymentDate: string): string {
  const datePart = paymentDate.replaceAll("-", "");
  const hex = randomBytes(4).toString("hex").toUpperCase();
  return `PAY-${creditId}-${datePart}-${hex}`;
}

export function checkReference(reference: string, payments: Payment[]): Payment | undefined {
  return payments.find((p) => p.reference === reference);
}

export function createAllocation(installment: Installment, appliedAmount: number) {
  return { installmentId: installment.id, installmentNumber: installment.number, appliedAmount };
}

// primero la cuota pendiente más antigua
export function allocatePayment(amount: number, installments: Installment[]) {
  let remaining = amount;
  const allocations: ReturnType<typeof createAllocation>[] = [];

  const updated = [...installments]
    .sort((a, b) => a.number - b.number)
    .map((installment) => {
      const applied = Math.min(remaining, installment.amount - installment.paidAmount);
      if (applied <= 0) return installment;

      remaining -= applied;
      allocations.push(createAllocation(installment, applied));
      return { ...installment, paidAmount: installment.paidAmount + applied };
    });

  return { allocations, installments: updated };
}

export function registerPayment(
  creditId: number,
  input: CreatePaymentInput,
  installments: Installment[],
  existingPayments: Payment[],
) {
  const reference = input.reference ?? generatePaymentReference(creditId, input.paymentDate);

  // se revisa antes que el saldo para admitir reenvíos
  const existing = checkReference(reference, existingPayments);
  if (existing) return { duplicated: true as const, payment: existing };

  // no se acepta un pago mayor que el saldo
  const balance = calculateBalance(installments);
  if (input.amount > balance) {
    throw new Error(`El pago supera el saldo pendiente del crédito ($${balance})`);
  }

  return {
    duplicated: false as const,
    payment: { creditId, amount: input.amount, paymentDate: input.paymentDate, reference },
    ...allocatePayment(input.amount, installments),
  };
}
