import { nombreDeEscalon } from '@/shared/model/escalones';
import type { VozDelInforme } from '../api/esquemas';

/**
 * The voice half of the weekly report, in the learner's words
 * (backend ADR 0057).
 *
 * Pure: every sentence the card shows is decided and tested here. The
 * figures are the server's; this only words them.
 */

/** 1,3 rather than 1.3: Spanish writes decimals with a comma. */
export function conComa(n: number): string {
  return (Math.round(n * 10) / 10).toString().replace('.', ',');
}

function plural(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

/** How much they spoke. A silent week is said, not hidden. */
export function lineaDeVoz(v: VozDelInforme): string {
  if (v.llamadas === 0) return 'No hablaste con el coach esa semana.';
  return `Hablaste ${plural(v.minutosHablados, 'minuto', 'minutos')} en ${plural(v.llamadas, 'llamada', 'llamadas')}.`;
}

/** Tolls paid, and those left half-way. Null when there were none. */
export function lineaDePeajes(v: VozDelInforme): string | null {
  const { peajesPagados: p, peajesAbandonados: a } = v;
  if (p === 0 && a === 0) return null;
  const aMedias = a > 0 ? `${plural(a, 'peaje', 'peajes')} a medias` : '';
  if (p === 0) return `${aMedias}.`;
  const pagados = plural(p, 'peaje pagado', 'peajes pagados');
  return a > 0 ? `${pagados} y ${aMedias}.` : `${pagados}.`;
}

/**
 * One line per rung change, in order. A pinned rung is the learner's
 * choice, not a promotion, and a step down is said kindly. With no
 * change, where they stayed.
 */
export function lineasDeEscalon(v: VozDelInforme): string[] {
  const { cambios, alTerminar } = v.escalon;
  if (cambios.length === 0) {
    return alTerminar === null ? [] : [`Seguiste en el escalón ${alTerminar} · ${nombreDeEscalon(alTerminar)}.`];
  }
  return cambios.map((c) => {
    if (c.porEleccion) return `Elegiste el escalón ${c.a} · ${nombreDeEscalon(c.a)}.`;
    if (c.a > c.de) return `Subiste al escalón ${c.a} · ${nombreDeEscalon(c.a)}.`;
    return `Umbral te bajó al escalón ${c.a} para que respires.`;
  });
}

/** Soft calls are a tool, not a slip: said plainly, never as a step back. */
export function lineaDeSuaves(v: VozDelInforme): string | null {
  if (v.llamadasSuaves === 0) return null;
  return `${plural(v.llamadasSuaves, 'llamada', 'llamadas')} en «hoy más suave».`;
}

export type Comparacion = 'menos' | 'igual' | 'mas';

/** Fewer errors is better. Null when either week has no measured call. */
export function comparacionDeErrores(v: VozDelInforme): Comparacion | null {
  if (v.erroresPor100 === null || v.erroresPor100Anterior === null) return null;
  if (v.erroresPor100 < v.erroresPor100Anterior) return 'menos';
  if (v.erroresPor100 > v.erroresPor100Anterior) return 'mas';
  return 'igual';
}

/** The error rate, against the week before when there is one. */
export function lineaDeErrores(v: VozDelInforme): string | null {
  if (v.erroresPor100 === null) return null;
  const esta = `${conComa(v.erroresPor100)} errores por cada 100 palabras`;
  if (v.erroresPor100Anterior === null) return `${esta}.`;
  return `${esta}. La semana anterior, ${conComa(v.erroresPor100Anterior)}.`;
}

/** One error category: how many, and how often. */
export function lineaDeCategoria(c: VozDelInforme['categorias'][number]): string {
  return `${plural(c.errores, 'error', 'errores')} · ${conComa(c.porCien)} por cada 100 palabras`;
}

export const TENDENCIA: Record<VozDelInforme['tendencias'][number]['estado'], string> = {
  mejorando: 'Mejorando',
  estable: 'Igual',
  empeorando: 'Más errores',
};

/**
 * The questions at the learner's level, and whether they hold the rung.
 * Null with none answered: there is nothing to report, and «0 de 0» is
 * not a result.
 */
export function lineaDePreguntasDelNivel(v: VozDelInforme): string | null {
  const p = v.preguntasDelNivel;
  if (!p || p.respondidas === 0) return null;
  const base = `Preguntas ${p.nivel} de las últimas dos semanas: ${p.correctas} de ${p.respondidas} bien.`;
  return p.frenanLaSubida ? `${base} Para subir de escalón hacen falta 7 de cada 10.` : base;
}
