import mysql from "mysql2/promise";
import "./env";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Falta DATABASE_URL en .env");

export const db = mysql.createPool({
  uri: url,
  dateStrings: true,
  allowPublicKeyRetrieval: true,
  charset: "utf8mb4",
});