import type { Pool, RowDataPacket } from "mysql2/promise";
import type { Client } from "../types";

type ClientRow = RowDataPacket & {
  id: number;
  national_id: string;
  name: string;
  phone: string;
};

export async function findByNationalId(db: Pool, nationalId: string): Promise<Client | null> {
  const [rows] = await db.query<ClientRow[]>(
    "SELECT id, national_id, name, phone FROM clients WHERE national_id = ? LIMIT 1",
    [nationalId],
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    nationalId: row.national_id,
    name: row.name,
    phone: row.phone,
  };
}
