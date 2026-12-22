import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { CreateCreditInput, Credit, Installment, Payment } from "../types";
import type { NewInstallment } from "../services/installments.service";

type BuildCredit = (clientId: number) => {
  credit: Omit<Credit, "id">;
  installments: NewInstallment[];
};

export async function saveCredit(db: Pool, input: CreateCreditInput, build: BuildCredit) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Crea el cliente o reutiliza el que ya tiene esa cédula
    const [client] = await connection.execute<ResultSetHeader>(
      `INSERT INTO clients (national_id, name, phone) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), phone = VALUES(phone)`,
      [input.nationalId, input.clientName, input.clientPhone],
    );

    const { credit, installments } = build(client.insertId);

    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO credits
         (client_id, device_price, down_payment, installment_count, start_date)
       VALUES (?, ?, ?, ?, ?)`,
      [
        credit.clientId,
        credit.devicePrice,
        credit.downPayment,
        credit.installmentCount,
        credit.startDate,
      ],
    );

    await connection.query(
      "INSERT INTO installments (credit_id, number, due_date, amount, paid_amount) VALUES ?",
      [installments.map((i) => [result.insertId, i.number, i.dueDate, i.amount, i.paidAmount])],
    );

    await connection.commit();
    return { id: result.insertId, ...credit, installments };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

type CreditRow = Credit & { nationalId: string; name: string; phone: string } & RowDataPacket;
type InstallmentRow = Installment & RowDataPacket;
type PaymentRow = Payment & RowDataPacket;

export async function findCredits(db: Pool, nationalId?: string) {
  const [credits] = await db.execute<CreditRow[]>(
    `SELECT c.id, c.client_id AS clientId, c.device_price AS devicePrice,
            c.down_payment AS downPayment, c.installment_count AS installmentCount,
            c.start_date AS startDate, cl.national_id AS nationalId, cl.name, cl.phone
       FROM credits c
       JOIN clients cl ON cl.id = c.client_id
      ${nationalId ? "WHERE cl.national_id = ?" : ""}
      ORDER BY c.id DESC`,
    nationalId ? [nationalId] : [],
  );

  if (credits.length === 0) return [];

  const [installments] = await db.query<InstallmentRow[]>(
    `SELECT id, credit_id AS creditId, number, due_date AS dueDate,
            amount, paid_amount AS paidAmount
       FROM installments
      WHERE credit_id IN (?)
      ORDER BY credit_id, number`,
    [credits.map((c) => c.id)],
  );

  return credits.map(({ nationalId, name, phone, ...credit }) => ({
    credit,
    client: { id: credit.clientId, nationalId, name, phone },
    installments: installments.filter((i) => i.creditId === credit.id),
  }));
}

export async function findCreditById(db: Pool, id: number) {
  const [credits] = await db.execute<CreditRow[]>(
    `SELECT c.id, c.client_id AS clientId, c.device_price AS devicePrice,
            c.down_payment AS downPayment, c.installment_count AS installmentCount,
            c.start_date AS startDate, cl.national_id AS nationalId, cl.name, cl.phone
       FROM credits c
       JOIN clients cl ON cl.id = c.client_id
      WHERE c.id = ?`,
    [id],
  );

  if (!credits[0]) return null;
  const { nationalId, name, phone, ...credit } = credits[0];

  const [installments] = await db.execute<InstallmentRow[]>(
    `SELECT id, credit_id AS creditId, number, due_date AS dueDate,
            amount, paid_amount AS paidAmount
       FROM installments
      WHERE credit_id = ?
      ORDER BY number`,
    [id],
  );

  const [payments] = await db.execute<PaymentRow[]>(
    `SELECT id, credit_id AS creditId, amount, payment_date AS paymentDate,
            reference, created_at AS createdAt
       FROM payments
      WHERE credit_id = ?
      ORDER BY payment_date DESC, id DESC`,
    [id],
  );

  return {
    credit,
    client: { id: credit.clientId, nationalId, name, phone },
    installments,
    payments,
  };
}
