/**
 * The picker edits a draft, not the blocked selection (backend ADR 0060).
 *
 * The picker writes straight into whatever selection it is given, and
 * every write used to block at once. That made unticking an app the
 * one-tap way out the wait is meant to close. Now it edits `BORRADOR`:
 * what was added goes into the blocked selection at once, and what was
 * removed waits for the ten minutes and the sentence.
 */

/** What the picker edits. */
export const BORRADOR = 'peaje-borrador';

/** Scratch selections for the arithmetic: draft minus blocked, and the reverse. */
export const NUEVAS = 'peaje-nuevas';
export const QUITADAS = 'peaje-quitadas';

/** Items in a selection, whatever kind. Absent counts as empty. */
export function cuentaDe(
  meta: { applicationCount?: number; categoryCount?: number; webDomainCount?: number } | null | undefined,
): number {
  if (!meta) return 0;
  return (meta.applicationCount ?? 0) + (meta.categoryCount ?? 0) + (meta.webDomainCount ?? 0);
}

/** What the picker header says. */
export function textoDelSelector(quitadas: number): string {
  if (quitadas === 0) return 'Marcar bloquea al instante';
  return quitadas === 1
    ? '1 app se suelta tras la espera'
    : `${quitadas} apps se sueltan tras la espera`;
}
