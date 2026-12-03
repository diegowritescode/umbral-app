import type { FaseDeLaSesion } from '../hooks/useSesionDeVoz';

/* React Native's `AppStateStatus`, spelled out: model/ does not import
   react-native, and the five words are the whole contract. */
export type EstadoDeApp = 'active' | 'background' | 'inactive' | 'unknown' | 'extension';

/**
 * Whether leaving the app ends the call.
 *
 * A toll is paid in one sitting. A call left running while the learner
 * is somewhere else keeps the microphone open and the meter billing,
 * and a toll that can be left mid-call and resumed is a toll that can
 * be waited out. So going to the background during a live call hangs
 * up; the screen says why when the learner comes back.
 *
 * Only during the call. Before it, the microphone permission dialog
 * pauses the activity, and Android reports that pause as
 * `background` — hanging up there would end every first call on the
 * question it needs answered.
 */
export function colgarAlIrseAlFondo(fase: FaseDeLaSesion, estado: EstadoDeApp): boolean {
  return estado === 'background' && fase === 'en-llamada';
}

/** What the screen says about a call that ended this way. */
export const AVISO_DE_FONDO = 'Saliste de la app a mitad de la llamada. El peaje se paga sin salir.';
