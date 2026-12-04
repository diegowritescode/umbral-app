import { formatoHora, leerFranjaGuardada, type FranjaLibre } from './franja';

/**
 * What lowers protection, from the blocking side (backend ADR 0060).
 *
 * The wait and the spoken sentence live in `proteccion`, which talks
 * to the server; this feature does not (`el-uso-no-viaja`). So the
 * actions, their names and their validation live here, and the route
 * hands them to the wait. Only `motivoDe` travels: one of three words,
 * nothing about which apps.
 */
export type AccionQueBaja =
  | { readonly tipo: 'quitar-todo' }
  | { readonly tipo: 'franja'; readonly nueva: FranjaLibre | null }
  | { readonly tipo: 'apps' };

/** What the blocking screen needs from the wait, and nothing else. */
export interface EsperaDelBloqueo {
  /** The action waiting, or null. */
  readonly pendiente: AccionQueBaja | null;
  /* «solicitar», not «pedir»: nothing in this feature makes a request
     to the server, and the name says so (`el-uso-no-viaja`). */
  readonly solicitar: (accion: AccionQueBaja) => Promise<void>;
  readonly cancelar: () => Promise<void>;
}

/** The `motivo` the server stores with the event. */
export function motivoDe(a: AccionQueBaja): 'quitar_todo' | 'franja' | 'apps' {
  return a.tipo === 'quitar-todo' ? 'quitar_todo' : a.tipo;
}

/** What the wait card says is about to be lowered. */
export function textoDeAccion(a: AccionQueBaja): string {
  if (a.tipo === 'quitar-todo') return 'Quitar el bloqueo de todas las apps';
  if (a.tipo === 'apps') return 'Soltar las apps que desmarcaste';
  if (!a.nueva) return 'Quitar el horario libre';
  return `Cambiar el horario libre: de ${formatoHora(a.nueva.desde)} a ${formatoHora(a.nueva.hasta)}`;
}

/** Reads a stored action; anything unknown is null. */
export function leerAccionGuardada(valor: unknown): AccionQueBaja | null {
  if (!valor || typeof valor !== 'object') return null;
  const v = valor as { tipo?: unknown; nueva?: unknown };
  if (v.tipo === 'quitar-todo' || v.tipo === 'apps') return { tipo: v.tipo };
  if (v.tipo === 'franja') {
    /* «Off» is stored as null and must stay null: read through the
       window reader it would come back as the default window. */
    return { tipo: 'franja', nueva: v.nueva === null ? null : leerFranjaGuardada(v.nueva) };
  }
  return null;
}
