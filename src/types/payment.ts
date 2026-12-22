import type { PaymentAllocation } from "./payment-allocation";

export interface Payment {
  id: number;
  creditId: number;
  amount: number;
  paymentDate: string; // YYYY-MM-DD
  reference: string; // única
  createdAt?: string; // YYYY-MM-DD HH:mm:ss
}

// Datos para registrar un pago
export interface CreatePaymentInput {
  amount: number;
  paymentDate: string;
  reference?: string;
}

// Muestra a qué cuotas se aplicó el dinero
export interface PaymentResult {
  payment: Payment;
  allocations: (PaymentAllocation & { installmentNumber: number })[];
}