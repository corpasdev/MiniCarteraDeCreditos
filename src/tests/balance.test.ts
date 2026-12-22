import assert from "node:assert/strict";
import { test } from "node:test";
import { registerPayment } from "../services/payments.service";
import { calculateBalance } from "../services/status.rules";
import type { Installment } from "../types";

// Crédito que debe $150.000
const installments = (): Installment[] =>
  [100000, 50000, 0].map((paidAmount, index) => ({
    id: index + 1,
    creditId: 1,
    number: index + 1,
    dueDate: `2027-0${index + 2}-15`,
    amount: 100000,
    paidAmount,
  }));

const payment = (amount: number) => ({
  amount,
  paymentDate: "2027-01-20",
  reference: `REF-${amount}`,
});

test("R6: rechaza un pago mayor que el saldo y no modifica nada", () => {
  const current = installments();

  assert.throws(() => registerPayment(1, payment(150001), current, []), {
    message: "El pago supera el saldo pendiente del crédito ($150000)",
  });

  assert.deepEqual(current, installments());
  assert.equal(calculateBalance(current), 150000);
});

test("R6: acepta un pago igual al saldo", () => {
  const result = registerPayment(1, payment(150000), installments(), []);
  if (result.duplicated) assert.fail("No debía ser un pago duplicado");

  assert.deepEqual(
    result.allocations.map((a) => [a.installmentNumber, a.appliedAmount]),
    [
      [2, 50000],
      [3, 100000],
    ],
  );
  assert.equal(calculateBalance(result.installments), 0);
});
