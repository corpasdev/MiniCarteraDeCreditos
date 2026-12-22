export type InstallmentStatus = "pending" | "overdue" | "paid";

export interface Installment {
  id: number;
  creditId: number;
  number: number;
  dueDate: string; // YYYY-MM-DD
  amount: number;
  paidAmount: number;
}

// El estado se calcula al consultar
export interface InstallmentWithStatus extends Installment {
  status: InstallmentStatus;
}