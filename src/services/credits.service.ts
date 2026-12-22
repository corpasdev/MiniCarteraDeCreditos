import type {
  Client,
  CreateCreditInput,
  Credit,
  CreditDetail,
  CreditSummary,
  Installment,
  Payment,
} from "../types";
import { generateSchedule } from "./installments.service";
import { calculateBalance, getCreditStatus, getInstallmentStatus } from "./status.rules";

export function createCredit(input: CreateCreditInput, clientId: number) {
  const credit: Omit<Credit, "id"> = {
    clientId,
    devicePrice: input.devicePrice,
    downPayment: input.downPayment,
    installmentCount: input.installmentCount,
    startDate: input.startDate,
  };

  return { credit, installments: generateSchedule(credit) };
}

export function listCredits(
  records: { credit: Credit; client: Client; installments: Installment[] }[],
  today: string,
  nationalId?: string,
): CreditSummary[] {
  return records
    .filter((r) => !nationalId || r.client.nationalId === nationalId)
    .map((r) => ({
      id: r.credit.id,
      nationalId: r.client.nationalId,
      clientName: r.client.name,
      outstandingBalance: calculateBalance(r.installments),
      status: getCreditStatus(r.installments, today),
    }));
}

export function getCreditDetail(
  credit: Credit,
  client: Client,
  installments: Installment[],
  payments: Payment[],
  today: string,
): CreditDetail {
  return {
    ...credit,
    client,
    outstandingBalance: calculateBalance(installments),
    status: getCreditStatus(installments, today),
    installments: installments.map((i) => ({ ...i, status: getInstallmentStatus(i, today) })),
    payments,
  };
}