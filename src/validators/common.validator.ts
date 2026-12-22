export function asObject(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new Error("El cuerpo debe ser un objeto JSON");
  }
  return body as Record<string, unknown>;
}

export function validateText(value: unknown, field: string, maxLength: number): string {
  const text = typeof value === "string" ? value.trim() : "";

  if (!text || text.length > maxLength) {
    throw new Error(`${field}: dato obligatorio, máximo ${maxLength} caracteres`);
  }
  return text;
}

export function validateDate(value: unknown, field: string): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00Z`);

    // Rechaza fechas que no existen, como 2027-02-30
    if (!Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value) return value;
  }
  throw new Error(`${field} debe ser una fecha válida (YYYY-MM-DD)`);
}
