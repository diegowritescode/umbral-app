/**
 * The design tokens, in one place.
 *
 * Taken from Umbral's design system
 * (https://claude.ai/artifact/HD7drUSjeskG4EVS8pVtG8) rather than
 * chosen here: every value was checked for contrast before it landed,
 * and the ones that failed were changed, not waived.
 *
 * Named by role, never by hue. `acento` stopped being purple and became
 * ultramarine on 3 Dec 2026 without a sweep through the codebase;
 * `morado` could not have.
 *
 * `tailwind.config.js` re-exports these so a component can write
 * `bg-capa` instead of a style object. The two must agree — there is
 * a test for that.
 */

export const color = {
  /* Surfaces. The card separates from the background by being whiter,
     not by a border: that difference is the whole elevation system. */
  fondo: '#f7f4ee',
  capa: '#ffffff',
  capaAlta: '#f0ece4',
  linea: '#e4dfd5',

  /* 3,72:1 against capa. The reference design used a prettier
     #d6d4e6, which measures 1,46:1 — a field nobody can see is a
     field nobody fills. */
  bordeControl: '#8a8478',

  texto: '#1c1a1f',
  textoApagado: '#625d55',

  /* The one structural colour. Once per screen: the button that says
     what the screen is for. */
  acento: '#2f4bd6',
  sobreAcento: '#ffffff',
  acentoTexto: '#2440c4',
  acentoSuave: '#e9edfb',

  /* The voice crossing the doorway in Umbral's mark: honey yellow on
     ultramarine, 4,0:1. Only the mark uses it; on `fondo` it measures
     1,5:1, so nothing else should. */
  luzDePaso: '#f5bf4f',

  /* What the learner earned. Never a button that moves forward.
     Darker than it looks like it needs to be: the lighter green it
     started as carried white text at 3,38:1, which the "Cobrar 15
     minutos" button would have failed. */
  ganado: '#1f7a4e',
  sobreGanado: '#ffffff',
  ganadoSuave: '#e5f3ea',

  /* A wrong answer. Amber, not red: failing here is the data that
     feeds the weakness profile, not an offence. Deliberately quieter
     than `ganado` — the saturated version outweighed the correct
     answer on screen, which is backwards. */
  fallo: '#935508',
  falloSuave: '#faf0df',

  /* Only what can actually be lost: an unreviewed report, a dropped
     session, a permission Android refuses outright. Never a learner's
     mistake — that is `fallo`, and it is amber.

     `alertaSuave` is the surface to sit it on. Before it existed the
     three places that needed one reached for `bg-red-50` out of the
     discarded palette, which is how a colour nobody chose ends up in
     a design system. */
  alerta: '#b3263a',
  alertaSuave: '#fbe9ec',

  foco: '#2f4bd6',
} as const;

export const espacio = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 28,
} as const;

export const radio = {
  chico: 12,
  medio: 16,
  tarjeta: 20,
  pildora: 999,
} as const;

/** Nothing touchable is smaller than `minimo`. */
export const control = {
  minimo: 44,
  boton: 56,
  opcion: 60,
  anchoMaximo: 560,
} as const;

export const tipo = {
  marca: 'Nunito',
  texto: 'Inter',
} as const;

/** Milliseconds. Shared so every screen animates at one speed. */
export const duracion = {
  pose: 420,
  parpadeoBaja: 110,
  parpadeoSube: 130,
  trazo: 180,
  rapido: 140,
} as const;

export type Color = keyof typeof color;
