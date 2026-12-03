import { describe, expect, it } from 'vitest';
import { puntosLegibles, retroalimentacion, textoDePunto } from './esquemas';

/**
 * The plan's schema, against what the server actually sends.
 *
 * This file exists because the schema was wrong from the day it was
 * written and nothing noticed. It declared `strengths`,
 * `weaknesses` and `plan` as `string[]`; the server sends objects.
 * Zod rejected every response, the screen showed «Recibimos una
 * respuesta que no entendimos» on every attempt, and each attempt
 * still paid for a model call because the request succeeded and
 * only the parsing failed.
 *
 * `RESPUESTA_REAL` below is a verbatim capture from
 * `POST /api/feedback/generate` against the deployed API on
 * 2026-11-29, trimmed only in length. It is the point of the file:
 * a schema tested against a fixture somebody wrote from memory
 * proves that the schema matches the memory.
 */

const RESPUESTA_REAL = {
  id: 'cmx26ea4w013p4i7bdcgennei',
  sessionId: 'cmx26e1m6013c4i7bawkbaxmc',
  userId: 'cmx22jfjg00ml4i7blt7qo2xi',
  summary:
    'El desempeño en la sección de matemáticas no se ha evaluado debido a que no se han respondido preguntas.',
  strengths: [],
  weaknesses: [
    { area: 'GRAM', note: 'No se han respondido preguntas, lo que indica una falta de práctica.' },
  ],
  plan: [
    {
      title: 'Práctica regular de problemas de matemáticas',
      detail: 'Dedicar al menos 30 minutos diarios a resolver ejercicios de matemáticas.',
    },
    {
      title: 'Simulacros de examen',
      detail: 'Realizar 1 simulacro semanal para familiarizarse con el formato y los tiempos.',
    },
  ],
  insights: {
    accuracy: 0,
    speedNote: 'Es necesario establecer un ritmo de práctica constante.',
    avgTimePerQuestionSeconds: 0,
  },
  generatedAt: '2026-11-29T18:31:39.382Z',
  model: 'gpt-4o-mini',
  promptVersion: 'v1',
};

describe('lo que el servidor manda de verdad', () => {
  it('la respuesta capturada del API desplegado pasa el esquema', () => {
    /* The assertion the old schema failed. Everything else in this
       file is detail. */
    const r = retroalimentacion.safeParse(RESPUESTA_REAL);
    expect(r.success, r.success ? '' : JSON.stringify(r.error.issues)).toBe(true);
  });

  it('los puntos llegan como objetos, no como texto', () => {
    /* Pinning the actual shape, so a future «simplification» of
       this schema back to `string[]` fails here instead of on a
       learner's phone. */
    const r = retroalimentacion.parse(RESPUESTA_REAL);
    expect(typeof r.weaknesses?.[0]).toBe('object');
    expect(typeof r.plan?.[0]).toBe('object');
  });
});

describe('un punto se lee como una línea', () => {
  it('una debilidad usa su nota, sin repetir el área', () => {
    /* The heading above the list already says these are weak
       points, and «MAT» on every row of a single-subject session
       repeats the subject four times. */
    expect(textoDePunto({ area: 'GRAM', note: 'Te falta práctica.' })).toBe('Te falta práctica.');
  });

  it('un paso del plan junta título y detalle', () => {
    /* The title alone is too terse to act on: «Simulacros de
       examen» does not say how often. */
    expect(textoDePunto({ title: 'Simulacros', detail: 'Uno por semana.' })).toBe(
      'Simulacros. Uno por semana.',
    );
  });

  it('un paso sin detalle es solo su título', () => {
    expect(textoDePunto({ title: 'Simulacros' })).toBe('Simulacros');
  });

  it('una cadena suelta se usa tal cual', () => {
    /* Accepted so an older server, or a future one that
       simplifies, cannot break this screen the same way twice. */
    expect(textoDePunto('Repasa funciones.')).toBe('Repasa funciones.');
  });

  it('un objeto vacío no revienta: da una línea vacía', () => {
    expect(textoDePunto({})).toBe('');
  });
});

describe('la lista que ve el estudiante', () => {
  it('convierte la respuesta real en líneas legibles', () => {
    const r = retroalimentacion.parse(RESPUESTA_REAL);
    expect(puntosLegibles(r.plan)).toEqual([
      'Práctica regular de problemas de matemáticas. Dedicar al menos 30 minutos diarios a resolver ejercicios de matemáticas.',
      'Simulacros de examen. Realizar 1 simulacro semanal para familiarizarse con el formato y los tiempos.',
    ]);
  });

  it('una lista vacía no produce una sección vacía', () => {
    /* `strengths: []` is what the server sends after a session with
       no answers. An empty heading is worse than no heading. */
    expect(puntosLegibles([])).toEqual([]);
    expect(puntosLegibles(null)).toEqual([]);
    expect(puntosLegibles(undefined)).toEqual([]);
  });

  it('descarta los puntos que se quedan en nada', () => {
    expect(puntosLegibles([{ note: '' }, { title: 'Algo' }, '  '])).toEqual(['Algo']);
  });
});

describe('lo que falta no tumba el plan', () => {
  it('un plan sin id ni sessionId sigue sirviendo', () => {
    /* The old schema required both and the screen reads neither. A
       required field is a reason to reject a whole plan. */
    expect(retroalimentacion.safeParse({ summary: 'Vas bien.' }).success).toBe(true);
  });

  it('un campo nuevo que este build no conoce no lo rechaza', () => {
    /* Zod ignores unknown keys by default; pinned because turning
       this to `.strict()` would break every installed APK the next
       time the server grows a column. */
    expect(
      retroalimentacion.safeParse({ ...RESPUESTA_REAL, campoDelFuturo: 42 }).success,
    ).toBe(true);
  });
});
