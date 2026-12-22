import type { CreditStatus, Installment, InstallmentStatus } from "../types";

const OVERDUE_AFTER_DAYS = 3;
const MS_PER_DAY = 86_400_000;

export function calculateBalance(installments: Installment[]): number {
  return installments.reduce((sum, i) => sum + i.amount - i.paidAmount, 0);
}

export function getInstallmentStatus(installment: Installment, today: string): InstallmentStatus {
  if (installment.paidAmount >= installment.amount) return "paid";

  const daysLate = (Date.parse(today) - Date.parse(installment.dueDate)) / MS_PER_DAY;
  return daysLate > OVERDUE_AFTER_DAYS ? "overdue" : "pending";
}

export function getCreditStatus(installments: Installment[], today: string): CreditStatus {
  if (calculateBalance(installments) === 0) return "completed";

  const hasOverdue = installments.some((i) => getInstallmentStatus(i, today) === "overdue");
  return hasOverdue ? "overdue" : "current";
}