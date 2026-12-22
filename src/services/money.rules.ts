
//Todo el dinero está en pesos colombianos (COP), enteros y sin decimales
export type COP = number;

export function assertCOP(amount: unknown): asserts amount is COP {
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount < 0) {
    throw new Error("El valor debe ser un número entero en COP, sin decimales ni negativos");
  }
}