import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  cerrarSesion,
  crearSesion,
  intercambiarSdp,
  leerProgreso,
  type Progreso,
  type Ajustes,
  type MotivoDeCierre,
  type OrigenDeSesion,
  type SesionDeVoz,
  type Veredicto,
} from '../api/voz';
import type { EstadoDelMotor, MotorDeVoz } from '../model/MotorDeVoz';
import { aplicarTranscripcion, type Turno } from '../model/transcripcion';
import { AVISO_DE_FONDO, colgarAlIrseAlFondo } from '../model/fondo';
import { MotorWebRtc } from '../motores/webrtc';
import { CADA_MS, segundosEnPantalla } from '../model/progreso';

/**
 * One voice session, from «Hablar» to the verdict.
 *
 * Open the session on the backend, connect the engine, count what the
 * learner says, and close the session — with `completada` when the
 * goal is reached, `abandonada` when they hang up or leave,
 * `error` when the call breaks. The verdict comes from the server:
 * the phone's count is sent along as a cross-check, not as proof.
 *
 * Not react-query. A live call is not cached server data; it is a
 * transaction with a beginning and an end, and the thing in the
 * middle is a native connection a cache knows nothing about.
 *
 * In this phase reaching the goal shows «Listo» and closes the
 * session. It does not unlock any app — that belongs to the toll,
 * which has its own route and its own guarantees.
 */

export type FaseDeLaSesion = 'preparando' | 'en-llamada' | 'cerrando' | 'terminada' | 'fallo';

export interface EstadoDeLaSesionDeVoz {
  readonly fase: FaseDeLaSesion;
  /** True once the call was up at least once. A failure after that is
      a dropped call; a failure before it is a call that never began. */
  readonly huboLlamada: boolean;
  readonly sesion: SesionDeVoz | null;
  readonly motor: EstadoDelMotor;
  readonly segundos: number;
  readonly hablando: boolean;
  /** What the learner last said, as the provider heard it. For debugging. */
  /** The conversation so far, newest last, partials included. */
  readonly turnos: readonly Turno[];
  readonly veredicto: Veredicto | null;
  readonly fallo: string | null;
  /** The server's reading of the open call, refreshed every few seconds. */
  readonly progreso: Progreso | null;
}

const INICIAL: EstadoDeLaSesionDeVoz = {
  fase: 'preparando',
  huboLlamada: false,
  sesion: null,
  motor: 'inactivo',
  segundos: 0,
  hablando: false,
  turnos: [],
  veredicto: null,
  fallo: null,
  progreso: null,
};

const crearMotorWebRtc = (): MotorDeVoz => new MotorWebRtc();

export interface OpcionesDeLaSesionDeVoz {
  /** Why this call exists. `peaje` is the one the server records as a
      blocking event; `libre` is practice. */
  readonly origen?: OrigenDeSesion;
  /** Voice and model for practice. Ignored by the server on a toll. */
  readonly ajustes?: Ajustes;
  readonly crearMotor?: () => MotorDeVoz;
}

export function useSesionDeVoz({
  origen = 'libre',
  ajustes,
  crearMotor = crearMotorWebRtc,
}: OpcionesDeLaSesionDeVoz = {}) {
  const [estado, setEstado] = useState<EstadoDeLaSesionDeVoz>(INICIAL);

  /* The factory and the origin are read once. Taking them as effect
     dependencies would re-run the effect — and abandon the call —
     whenever a parent passed a new arrow function. */
  const fabrica = useRef(crearMotor);
  const ajustesDeEsta = useRef(ajustes);
  const origenDeEsta = useRef(origen);
  const motor = useRef<MotorDeVoz | null>(null);
  const sesion = useRef<SesionDeVoz | null>(null);
  const segundos = useRef(0);
  /* The close, once started, is the only close. `completada` from the
     counter and `abandonada` from the button can fire within the same
     second; the second caller awaits the first. */
  const cierre = useRef<Promise<void> | null>(null);
  const tope = useRef<ReturnType<typeof setTimeout> | null>(null);

  const terminar = useCallback((motivo: MotivoDeCierre): Promise<void> => {
    if (cierre.current) return cierre.current;

    cierre.current = (async () => {
      if (tope.current) clearTimeout(tope.current);
      setEstado((e) => ({ ...e, fase: 'cerrando', hablando: false }));

      await motor.current?.colgar();

      const abierta = sesion.current;
      if (!abierta) {
        setEstado((e) => ({ ...e, fase: motivo === 'error' ? 'fallo' : 'terminada' }));
        return;
      }

      const r = await cerrarSesion(abierta.sesionId, {
        motivo,
        segundosDeVozCliente: segundos.current,
      });

      setEstado((e) =>
        r.ok
          ? { ...e, fase: motivo === 'error' ? 'fallo' : 'terminada', veredicto: r.datos }
          : { ...e, fase: 'fallo', fallo: e.fallo ?? r.fallo.mensaje },
      );
    })();

    return cierre.current;
  }, []);

  useEffect(() => {
    /* Flipped by the cleanup. The session is created asynchronously,
       and a screen that unmounted before the answer arrived must close
       what it opened rather than leave a session the server will wait
       on until its ceiling. */
    let activo = true;

    const m = fabrica.current();
    motor.current = m;

    const bajas = [
      m.escuchar('estado', (motorEstado) =>
        setEstado((e) => {
          const arranca =
            e.fase === 'preparando' && (motorEstado === 'escuchando' || motorEstado === 'hablando');
          return {
            ...e,
            motor: motorEstado,
            fase: arranca ? 'en-llamada' : e.fase,
            huboLlamada: e.huboLlamada || arranca,
          };
        }),
      ),

      /* The phone's own count, kept as the second source the server
         stores (`segundosDeVozCliente`) and shown only until the first
         server reading. It no longer ends the call: the phone said 180
         where the server had 165, and a toll closed by the wrong number
         is refused. Reaching the goal is news; the learner decides when
         the conversation ends. */
      m.escuchar('vozUsuario', ({ segundosAcumulados, hablando }) => {
        segundos.current = segundosAcumulados;
        setEstado((e) => ({ ...e, segundos: segundosAcumulados, hablando }));
      }),

      m.escuchar('transcripcion', (t) => {
        setEstado((e) => ({ ...e, turnos: aplicarTranscripcion(e.turnos, t) }));
      }),

      m.escuchar('error', ({ mensaje }) => {
        setEstado((e) => ({ ...e, fallo: e.fallo ?? mensaje }));
        void terminar('error');
      }),
    ];

    void (async () => {
      const creada = await crearSesion(origenDeEsta.current, ajustesDeEsta.current);

      if (!activo) {
        /* Unmounted while waiting. Close what was opened, if anything. */
        if (creada.ok) {
          void cerrarSesion(creada.datos.sesionId, { motivo: 'abandonada', segundosDeVozCliente: 0 });
        }
        return;
      }

      if (!creada.ok) {
        setEstado((e) => ({ ...e, fase: 'fallo', fallo: creada.fallo.mensaje }));
        return;
      }

      sesion.current = creada.datos;
      setEstado((e) => ({ ...e, sesion: creada.datos }));

      /* The ceiling, on the wall clock. A call that neither reaches
         the goal nor gets hung up must still end: the backend bills
         by the minute. */
      tope.current = setTimeout(() => void terminar('abandonada'), creada.datos.maxSegundos * 1000);

      try {
        await m.conectar({
          sesionId: creada.datos.sesionId,
          obtenerRespuestaSdp: async (oferta) => {
            const r = await intercambiarSdp(creada.datos.sesionId, oferta);
            if (!r.ok) throw new Error(r.fallo.mensaje);
            return r.datos;
          },
        });
      } catch {
        /* The engine already announced it through `error`, and that
           listener closes the session with the reason. */
      }
    })();

    return () => {
      activo = false;
      for (const baja of bajas) baja();
      if (tope.current) clearTimeout(tope.current);

      /* Leaving the screen mid-call is abandoning. Done directly rather
         than through `terminar`: there is no component left to update,
         only a call to hang up and a session to close. */
      if (!cierre.current) {
        void m.colgar();
        const abierta = sesion.current;
        if (abierta) {
          void cerrarSesion(abierta.sesionId, {
            motivo: 'abandonada',
            segundosDeVozCliente: segundos.current,
          });
        }
      }
    };
  }, [terminar]);

  const colgar = useCallback(() => terminar('abandonada'), [terminar]);

  /* Done on purpose, once the server says it would pass. The server
     still judges from its own record: this only names the intent. */
  const completar = useCallback(() => terminar('completada'), [terminar]);

  /* Ask the server where the call stands, every few seconds, only while
     it is open. One request in flight at a time; a failed poll changes
     nothing on screen and the next one tries again. */
  const sesionId = estado.sesion?.sesionId ?? null;
  const enLlamada = estado.fase === 'en-llamada';
  useEffect(() => {
    if (!enLlamada || !sesionId) return;
    let vivo = true;
    let enVuelo = false;
    const sondear = async () => {
      if (enVuelo) return;
      enVuelo = true;
      const r = await leerProgreso(sesionId);
      enVuelo = false;
      if (vivo && r.ok) setEstado((e) => ({ ...e, progreso: r.datos }));
    };
    void sondear();
    const cada = setInterval(() => void sondear(), CADA_MS);
    return () => {
      vivo = false;
      clearInterval(cada);
    };
  }, [enLlamada, sesionId]);

  /* The phase as the AppState listener needs it: a ref, because the
     listener is subscribed once and would otherwise read the phase of
     the render that subscribed it. */
  const faseActual = useRef(estado.fase);
  useEffect(() => {
    faseActual.current = estado.fase;
  }, [estado.fase]);

  /* Leaving the app mid-call hangs up. The microphone stays open and
     the meter keeps billing otherwise, and a call that survives a trip
     to the launcher is a toll that can be waited out (see `fondo`). */
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estadoApp) => {
      if (!colgarAlIrseAlFondo(faseActual.current, estadoApp)) return;
      setEstado((e) => ({ ...e, fallo: e.fallo ?? AVISO_DE_FONDO }));
      void terminar('abandonada');
    });
    return () => suscripcion.remove();
  }, [terminar]);

  /* The counted exit. Closed with its own reason so the server records
     an emergency and not an abandoned call: the two are different
     facts about the learner's week. */
  const porEmergencia = useCallback(() => terminar('emergencia'), [terminar]);

  return {
    ...estado,
    segundos: segundosEnPantalla(estado.progreso, estado.segundos),
    colgar,
    completar,
    porEmergencia,
  };
}
