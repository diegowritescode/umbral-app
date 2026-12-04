import type { EstadoConexion } from '@/core/http/model/conexion';
import { BASE } from './costoDelError';

/**
 * What the question door does before it asks anything.
 *
 * The pool was built for a toll with no network, so it is filled from
 * home, in advance. But the door also opens with network: from the
 * voice toll, when the learner cannot speak. Reported from a real
 * phone: pool empty after the contract change, network present, and
 * the screen still said «nos quedamos sin preguntas». With network, an
 * empty pool is a fetch, not a free pass.
 */
export type DecisionDePuerta = 'traer' | 'seguir';

export function decidirPuerta(
  disponibles: number,
  conexion: EstadoConexion,
  minimo: number = BASE,
): DecisionDePuerta {
  if (disponibles >= minimo) return 'seguir';
  /* `desconocido` tries too: the fetch fails fast without a route, and
     a learner on a flaky link deserves the attempt more than the pass. */
  return conexion === 'sin-red' ? 'seguir' : 'traer';
}
