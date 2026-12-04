import type { Dificultad } from '@/shared/model/ingles';
import type { CambiosDePerfil, EstadoDeTendencia, FichaVista, Sensacion } from './contrato';

/**
 * What the learner file says, in the learner's words.
 *
 * Pure: no React, no React Native. Every sentence the screen shows is
 * decided here and tested here, so a screen that reads it cannot say
 * the opposite of what the server computed.
 */

/** Mirrors the server's rungs (src/ficha/model/provocaciones.ts); the server decides. */
export const ESCALONES = [
  { numero: 1, nombre: 'Describir', descripcion: 'Preguntas concretas sobre el presente.' },
  { numero: 2, nombre: 'Contar', descripcion: 'Lo que pasó, en orden, y lo que viene.' },
  { numero: 3, nombre: 'Explicar', descripcion: 'Por qué, y comparar opciones.' },
  { numero: 4, nombre: 'Defender', descripcion: 'Defender decisiones e hipótesis.' },
  { numero: 5, nombre: 'Presión real', descripcion: 'Como una entrevista exigente.' },
] as const;

/** Mirrors the server's question gate (src/ficha/model/preguntas.ts); the server decides. */
export const PRECISION_PARA_SUBIR = 0.7;
export const MINIMO_RESPUESTAS_PARA_FRENAR = 10;

export const MAX_METAS = 600;
export const MAX_SOBRE_MI = 600;

export function nombreDeEscalon(numero: number): string {
  return ESCALONES.find((e) => e.numero === numero)?.nombre ?? `Escalón ${numero}`;
}

export const SENSACION: Record<Sensacion, string> = {
  comoda: 'Cómoda',
  justa: 'Justa',
  lucha: 'Difícil',
};

const TENDENCIA: Record<Exclude<EstadoDeTendencia, 'sin_evidencia'>, string> = {
  mejorando: 'Mejorando',
  estable: 'Igual',
  empeorando: 'Más errores',
};

/** Trends the server has evidence for, with their label. «No sé» is left out, not shown as «igual». */
export function tendenciasVisibles(f: FichaVista): { categoria: string; nombre: string; estado: EstadoDeTendencia; texto: string }[] {
  return f.tendencias.flatMap((t) =>
    t.estado === 'sin_evidencia' ? [] : [{ ...t, texto: TENDENCIA[t.estado] }],
  );
}

/** How many of the latest measured calls in a row were comfortable. */
export function comodasSeguidas(ultimas: readonly Sensacion[]): number {
  let n = 0;
  for (const s of ultimas) {
    if (s !== 'comoda') break;
    n += 1;
  }
  return n;
}

function diasDesde(desde: string | null, ahora: Date): number | null {
  if (!desde) return null;
  const t = Date.parse(desde);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((ahora.getTime() - t) / (24 * 60 * 60 * 1000)));
}

/**
 * One sentence: what the rung is waiting for, or where it is going.
 *
 * About the automatic rung. What the learner chose, and «más suave»,
 * have their own lines (`lineaDeEleccion`).
 */
export function textoDeEspera(f: FichaVista, ahora: Date): string {
  const actual = f.escalon.numero;
  if (f.automatico > actual) return `Umbral te sube al escalón ${f.automatico}: tus últimas llamadas fueron cómodas.`;
  if (f.automatico < actual) return `Umbral te baja al escalón ${f.automatico} para que respires.`;

  const p = f.progreso;
  switch (p.espera) {
    case 'tope':
      return 'Estás en el escalón más alto.';
    case 'dias': {
      const dias = diasDesde(p.desde, ahora);
      const llevas = dias === null ? '' : ` Llevas ${dias} ${dias === 1 ? 'día' : 'días'}.`;
      return `Tres llamadas cómodas seguidas. Subes cuando cumplas ${p.diasMinimos} días en este escalón.${llevas}`;
    }
    case 'variedad_de_dias':
      return 'Tres llamadas cómodas, pero el mismo día. Falta repetirlo otro día.';
    case 'preguntas': {
      const q = f.preguntas;
      const llevas = q ? ` Llevas ${q.correctas} bien de ${q.respondidas}.` : '';
      return `Tres llamadas cómodas. Para subir, también necesitas 7 de cada 10 bien en las preguntas de tu nivel.${llevas}`;
    }
    default: {
      if (p.ultimas.length === 0) {
        return 'Todavía no hay llamadas medidas en este escalón. Cuenta una de 100 palabras o más.';
      }
      const n = comodasSeguidas(p.ultimas);
      if (n > 0) return `${n} de ${p.necesarias} llamadas cómodas seguidas para subir.`;
      return `Para subir: ${p.necesarias} llamadas cómodas seguidas, en días distintos.`;
    }
  }
}

/**
 * How the questions at this rung's level are going, or null when the
 * server did not say (an older server). Zero answers is said as zero,
 * never as «0 %»: there is nothing to be bad at yet.
 */
export function lineaDePreguntas(f: FichaVista): string | null {
  const q = f.preguntas;
  if (!q) return null;
  const titulo = `Preguntas ${q.nivel} de las últimas dos semanas`;
  if (q.respondidas === 0) {
    return `${titulo}: todavía ninguna. Empiezan a contar para subir de escalón cuando llevas ${MINIMO_RESPUESTAS_PARA_FRENAR}.`;
  }
  const bien = `${q.correctas} de ${q.respondidas} bien`;
  if (q.respondidas < MINIMO_RESPUESTAS_PARA_FRENAR) {
    return `${titulo}: ${bien}. Empiezan a contar para subir de escalón cuando llevas ${MINIMO_RESPUESTAS_PARA_FRENAR}.`;
  }
  return q.correctas / q.respondidas >= PRECISION_PARA_SUBIR
    ? `${titulo}: ${bien}. Suficiente para subir.`
    : `${titulo}: ${bien}. Para subir hacen falta 7 de cada 10.`;
}

/**
 * The level «Entrenar» runs: the one the learner tapped, else the one
 * their rung sets, else the old default while the file has not loaded.
 */
export function nivelParaEntrenar(
  elegido: Dificultad | null,
  delEscalon: Dificultad | undefined,
  porDefecto: Dificultad,
): Dificultad {
  return elegido ?? delEscalon ?? porDefecto;
}

/** The learner's own choice, in one line, or null when Umbral is choosing. */
export function lineaDeEleccion(f: FichaVista): string | null {
  if (f.perfil.suaveHoy) {
    return `Hoy vas suave: escalón ${f.proximaLlamada} y sin practicar errores, hasta la medianoche.`;
  }
  if (f.perfil.escalonElegido !== null) {
    const elegido = f.perfil.escalonElegido;
    return elegido === f.automatico
      ? `Elegiste el escalón ${elegido}. Umbral también te pondría ahí.`
      : `Elegiste el escalón ${elegido}. Umbral te pondría en el ${f.automatico}.`;
  }
  return null;
}

/** «0,8 por cada 100 palabras», with a Spanish decimal comma. */
export function tasaEnTexto(porCien: number): string {
  const redondeada = Math.round(porCien * 10) / 10;
  return `${redondeada.toString().replace('.', ',')} por cada 100 palabras`;
}

/** What to send: only the fields that changed, or null when nothing did. */
export function cambiosDePerfil(
  original: FichaVista['perfil'],
  borrador: { metas: string; sobreMi: string; escalonElegido: number | null },
): CambiosDePerfil | null {
  const cambios: { metas?: string; sobreMi?: string; escalonElegido?: number | null } = {};
  if (borrador.metas.trim() !== original.metas.trim()) cambios.metas = borrador.metas.trim();
  if (borrador.sobreMi.trim() !== original.sobreMi.trim()) cambios.sobreMi = borrador.sobreMi.trim();
  if (borrador.escalonElegido !== original.escalonElegido) cambios.escalonElegido = borrador.escalonElegido;
  return Object.keys(cambios).length > 0 ? cambios : null;
}
