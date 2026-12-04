import { z } from 'zod';
import { area } from '@/shared/model/ingles';

/**
 * The weekly report.
 *
 * Every number the screen shows comes from `datos`, never from the
 * model's prose: the server computes them from `PerfilDebilidad` and
 * hands them over already done, and the shape the model answers with
 * has no numeric field at all. Reading a percentage out of `resumen`
 * would undo that on the client side.
 */

const nota = z.object({
  area: area.nullable(),
  nota: z.string(),
});

/**
 * One thing to do this week.
 *
 * `area` and `tema` are keys, not labels: they go to the exercise
 * endpoints when the learner taps «practicar esto». The server has
 * already dropped any action whose topic it did not supply, so what
 * arrives here is always something the bank can answer.
 */
export const accionDelPlan = z.object({
  area,
  tema: z.string(),
  titulo: z.string(),
  detalle: z.string(),
});

const temaDebil = z.object({
  area,
  tema: z.string(),
  aciertoPorcentaje: z.number(),
  respondidas: z.number(),
  errorTipico: z.string().nullable(),
});

const areaDelInforme = z.object({
  area,
  aciertoPorcentaje: z.number(),
  /** Change against last week, in points. Negative is worse; null when there was nothing to compare. */
  delta: z.number().nullable(),
  respondidas: z.number().optional(),
});

const tendencia = z.enum(['mejorando', 'estable', 'empeorando']);

/**
 * The week's calls (backend ADR 0057). Every figure computed by the
 * server; the screen words them, it does not work them out.
 */
/* The shield's week (backend ADR 0061). Every field has a default, so
   a report written before a field existed still opens. */
export const escudoDelInforme = z.object({
  emergencias: z.number().catch(0),
  desactivaciones: z.number().catch(0),
  desactivacionesPorMotivo: z
    .object({ quitarTodo: z.number().catch(0), horario: z.number().catch(0), apps: z.number().catch(0) })
    .catch({ quitarTodo: 0, horario: 0, apps: 0 }),
  huecos: z.number().catch(0),
  minutosSinEscudo: z.number().catch(0),
  tiempoSinEscudo: z.string().catch(''),
  huecosPorElUsuario: z.number().catch(0),
  minutosSoloOtrosPerfiles: z.number().catch(0),
  tiempoSoloOtrosPerfiles: z.string().catch(''),
});

export const vozDelInforme = z.object({
  llamadas: z.number(),
  minutosHablados: z.number(),
  palabras: z.number(),
  peajesPagados: z.number(),
  peajesAbandonados: z.number(),
  llamadasSuaves: z.number(),
  escalon: z.object({
    alEmpezar: z.number().nullable(),
    alTerminar: z.number().nullable(),
    cambios: z.array(z.object({ de: z.number(), a: z.number(), porEleccion: z.boolean() })),
  }),
  erroresPor100: z.number().nullable(),
  erroresPor100Anterior: z.number().nullable(),
  categorias: z.array(z.object({ categoria: z.string(), nombre: z.string(), errores: z.number(), porCien: z.number() })),
  /** From the learner file as it stands, not from the week. */
  tendencias: z.array(z.object({ categoria: z.string(), nombre: z.string(), estado: tendencia })),
  preguntasDelNivel: z
    .object({
      nivel: z.string(),
      respondidas: z.number(),
      correctas: z.number(),
      aciertoPorcentaje: z.number().nullable(),
      frenanLaSubida: z.boolean(),
    })
    .nullable(),
});

/** One topic as it went inside these seven days. */
const temaDeLaSemana = z.object({
  area,
  tema: z.string(),
  aciertoPorcentaje: z.number(),
  respondidas: z.number(),
  /** Median seconds per answer here, from `Answer.tiempoMs`. */
  segundosMediana: z.number().nullable(),
});

/**
 * What happened in the week, as opposed to what the learner carries.
 *
 * The distinction is the whole reason the report can use a past
 * tense. `temasDebiles` is accumulated history with no date filter,
 * so it could only ever support «te viene costando»; this is a
 * window, so it supports «esta semana te fue bien en fracciones».
 *
 * Null when there was no measurable practice, which is different from
 * zero: an accuracy of 0% over no answers reads as «falló todo».
 */
const semanaDelInforme = z.object({
  respondidas: z.number(),
  aciertoPorcentaje: z.number(),
  segundosMediana: z.number().nullable(),
  /** Topics that went well. Per topic, not per area. */
  fuertes: z.array(temaDeLaSemana),
  flojos: z.array(temaDeLaSemana),
  /** Answered much slower than this learner's own median. */
  lentos: z.array(temaDeLaSemana),
});

/**
 * Last week's plan and what became of it.
 *
 * Empty on a first report. `sinTocar` is said plainly rather than
 * hidden: a report that drops an untouched action pretends the plan
 * never existed, and a plan nobody is held to is a plan nobody
 * follows.
 */
const seguimientoDelPlan = z.object({
  area,
  tema: z.string(),
  titulo: z.string(),
  respondidas: z.number(),
  /** Null when too few answers for a percentage to mean anything. */
  aciertoPorcentaje: z.number().nullable(),
  sinTocar: z.boolean(),
});

/** What was handed to the model, kept so the screen shows the same figures. */
export const datosDelInforme = z.object({
  semana: z.string(),
  sesionesEstaSemana: z.number(),
  minutosEstaSemana: z.number(),
  porArea: z.array(areaDelInforme),
  /* Reports stored before ADR 0057 carry the exam pace; newer ones do
     not. Read and ignored, so an old week still opens. */
  segundosPorPregunta: z.number().optional(),
  segundosDelExamenReal: z.number().optional(),
  /* Absent on reports stored before ADR 0057. A malformed one drops
     the voice section, not the whole report. */
  voz: vozDelInforme.optional().catch(undefined),
  /* Absent before ADR 0061; a malformed one drops the section only. */
  escudo: escudoDelInforme.optional().catch(undefined),
  temasDebiles: z.array(temaDebil),
  semana7dias: semanaDelInforme.nullable(),
  planAnterior: z.array(seguimientoDelPlan),
  semanaVacia: z.boolean(),
});

export const informeSemanal = z.object({
  semanaInicio: z.string(),
  semana: z.string(),
  resumen: z.string(),
  fortalezas: z.array(nota),
  debilidades: z.array(nota),
  plan: z.array(accionDelPlan),
  datos: datosDelInforme,
  generadoEn: z.string(),
});

export type InformeSemanal = z.infer<typeof informeSemanal>;
export type AccionDelPlan = z.infer<typeof accionDelPlan>;
export type TemaDebil = z.infer<typeof temaDebil>;
export type TemaDeLaSemana = z.infer<typeof temaDeLaSemana>;
export type SeguimientoDelPlan = z.infer<typeof seguimientoDelPlan>;
export type VozDelInforme = z.infer<typeof vozDelInforme>;
export type EscudoDelInforme = z.infer<typeof escudoDelInforme>;
