import type { CreditStatus, InstallmentStatus } from "@/types";

export const CREDIT_STATUS_LABELS: Record<CreditStatus, string> = {
  current: "Al día",
  overdue: "En mora",
  completed: "Terminado",
};

// Se usará en el detalle del crédito
export const INSTALLMENT_STATUS_LABELS: Record<InstallmentStatus, string> = {
  pending: "Pendiente",
  overdue: "En mora",
  paid: "Pagada",
};
