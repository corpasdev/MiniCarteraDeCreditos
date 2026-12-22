import assert from "node:assert/strict";
import { test } from "node:test";
import { registerPayment } from "../services/payments.service";
import { calculateBalance } from "../services/status.rules";
import type { Installment, Payment } from "../types";

test("R7: una referencia repetida queda registrada una sola vez", () => {
  let installments: Installment[] = [1, 2, 3].map((number) => ({
    id: number,
    creditId: 1,
    number,
    dueDate: `2027-0${number + 1}-15`,
    amount: 100000,
    paidAmount: 0,
  }));
  const payments: Payment[] = [];

  // Simula el guardado que hará la base de datos
  const send = (reference: string) => {
    const input = { amount: 100000, paymentDate: "2027-01-20", reference };
    const result = registerPayment(1, input, installments, payments);

    if (!result.duplicated) {
      payments.push({ id: payments.length + 1, ...result.payment });
      installments = result.installments;
    }
    return result;
  };

  assert.equal(send("REF-001").duplicated, false);
  assert.equal(calculateBalance(installments), 200000);

  const repeated = send("REF-001");
  assert.equal(repeated.duplicated, true);
  assert.deepEqual(repeated.payment, payments[0]);
  assert.equal(payments.length, 1);
  assert.equal(calculateBalance(installments), 200000);

  assert.equal(send("REF-002").duplicated, false);
  assert.equal(payments.length, 2);
  assert.equal(calculateBalance(installments), 100000);
});
