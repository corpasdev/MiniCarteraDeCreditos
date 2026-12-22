import type { Client } from "./client";
import type { InstallmentWithStatus } from "./installment";
import type { Payment } from "./payment";

export type CreditStatus = "current" | "overdue" | "completed";

export interface Credit {
  id: number;
  clientId: number;
  devicePrice: number; // valor del equipo, en COP
  downPayment: number; // cuota inicial, en COP
  installmentCount: number; // de 1 a 12
  startDate: string; // YYYY-MM-DD
}

// Datos para crear un crédito
export interface CreateCreditInput {
  nationalId: string;
  clientName: string;
  clientPhone: string;
  devicePrice: number;
  downPayment: number;
  installmentCount: number;
  startDate: string;
}

// Listado de créditos
export interface CreditSummary {
  id: number;
  nationalId: string;
  clientName: string;
  outstandingBalance: number; // calculado
  status: CreditStatus; // calculado
}

// Detalle de un crédito
export interface CreditDetail extends Credit {
  client: Client;
  outstandingBalance: number;
  status: CreditStatus;
  installments: InstallmentWithStatus[];
  payments: Payment[];
}