import { useEffect, useRef, useState } from 'react';
import type { EstadoConexion } from '@/core/http/model/conexion';
import { loQueFalta } from '../model/progreso';
import { useSesionDeVoz } from '../hooks/useSesionDeVoz';
import { caerAPreguntas, minutosAConceder } from '../model/peaje-por-voz';
import { PantallaVoz, type EmergenciaEnPantalla } from './PantallaVoz';

/**
 * The toll paid by talking.
 *
 * Owns the call and nothing else. What a passed toll is worth, where
 * the learner goes next and how the native block is lifted belong to
 * the route, which hands them in as callbacks; this component says
 * when each one applies.
 */
export function PeajePorVoz({
  emergencia,
  minutosDeEmergencia,
  conexion,
  alAprobar,
  alAbrirLaApp,
  alCaerAPreguntas,
}: {
  /** The counted exit, already wired to spend and grant. `usar` says
      whether it was spent, so the call can be closed for that reason. */
  emergencia: {
    readonly texto: string;
    readonly disponible: boolean;
    readonly usar: () => boolean;
  };
  minutosDeEmergencia: number;
  /** What the radio says, so a failure before the call can be told
      apart from a server that refused one. */
  conexion: EstadoConexion;
  /** Called once per visit, the moment the server approves, with the
      minutes it granted. Grant first, open later: a learner who goes
      home instead of tapping keeps what they earned. */
  alAprobar: (minutos: number) => void;
  /** The tap after approval: back to the app they were reaching for. */
  alAbrirLaApp: () => void;
  /** A call that could not begin becomes the question toll. */
  alCaerAPreguntas: () => void;
}) {
  /* Retrying is remounting: the hook opens one session per mount, and
     a new key is the honest way to ask for a new one. */
  const [intento, setIntento] = useState(0);

  return (
    <Llamada
      key={intento}
      emergencia={emergencia}
      minutosDeEmergencia={minutosDeEmergencia}
      conexion={conexion}
      alAprobar={alAprobar}
      alAbrirLaApp={alAbrirLaApp}
      alCaerAPreguntas={alCaerAPreguntas}
      alReintentar={() => setIntento((i) => i + 1)}
    />
  );
}

function Llamada({
  emergencia,
  minutosDeEmergencia,
  conexion,
  alAprobar,
  alAbrirLaApp,
  alCaerAPreguntas,
  alReintentar,
}: {
  emergencia: {
    readonly texto: string;
    readonly disponible: boolean;
    readonly usar: () => boolean;
  };
  minutosDeEmergencia: number;
  conexion: EstadoConexion;
  alAprobar: (minutos: number) => void;
  alAbrirLaApp: () => void;
  alCaerAPreguntas: () => void;
  alReintentar: () => void;
}) {
  const voz = useSesionDeVoz({ origen: 'peaje' });
  const aprobado = useRef(false);
  /* Set by «Terminar y abrir la app»: once the verdict confirms, the
     app opens without a second tap. `abrirLaApp` awaits the grant. */
  const quiereAbrir = useRef(false);

  useEffect(() => {
    if (voz.fase !== 'terminada' || aprobado.current) return;
    const minutos = minutosAConceder(voz.veredicto);
    if (minutos <= 0) return;
    aprobado.current = true;
    alAprobar(minutos);
    if (quiereAbrir.current) alAbrirLaApp();
  }, [voz.fase, voz.veredicto, alAprobar, alAbrirLaApp]);

  /* No network and no call: the learner heard nothing and loses
     nothing by answering questions instead. Decided from the state and
     not from the error text, which is for reading, not for branching. */
  useEffect(() => {
    if (caerAPreguntas(voz.fase, voz.huboLlamada, conexion)) alCaerAPreguntas();
  }, [voz.fase, voz.huboLlamada, conexion, alCaerAPreguntas]);

  const emergenciaEnPantalla: EmergenciaEnPantalla = {
    texto: emergencia.texto,
    disponible: emergencia.disponible,
    usar: () => {
      if (!emergencia.usar()) return;
      void voz.porEmergencia();
    },
  };

  const aprobada = voz.veredicto?.aprobada === true;

  return (
    <PantallaVoz
      fase={voz.fase}
      motor={voz.motor}
      tema={voz.sesion?.tema ?? null}
      segundos={voz.segundos}
      objetivo={voz.sesion?.segundosObjetivo ?? null}
      hablando={voz.hablando}
      turnos={voz.turnos}
      veredicto={voz.veredicto}
      fallo={voz.fallo}
      alColgar={() => void voz.colgar()}
      cumple={voz.progreso?.cumple ?? false}
      falta={loQueFalta(voz.progreso)}
      alCompletar={{
        texto: 'Terminar y abrir la app',
        alTocar: () => {
          quiereAbrir.current = true;
          void voz.completar();
        },
      }}
      alSalir={aprobada ? { texto: 'Abrir la app', alTocar: alAbrirLaApp } : null}
      alReintentar={{ texto: 'Intentar de nuevo', alTocar: alReintentar }}
      alternativa={{
        texto:
          voz.fase === 'fallo'
            ? 'Resolver ejercicios en vez de hablar'
            : 'No puedo hablar ahora: responder preguntas',
        alTocar: alCaerAPreguntas,
      }}
      emergencia={emergenciaEnPantalla}
      minutosDeEmergencia={minutosDeEmergencia}
    />
  );
}
