import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { generatePaymentReference, registerPayment } from "../services/payments.service";
import { calculateBalance } from "../services/status.rules";
import type { CreatePaymentInput, Installment, Payment } from "../types";

export class PaymentError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function findAllocations(connection: PoolConnection, paymentId: number) {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT a.id, a.payment_id AS paymentId, a.installment_id AS installmentId,
            i.number AS installmentNumber, a.applied_amount AS appliedAmount
       FROM payment_allocations a
       JOIN installments i ON i.id = a.installment_id
      WHERE a.payment_id = ?
      ORDER BY i.number`,
    [paymentId],
  );
  return rows;
}

export async function savePayment(
  db: Pool,
  creditId: number,
  input: CreatePaymentInput,
  retry = true,
) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Bloquea el crédito: sus pagos se procesan de uno en uno
    const [credits] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM credits WHERE id = ? FOR UPDATE",
      [creditId],
    );
    if (!credits[0]) throw new PaymentError("Crédito no encontrado", 404);

    const [installments] = await connection.execute<(Installment & RowDataPacket)[]>(
      `SELECT id, credit_id AS creditId, number, due_date AS dueDate,
              amount, paid_amount AS paidAmount
         FROM installments WHERE credit_id = ? ORDER BY number FOR UPDATE`,
      [creditId],
    );

    const reference = input.reference ?? generatePaymentReference(creditId, input.paymentDate);

    const [existing] = await connection.execute<(Payment & RowDataPacket)[]>(
      `SELECT id, credit_id AS creditId, amount, payment_date AS paymentDate,
              reference, created_at AS createdAt
         FROM payments WHERE reference = ?`,
      [reference],
    );

    let result: ReturnType<typeof registerPayment>;
    try {
      result = registerPayment(creditId, { ...input, reference }, installments, existing);
    } catch (error) {
      throw new PaymentError((error as Error).message, 400); // R6
    }

    // R7: la referencia ya existe, no se guarda de nuevo
    if (result.duplicated) {
      if (result.payment.creditId !== creditId) {
        throw new PaymentError("La referencia ya fue usada en otro crédito", 409);
      }
      const allocations = await findAllocations(connection, result.payment.id);
      await connection.commit();

      return {
        duplicated: true,
        payment: result.payment,
        allocations,
        outstandingBalance: calculateBalance(installments),
      };
    }

    const [saved] = await connection.execute<ResultSetHeader>(
      "INSERT INTO payments (credit_id, amount, payment_date, reference) VALUES (?, ?, ?, ?)",
      [creditId, input.amount, input.paymentDate, reference],
    );

    for (const allocation of result.allocations) {
      await connection.execute(
        `INSERT INTO payment_allocations (payment_id, installment_id, applied_amount)
         VALUES (?, ?, ?)`,
        [saved.insertId, allocation.installmentId, allocation.appliedAmount],
      );
      await connection.execute(
        "UPDATE installments SET paid_amount = paid_amount + ? WHERE id = ?",
        [allocation.appliedAmount, allocation.installmentId],
      );
    }

    const allocations = await findAllocations(connection, saved.insertId);
    await connection.commit();

    return {
      duplicated: false,
      payment: { id: saved.insertId, ...result.payment },
      allocations,
      outstandingBalance: calculateBalance(result.installments),
    };
  } catch (error) {
    await connection.rollback();

    // Otro envío guardó la misma referencia al mismo tiempo: se consulta de nuevo
    if (retry && (error as { code?: string }).code === "ER_DUP_ENTRY") {
      return savePayment(db, creditId, input, false);
    }
    throw error;
  } finally {
    connection.release();
  }
}
