/**
 * The wait before lowering protection (backend ADR 0060).
 *
 * The brief's F2: lowering protection costs ten minutes and saying
 * «I'm choosing to skip my practice today» out loud. Nothing on a
 * phone the learner owns can stop them; this turns the choice into a
 * wait and a sentence they hear themselves say, instead of a tap.
 *
 * Its own feature, apart from `bloqueo`, because confirming the
 * sentence is a request to the server, and `bloqueo` makes none: its
 * test `el-uso-no-viaja` keeps anything about the learner's apps on
 * the phone by keeping the network out of that feature altogether.
 * What is being lowered is the caller's type, `A`, opaque here.
 *
 * Pure: every rule here is executed by the tests.
 */

export const FRASE_DE_SALIDA = "I'm choosing to skip my practice today";

/** The wait, from the request. */
export const ESPERA_MS = 10 * 60 * 1000;

/** How long a finished wait stays usable. Past it, the request expires. */
export const VIGENCIA_MS = 30 * 60 * 1000;

/** The longest recording the app sends. The sentence takes about three seconds. */
export const SEGUNDOS_MAXIMOS_DE_GRABACION = 10;

export interface Solicitud<A> {
  readonly accion: A;
  /** Epoch milliseconds. */
  readonly pedidaEn: number;
}

export type FaseDeEspera =
  | { readonly fase: 'esperando'; readonly faltanMs: number; readonly listaEn: number }
  | { readonly fase: 'lista'; readonly venceEn: number }
  | { readonly fase: 'vencida' };

export function faseDe(s: Solicitud<unknown>, ahora: number): FaseDeEspera {
  const listaEn = s.pedidaEn + ESPERA_MS;
  const venceEn = listaEn + VIGENCIA_MS;
  /* A clock set backwards would put the request in the future and the
     wait would never end; it starts over from now instead. */
  if (ahora < s.pedidaEn) return { fase: 'esperando', faltanMs: ESPERA_MS, listaEn: ahora + ESPERA_MS };
  if (ahora < listaEn) return { fase: 'esperando', faltanMs: listaEn - ahora, listaEn };
  if (ahora < venceEn) return { fase: 'lista', venceEn };
  return { fase: 'vencida' };
}

/** «Faltan 7 min», «Falta 1 min», «Faltan 40 s». */
export function textoDeFaltan(ms: number): string {
  const s = Math.ceil(ms / 1000);
  if (s < 60) return `Faltan ${s} s`;
  const m = Math.ceil(s / 60);
  return m === 1 ? 'Falta 1 min' : `Faltan ${m} min`;
}

/** «14:32», in the phone's clock. */
export function textoDeHora(epoch: number): string {
  const d = new Date(epoch);
  return `${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
}

/** Reads a stored request; anything malformed, or an action the caller rejects, is no request. */
export function leerSolicitudGuardada<A>(valor: unknown, leerAccion: (v: unknown) => A | null): Solicitud<A> | null {
  if (!valor || typeof valor !== 'object') return null;
  const v = valor as { accion?: unknown; pedidaEn?: unknown };
  if (typeof v.pedidaEn !== 'number' || !Number.isFinite(v.pedidaEn)) return null;
  const accion = leerAccion(v.accion);
  return accion === null ? null : { accion, pedidaEn: v.pedidaEn };
}
