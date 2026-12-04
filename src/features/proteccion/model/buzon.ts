/**
 * Emergencies waiting to be told to the server (backend ADR 0061).
 *
 * An emergency is often spent with no connection: that is when the
 * toll cannot call the coach. So the phone keeps the moment and sends
 * it when it can, with its date, and the report counts it in the week
 * it happened. The server refuses dates older than thirty days, so
 * those are dropped here too.
 */

export const MAXIMO_EN_BUZON = 50;
const TREINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;

/** Adds one moment; keeps the newest and only the last thirty days. */
export function agregarAlBuzon(pendientes: readonly number[], fecha: number): number[] {
  return vigentes([...pendientes, fecha], fecha).slice(-MAXIMO_EN_BUZON);
}

/** What is still worth sending at `ahora`. */
export function vigentes(pendientes: readonly number[], ahora: number): number[] {
  return pendientes
    .filter((f) => Number.isFinite(f) && f >= ahora - TREINTA_DIAS_MS && f <= ahora + 5 * 60 * 1000)
    .sort((a, b) => a - b);
}

/** Reads the stored list; anything malformed is an empty one. */
export function leerBuzon(valor: unknown): number[] {
  return Array.isArray(valor) ? valor.filter((v): v is number => typeof v === 'number') : [];
}
