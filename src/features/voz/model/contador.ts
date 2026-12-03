/**
 * How much the learner has spoken, counted from the provider's
 * voice-activity events.
 *
 * The provider's VAD marks when the learner starts and stops talking,
 * each with a timestamp on the server's audio clock — milliseconds
 * since the session began. A segment is the span between a start and
 * its stop. The count is the sum of closed segments; an open one shows
 * in the live reading so the number on screen moves while they talk,
 * but it does not count until it closes. The toll is paid with speech
 * that happened, not speech that might still be happening.
 *
 * Pure, with the state passed in and returned, so every edge case has
 * a test: a stop without a start, two starts in a row, an end before
 * its start. These are the cases a real call produces when a packet
 * is late, and they must never make the number jump or go negative.
 */

export interface EstadoDelContador {
  /** Sum of every segment that has both a start and a stop. */
  readonly segmentosCerradosMs: number;
  /** Start of the segment being spoken right now, or null between segments. */
  readonly inicioAbiertoMs: number | null;
}

export const CONTADOR_VACIO: EstadoDelContador = { segmentosCerradosMs: 0, inicioAbiertoMs: null };

/**
 * A start opens a segment.
 *
 * If one is already open, the earlier one is discarded rather than
 * kept: a second start means its stop was never seen, so how long the
 * learner actually spoke is unknown. Counting the gap would pay the
 * toll with silence. Starting fresh never inflates.
 */
export function alEmpezarHabla(estado: EstadoDelContador, audioStartMs: number): EstadoDelContador {
  return { segmentosCerradosMs: estado.segmentosCerradosMs, inicioAbiertoMs: audioStartMs };
}

/**
 * A stop closes the open segment. Without one it is ignored: there is
 * nothing to close, and inventing a start would be inventing speech.
 * An end before its start adds nothing rather than subtracting.
 */
export function alPararHabla(estado: EstadoDelContador, audioEndMs: number): EstadoDelContador {
  if (estado.inicioAbiertoMs === null) return estado;
  const duracion = Math.max(0, audioEndMs - estado.inicioAbiertoMs);
  return { segmentosCerradosMs: estado.segmentosCerradosMs + duracion, inicioAbiertoMs: null };
}

/**
 * Whole seconds spoken.
 *
 * With `ahoraMs` — the current moment on the SAME clock as the events
 * — the open segment is included, which is the live reading. Without
 * it only closed segments count.
 */
export function segundosAcumulados(estado: EstadoDelContador, ahoraMs?: number): number {
  const abierto =
    estado.inicioAbiertoMs !== null && ahoraMs !== undefined
      ? Math.max(0, ahoraMs - estado.inicioAbiertoMs)
      : 0;
  return Math.floor((estado.segmentosCerradosMs + abierto) / 1000);
}

/** Closed segments only. The live reading may show 180 before this says yes. */
export function cumpleObjetivo(estado: EstadoDelContador, objetivoSegundos: number): boolean {
  return estado.segmentosCerradosMs >= objetivoSegundos * 1000;
}

/**
 * Whether the session's ceiling is reached, open segment included: the
 * ceiling is a cost control, so it has to fire while they are still
 * talking rather than once they pause.
 */
export function alcanzaTope(estado: EstadoDelContador, maxSegundos: number, ahoraMs?: number): boolean {
  return segundosAcumulados(estado, ahoraMs) >= maxSegundos;
}
