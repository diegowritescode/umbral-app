import type { EstadoConexion } from '@/core/http/model/conexion';
import type { Veredicto } from '../api/voz';

/**
 * The toll has two doors, and the phone picks one.
 *
 * With a network, the toll is three minutes of English spoken to a
 * live interlocutor. Without one, it is the question block that was
 * here before — the only toll that works with the radio off. The
 * choice is made once per visit and never flips mid-call: a learner
 * who is talking must not be dropped into exercises because the wifi
 * blinked.
 */
export type ModoDelPeaje = 'esperando' | 'voz' | 'preguntas';

/**
 * How long to wait for the radio to answer before assuming it will.
 * On a cold start NetInfo reports `desconocido` for a moment; the
 * toll should not open the exercises over that moment.
 */
export const PLAZO_PARA_SABER_MS = 1500;

/** The door asked for in the route, `/peaje?puerta=preguntas`; anything else is none. */
export function puertaPedida(valor: unknown): 'preguntas' | null {
  return valor === 'preguntas' ? 'preguntas' : null;
}

export function decidirModo(conexion: EstadoConexion, plazoVencido: boolean): ModoDelPeaje {
  if (conexion === 'con-red') return 'voz';
  if (conexion === 'sin-red') return 'preguntas';
  /* Unknown is treated as connected once the wait is over, as the
     rest of the app does: the voice session either opens or it fails
     before any call, and that failure falls back to the questions. */
  return plazoVencido ? 'voz' : 'esperando';
}

/**
 * Whether a failed voice attempt should quietly become the question
 * toll. Two things must both be true: the call never existed (no
 * session, no SDP, no connection), and the phone has no network to
 * speak of. Then the learner heard nothing and loses nothing by
 * answering questions instead.
 *
 * With a network present, a failure before the call is the server's —
 * a closed registration, an exhausted quota, a route that moved — and
 * it is shown as what it is, with the message and a retry. Switching
 * silently there hid a `Cannot POST` behind "no saved questions".
 */
export function caerAPreguntas(fase: string, huboLlamada: boolean, conexion: EstadoConexion): boolean {
  return fase === 'fallo' && !huboLlamada && conexion !== 'con-red';
}

/**
 * The server's reason, in words a learner can act on. Unknown reasons
 * fall through to a neutral line rather than leaking an identifier.
 */
export function motivoLegible(motivo: string): string {
  switch (motivo) {
    case 'tiempo_insuficiente':
      return 'Faltó tiempo hablando.';
    case 'pocas_palabras':
      return 'Faltaron palabras distintas. Cuenta algo con más detalle.';
    case 'pocos_turnos':
      return 'Faltó conversación. Responde y pregunta de vuelta.';
    case 'demasiado_espanol':
      return 'Hubo demasiado español.';
    case 'abandonada':
      return 'Colgaste antes de llegar.';
    case 'tiempo_maximo':
      return 'Se acabó el tiempo de la llamada.';
    case 'emergencia':
      return 'Usaste una emergencia.';
    case 'error':
      return 'La llamada se cortó.';
    default:
      return 'Esta vez no alcanzó.';
  }
}

/**
 * Minutes the native layer should grant for a verdict. The number is
 * the server's: the client never decides how much a toll is worth.
 */
export function minutosAConceder(veredicto: Veredicto | null): number {
  if (!veredicto?.aprobada) return 0;
  return veredicto.minutosLiberados;
}
