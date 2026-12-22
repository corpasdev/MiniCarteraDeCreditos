import { assertCOP } from "../services/money.rules";
import { asObject, validateDate, validateText } from "./common.validator";

export function validateCreditMoney(devicePrice: unknown, downPayment: unknown): void {
  assertCOP(devicePrice);
  assertCOP(downPayment);

  if (downPayment === 0) {
    throw new Error("La cuota inicial debe ser mayor que cero");
  }

  if (downPayment >= devicePrice) {
    throw new Error("La cuota inicial debe ser menor que el valor del equipo");
  }
}

export function validateNationalId(value: unknown): string {
  if (typeof value !== "string" || !/^\d{6,10}$/.test(value)) {
    throw new Error("La cédula debe tener solo dígitos (6 a 10)");
  }
  return value;
}

export function validateInstallmentCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 12) {
    throw new Error("El número de cuotas debe ser un entero entre 1 y 12");
  }
  return value;
}

export function validateCreditInput(body: unknown) {
  const data = asObject(body);
  validateCreditMoney(data.devicePrice, data.downPayment);

  return {
    nationalId: validateNationalId(data.nationalId),
    clientName: validateText(data.clientName, "El nombre", 120),
    devicePrice: data.devicePrice as number,
    downPayment: data.downPayment as number,
    installmentCount: validateInstallmentCount(data.installmentCount),
    startDate: validateDate(data.startDate, "La fecha de inicio"),
  };
}
