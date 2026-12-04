import type { ErrorDeHabla } from '../api/esquemas';

/**
 * What the Repaso tab says about the spoken half of the notebook.
 *
 * The server decides what is due and in what order; the screen shows a
 * handful and says how many more there are, because a list of twenty
 * corrections is a wall, not a review.
 */

export const EN_PANTALLA = 5;

export function textoDeVeces(veces: number): string {
  if (veces <= 1) return 'Una vez';
  return `${veces} veces`;
}

export function losDeArriba(pendientes: readonly ErrorDeHabla[]): {
  mostrados: ErrorDeHabla[];
  restantes: number;
} {
  return {
    mostrados: pendientes.slice(0, EN_PANTALLA),
    restantes: Math.max(0, pendientes.length - EN_PANTALLA),
  };
}

export function textoDeRestantes(restantes: number): string | null {
  if (restantes <= 0) return null;
  return restantes === 1 ? 'Y uno más cuando repases estos.' : `Y ${restantes} más cuando repases estos.`;
}

/** Nothing to review at all, counting both halves. */
export function nadaQueRepasar(ejercicios: number, habla: number): boolean {
  return ejercicios === 0 && habla === 0;
}
