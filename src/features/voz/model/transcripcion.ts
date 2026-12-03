import type { Autor, Transcripcion } from './MotorDeVoz';

/**
 * The conversation as the screen shows it: a short list of turns,
 * newest last, with at most one open sentence per side.
 *
 * A partial transcript replaces the open partial of the same author
 * rather than appending, so a sentence streamed in forty deltas is one
 * line that grows, not forty lines. The final event closes it. The
 * list is capped: what matters is what is being said now, and a toll
 * screen is not an archive.
 */
export interface Turno {
  readonly autor: Autor;
  readonly texto: string;
  readonly parcial: boolean;
}

export const MAX_TURNOS = 8;

export function aplicarTranscripcion(
  turnos: readonly Turno[],
  t: Transcripcion,
  max: number = MAX_TURNOS,
): readonly Turno[] {
  const texto = t.texto.trim();
  const nuevo: Turno = { autor: t.autor, texto, parcial: t.parcial };

  const abierto = turnos.findIndex((x) => x.parcial && x.autor === t.autor);

  let siguiente: Turno[];
  if (abierto === -1) {
    /* A final with no text behind it is noise: the provider closes
       empty items when speech was detected but nothing was said. */
    if (texto === '') return turnos;
    siguiente = [...turnos, nuevo];
  } else {
    siguiente = turnos.map((x, i) => (i === abierto ? nuevo : x));
    if (texto === '' && !t.parcial) siguiente.splice(abierto, 1);
  }

  return siguiente.length > max ? siguiente.slice(siguiente.length - max) : siguiente;
}

/** The sentence the interlocutor is saying right now, if any. */
export function fraseEnCurso(turnos: readonly Turno[], autor: Autor): string | null {
  const abierto = turnos.find((x) => x.parcial && x.autor === autor);
  return abierto ? abierto.texto : null;
}
