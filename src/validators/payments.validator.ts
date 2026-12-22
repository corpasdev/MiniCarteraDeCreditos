import { assertCOP } from "../services/money.rules";
import { todayInColombia } from "../utils/dates";
import { asObject, validateDate, validateText } from "./common.validator";

export function validateAmount(amount: unknown): asserts amount is number {
  assertCOP(amount);

  if (amount === 0) {
    throw new Error("El monto del pago debe ser mayor que cero");
  }
}

export function validatePaymentInput(body: unknown, today: string = todayInColombia()) {
  const data = asObject(body);
  const amount = data.amount;
  validateAmount(amount);

  const paymentDate = validateDate(data.paymentDate, "La fecha del pago");
  if (paymentDate > today) {
    throw new Error("La fecha del pago no puede ser futura");
  }

  const reference =
    data.reference === undefined ? undefined : validateText(data.reference, "La referencia", 80);

  return { amount, paymentDate, reference };
}
