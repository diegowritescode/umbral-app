import { z } from 'zod';
import { dificultad } from '@/shared/model/ingles';

/**
 * The shape of the learner file the server sends (ADR 0054, 0055, 0056).
 * Here rather than in `api/` so pure rules and their tests can read it
 * without pulling the HTTP client, and React Native with it.
 */

export const sensacion = z.enum(['comoda', 'justa', 'lucha']);
export type Sensacion = z.infer<typeof sensacion>;

/* An unknown value reads as «nothing to wait for», not as a broken file:
   a newer server may add a reason this build does not know. */
export const espera = z.enum(['llamadas', 'dias', 'variedad_de_dias', 'tope', 'preguntas']).nullable().catch(null);
export type Espera = z.infer<typeof espera>;

export const estadoDeTendencia = z.enum(['mejorando', 'estable', 'empeorando', 'sin_evidencia']);
export type EstadoDeTendencia = z.infer<typeof estadoDeTendencia>;

export const ajuste = z.enum(['elegido', 'suave']).nullable();

export const fichaVista = z.object({
  escalon: z.object({ numero: z.number().int(), nombre: z.string(), descripcion: z.string() }),
  automatico: z.number().int(),
  proximaLlamada: z.number().int(),
  ajuste,
  perfil: z.object({
    metas: z.string(),
    sobreMi: z.string(),
    escalonElegido: z.number().int().nullable(),
    suaveHoy: z.boolean(),
  }),
  progreso: z.object({
    ultimas: z.array(sensacion),
    necesarias: z.number().int(),
    desde: z.string().nullable(),
    diasMinimos: z.number().int(),
    espera,
  }),
  focos: z.array(z.object({ categoria: z.string(), nombre: z.string(), porCien: z.number() })),
  tendencias: z.array(z.object({ categoria: z.string(), nombre: z.string(), estado: estadoDeTendencia })),
  llamadasMedidas: z.number().int(),
  /* Optional: a server older than ADR 0056 does not send them. */
  /** The question level of the next call's rung: what «Entrenar» starts on. */
  nivelDePreguntas: dificultad.optional().catch(undefined),
  /** Right answers at the current rung's level, last 20 in 14 days. */
  preguntas: z
    .object({ nivel: dificultad, respondidas: z.number().int(), correctas: z.number().int() })
    .optional()
    .catch(undefined),
});
export type FichaVista = z.infer<typeof fichaVista>;

/** Only what changed; null on `escalonElegido` means «automatic». */
export interface CambiosDePerfil {
  readonly metas?: string;
  readonly sobreMi?: string;
  readonly escalonElegido?: number | null;
}
