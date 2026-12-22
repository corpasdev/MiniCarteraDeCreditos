import type { CreatePaymentInput, Installment, Payment } from "../types";
import { calculateBalance } from "./status.rules";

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
  // se revisa antes que el saldo para admitir reenvíos
  const existing = checkReference(input.reference, existingPayments);
  if (existing) return { duplicated: true as const, payment: existing };

  // no se acepta un pago mayor que el saldo
  const balance = calculateBalance(installments);
  if (input.amount > balance) {
    throw new Error(`El pago supera el saldo pendiente del crédito ($${balance})`);
  }

  return {
    duplicated: false as const,
    payment: { creditId, ...input },
    ...allocatePayment(input.amount, installments),
  };
}
