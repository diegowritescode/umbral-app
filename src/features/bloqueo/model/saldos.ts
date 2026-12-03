/**
 * Earned time, one balance per blocked app.
 *
 * The toll used `temporaryUnlock` with no target, which is a single
 * budget for the whole block. Three failures came out of that in one
 * session of real use, and they are all the same sentence in the
 * module's documentation: "A new call replaces any active unlock;
 * `blockSelection` cancels it."
 *
 * So: eight minutes left on Instagram, answer five questions for
 * Facebook, and the eight are gone — replaced, not added. And
 * ticking another app in the picker calls `blockSelection`, which
 * cancels whatever was earned, silently.
 *
 * Targeted grants behave the way a learner expects instead: "a
 * second targeted grant on the same target replaces the first" — the
 * same target, not every one. Each app keeps its own.
 *
 * One round of questions still unlocks everything, which is the
 * decision this does not change. It just hands each app its own
 * fifteen minutes rather than one shared pot that the next round
 * wipes.
 */

export interface AppConSaldo {
  /** Opaque handle from `getTokens` or a shield interaction. */
  readonly handle: string;
  readonly segundos: number;
}

/**
 * Apps worth granting to.
 *
 * Only applications. A category handle covers apps we cannot
 * enumerate, so granting against it would hand out time we cannot
 * account for — and the module refuses a category grant outright
 * while an allowlist is active.
 */
export function objetivosParaDesbloquear(
  tokens: ReadonlyArray<{ handle: string; type: string }>,
): readonly string[] {
  return tokens.filter((t) => t.type === 'application').map((t) => t.handle);
}

/**
 * What the home screen says about time left.
 *
 * Several balances cannot be one number, and rounding them into one
 * would be the lie that started this: the screen said 15 while
 * Instagram had 0.
 */
export function resumenDeSaldos(saldos: readonly AppConSaldo[]): {
  readonly conTiempo: number;
  readonly minutosMaximos: number;
} {
  const vivos = saldos.filter((s) => s.segundos > 0);
  return {
    conTiempo: vivos.length,
    /* The largest, not the total. Adding them implies they can be
       spent together, and they cannot — each only runs down inside
       its own app. */
    minutosMaximos: vivos.reduce(
      (mayor, s) => Math.max(mayor, Math.ceil(s.segundos / 60)),
      0,
    ),
  };
}

/**
 * What to show, in the learner's words — with no number of minutes.
 *
 * The minutes came out, by decision, after a session on a real phone
 * made the problem plain: the figure never moved. It said 15 when
 * fifteen were granted and 15 after seven had been spent watching
 * reels, because nothing updates it and nothing can. A targeted grant
 * is invisible to `getRemainingUnlockSeconds` — the module says so —
 * so the only honest readings available are «some» and «none».
 *
 * A number that cannot go down is worse than no number: it invites
 * exactly the arithmetic it cannot support, and the learner who
 * checks it twice learns the app is lying rather than that it does
 * not know.
 *
 * So this says which apps are open and leaves the clock out. If the
 * minutes ever come back it will be because the module grew a
 * per-target remaining call, not because this guessed better.
 */
export function textoDeSaldos(saldos: readonly AppConSaldo[]): string | null {
  const { conTiempo } = resumenDeSaldos(saldos);
  if (conTiempo === 0) return null;

  if (conTiempo === 1) return 'Tienes tiempo en 1 app';
  return `Tienes tiempo en ${conTiempo} apps`;
}

/**
 * Why there is no `saldosVigentes` any more.
 *
 * There was one, for a day. It took `isBlocked()` and returned no
 * balances while the shield was up, to stop the card offering minutes
 * that had already been spent.
 *
 * It was wrong, and a second session on a real phone showed how:
 * `isBlocked()` is "whether ANYTHING is currently shielded" — the
 * whole block, not one app. With Instagram shielded again and
 * Facebook still inside its own grant, it returns true, and that
 * function then hid Facebook's time as well. The fix traded a number
 * that lied for a card that vanished while time was still running.
 *
 * The real lesson is narrower than the bug: the module exposes no
 * per-app remaining time and no per-app blocked flag, so NOTHING here
 * can say how much is left or which app still has some. Only
 * `drainShieldInteractions()` carries a per-app signal, and it is
 * read-and-clear with one owner already — `useLlegadaDelEscudo`, which
 * needs it to route to the toll. A second reader would steal those
 * presses.
 *
 * So the card dropped the minutes instead (see `textoDeSaldos`), and
 * the question this function answered stopped being asked. Anyone
 * tempted to bring it back: `isBlocked()` is global. That is the
 * whole trap.
 */
