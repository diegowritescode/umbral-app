import { SELECCION } from './escudo';

/**
 * The free hours: a daily window with no shield (backend ADR 0059).
 *
 * The brief's F2: «de 5 a 10 am (trabajo) el escudo está apagado».
 * Diego works on his motorbike in the morning, and a shield on the
 * apps he needs to work is the app getting in the way of a living.
 *
 * Built on the module's own schedules rather than by lifting and
 * re-applying the manual block from JavaScript: a schedule is kept by
 * the native engine, so it holds with the app closed, after a reboot,
 * and at 10:00 sharp with nobody awake to call `blockSelection`. The
 * schedule blocks the complement: from the end of the free window to
 * its start, crossing midnight.
 *
 * Pure: every decision and every sentence here is tested.
 */

export interface Hora {
  readonly hora: number;
  readonly minuto: number;
}

export interface FranjaLibre {
  readonly desde: Hora;
  readonly hasta: Hora;
}

/** The brief's window. Applied until the learner changes or removes it. */
export const FRANJA_POR_DEFECTO: FranjaLibre = { desde: { hora: 5, minuto: 0 }, hasta: { hora: 10, minuto: 0 } };

/** The schedule's name in the native engine. One, so it can be updated in place. */
export const ACTIVIDAD_HORARIO = 'peaje-horario';

/** The module's floor for a schedule interval (`limits.minIntervalSeconds`, 15 min on Android). */
export const MINUTOS_MINIMOS = 15;

const DIA = 24 * 60;

function minutos(h: Hora): number {
  return h.hora * 60 + h.minuto;
}

/** How long the free window lasts, in minutes, crossing midnight if it must. */
export function minutosLibres(f: FranjaLibre): number {
  return (minutos(f.hasta) - minutos(f.desde) + DIA) % DIA;
}

/** Whether `ahora`, in the phone's own clock, falls in the free window. */
export function enFranjaLibre(f: FranjaLibre | null, ahora: Date): boolean {
  if (!f) return false;
  const m = ahora.getHours() * 60 + ahora.getMinutes();
  const d = minutos(f.desde);
  const h = minutos(f.hasta);
  return d < h ? m >= d && m < h : m >= d || m < h;
}

/** Why this window cannot be used, or null when it can. */
export function problemaDeFranja(f: FranjaLibre): string | null {
  const libres = minutosLibres(f);
  if (libres === 0) return 'El inicio y el fin no pueden ser la misma hora.';
  if (libres < MINUTOS_MINIMOS) return `El horario libre tiene que durar al menos ${MINUTOS_MINIMOS} minutos.`;
  if (DIA - libres < MINUTOS_MINIMOS) return `El bloqueo tiene que durar al menos ${MINUTOS_MINIMOS} minutos al día.`;
  return null;
}

/** The native schedule: block from the end of the free window to its start. */
export function horarioDelBloqueo(f: FranjaLibre) {
  return {
    activityName: ACTIVIDAD_HORARIO,
    selectionId: SELECCION,
    schedule: {
      intervalStart: { hour: f.hasta.hora, minute: f.hasta.minuto },
      intervalEnd: { hour: f.desde.hora, minute: f.desde.minuto },
      repeats: true,
    },
  };
}

/** «5:00», «10:30». */
export function formatoHora(h: Hora): string {
  return `${h.hora}:${h.minuto.toString().padStart(2, '0')}`;
}

/** Half an hour forward or back, round the clock. */
export function moverHora(h: Hora, mediasHoras: number): Hora {
  const m = (((minutos(h) + mediasHoras * 30) % DIA) + DIA) % DIA;
  return { hora: Math.floor(m / 60), minuto: m % 60 };
}

export function textoDeFranja(f: FranjaLibre | null): string {
  if (!f) return 'Sin horario libre: el bloqueo dura todo el día.';
  return `Sin bloqueo de ${formatoHora(f.desde)} a ${formatoHora(f.hasta)}, todos los días.`;
}

/** What the apps card says while the free window is on. */
export function textoDeHorarioLibre(f: FranjaLibre): string {
  return `Horario libre: el escudo vuelve a las ${formatoHora(f.hasta)}`;
}

/**
 * Whether the new window frees any minute the old one kept blocked:
 * less protection, which the cooldown guards (ADR 0060). Removing the
 * window altogether only adds protection.
 */
export function liberaMasTiempo(anterior: FranjaLibre | null, nueva: FranjaLibre | null): boolean {
  if (!nueva) return false;
  for (let m = 0; m < DIA; m += 1) {
    const ahora = new Date(2026, 0, 1, Math.floor(m / 60), m % 60);
    if (enFranjaLibre(nueva, ahora) && !enFranjaLibre(anterior, ahora)) return true;
  }
  return false;
}

/** Reads a stored value; anything malformed is treated as the default, never as «no window». */
export function leerFranjaGuardada(valor: unknown): FranjaLibre | null {
  if (valor === null || typeof valor !== 'object') return FRANJA_POR_DEFECTO;
  const v = valor as { apagada?: unknown; desde?: Hora; hasta?: Hora };
  if (v.apagada === true) return null;
  const valida = (h: unknown): h is Hora =>
    typeof h === 'object' &&
    h !== null &&
    Number.isInteger((h as Hora).hora) &&
    Number.isInteger((h as Hora).minuto) &&
    (h as Hora).hora >= 0 &&
    (h as Hora).hora < 24 &&
    (h as Hora).minuto >= 0 &&
    (h as Hora).minuto < 60;
  if (!valida(v.desde) || !valida(v.hasta)) return FRANJA_POR_DEFECTO;
  const f = { desde: v.desde, hasta: v.hasta };
  return problemaDeFranja(f) ? FRANJA_POR_DEFECTO : f;
}

/** What is stored: the window, or an explicit «off». */
export function franjaParaGuardar(f: FranjaLibre | null): { apagada: true } | FranjaLibre {
  return f ?? { apagada: true };
}

export type EstadoDeLasApps = 'bloqueadas' | 'horario-libre' | 'sin-bloquear';

/**
 * What the apps card says. «Sin bloquear» during the free hours would
 * read as a broken shield and push the learner to «Volver a bloquear»,
 * which would only put the schedule back as it was.
 */
export function estadoDeLasApps(e: {
  readonly bloqueado: boolean;
  readonly horarioActivo: boolean;
  readonly franja: FranjaLibre | null;
  readonly ahora: Date;
}): EstadoDeLasApps {
  if (e.bloqueado) return 'bloqueadas';
  if (e.horarioActivo && enFranjaLibre(e.franja, e.ahora)) return 'horario-libre';
  return 'sin-bloquear';
}

/**
 * Whether the native state disagrees with the chosen free hours and
 * the screen should re-apply.
 *
 * The case that matters is the first launch after the update: the
 * phone holds the old all-day manual block, and the default window
 * exists only in this file until something applies it. A shield the
 * learner took down on purpose (selected apps, nothing blocked, no
 * schedule) is left alone: syncing is not a way to re-block someone.
 */
export function necesitaSincronizar(e: {
  readonly franja: FranjaLibre | null;
  readonly horarioActivo: boolean;
  readonly bloqueado: boolean;
  readonly apps: number;
  readonly listo: boolean;
}): boolean {
  if (e.apps === 0 || !e.listo) return false;
  if (e.franja) return e.bloqueado && !e.horarioActivo;
  return e.horarioActivo;
}
