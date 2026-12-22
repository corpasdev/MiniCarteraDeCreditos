import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateAmounts } from "../services/installments.service";
import { validateCreditMoney } from "../validators/credits.validator";

test("rechaza dinero que no sea un entero", () => {
  assert.throws(() => validateCreditMoney(1000000.5, 200000));
  assert.throws(() => validateCreditMoney(1000000, "200000"));
});

test("genera cuotas enteras que suman el total", () => {
  const amounts = calculateAmounts(1000000, 200000, 3);

  assert.deepEqual(amounts, [282666, 282666, 282668]);
  assert.equal(
    amounts.reduce((a, b) => a + b, 0),
    848000,
  );
});
