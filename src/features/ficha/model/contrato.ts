import { z } from 'zod';

/**
 * The shape of the learner file the server sends (ADR 0054, 0055).
 * Here rather than in `api/` so pure rules and their tests can read it
 * without pulling the HTTP client, and React Native with it.
 */

export const sensacion = z.enum(['comoda', 'justa', 'lucha']);
export type Sensacion = z.infer<typeof sensacion>;

export const espera = z.enum(['llamadas', 'dias', 'variedad_de_dias', 'tope']).nullable();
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
});
export type FichaVista = z.infer<typeof fichaVista>;

/** Only what changed; null on `escalonElegido` means «automatic». */
export interface CambiosDePerfil {
  readonly metas?: string;
  readonly sobreMi?: string;
  readonly escalonElegido?: number | null;
}
