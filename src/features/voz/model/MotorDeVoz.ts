/**
 * What a voice engine promises the rest of the feature.
 *
 * The hook and the screen know this interface and nothing else. The
 * one implementation today speaks WebRTC to OpenAI Realtime through
 * our backend (`motores/webrtc.ts`); a second one — a fake that reads
 * a script, a WebSocket fallback — would plug in here without the hook
 * noticing. That is also what keeps the hook testable: nothing in it
 * imports a native module.
 *
 * Four events, and they are the only way the engine speaks:
 *
 *  - `estado`: where the call is. `escuchando` means the interlocutor
 *    is listening to the learner; `hablando` means the interlocutor is
 *    talking. From the screen's side those are the two states that
 *    matter, and they are from the learner's point of view.
 *  - `vozUsuario`: how much the learner has spoken so far, and whether
 *    they are speaking right now. This is what the toll counts.
 *  - `transcripcion`: a sentence from either side, partial while it
 *    streams and final once closed. The
 *    screen never shows the interlocutor's — reading English off the
 *    screen is not speaking it — but the hook may keep it.
 *  - `error`: something the learner should know about. The engine
 *    also moves `estado` to `error`, so a listener on either is enough.
 */

export type EstadoDelMotor = 'inactivo' | 'conectando' | 'escuchando' | 'hablando' | 'error';

export type Autor = 'usuario' | 'interlocutor';

export interface VozDelUsuario {
  /** Whole seconds. Live while speaking, settled once the segment closes. */
  readonly segundosAcumulados: number;
  readonly hablando: boolean;
}

export interface Transcripcion {
  readonly autor: Autor;
  readonly texto: string;
  /** True while the sentence is still growing; the next emission for
      the same author replaces it. False once the provider closed it. */
  readonly parcial: boolean;
}

export interface ErrorDelMotor {
  /** Written for the learner, not for a log. */
  readonly mensaje: string;
}

/* A type alias and not an interface: `Emisor` constrains its map to
   `Record<string, unknown>`, which an interface does not satisfy
   without an index signature. */
export type EventosDelMotor = {
  estado: EstadoDelMotor;
  vozUsuario: VozDelUsuario;
  transcripcion: Transcripcion;
  error: ErrorDelMotor;
};

export interface EntradaDeConexion {
  readonly sesionId: string;
  /**
   * Trades our SDP offer for the provider's answer, through the
   * backend. The engine never sees a key: the backend holds it, talks
   * to the provider, and hands back only the answer the phone needs
   * to open the media path.
   */
  readonly obtenerRespuestaSdp: (ofertaSdp: string) => Promise<string>;
}

export interface MotorDeVoz {
  /** Resolves once the answer is applied; the data channel may still be opening. */
  conectar(entrada: EntradaDeConexion): Promise<void>;
  /** Closes everything. Safe to call twice, or without a call open. */
  colgar(): Promise<void>;
  /** Returns the way out. */
  escuchar<K extends keyof EventosDelMotor>(
    evento: K,
    oyente: (dato: EventosDelMotor[K]) => void,
  ): () => void;
}
