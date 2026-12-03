import { requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import { RTCPeerConnection, mediaDevices, type MediaStream } from 'react-native-webrtc';
import {
  alEmpezarHabla,
  alPararHabla,
  CONTADOR_VACIO,
  segundosAcumulados,
  type EstadoDelContador,
} from '../model/contador';
import { Emisor } from '../model/emisor';
import { interpretar } from '../model/eventos';
import type {
  EntradaDeConexion,
  EstadoDelMotor,
  EventosDelMotor,
  MotorDeVoz,
} from '../model/MotorDeVoz';

/**
 * The voice engine, over WebRTC.
 *
 * One peer connection carries both directions of audio; one data
 * channel carries the provider's events as JSON. The sequence is the
 * provider's, and the order matters more than it looks:
 *
 *  1. Microphone permission, then the microphone itself.
 *  2. A peer connection with the microphone track added.
 *  3. The data channel, created BEFORE the offer — a channel created
 *     after `createOffer` is not in the SDP, and the provider never
 *     opens it.
 *  4. `createOffer` + `setLocalDescription`.
 *  5. The offer goes to our backend, which holds the key and talks to
 *     the provider. What comes back is the provider's answer.
 *  6. `setRemoteDescription` with that answer. Media flows.
 *
 * Nothing is sent on the data channel. The session's configuration is
 * fixed by the backend when it opens the call, and the audio travels on
 * the track, not as events — so the engine only reads.
 *
 * Remote audio plays by itself: react-native-webrtc routes a received
 * audio track to the output without a view. The stream is kept on the
 * instance so it can be stopped on hang-up.
 */

/* The provider's name for its event channel. Not a choice. */
const CANAL_DE_EVENTOS = 'oai-events';

/* How often the live reading moves while the learner is talking. */
const CADA_MS = 500;

type Canal = ReturnType<RTCPeerConnection['createDataChannel']>;

export class MotorWebRtc implements MotorDeVoz {
  private readonly emisor = new Emisor<EventosDelMotor>();
  private conexion: RTCPeerConnection | null = null;
  private canal: Canal | null = null;
  private microfono: MediaStream | null = null;
  private remoto: MediaStream | null = null;
  private contador: EstadoDelContador = CONTADOR_VACIO;
  /* `Date.now()` minus the server's audio clock, taken at each start.
     The counter's live reading needs «now» in the server's units. */
  private desfaseMs: number | null = null;
  private tic: ReturnType<typeof setInterval> | null = null;
  private estado: EstadoDelMotor = 'inactivo';
  /* The sentence each side is in the middle of, built from deltas.
     Reset when its final event arrives. */
  private fraseDelInterlocutor = '';
  private fraseDelUsuario = '';

  escuchar<K extends keyof EventosDelMotor>(
    evento: K,
    oyente: (dato: EventosDelMotor[K]) => void,
  ): () => void {
    return this.emisor.escuchar(evento, oyente);
  }

  async conectar({ obtenerRespuestaSdp }: EntradaDeConexion): Promise<void> {
    if (this.conexion) throw new Error('Ya hay una llamada abierta.');
    this.cambiarEstado('conectando');

    try {
      /* Asked through expo-audio rather than through react-native-webrtc's
         own `permissions`: it is the Expo module already in the app, it
         shows the system dialog against the permission `app.json`
         declares, and it tells `canAskAgain` apart from a flat refusal.
         The WebRTC side only needs the grant to exist when
         `getUserMedia` runs. */
      const permiso = await requestRecordingPermissionsAsync();
      if (!permiso.granted) {
        throw new Error('Sin permiso de micrófono no hay conversación. Actívalo en Ajustes.');
      }

      /* WebRTC plays its audio as a call, and Android sends call audio
         to the earpiece unless told otherwise. The learner is not
         holding the phone to their ear; this routes it to the speaker
         (`MODE_NORMAL` + speakerphone on the Android side). */
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
        shouldRouteThroughEarpiece: false,
      });

      const microfono = await mediaDevices.getUserMedia({ audio: true });
      this.microfono = microfono;

      const conexion = new RTCPeerConnection();
      this.conexion = conexion;
      for (const pista of microfono.getTracks()) conexion.addTrack(pista, microfono);

      conexion.addEventListener('track', (evento) => {
        this.remoto = evento.streams[0] ?? null;
      });

      conexion.addEventListener('connectionstatechange', () => {
        const estado = conexion.connectionState;
        /* `disconnected` can heal in WebRTC, but a toll that may or
           may not be counting is worse than one that says it stopped.
           The learner can open a new call. */
        if (estado === 'failed' || estado === 'disconnected') {
          this.fallar('Se perdió la conexión con el interlocutor.');
        }
      });

      const canal = conexion.createDataChannel(CANAL_DE_EVENTOS);
      this.canal = canal;
      canal.addEventListener('open', () => this.cambiarEstado('escuchando'));
      canal.addEventListener('message', (evento) => this.alMensaje(evento.data));

      const oferta = await conexion.createOffer();
      await conexion.setLocalDescription(oferta);

      const respuesta = await obtenerRespuestaSdp(String(oferta.sdp));
      await conexion.setRemoteDescription({ type: 'answer', sdp: respuesta });
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No se pudo abrir la llamada.';
      this.soltar();
      this.fallar(mensaje);
      throw error;
    }
  }

  async colgar(): Promise<void> {
    this.soltar();
    /* An engine that failed stays failed: the screen is showing why,
       and flipping to `inactivo` on the way out would erase it. */
    if (this.estado !== 'error') this.cambiarEstado('inactivo');
  }

  /** Stops tracks, closes the channel and the connection. Idempotent. */
  private soltar(): void {
    this.pararTic();

    try {
      this.canal?.close();
    } catch {
      /* Already closed by the peer. */
    }
    this.canal = null;

    for (const pista of this.microfono?.getTracks() ?? []) pista.stop();
    this.microfono?.release();
    this.microfono = null;

    for (const pista of this.remoto?.getTracks() ?? []) pista.stop();
    this.remoto = null;

    this.conexion?.close();
    this.conexion = null;
  }

  private alMensaje(dato: unknown): void {
    if (typeof dato !== 'string') return;

    let json: unknown;
    try {
      json = JSON.parse(dato);
    } catch {
      return;
    }

    const evento = interpretar(json);
    if (!evento) return;

    switch (evento.type) {
      case 'input_audio_buffer.speech_started':
        this.contador = alEmpezarHabla(this.contador, evento.audio_start_ms);
        this.desfaseMs = Date.now() - evento.audio_start_ms;
        this.emitirVoz(true);
        this.empezarTic();
        break;

      case 'input_audio_buffer.speech_stopped':
        this.pararTic();
        this.contador = alPararHabla(this.contador, evento.audio_end_ms);
        this.emitirVoz(false);
        break;

      case 'conversation.item.input_audio_transcription.delta':
        if (!evento.delta) break;
        this.fraseDelUsuario += evento.delta;
        this.emisor.emitir('transcripcion', {
          autor: 'usuario',
          texto: this.fraseDelUsuario,
          parcial: true,
        });
        break;

      case 'conversation.item.input_audio_transcription.completed':
        this.fraseDelUsuario = '';
        this.emisor.emitir('transcripcion', {
          autor: 'usuario',
          texto: evento.transcript,
          parcial: false,
        });
        break;

      case 'response.output_audio_transcript.delta':
        /* The first fragment of a reply is the moment the interlocutor
           starts talking. Not every delta — only the change. */
        if (this.estado === 'escuchando') this.cambiarEstado('hablando');
        this.fraseDelInterlocutor += evento.delta;
        this.emisor.emitir('transcripcion', {
          autor: 'interlocutor',
          texto: this.fraseDelInterlocutor,
          parcial: true,
        });
        break;

      case 'response.output_audio_transcript.done':
        this.fraseDelInterlocutor = '';
        this.emisor.emitir('transcripcion', {
          autor: 'interlocutor',
          texto: evento.transcript,
          parcial: false,
        });
        break;

      case 'response.done':
        /* The reply is generated, which is a little before its audio
           finishes playing. Close enough for a state label. */
        if (this.estado === 'hablando') this.cambiarEstado('escuchando');
        if (evento.response.status === 'failed') {
          this.emisor.emitir('error', { mensaje: 'El interlocutor no pudo responder.' });
        }
        break;

      case 'error':
        this.emisor.emitir('error', { mensaje: evento.error.message });
        break;

      default:
        /* `session.*`, `rate_limits.updated` and anything unknown. */
        break;
    }
  }

  private emitirVoz(hablando: boolean): void {
    const ahora = hablando && this.desfaseMs !== null ? Date.now() - this.desfaseMs : undefined;
    this.emisor.emitir('vozUsuario', {
      segundosAcumulados: segundosAcumulados(this.contador, ahora),
      hablando,
    });
  }

  private empezarTic(): void {
    this.pararTic();
    this.tic = setInterval(() => this.emitirVoz(true), CADA_MS);
  }

  private pararTic(): void {
    if (this.tic !== null) clearInterval(this.tic);
    this.tic = null;
  }

  private cambiarEstado(estado: EstadoDelMotor): void {
    if (this.estado === estado) return;
    this.estado = estado;
    this.emisor.emitir('estado', estado);
  }

  private fallar(mensaje: string): void {
    this.pararTic();
    this.cambiarEstado('error');
    this.emisor.emitir('error', { mensaje });
  }
}
