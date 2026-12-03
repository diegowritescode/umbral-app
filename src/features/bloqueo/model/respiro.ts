/* React Native's `AppStateStatus`, spelled out: model/ does not import
   react-native, and the five words are the whole contract. */
export type EstadoDeApp = 'active' | 'background' | 'inactive' | 'unknown' | 'extension';

/**
 * What the toll does with its breathing room when the app changes
 * state.
 *
 * The breathing room is thirty seconds of whole-block unlock granted
 * when the toll comes up, so the shield does not fire on the blocked
 * app while Android is still switching away from it. It is a budget
 * of *use*: it only runs down while the blocked app is in front, so
 * sitting on the toll spends none of it.
 *
 * Reported from a real phone (3 Dec 2026): open Instagram, reach the
 * toll, speak six seconds, go to the launcher, open Instagram again
 * — no shield. Going to the launcher does not unmount the toll, so
 * the cleanup that revokes the breathing room never ran, and the
 * thirty unspent seconds were exactly the way out the comment on
 * that cleanup warned about.
 *
 * So the breathing room follows the screen, not the component: gone
 * the moment the app leaves the foreground unpaid, back when it
 * returns, because the next arrival from the shield needs it for the
 * same switch. Once minutes were earned there is nothing to revoke,
 * and revoking would take the earned minutes with it (`relock` ends
 * every grant).
 *
 * Pure, so the rule is arguable from a test.
 */
export type AccionDelRespiro = 'revocar' | 'conceder' | 'nada';

export function alCambiarEstadoDeApp(estado: EstadoDeApp, concedido: boolean): AccionDelRespiro {
  if (concedido) return 'nada';
  if (estado === 'background') return 'revocar';
  if (estado === 'active') return 'conceder';
  /* `inactive` is an iOS transition and `unknown` says nothing;
     neither is leaving. */
  return 'nada';
}
