USE mini_cartera_db;
START TRANSACTION;

INSERT INTO clients (id, national_id, name, phone) VALUES
(101,'9000000001','Ana Gómez','3001000001'), (102,'9000000002','Bruno Martínez','3001000002'),
(103,'9000000003','Carla Rodríguez','3001000003'), (104,'9000000004','Diego Ramírez','3001000004'),
(105,'9000000005','Elena Torres','3001000005'), (106,'9000000006','Felipe Castro','3001000006'),
(107,'9000000007','Gloria Vargas','3001000007'), (108,'9000000008','Hugo Moreno','3001000008'),
(109,'9000000009','Irene Salazar','3001000009'), (110,'9000000010','Julio Herrera','3001000010');

-- Las fechas son relativas a hoy para que los estados tengan sentido al cargar
SET @base = DATE_SUB(CURDATE(), INTERVAL 10 DAY);

INSERT INTO credits (id, client_id, device_price, down_payment, installment_count, start_date) VALUES
(101,101,1200000,200000,6,  @base),                               -- al día (nuevo)
(102,102, 800000,100000,6,  DATE_SUB(@base, INTERVAL 2 MONTH)),   -- al día
(103,103,1500000,300000,12, DATE_SUB(@base, INTERVAL 3 MONTH)),   -- al día
(104,104, 400000,100000,6,  DATE_SUB(@base, INTERVAL 3 MONTH)),   -- en mora
(105,105, 900000,150000,4,  DATE_SUB(@base, INTERVAL 2 MONTH)),   -- en mora (sin pagos)
(106,106,2000000,500000,10, DATE_SUB(@base, INTERVAL 4 MONTH)),   -- en mora (abono parcial)
(107,107, 600000,100000,3,  DATE_SUB(@base, INTERVAL 4 MONTH)),   -- terminado
(108,108,1000000,400000,2,  DATE_SUB(@base, INTERVAL 3 MONTH)),   -- terminado
(109,109, 700000,100000,1,  DATE_SUB(@base, INTERVAL 2 MONTH)),   -- terminado
(110,110,1100000,100000,8,  DATE_SUB(@base, INTERVAL 1 MONTH));   -- al día (abono parcial)

-- Plan de cuotas (R2, R3 y R4)
INSERT INTO installments (credit_id, number, due_date, amount)
WITH RECURSIVE numbers AS (
  SELECT 1 AS n UNION ALL SELECT n + 1 FROM numbers WHERE n < 12
),
totals AS (
  SELECT id, start_date, installment_count AS cnt,
         (device_price - down_payment)
         + ROUND((device_price - down_payment) * 2 * installment_count / 100) AS total
    FROM credits WHERE id BETWEEN 101 AND 110
)
SELECT t.id, x.n, DATE_ADD(t.start_date, INTERVAL x.n MONTH),
       IF(x.n < t.cnt, t.total DIV t.cnt, t.total - (t.total DIV t.cnt) * (t.cnt - 1))
  FROM totals t
  JOIN numbers x ON x.n <= t.cnt;

-- Pagos: cada uno se hace 2 días antes del vencimiento indicado
INSERT INTO payments (credit_id, amount, payment_date, reference)
SELECT c.id, p.amount,
       DATE_SUB(DATE_ADD(c.start_date, INTERVAL p.m MONTH), INTERVAL 2 DAY),
       CONCAT(
         'PAY-',
         c.id,
         '-',
         DATE_FORMAT(DATE_SUB(DATE_ADD(c.start_date, INTERVAL p.m MONTH), INTERVAL 2 DAY), '%Y%m%d'),
         '-',
         UPPER(HEX(RANDOM_BYTES(4)))
       )
  FROM credits c
  JOIN (
    SELECT 102 AS credit_id, 130666 AS amount, 1 AS m
    UNION ALL SELECT 102,130666,2
    UNION ALL SELECT 103,124000,1 UNION ALL SELECT 103,124000,2 UNION ALL SELECT 103,124000,3
    UNION ALL SELECT 104, 56000,1 UNION ALL SELECT 104, 56000,2
    UNION ALL SELECT 106,180000,1 UNION ALL SELECT 106,180000,2 UNION ALL SELECT 106,140000,3
    UNION ALL SELECT 107,176666,1 UNION ALL SELECT 107,176666,2 UNION ALL SELECT 107,176668,3
    UNION ALL SELECT 108,312000,1 UNION ALL SELECT 108,312000,2
    UNION ALL SELECT 109,612000,1
    UNION ALL SELECT 110,200000,1
  ) p ON p.credit_id = c.id;

-- Aplicación de cada pago, de la cuota más antigua a la siguiente (R5)
INSERT INTO payment_allocations (payment_id, installment_id, applied_amount)
SELECT p.id, i.id,
       LEAST(p.paid_to, i.due_to) - GREATEST(p.paid_to - p.amount, i.due_to - i.amount)
  FROM (SELECT id, credit_id, amount,
               SUM(amount) OVER (PARTITION BY credit_id ORDER BY payment_date, id) AS paid_to
          FROM payments WHERE credit_id BETWEEN 101 AND 110) p
  JOIN (SELECT id, credit_id, amount,
               SUM(amount) OVER (PARTITION BY credit_id ORDER BY number) AS due_to
          FROM installments WHERE credit_id BETWEEN 101 AND 110) i
    ON i.credit_id = p.credit_id
 WHERE LEAST(p.paid_to, i.due_to) > GREATEST(p.paid_to - p.amount, i.due_to - i.amount);

UPDATE installments i
  JOIN (SELECT installment_id, SUM(applied_amount) AS paid
          FROM payment_allocations GROUP BY installment_id) a ON a.installment_id = i.id
   SET i.paid_amount = a.paid
 WHERE i.credit_id BETWEEN 101 AND 110;

COMMIT;
