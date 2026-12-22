import assert from "node:assert/strict";
import { test } from "node:test";
import { generateSchedule } from "../services/installments.service";
import { allocatePayment } from "../services/payments.service";
import { getCreditStatus } from "../services/status.rules";

const schedule = generateSchedule({
  devicePrice: 400000,
  downPayment: 100000,
  installmentCount: 4,
  startDate: "2027-01-31",
}).map((i) => ({ ...i, id: i.number, creditId: 1 }));

test("R8: los días de mora se cuentan desde el 28 de febrero", () => {
  assert.equal(schedule[0].dueDate, "2027-02-28");

  const cases = [
    ["2027-02-28", "current"],
    ["2027-03-01", "current"],
    ["2027-03-02", "current"],
    ["2027-03-03", "current"],
    ["2027-03-04", "overdue"],
  ] as const;

  for (const [today, expected] of cases) {
    const status = getCreditStatus(schedule, today);
    console.log(`${today}: ${status}`);
    assert.equal(status, expected);
  }
});

test("R8: abono parcial, cuota pagada y crédito terminado", () => {
  const today = "2027-03-04";
  const amount = schedule[0].amount;

  const partial = allocatePayment(amount - 1, schedule).installments;
  assert.equal(getCreditStatus(partial, today), "overdue");

  const firstPaid = allocatePayment(amount, schedule).installments;
  assert.equal(getCreditStatus(firstPaid, today), "current");

  const total = schedule.reduce((sum, i) => sum + i.amount, 0);
  const allPaid = allocatePayment(total, schedule).installments;
  assert.equal(getCreditStatus(allPaid, today), "completed");
});
