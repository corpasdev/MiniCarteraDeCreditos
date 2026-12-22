CREATE DATABASE IF NOT EXISTS mini_cartera_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE mini_cartera_db;

CREATE TABLE clients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  national_id VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL
);

CREATE TABLE credits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id INT NOT NULL,
  device_price BIGINT NOT NULL,
  down_payment BIGINT NOT NULL,
  installment_count INT NOT NULL,
  start_date DATE NOT NULL,
  FOREIGN KEY (client_id) REFERENCES clients(id),
  CHECK (down_payment >= 0 AND down_payment < device_price),
  CHECK (installment_count BETWEEN 1 AND 12)
);

CREATE TABLE installments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  credit_id INT NOT NULL,
  number INT NOT NULL,
  due_date DATE NOT NULL,
  amount BIGINT NOT NULL,
  paid_amount BIGINT NOT NULL DEFAULT 0,
  UNIQUE (credit_id, number),
  FOREIGN KEY (credit_id) REFERENCES credits(id),
  CHECK (paid_amount BETWEEN 0 AND amount)
);

CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  credit_id INT NOT NULL,
  amount BIGINT NOT NULL,
  payment_date DATE NOT NULL,
  reference VARCHAR(80) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (credit_id) REFERENCES credits(id),
  CHECK (amount > 0)
);

CREATE TABLE payment_allocations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  payment_id INT NOT NULL,
  installment_id INT NOT NULL,
  applied_amount BIGINT NOT NULL,
  FOREIGN KEY (payment_id) REFERENCES payments(id),
  FOREIGN KEY (installment_id) REFERENCES installments(id),
  CHECK (applied_amount > 0)
);