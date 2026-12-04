import type { Progreso } from '../api/voz';

/**
 * What the screen shows about an open call, from the server's numbers.
 *
 * The server measures the call and decides the verdict (ADR 0043); the
 * phone only asks every few seconds and repeats what it heard. Nothing
 * here closes the call: reaching the goal is news, not an ending. The
 * learner keeps talking for as long as they like and ends it by hand.
 */

/** How often the phone asks. Four seconds: the server allows 90 a minute and a call lasts up to ten. */
export const CADA_MS = 4000;

/** The server's count once there is one; the phone's own until then. */
export function segundosEnPantalla(servidor: Progreso | null, cliente: number): number {
  return servidor ? servidor.segundosDeVoz : cliente;
}

/** One line on what is still missing, or null when closing now would pass. */
export function loQueFalta(p: Progreso | null): string | null {
  if (!p || p.cumple) return null;
  switch (p.motivo) {
    case 'tiempo_insuficiente': {
      const faltan = Math.max(1, p.objetivo.segundos - p.segundosDeVoz);
      return `Te faltan ${faltan} s hablando`;
    }
    case 'pocas_palabras': {
      const faltan = Math.max(1, p.objetivo.palabrasDistintas - p.palabrasDistintas);
      return faltan === 1 ? 'Falta una palabra distinta' : `Faltan ${faltan} palabras distintas`;
    }
    case 'pocos_turnos': {
      const faltan = Math.max(1, p.objetivo.turnos - p.turnosUsuario);
      return faltan === 1 ? 'Falta un turno más' : `Faltan ${faltan} turnos`;
    }
    case 'demasiado_espanol':
      return 'Demasiado español: sigue en inglés';
    default:
      return null;
  }
}

export const LISTO_SIGUE_HABLANDO = 'Peaje cumplido. Sigue hablando si quieres, o termina.';
