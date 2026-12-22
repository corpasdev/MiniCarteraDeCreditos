import assert from "node:assert/strict";
import { test } from "node:test";
import { allocatePayment } from "../services/payments.service";
import { calculateBalance } from "../services/status.rules";
import type { Installment } from "../types";

const installment = (number: number): Installment => ({
  id: number,
  creditId: 1,
  number,
  dueDate: `2027-0${number + 1}-15`,
  amount: 100000,
  paidAmount: 0,
});

test("R5: paga la cuota más antigua y pasa el sobrante a la siguiente", () => {
  // En desorden, para comprobar que se ordenan por número
  const installments = [installment(3), installment(1), installment(2)];
  assert.equal(calculateBalance(installments), 300000);

  const result = allocatePayment(150000, installments);

  // Cuánto se aplicó a cada cuota
  assert.deepEqual(
    result.allocations.map((a) => [a.installmentNumber, a.appliedAmount]),
    [
      [1, 100000],
      [2, 50000],
    ],
  );

  // Valor pagado y falta de las cuotas 1, 2 y 3
  assert.deepEqual(
    result.installments.map((i) => i.paidAmount),
    [100000, 50000, 0],
  );
  assert.deepEqual(
    result.installments.map((i) => i.amount - i.paidAmount),
    [0, 50000, 100000],
  );

  assert.equal(calculateBalance(result.installments), 150000);
});
