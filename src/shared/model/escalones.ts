/**
 * The conversation rungs (backend ADR 0054), by number and name.
 *
 * Mirrors the server's `src/ficha/model/provocaciones.ts`; the server
 * decides which rung a learner is on. Shared because the learner file
 * and the weekly report both name them, and a feature does not import
 * another feature.
 */
export const ESCALONES = [
  { numero: 1, nombre: 'Describir', descripcion: 'Preguntas concretas sobre el presente.' },
  { numero: 2, nombre: 'Contar', descripcion: 'Lo que pasó, en orden, y lo que viene.' },
  { numero: 3, nombre: 'Explicar', descripcion: 'Por qué, y comparar opciones.' },
  { numero: 4, nombre: 'Defender', descripcion: 'Defender decisiones e hipótesis.' },
  { numero: 5, nombre: 'Presión real', descripcion: 'Como una entrevista exigente.' },
] as const;

export function nombreDeEscalon(numero: number): string {
  return ESCALONES.find((e) => e.numero === numero)?.nombre ?? `Escalón ${numero}`;
}
