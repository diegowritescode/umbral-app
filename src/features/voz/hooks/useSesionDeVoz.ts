import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cerrarSesion,
  crearSesion,
  intercambiarSdp,
  type MotivoDeCierre,
  type SesionDeVoz,
  type Veredicto,
} from '../api/voz';
import type { EstadoDelMotor, MotorDeVoz } from '../model/MotorDeVoz';
import { MotorWebRtc } from '../motores/webrtc';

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
  readonly sesion: SesionDeVoz | null;
  readonly motor: EstadoDelMotor;
  readonly segundos: number;
  readonly hablando: boolean;
  /** What the learner last said, as the provider heard it. For debugging. */
  readonly ultimaDelUsuario: string | null;
  readonly veredicto: Veredicto | null;
  readonly fallo: string | null;
}

const INICIAL: EstadoDeLaSesionDeVoz = {
  fase: 'preparando',
  sesion: null,
  motor: 'inactivo',
  segundos: 0,
  hablando: false,
  ultimaDelUsuario: null,
  veredicto: null,
  fallo: null,
};

const crearMotorWebRtc = (): MotorDeVoz => new MotorWebRtc();

export function useSesionDeVoz(crearMotor: () => MotorDeVoz = crearMotorWebRtc) {
  const [estado, setEstado] = useState<EstadoDeLaSesionDeVoz>(INICIAL);

  /* The factory is read once. Taking it as an effect dependency would
     re-run the effect — and abandon the call — whenever a parent
     passed a new arrow function. */
  const fabrica = useRef(crearMotor);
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
        setEstado((e) => ({
          ...e,
          motor: motorEstado,
          fase:
            e.fase === 'preparando' && (motorEstado === 'escuchando' || motorEstado === 'hablando')
              ? 'en-llamada'
              : e.fase,
        })),
      ),

      m.escuchar('vozUsuario', ({ segundosAcumulados, hablando }) => {
        segundos.current = segundosAcumulados;
        setEstado((e) => ({ ...e, segundos: segundosAcumulados, hablando }));

        /* The goal, read live. The server decides approval from its own
           record; what this does is end the call the moment the number
           on screen says 180, so the learner is not left talking past
           «Listo». */
        const objetivo = sesion.current?.segundosObjetivo;
        if (objetivo !== undefined && segundosAcumulados >= objetivo) void terminar('completada');
      }),

      m.escuchar('transcripcion', (t) => {
        if (t.autor === 'usuario') setEstado((e) => ({ ...e, ultimaDelUsuario: t.texto }));
      }),

      m.escuchar('error', ({ mensaje }) => {
        setEstado((e) => ({ ...e, fallo: e.fallo ?? mensaje }));
        void terminar('error');
      }),
    ];

    void (async () => {
      const creada = await crearSesion('libre');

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

  return { ...estado, colgar };
}
