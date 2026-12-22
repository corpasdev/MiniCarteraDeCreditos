import { NextResponse } from "next/server";
import { db } from "@/config/database";
import { findCredits, saveCredit } from "@/data/credits";
import { createCredit, listCredits } from "@/services/credits.service";
import { todayInColombia } from "@/utils/dates";
import { CREDIT_STATUS_LABELS } from "@/utils/status-labels";
import { validateCreditInput, validateNationalId } from "@/validators/credits.validator";

export async function GET(request: Request) {
  const value = new URL(request.url).searchParams.get("nationalId");
  let nationalId: string | undefined;

  try {
    nationalId = value ? validateNationalId(value) : undefined;
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 400 },
    );
  }

  try {
    const records = await findCredits(db, nationalId);
    const data = listCredits(records, todayInColombia()).map((credit) => ({
      ...credit,
      statusLabel: CREDIT_STATUS_LABELS[credit.status],
    }));

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "No se pudieron listar los créditos" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "El cuerpo debe ser un objeto JSON" },
      { status: 400 },
    );
  }

  let input: ReturnType<typeof validateCreditInput>;
  try {
    input = validateCreditInput(body);
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 400 },
    );
  }

  try {
    const data = await saveCredit(db, input, (clientId) => createCredit(input, clientId));
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "No se pudo guardar el crédito" },
      { status: 500 },
    );
  }
}
