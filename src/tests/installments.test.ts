import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateAmounts } from "../services/installments.service";

test("R3: la última cuota absorbe la diferencia", () => {
  const amounts = calculateAmounts(400000, 100000, 7);

  assert.deepEqual(amounts, [48857, 48857, 48857, 48857, 48857, 48857, 48858]);
  assert.equal(
    amounts.reduce((a, b) => a + b, 0),
    342000,
  );
});
