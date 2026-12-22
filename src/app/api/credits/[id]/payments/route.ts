import { NextResponse } from "next/server";
import { db } from "@/config/database";
import { PaymentError, savePayment } from "@/data/payments";
import { validatePaymentInput } from "@/validators/payments.validator";

const fail = (error: string, status: number) =>
  NextResponse.json({ success: false, error }, { status });

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  if (!/^[1-9]\d{0,9}$/.test(params.id)) {
    return fail("El id del crédito debe ser un número entero positivo", 400);
  }

  let input: ReturnType<typeof validatePaymentInput>;
  try {
    input = validatePaymentInput(await request.json());
  } catch (error) {
    const message = error instanceof SyntaxError ? "JSON inválido" : (error as Error).message;
    return fail(message, 400);
  }

  try {
    const data = await savePayment(db, Number(params.id), input);
    return NextResponse.json({ success: true, data }, { status: data.duplicated ? 200 : 201 });
  } catch (error) {
    if (error instanceof PaymentError) return fail(error.message, error.status);

    console.error(error);
    return fail("No se pudo registrar el pago", 500);
  }
}
