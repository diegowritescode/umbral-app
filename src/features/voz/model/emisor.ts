/**
 * A typed event emitter in twenty lines.
 *
 * Node's `events` is not in React Native, and the one inside
 * react-native-webrtc is vendored for its own classes. The voice
 * engine needs to tell a hook four things as they happen, and a
 * library for that would be the first dependency added for a `Map` of
 * `Set`s.
 *
 * Pure: no React, no platform. It lives in `model/` so the engine's
 * contract can be exercised on Node.
 */

export type Oyente<T> = (dato: T) => void;

export class Emisor<Mapa extends Record<string, unknown>> {
  private readonly oyentes = new Map<keyof Mapa, Set<Oyente<never>>>();

  /** Returns the way out. Calling it twice is harmless. */
  escuchar<K extends keyof Mapa>(evento: K, oyente: Oyente<Mapa[K]>): () => void {
    let conjunto = this.oyentes.get(evento);
    if (!conjunto) {
      conjunto = new Set();
      this.oyentes.set(evento, conjunto);
    }
    conjunto.add(oyente);
    return () => {
      conjunto.delete(oyente);
    };
  }

  emitir<K extends keyof Mapa>(evento: K, dato: Mapa[K]): void {
    const conjunto = this.oyentes.get(evento);
    if (!conjunto) return;
    /* Copied before iterating. A listener that unsubscribes itself —
       or its neighbour — while being called must not make the `Set`
       skip anyone. */
    for (const oyente of [...conjunto]) (oyente as Oyente<Mapa[K]>)(dato);
  }

  /** Drops every listener. For the engine's own teardown. */
  limpiar(): void {
    this.oyentes.clear();
  }
}
