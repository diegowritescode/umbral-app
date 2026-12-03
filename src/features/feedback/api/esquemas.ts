import { z } from 'zod';

/**
 * The study plan written after a session.
 *
 * `strengths`, `weaknesses` and `plan` are prose, not scores: a
 * learner who has just finished badly does not need another number,
 * they need to know what to do on Tuesday.
 *
 * **This schema was wrong and the screen had never worked.** It
 * declared all three as `string[]`; the server sends objects, and
 * always has:
 *
 *   strengths  [{ area: 'GRAM', note: '…' }]
 *   weaknesses [{ area: 'GRAM', note: '…' }]
 *   plan       [{ title: '…',  detail: '…' }]
 *
 * Zod rejected the response, `pedir` turned that into
 * `respuesta_invalida`, and the learner read «Recibimos una
 * respuesta que no entendimos. Intenta de nuevo.» every single
 * time. Reported from a real phone, then verified against the
 * deployed API: the plan was generated correctly on every attempt
 * and thrown away on arrival — so each retry also paid for another
 * model call.
 *
 * The lesson is this file's own premise. Validating at the boundary
 * turns a wrong shape into a clear failure instead of `undefined is
 * not an object` three screens later — but only if the shape it
 * declares is the shape the server sends, and this one had never
 * been checked against a real response.
 *
 * Both shapes parse now. An object is what the server sends; a bare
 * string is accepted so an older server, or a future one that
 * simplifies, cannot break the screen the same way twice.
 */

/** One bullet: the object the server sends, or a plain line. */
const punto = z.union([
  z.string(),
  z.object({
    /** On `strengths` and `weaknesses`. */
    area: z.string().nullable().optional(),
    note: z.string().nullable().optional(),
    /** On `plan`. */
    title: z.string().nullable().optional(),
    detail: z.string().nullable().optional(),
  }),
]);

export type Punto = z.infer<typeof punto>;

export const retroalimentacion = z.object({
  /* Optional, all of them. They do arrive on every response the
     deployed API gives today, but a required field is a reason to
     reject a whole plan — and this file has already thrown away a
     working plan once over fields the screen never reads.
     `summary` is the only one shown, and even that renders as
     empty rather than as a failure. */
  id: z.string().nullable().optional(),
  sessionId: z.string().nullable().optional(),
  userId: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  strengths: z.array(punto).nullable().optional(),
  weaknesses: z.array(punto).nullable().optional(),
  plan: z.array(punto).nullable().optional(),
  insights: z
    .object({
      accuracy: z.number().nullable().optional(),
      speedNote: z.string().nullable().optional(),
      avgTimePerQuestionSeconds: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
  generatedAt: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  promptVersion: z.string().nullable().optional(),
});

export type Retroalimentacion = z.infer<typeof retroalimentacion>;

/**
 * One bullet as a line of text.
 *
 * The three lists carry three different shapes and the screen shows
 * them identically, so the flattening happens once here rather than
 * three times in JSX — and can be tested without a renderer.
 *
 * `area` is dropped on purpose: the heading above the list already
 * says what kind of item these are, and «GRAM: no has respondido» on
 * every row of a single-subject session repeats the subject four
 * times.
 */
export function textoDePunto(p: Punto): string {
  if (typeof p === 'string') return p;

  /* A plan item is a title and a detail, and the title alone is too
     terse to act on: «Simulacros de examen» does not say how often.
     Joined with a full stop so it reads as a sentence. */
  if (p.title) return p.detail ? `${p.title}. ${p.detail}` : p.title;

  return p.note ?? p.detail ?? '';
}

/** The list as lines, dropping anything that flattened to nothing. */
export function puntosLegibles(lista: readonly Punto[] | null | undefined): string[] {
  return (lista ?? []).map(textoDePunto).filter((t) => t.trim().length > 0);
}
