import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSesion } from '@/features/sesion/hooks/useSesion';
import { useLote } from '@/features/offline/hooks/useLote';
import { useCola } from '@/features/offline/hooks/useCola';
import { useBloqueoPersistido } from '@/features/offline/hooks/useBloqueoPersistido';
import { useEmergencias } from '@/features/offline/hooks/useEmergencias';
import { PantallaPeaje } from '@/features/offline/components/PantallaPeaje';
import { TECHO } from '@/features/offline/model/costoDelError';
import { decidirPuerta, type DecisionDePuerta } from '@/features/offline/model/puerta';
import { EsqueletoPregunta } from '@/shared/ui/Esqueleto';
import { Texto } from '@/shared/ui';
import { MINUTOS_DE_EMERGENCIA, textoDelBoton } from '@/features/offline/model/emergencia';
import { MINUTOS_DESBLOQUEO } from '@/features/offline/model/peaje';
import { useBloqueo } from '@/features/bloqueo/hooks/useBloqueo';
import { alCambiarEstadoDeApp } from '@/features/bloqueo/model/respiro';
import { PeajePorVoz } from '@/features/voz/components/PeajePorVoz';
import { useModoDelPeaje } from '@/features/voz/hooks/useModoDelPeaje';
import { PLAZO_PARA_SABER_MS, puertaPedida } from '@/features/voz/model/peaje-por-voz';
import { almacenPeaje } from '@/core/almacenamiento/peaje';
import type { IntentoDelPeaje } from '@/features/offline/model/peaje';
import { NIVEL_POR_DEFECTO } from '@/shared/model/ingles';
import type { EstadoConexion } from '@/core/http/model/conexion';
import { avisarEmergencia } from '@/features/proteccion/api/eventos';

/**
 * The toll, as a route.
 *
 * Opened by the native shield when a blocked app is launched, and
 * reachable directly for validating the mechanic.
 *
 * It has two doors. With a network, the toll is three minutes of
 * English spoken to a live interlocutor; the server listens, counts
 * and decides. Without one, it is the question block that works with
 * the radio off. Which door opens is decided once per visit, in
 * `Bloque`, and a voice call that cannot even start falls back to the
 * questions on its own.
 */
export default function RutaPeaje() {
  const { cargando, autenticado } = useSesion();

  /* The block is drawn inside `Bloque`, which only mounts once the
     session is known. Drawing it here would open a billed call, or
     consume five questions from the pool, before we know whether this
     person is signed in. */
  if (cargando) return null;
  if (!autenticado) return <Redirect href="/entrar" />;

  return <Bloque />;
}

/**
 * What both doors share: the native grant, the breathing room, the
 * counted emergency and the way back to the app that was blocked.
 */
function Bloque() {
  const router = useRouter();
  const nativo = useBloqueo();
  const { puerta } = useLocalSearchParams<{ puerta?: string }>();
  const { modo, conexion, caerAPreguntas } = useModoDelPeaje(PLAZO_PARA_SABER_MS, puertaPedida(puerta));
  /* One count for both doors: an emergency is an emergency whichever
     toll was open. Owned here and not inside each toll, or the two
     would hold stale copies of the same number. */
  const emergencias = useEmergencias();

  /**
   * Back does not leave.
   *
   * This is what makes the toll a toll rather than an announcement.
   * Before it, the gesture dismissed the screen and reopening the
   * blocked app showed it again from the start — so the way past was
   * to press back twice.
   *
   * The exits that remain are deliberate: paying, spending an
   * emergency, or an empty pool. Android's own navigation out of the
   * app still works, and should: this is a study aid, not a kiosk.
   */
  useEffect(() => {
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => suscripcion.remove();
  }, []);

  /**
   * A few seconds of quiet while this screen comes up.
   *
   * Reported from a real phone: the exercises opened and a second
   * later the shield was back, unprompted. The blocked app is still
   * in the foreground while Android switches, so the shield fires on
   * it again and interrupts the very screen it asked for.
   *
   * Revoked on leaving, whichever way the learner leaves — paying,
   * spending an emergency, or an empty pool. The grant must not
   * outlive the screen, or thirty seconds of free access is exactly
   * what someone looking for a way out would find.
   */
  /* Set the moment minutes are granted, so the cleanup below knows
     not to take them back. A ref and not state: the cleanup runs
     during unmount and would read a stale value from a closure. */
  const concedido = useRef(false);
  /* The grant in flight, so whoever opens the app next can wait for
     it. Opening before it lands would meet the shield again. */
  const concesion = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    void nativo.respiro();

    /* The breathing room follows the screen, not the component. Going
       to the launcher does not unmount this route, so the cleanup
       below never ran and the thirty unspent seconds of use were a
       free pass into the blocked app — reported from a real phone:
       reach the toll, leave, open Instagram, no shield. Revoked when
       the app leaves the foreground unpaid, granted again when it
       returns, because the next arrival from the shield needs it. */
    const suscripcion = AppState.addEventListener('change', (estado) => {
      const accion = alCambiarEstadoDeApp(estado, concedido.current);
      if (accion === 'revocar') void nativo.terminarRespiro();
      if (accion === 'conceder') void nativo.respiro();
    });

    return () => {
      suscripcion.remove();
      /* Only when they left without earning anything.

         `relock` ends *every* active grant, breathing room and
         reward alike. Calling it unconditionally undid the fifteen
         minutes a moment after they were given: answer eight
         questions, get sent back to Inicio, open Instagram, blocked
         again. Reported from a real phone, and the worst failure
         this feature can have — the toll took the work and did not
         pay. */
      if (!concedido.current) void nativo.terminarRespiro();
    };
    /* Once, on mount. `nativo` is rebuilt on every render of the
       hook, so listing it would re-grant on each one. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const salir = useCallback(() => {
    /* The native layer is what actually unblocks the other app; this
       route's job ends here. */
    router.replace('/inicio');
  }, [router]);

  /**
   * The one place minutes are granted.
   *
   * Minutes of use, not of clock: the native budget only runs down
   * while a blocked app is in the foreground. The flag is set before
   * the call and not after it: unmounting runs the cleanup that calls
   * `relock`, and a grant still in flight would be cancelled by it —
   * the learner would pay the toll and get nothing.
   */
  const conceder = useCallback(
    async (minutos: number): Promise<void> => {
      concedido.current = true;
      concesion.current = nativo.conceder(minutos);
      await concesion.current;
    },
    [nativo],
  );

  /* Back to the app they were reaching for, if the platform lets us.
     It said "Abrir la app" and went to Inicio, which is a label that
     lies — and after paying a toll, lying is the last thing this
     screen should do. Where it cannot, the learner switches apps
     themselves; the minutes are already granted either way. */
  const abrirLaAppYSalir = useCallback(async () => {
    await concesion.current;
    const handle = await almacenPeaje.leerAppBloqueada();
    if (handle) await nativo.abrirApp(handle);
    salir();
  }, [nativo, salir]);

  /**
   * The counted way out. Returns whether one was spent, so the voice
   * toll can close its call for that reason and not as abandoned.
   *
   * Shorter than a paid toll, and that gap is the argument for
   * paying. The half-finished question block, if any, is kept: five
   * minutes later the same questions are still waiting. Clearing it
   * would make the emergency a free reset of work already done.
   */
  const usarEmergencia = useCallback((): boolean => {
    if (!emergencias.gastar()) return false;
    /* Told to the server for the weekly report (backend ADR 0061): the
       moment only, queued when there is no connection. */
    void avisarEmergencia();
    void conceder(MINUTOS_DE_EMERGENCIA).then(() => salir());
    return true;
  }, [emergencias, conceder, salir]);

  const emergencia = {
    texto: textoDelBoton(emergencias.restantes),
    disponible: emergencias.puedeUsar,
  };

  if (modo === 'esperando' || emergencias.cargando) return null;

  if (modo === 'voz') {
    return (
      <PeajePorVoz
        emergencia={{ ...emergencia, usar: usarEmergencia }}
        minutosDeEmergencia={MINUTOS_DE_EMERGENCIA}
        conexion={conexion}
        alAprobar={(minutos) => void conceder(minutos)}
        alAbrirLaApp={() => void abrirLaAppYSalir()}
        alCaerAPreguntas={caerAPreguntas}
      />
    );
  }

  return (
    <PuertaDePreguntas
      conexion={conexion}
      emergencia={{ ...emergencia, usar: () => void usarEmergencia() }}
      conceder={conceder}
      alAbrirLaApp={() => void abrirLaAppYSalir()}
    />
  );
}

type PropsDePreguntas = Parameters<typeof PeajePorPreguntas>[0];

/**
 * Before the block is drawn: fetch if the pool cannot pay it.
 *
 * Separate from `PeajePorPreguntas` because that one draws its block
 * on mount, from whatever the pool holds. The door from the voice toll
 * arrives with network and, after a contract change, with an empty
 * pool; drawing first would build an empty block and show the free
 * pass with the server one request away. Decision in `decidirPuerta`.
 */
function PuertaDePreguntas({ conexion, ...props }: PropsDePreguntas & { conexion: EstadoConexion }) {
  const { disponibles, rellenar } = useLote();
  /* Decided once, on the first render, and kept: the pool count
     changes while the fetch lands, and re-deciding would restart it. */
  const [decision] = useState<DecisionDePuerta>(() => decidirPuerta(disponibles, conexion));
  const [lista, setLista] = useState(decision === 'seguir');

  useEffect(() => {
    if (decision !== 'traer') return;
    let vivo = true;
    /* Whatever happens, the block starts: a failed fetch leaves the
       pool as it was and the screen below says so. */
    void rellenar(true).finally(() => {
      if (vivo) setLista(true);
    });
    return () => {
      vivo = false;
    };
  }, [decision, rellenar]);

  if (!lista) {
    return (
      <SafeAreaView className="flex-1 bg-fondo">
        <View className="flex-1 gap-4 px-5 py-6">
          <Texto estilo="titulo">Trayendo preguntas…</Texto>
          <Texto estilo="apoyo">Un momento: bajamos un bloque para este peaje.</Texto>
          <EsqueletoPregunta />
        </View>
      </SafeAreaView>
    );
  }

  return <PeajePorPreguntas {...props} />;
}

/**
 * The toll paid with questions: the door that needs no network.
 *
 * Everything it needs is on the device: the questions come from the
 * offline pool and the answers go into the queue.
 */
function PeajePorPreguntas({
  emergencia,
  conceder,
  alAbrirLaApp,
}: {
  emergencia: { readonly texto: string; readonly disponible: boolean; readonly usar: () => void };
  conceder: (minutos: number) => Promise<void>;
  alAbrirLaApp: () => void;
}) {
  const router = useRouter();
  const lote = useLote();
  const cola = useCola();

  /* Held in a ref so the hook can call it exactly once, on the mount
     where there is nothing to resume. Calling it on every render
     would eat the pool several questions at a time for one block. */
  /* Drawn up to the ceiling, not the base: a wrong answer lengthens
     the block, and questions that were never taken from the pool
     cannot be asked. Unused ones are not wasted — the pool is a
     local cache and they are still there next time. */
  const tomar = useRef(() => lote.tomarBloque(TECHO));
  const bloqueo = useBloqueoPersistido(() => tomar.current());

  /**
   * Clearing the block: queue the work, then grant the minutes.
   *
   * Both buttons on the paid screen come through here, because the
   * bookkeeping is identical for both — the minutes were earned, and a
   * learner who chooses to keep studying instead of opening Instagram
   * must not forfeit them or the choice is a trap. Only `destino`
   * differs: back to the app they were reaching for, or into the
   * drill.
   */
  const pagar = useCallback(
    (intentos: readonly IntentoDelPeaje[], destino: () => Promise<void> | void) => {
      if (intentos.length > 0) {
        const ahora = new Date();
        const preguntas = bloqueo.sesion?.preguntas ?? [];
        const porId = new Map(preguntas.map((p) => [p.id, p]));
        const total = intentos.reduce((s, i) => s + i.tiempoMs, 0);

        /* Queued rather than sent. There is no network while this toll
           runs — that is the premise — so the work waits and the queue
           drains when a connection appears. */
        cola.añadir({
          id: `peaje-${ahora.getTime()}`,
          /* Derived from the answers rather than from a timer started
             on mount: the learner may have left the screen open for an
             hour, or closed it overnight and come back. What counts is
             the time they spent answering. */
          empezadoEn: new Date(ahora.getTime() - total).toISOString(),
          terminadoEn: ahora.toISOString(),
          respuestas: intentos.map((i, indice) => {
            const p = porId.get(i.itemId);
            return {
              itemId: i.itemId,
              questionIndex: indice,
              area: p?.area ?? 'GRAM',
              dificultad: p?.dificultad ?? NIVEL_POR_DEFECTO,
              elegida: i.elegida,
              correcta: i.correcta,
              tiempoMs: i.tiempoMs,
            };
          }),
          intentos: 0,
        });
      }

      /* Cleared only now. Clearing it when the last question was
         answered would lose the answers if the queue write failed. */
      bloqueo.terminar();

      /* The reason the exercises were answered at all. Granted after
         the answers are queued, so a learner who earned their minutes
         keeps them even if the queue write fails — the opposite order
         would take the time away over a bookkeeping error. */
      void conceder(MINUTOS_DESBLOQUEO).then(async () => {
        await destino();
      });
    },
    [cola, bloqueo, conceder],
  );

  const cobrarYAbrir = useCallback(
    (intentos: readonly IntentoDelPeaje[]) => pagar(intentos, alAbrirLaApp),
    [pagar, alAbrirLaApp],
  );

  /* The drill rather than Inicio: a learner who taps "Seguir
     practicando" asked for exercises, and landing them on a dashboard
     would be the same kind of lie as "Abrir la app" was. */
  const seguirPracticando = useCallback(
    (intentos: readonly IntentoDelPeaje[]) =>
      pagar(intentos, () => router.replace('/entrenar')),
    [pagar, router],
  );

  if (bloqueo.cargando) return null;

  return (
    <PantallaPeaje
      preguntas={bloqueo.sesion?.preguntas ?? []}
      intentos={bloqueo.sesion?.intentos ?? []}
      avanzadas={bloqueo.sesion?.avanzadas ?? 0}
      retomada={bloqueo.retomada}
      emergencia={emergencia}
      minutosDeEmergencia={MINUTOS_DE_EMERGENCIA}
      alResponder={bloqueo.responder}
      alAvanzar={bloqueo.avanzar}
      alPagar={cobrarYAbrir}
      alSeguirPracticando={seguirPracticando}
      /* The pass with nothing to ask is a real pass: minutes granted
         and the app opened. It used to go back to Inicio without
         granting, so the shield fired again at once and the screen
         that said «pasas gratis» was a loop. */
      alSaltar={() => void conceder(MINUTOS_DESBLOQUEO).then(alAbrirLaApp)}
    />
  );
}
