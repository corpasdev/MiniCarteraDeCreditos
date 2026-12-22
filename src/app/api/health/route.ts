import { NextResponse } from "next/server";
import { db } from "@/config/database";

export async function GET() {
  try {
    await db.query("SELECT 1");
    return NextResponse.json({
      success: true,
      data: "Conexión a la base de datos correcta",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Sin conexión a la base de datos" },
      { status: 503 }
    );
  }
}
