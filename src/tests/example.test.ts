import assert from "node:assert/strict";
import { test } from "node:test";
import { generateSchedule } from "../services/installments.service";
import { allocatePayment } from "../services/payments.service";
import { calculateBalance } from "../services/status.rules";

const money = (value: number) => `$${value.toLocaleString("es-CO")}`;

test("Ejemplo completo del enunciado", () => {
  const input = {
    devicePrice: 1200000,
    downPayment: 200000,
    installmentCount: 6,
    startDate: "2027-01-31",
  };
  const paymentAmount = 200000;

  const schedule = generateSchedule(input).map((i) => ({ ...i, id: i.number, creditId: 1 }));
  const financed = input.devicePrice - input.downPayment;
  const total = calculateBalance(schedule);
  const result = allocatePayment(paymentAmount, schedule);
  const balance = calculateBalance(result.installments);

  console.log(`Financiado: ${money(financed)}`);
  console.log(`Total a pagar: ${money(total)}`);
  schedule.forEach((i) => console.log(`Cuota ${i.number}: ${money(i.amount)}`));
  console.log(`Vencimientos: ${schedule.map((i) => i.dueDate).join(", ")}`);

  console.log(`\nPago: ${money(paymentAmount)}`);
  result.allocations.forEach((a) =>
    console.log(`Aplicado a la cuota ${a.installmentNumber}: ${money(a.appliedAmount)}`),
  );
  result.installments.forEach((i) =>
    console.log(
      `Cuota ${i.number}: pagado ${money(i.paidAmount)}, falta ${money(i.amount - i.paidAmount)}`,
    ),
  );
  console.log(`Saldo pendiente: ${money(balance)}`);

  // Comprobaciones de coherencia
  assert.equal(schedule.length, input.installmentCount);
  assert.equal(
    result.allocations.reduce((sum, a) => sum + a.appliedAmount, 0),
    paymentAmount,
  );
  assert.equal(balance, total - paymentAmount);
});
