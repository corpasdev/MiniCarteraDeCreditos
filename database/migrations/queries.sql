SET NAMES utf8mb4;
SET @today = DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR); -- fecha de Colombia

-- 1. Saldo pendiente total por estado del crédito
SELECT estado, COUNT(*) AS creditos, SUM(saldo) AS saldo_pendiente
FROM (
  SELECT credit_id,
         SUM(amount - paid_amount) AS saldo,
         CASE
           WHEN SUM(amount - paid_amount) = 0 THEN 'Terminado'
           WHEN SUM(paid_amount < amount AND DATEDIFF(@today, due_date) > 3) > 0 THEN 'En mora'
           ELSE 'Al día'
         END AS estado
  FROM installments
  GROUP BY credit_id
) AS resumen
GROUP BY estado;

-- 2. Clientes con cuotas vencidas hace más de 30 días
SELECT cl.national_id AS cedula,
       cl.name AS cliente,
       MAX(DATEDIFF(@today, i.due_date)) AS dias_atraso,
       SUM(i.amount - i.paid_amount) AS valor_vencido
FROM clients cl
JOIN credits c ON c.client_id = cl.id
JOIN installments i ON i.credit_id = c.id
WHERE i.paid_amount < i.amount
  AND DATEDIFF(@today, i.due_date) > 30
GROUP BY cl.id, cl.national_id, cl.name
ORDER BY dias_atraso DESC;

-- 4. Recaudo por mes
SELECT DATE_FORMAT(payment_date, '%Y-%m') AS mes,
       COUNT(*) AS pagos,
       SUM(amount) AS recaudo
FROM payments
GROUP BY mes
ORDER BY mes;
