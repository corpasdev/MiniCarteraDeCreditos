import assert from "node:assert/strict";
import { test } from "node:test";
import { todayInColombia } from "../utils/dates";
import { validateCreditInput } from "../validators/credits.validator";
import { validatePaymentInput } from "../validators/payments.validator";

const credit = {
  nationalId: "123456",
  clientName: "Cliente Prueba",
  clientPhone: "3001234567",
  devicePrice: 400000,
  downPayment: 100000,
  installmentCount: 6,
  startDate: "2027-01-31",
};
const payment = { amount: 1, paymentDate: "2027-03-04", reference: "REF-001" };
const today = "2027-03-04";

function check(label: string, run: () => unknown, accepted: boolean) {
  let error = "";
  try {
    run();
  } catch (e) {
    error = (e as Error).message;
  }
  console.log(`${label} -> ${error ? `RECHAZADO: ${error}` : "ACEPTADO"}`);
  assert.equal(error === "", accepted, label);
}

const creditCase = (change: object, accepted: boolean) =>
  check(JSON.stringify(change), () => validateCreditInput({ ...credit, ...change }), accepted);

const paymentCase = (change: object, accepted: boolean) =>
  check(JSON.stringify(change), () => validatePaymentInput({ ...payment, ...change }, today), accepted);

test("R9: cédula", () => {
  for (const nationalId of ["123456", "1234567890"]) creditCase({ nationalId }, true);
  for (const nationalId of ["12345", "12345678901", "12A456", " 123456", 123456]) {
    creditCase({ nationalId }, false);
  }
});

test("R9: cuota inicial", () => {
  creditCase({ downPayment: 399999 }, true);
  for (const downPayment of [400000, 500000, 0, -1]) creditCase({ downPayment }, false);
});

test("R9: número de cuotas", () => {
  for (const installmentCount of [1, 12]) creditCase({ installmentCount }, true);
  for (const installmentCount of [0, 13, 2.5, "6"]) creditCase({ installmentCount }, false);
});

test("R9: monto del pago", () => {
  paymentCase({ amount: 1 }, true);
  for (const amount of [0, -1, 100.5, "100"]) paymentCase({ amount }, false);
});

test("R9: fecha del pago", () => {
  paymentCase({ paymentDate: "2027-03-04" }, true);
  paymentCase({ paymentDate: "2027-03-03" }, true);
  paymentCase({ paymentDate: "2027-03-05" }, false);
  paymentCase({ paymentDate: "2027-02-30" }, false);
  // A las 8:00 p. m. en Colombia todavía es el mismo día
  assert.equal(todayInColombia(new Date("2027-03-05T01:00:00Z")), "2027-03-04");
});

test("R9: teléfono móvil colombiano", () => {
  for (const clientPhone of ["3001234567", "3209876543"]) creditCase({ clientPhone }, true);
  for (const clientPhone of ["6012345678", "300123456", "30012345678", "300123456a", "300 123 456", "", undefined]) {
    creditCase({ clientPhone }, false);
  }
});

test("R9: otros datos recibidos", () => {
  creditCase({ clientName: "   " }, false);
  creditCase({ startDate: "31/01/2027" }, false);
  paymentCase({ reference: "" }, false);
  check("cuerpo vacío", () => validateCreditInput(undefined), false);
});
