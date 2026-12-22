import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateAmounts } from "../services/installments.service";
import { validateCreditMoney } from "../validators/credits.validator";

const total = (price: number, down: number, count: number) =>
  calculateAmounts(price, down, count).reduce((sum, amount) => sum + amount, 0);

test("R2: aplica interés simple del 2 % mensual", () => {
  assert.equal(total(400000, 100000, 1), 306000);
  assert.equal(total(400000, 100000, 6), 336000);
  assert.equal(total(400000, 100000, 12), 372000);
});

test("R2: redondea el total al peso", () => {
  assert.equal(total(433333, 100000, 1), 340000); // 339999,66
  assert.equal(total(400025, 100000, 1), 306026); // 306025,50
});

test("la cuota inicial es mayor que cero y menor que el equipo", () => {
  assert.throws(() => validateCreditMoney(400000, 0));
  assert.throws(() => validateCreditMoney(400000, 400000));
  assert.doesNotThrow(() => validateCreditMoney(400000, 100000));
});

test("R2: valor de cada cuota e interés", () => {
  const cases = [
    { price: 400000, count: 1, amount: 306000, interest: 6000 },
    { price: 400000, count: 6, amount: 56000, interest: 36000 },
    { price: 400000, count: 12, amount: 31000, interest: 72000 },
    { price: 433333, count: 1, amount: 340000, interest: 6667 },
    { price: 400025, count: 1, amount: 306026, interest: 6001 },
  ];

  for (const c of cases) {
    const amounts = calculateAmounts(c.price, 100000, c.count);
    const sum = amounts.reduce((a, b) => a + b, 0);

    assert.deepEqual(amounts, Array(c.count).fill(c.amount));
    assert.equal(sum - (c.price - 100000), c.interest);
  }
});
