/**
 * What `aplicar` should do before it touches the system.
 *
 * Pulled out of the hook because the hook cannot be run in these
 * tests — there is no render environment here — and the part that was
 * wrong is a decision, not a render.
 *
 * It was wrong in a way that only a real phone showed: a failed
 * `getSelectionMetadata` read fell into the same branch as an empty
 * selection, so «Volver a bloquear» called `unblockAll`. The button
 * whose whole job is to put the shield back took it down instead, and
 * said nothing, because its only visible outcome was an error card
 * rendered a screen above the fold.
 *
 * Reported as: «le undo y solo como que cambia el scroll lo sube un
 * poco, no bloquea nada».
 */

export type DecisionDeAplicar =
  /** The read did not work. Say so and change nothing. */
  | { readonly tipo: 'no-se-pudo-leer' }
  /** Nothing is selected, so nothing should stay blocked. */
  | { readonly tipo: 'soltar' }
  /** Required permissions are missing; blocking would be a lie. */
  | { readonly tipo: 'faltan-permisos' }
  /** Go ahead and shield these. */
  | { readonly tipo: 'bloquear'; readonly cuantas: number };

export function decidirAplicar(
  meta: { ok: boolean; valor?: { applicationCount?: number } | null },
  listoParaBloquear: boolean,
): DecisionDeAplicar {
  /* First, because every other question assumes we know the answer to
     this one. Guessing «0» here is what turned the button into its own
     opposite. */
  if (!meta.ok) return { tipo: 'no-se-pudo-leer' };

  const cuantas = meta.valor?.applicationCount ?? 0;
  if (cuantas === 0) return { tipo: 'soltar' };

  /* Checked before blocking rather than after: `blockSelection` can
     return without error while Android refuses to act, and the screen
     then tells a learner they are protected when they are not. */
  if (!listoParaBloquear) return { tipo: 'faltan-permisos' };

  return { tipo: 'bloquear', cuantas };
}

/**
 * Whether a block should hand back the time already earned.
 *
 * Only when the block was a side effect of something else. Ticking an
 * app in the picker calls `blockSelection`, which cancels every active
 * unlock — so the grants are reissued to repair what the tick
 * destroyed.
 *
 * Never when the learner asked for the shield. «Volver a bloquear»
 * running this is what made that button useless: the stored balance
 * outlives the minutes it bought, because nothing deletes it when the
 * time runs out — only midnight does. After spending fifteen minutes
 * on Instagram the record still said fifteen, so the block went up and
 * the restore took it straight back down, one app at a time.
 *
 * Reported from a real phone, with every permission granted: «sigue
 * sin bloquear nada ese botón».
 */
export function debeRestaurarTiempo(origen: 'selector' | 'boton'): boolean {
  return origen === 'selector';
}
