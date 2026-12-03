import type { Mision, Panel } from '../api/esquemas';
import type { Area } from '@/shared/model/ingles';

/**
 * What the dashboard says, as functions over data.
 *
 * The rule that matters most here is the one the web version got
 * wrong: an area nobody has practised is not an area going badly.
 * Both rendered as 0% with an empty bar, which is why a learner who
 * failed one English question could not tell it had been recorded.
 */

export interface FilaArea {
  readonly area: Area;
  /** False when nothing has been answered: unmeasured, not weak. */
  readonly medida: boolean;
  readonly porcentaje: number;
  readonly aciertos: number;
  readonly preguntas: number;
}

export function filasDeArea(panel: Panel): FilaArea[] {
  return [...panel.areaProgress]
    .map((a) => ({
      area: a.area,
      medida: a.questions > 0,
      porcentaje: Math.round(a.accuracy),
      aciertos: Math.round((a.accuracy / 100) * a.questions),
      preguntas: a.questions,
    }))
    .sort((a, b) => {
      /* Measured areas first. The section promises "lo más flojo
         primero", and the unmeasured ones were filling the top of it
         — telling learners to study what they had never tried. */
      if (a.medida !== b.medida) return a.medida ? -1 : 1;
      return a.porcentaje - b.porcentaje;
    });
}

/**
 * The subject to practise next, if there is one worth naming.
 *
 * The dashboard used to carry all five with their percentages. Those
 * moved to «Yo», the tab for looking at yourself, and what belongs on
 * a screen whose only job is getting a learner into practice is the
 * one decision it has to make: which subject.
 *
 * Returns null when nothing has been measured. «Lo más flojo:
 * Matemáticas» said to somebody who has never answered a maths
 * question is not a finding, it is an alphabetical accident — and
 * `filasDeArea` sorts unmeasured areas last for exactly that reason.
 *
 * Also null when every measured area is at 85% or better. At that
 * point the weakest subject is not weak, and naming one anyway turns
 * a dashboard into something that always has a complaint.
 */
export function areaMasFloja(panel: Panel): FilaArea | null {
  const medidas = filasDeArea(panel).filter((f) => f.medida);
  const primera = medidas[0];

  if (!primera) return null;
  if (primera.porcentaje >= UMBRAL_SIN_QUEJA) return null;

  return primera;
}

/** Above this, the weakest subject is not weak enough to name. */
const UMBRAL_SIN_QUEJA = 85;

/** How far through the current level, as a fraction. */
export function avanceDeNivel(panel: Panel): number {
  const meta = panel.level.nextLevelXp;
  if (meta <= 0) return 0;
  return Math.min(1, Math.max(0, panel.level.currentXp / meta));
}

/** Missions still worth doing, the closest to done first. */
export function misionesPendientes(panel: Panel): Mision[] {
  return panel.missions.items
    /* Both conditions, and they agree today.

       The server sends `'done'` or `'pending'`, never `'completed'`
       — `dashboard.service.ts` derives the string from
       `cappedProgress >= mission.target`, so `status` and the
       numbers cannot disagree. This file used to compare against
       `'completed'`, a value that has never existed: the comparison
       was always true, and only `progress < target` was keeping
       finished challenges out of the list.

       Keeping both is deliberate. They are two sources for one
       fact, and a server that later marks one without the other
       should not put a finished challenge back on the list. */
    .filter((m) => m.status !== 'done' && m.progress < m.target)
    .sort((a, b) => b.progress / b.target - a.progress / a.target);
}

/**
 * Whether to show the streak at all.
 *
 * A streak of zero is not an achievement to display; showing "0 días"
 * to someone who has never studied is a reproach, not encouragement.
 */
export function muestraRacha(panel: Panel): boolean {
  return panel.streak.currentDays > 0;
}
