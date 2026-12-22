// Fecha de hoy en Colombia, formato YYYY-MM-DD
export function todayInColombia(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
}
