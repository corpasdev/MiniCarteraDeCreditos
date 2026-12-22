import assert from "node:assert/strict";
import { test } from "node:test";
import { generateSchedule } from "../services/installments.service";

const dates = (startDate: string, installmentCount: number) =>
  generateSchedule({
    devicePrice: 400000,
    downPayment: 100000,
    installmentCount,
    startDate,
  }).map((i) => i.dueDate);

test("R4: usa el último día del mes y luego recupera el día de inicio", () => {
  assert.deepEqual(dates("2027-01-31", 4), [
    "2027-02-28",
    "2027-03-31",
    "2027-04-30",
    "2027-05-31",
  ]);
});

test("R4: conserva el día y cambia de año", () => {
  assert.deepEqual(dates("2026-11-15", 3), [
    "2026-12-15",
    "2027-01-15",
    "2027-02-15",
  ]);
});

test("R4: respeta el año bisiesto", () => {
  assert.deepEqual(dates("2028-01-30", 2), ["2028-02-29", "2028-03-30"]);
});

test("R4: compra el 30 de enero", () => {
  assert.deepEqual(dates("2027-01-30", 4), [
    "2027-02-28",
    "2027-03-30",
    "2027-04-30",
    "2027-05-30",
  ]);
});
