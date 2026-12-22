import { db } from "@/config/database";
import { findByNationalId } from "@/data/clients";
import { validateNationalId } from "@/validators/credits.validator";

export async function GET(request: Request) {
  const value = new URL(request.url).searchParams.get("nationalId");
  let nationalId: string;

  try {
    nationalId = validateNationalId(value);
  } catch (error) {
    return Response.json({ success: false, error: (error as Error).message }, { status: 400 });
  }

  try {
    const client = await findByNationalId(db, nationalId);

    // data es null cuando el cliente es nuevo
    return Response.json({
      success: true,
      data: client && { nationalId: client.nationalId, name: client.name },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ success: false, error: "No se pudo consultar el cliente" }, { status: 500 });
  }
}
