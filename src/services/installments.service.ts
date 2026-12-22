import type { Credit, Installment } from "../types";

const MONTHLY_INTEREST_PERCENT = 2;

export type NewInstallment = Omit<Installment, "id" | "creditId">;

// conserva el día; si no existe en el mes, usa el último día
export function calculateDueDate(startDate: string, monthsAfter: number): string {
  const [year, month, day] = startDate.split("-").map(Number);
  const monthIndex = month - 1 + monthsAfter;
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  return new Date(Date.UTC(year, monthIndex, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

// interés simple y ajuste en la última cuota
export function calculateAmounts(devicePrice: number, downPayment: number, count: number): number[] {
  const financed = devicePrice - downPayment;
  const total = financed + Math.round((financed * MONTHLY_INTEREST_PERCENT * count) / 100);
  const base = Math.floor(total / count);

  const amounts = Array<number>(count).fill(base);
  amounts[count - 1] = total - base * (count - 1);
  return amounts;
}

export function generateSchedule(credit: Omit<Credit, "id" | "clientId">): NewInstallment[] {
  const amounts = calculateAmounts(credit.devicePrice, credit.downPayment, credit.installmentCount);

  return amounts.map((amount, index) => ({
    number: index + 1,
    dueDate: calculateDueDate(credit.startDate, index + 1),
    amount,
    paidAmount: 0,
  }));
}