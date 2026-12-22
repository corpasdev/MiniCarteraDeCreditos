import { NextResponse } from "next/server";
import { db } from "@/config/database";
import { findCreditById } from "@/data/credits";
import { getCreditDetail } from "@/services/credits.service";
import { todayInColombia } from "@/utils/dates";
import { CREDIT_STATUS_LABELS, INSTALLMENT_STATUS_LABELS } from "@/utils/status-labels";

const fail = (error: string, status: number) =>
  NextResponse.json({ success: false, error }, { status });

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const { id } = params;

  if (!/^[1-9]\d{0,9}$/.test(id)) {
    return fail("El id del crédito debe ser un número entero positivo", 400);
  }

  try {
    const record = await findCreditById(db, Number(id));
    if (!record) return fail("Crédito no encontrado", 404);

    const detail = getCreditDetail(
      record.credit,
      record.client,
      record.installments,
      record.payments,
      todayInColombia(),
    );

    return NextResponse.json({
      success: true,
      data: {
        ...detail,
        statusLabel: CREDIT_STATUS_LABELS[detail.status],
        installments: detail.installments.map((i) => ({
          ...i,
          statusLabel: INSTALLMENT_STATUS_LABELS[i.status],
        })),
      },
    });
  } catch (error) {
    console.error(error);
    return fail("No se pudo consultar el crédito", 500);
  }
}
