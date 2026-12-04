import type { NivelMcer, RubricaVista, RubricasDeLaFicha } from './contrato';

/**
 * What the rubric card says (ADR 0062). The level is an estimate from
 * two models reading the transcript: every sentence here says so, and
 * none of them ties it to the toll or the rung, because neither reads it.
 */

export const NOMBRE_NIVEL: Readonly<Record<NivelMcer, string>> = {
  A1: 'Inicial',
  A2: 'Básico',
  B1: 'Intermedio',
  B2: 'Intermedio alto',
  C1: 'Avanzado',
  C2: 'Maestría',
};

export const AVISO_RUBRICA =
  'Es una estimación de dos modelos de IA a partir de la transcripción, no un examen oficial. No mira tu pronunciación y no cuenta para el peaje ni para tu escalón.';

export const SIN_RUBRICA =
  'Aparece después de una llamada con suficiente inglés: unas 40 palabras distintas. La evaluación llega uno o dos minutos después de colgar.';

/** The headline: one level, or a range when the two opinions are far apart. */
export function textoDelNivel(r: { nivel: NivelMcer | null; rango: readonly [NivelMcer, NivelMcer] | null }): string {
  if (r.nivel) return r.nivel;
  if (r.rango) return `${r.rango[0]}–${r.rango[1]}`;
  return 'Sin nivel';
}

export function subtituloDelNivel(r: RubricaVista): string {
  if (r.nivel) return NOMBRE_NIVEL[r.nivel];
  if (r.rango) return `Entre ${NOMBRE_NIVEL[r.rango[0]].toLowerCase()} y ${NOMBRE_NIVEL[r.rango[1]].toLowerCase()}`;
  return 'No hubo citas suficientes para dar un nivel';
}

/** How the two opinions related, in words. */
export function lineaDeAcuerdo(r: RubricaVista): string {
  switch (r.acuerdo) {
    case 'coinciden':
      return 'Dos evaluadores distintos llegaron al mismo nivel.';
    case 'cerca':
      return 'Los dos evaluadores quedaron a un nivel; mostramos el más bajo.';
    case 'discrepan':
      return 'Los dos evaluadores no se pusieron de acuerdo; por eso ves un rango y no un nivel.';
    case 'sin_segunda':
      return 'Esta vez solo respondió un evaluador.';
  }
}

export function lineaDeConfianza(r: RubricaVista): string | null {
  if (r.confianza === 'baja') return 'Confianza baja: la llamada dio poco material o faltaron citas.';
  if (r.confianza === 'media') return 'Confianza media.';
  return null;
}

/** «llamada del 4 dic.» in the phone's time zone. */
export function textoDeFecha(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'tu última llamada evaluada';
  return `llamada del ${d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}`;
}

/** Oldest to newest, so it reads like a trail: «B1 · B1 · B2». Null with one call. */
export function rastroDeNiveles(f: RubricasDeLaFicha): string | null {
  if (f.recientes.length < 2) return null;
  return [...f.recientes]
    .reverse()
    .map((r) => textoDelNivel(r))
    .join(' · ');
}

/** The criteria with a level and a quote: one that lost its quotes says so. */
export function criteriosVisibles(r: RubricaVista) {
  return r.criterios.map((c) => ({
    clave: c.criterio,
    nombre: c.nombre,
    nivel: c.nivel ?? '—',
    cita: c.evidencia[0] ?? null,
    razon: c.nivel ? c.razon : 'Sin nivel: el evaluador no citó nada que dijeras de verdad.',
  }));
}
