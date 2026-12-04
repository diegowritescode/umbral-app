import { z } from 'zod';
import { area, categoriaDeError, letra } from '@/shared/model/ingles';

/**
 * A mistake still outstanding.
 *
 * Carries the right answer and the explanations, like training does
 * and unlike a graded sitting: the whole point of reviewing is to find
 * out why, immediately.
 */
export const errorPendiente = z.object({
  itemId: z.string(),
  area,
  pregunta: z.string(),
  contexto: z.string().nullable(),
  opciones: z.record(z.string(), z.string()),
  respuesta_correcta: letra,
  explicaciones: z.record(z.string(), z.string()).nullable(),
  falladaEn: z.string(),
  /** How many times it was missed, which is why it is near the top. */
  veces: z.number(),
});

export const resumenRepaso = z.object({
  pendientes: z.number(),
  corregidos: z.number(),
  porArea: z.array(z.object({ area, pendientes: z.number() })),
});

export const repaso = z.object({
  pendientes: z.array(errorPendiente),
  resumen: resumenRepaso,
});

/**
 * A slip the learner made out loud, as the server's notebook keeps it:
 * the quote, the fix, why, and how often it has come back (ADR 0052).
 */
export const errorDeHabla = z.object({
  id: z.string(),
  original: z.string(),
  corregido: z.string(),
  explicacion: z.string(),
  categoria: categoriaDeError,
  veces: z.number(),
  repasos: z.number(),
  proximaRevision: z.string(),
  ultimaVezEn: z.string(),
});

export const cuaderno = z.object({
  pendientes: z.array(errorDeHabla),
  resumen: z.object({
    pendientes: z.number(),
    total: z.number(),
    porCategoria: z.array(z.object({ categoria: categoriaDeError, pendientes: z.number() })),
  }),
});

export const repasado = z.object({ id: z.string(), repasos: z.number(), proximaRevision: z.string() });

export type ErrorDeHabla = z.infer<typeof errorDeHabla>;
export type Cuaderno = z.infer<typeof cuaderno>;
export type ErrorPendiente = z.infer<typeof errorPendiente>;
export type Repaso = z.infer<typeof repaso>;
