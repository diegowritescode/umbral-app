import { z } from 'zod';

/**
 * The vocabulary of the domain, shared by every feature: the English
 * skills an exercise trains and the CEFR levels it sits at (backend
 * ADR 0050). Mirrors `src/common/ingles.ts` on the server; the two
 * lists must match or the Zod schemas here reject every item sent.
 *
 * It lives in `shared/` rather than in one feature because the skills
 * are not owned by any of them: the drill, the dashboard, the review
 * and the toll all speak in these terms.
 */

export const AREAS = ['GRAM', 'VOC', 'FUNC', 'CALCO', 'ENTREV'] as const;
export const area = z.enum(AREAS);
export type Area = z.infer<typeof area>;

export const NIVELES = ['A2', 'B1', 'B2', 'C1'] as const;
export const dificultad = z.enum(NIVELES);
/** A CEFR level. Still called difficulty where the server does. */
export type Dificultad = z.infer<typeof dificultad>;

/** The level a run or a fallback lands on when nothing chose one: the learner's. */
export const NIVEL_POR_DEFECTO: Dificultad = 'B2';

export const letra = z.enum(['A', 'B', 'C', 'D']);
export type Letra = z.infer<typeof letra>;

export const NOMBRE_AREA: Record<Area, string> = {
  GRAM: 'Gramática en contexto',
  VOC: 'Vocabulario técnico',
  FUNC: 'Función comunicativa',
  CALCO: 'Calcos y falsos amigos',
  ENTREV: 'Entrevista',
};

/** Short enough for a chip. */
export const NOMBRE_CORTO_AREA: Record<Area, string> = {
  GRAM: 'Gramática',
  VOC: 'Vocabulario',
  FUNC: 'Comunicación',
  CALCO: 'Calcos',
  ENTREV: 'Entrevista',
};

/**
 * The options of a question.
 *
 * Partial on purpose: the server sends an object keyed by letter, and
 * an item is not guaranteed to carry all four. A screen that assumes
 * four and gets three renders `undefined` as a choice, which is worse
 * than rendering three.
 */
/**
 * Why a spoken slip happened, as the server's notebook names it
 * (backend `CATEGORIAS_DE_ERROR`, ADR 0052). Named by cause, after the
 * learner's own fossilised errors.
 */
export const CATEGORIAS_DE_ERROR = [
  'orden_de_palabras',
  'tiempo_verbal',
  'preposicion',
  'cantidad',
  'adjetivo_adverbio',
  'articulo',
  'concordancia',
  'calco_del_espanol',
  'falso_amigo',
  'colocacion',
  'registro',
  'otro',
] as const;
export const categoriaDeError = z.enum(CATEGORIAS_DE_ERROR);
export type CategoriaDeError = z.infer<typeof categoriaDeError>;

export const NOMBRE_CATEGORIA: Record<CategoriaDeError, string> = {
  orden_de_palabras: 'Orden de las palabras',
  tiempo_verbal: 'Tiempo verbal',
  preposicion: 'Preposición',
  cantidad: 'Cantidad',
  adjetivo_adverbio: 'Adjetivo o adverbio',
  articulo: 'Artículo',
  concordancia: 'Concordancia',
  calco_del_espanol: 'Calco del español',
  falso_amigo: 'Falso amigo',
  colocacion: 'Colocación',
  registro: 'Registro',
  otro: 'Otro',
};

/**
 * What each kind of wrong option means, in plain words. These are the
 * distractor types the item generator uses (backend validators); the
 * weekly report names the one the learner falls for most.
 */
export const NOMBRE_TIPO_ERROR: Record<string, string> = {
  calco_del_espanol: 'traduces desde el español',
  falso_amigo: 'caes en falsos amigos',
  forma_incorrecta: 'se te escapa la forma del verbo o la palabra',
  colocacion_incorrecta: 'juntas palabras que en inglés no van juntas',
  registro_inadecuado: 'el tono no es el de una entrevista',
  interpretacion_parcial: 'lees solo una parte de la frase',
  traduccion_literal: 'traduces palabra por palabra',
  funcion_comunicativa_incorrecta: 'la frase no hace lo que querías (pedir, sugerir, rechazar…)',
  similitud_lexica: 'eliges la palabra que se parece, no la que va',
  fuera_contexto: 'la opción no encaja con el contexto',
};

export const opciones = z.record(letra, z.string()).or(
  z.object({
    A: z.string().optional(),
    B: z.string().optional(),
    C: z.string().optional(),
    D: z.string().optional(),
  }),
);
export type Opciones = Partial<Record<Letra, string>>;

/**
 * A date the server sent.
 *
 * Kept as the string it arrived as, parsed where it is used. The
 * dashboard sends "" for "never", which `new Date("")` turns into an
 * Invalid Date that then spreads silently — so emptiness is a value
 * here, not an error.
 */
export const fechaServidor = z.string();

/** "" means it never happened, which is not the same as unknown. */
export function comoFecha(valor: string | null | undefined): Date | null {
  if (!valor) return null;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}
