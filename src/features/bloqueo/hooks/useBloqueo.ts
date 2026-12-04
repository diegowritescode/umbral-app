import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { objetivosParaDesbloquear, type AppConSaldo } from '../model/saldos';
import { decidirAplicar } from '../model/aplicar';
import { nativo } from '../api/nativo';
import { almacenPeaje } from '@/core/almacenamiento/peaje';
import { necesitaDivulgacion, yaConsintio } from '../model/divulgacion';
import {
  aLegible,
  permitidos,
  listoParaBloquear,
  sePuedeOmitir,
  siguientePendiente,
  type PasoLegible,
  type PasoNativo,
} from '../model/permisos';
import {
  ACCION_PRINCIPAL,
  ACCION_SECUNDARIA,
  SEGUNDOS_DE_RESPIRO,
  SELECCION,
  TEXTOS_DEL_ESCUDO,
  segundosDeDesbloqueo,
} from '../model/escudo';
import {
  ACTIVIDAD_HORARIO,
  enFranjaLibre,
  franjaParaGuardar,
  horarioDelBloqueo,
  leerFranjaGuardada,
  necesitaSincronizar,
  type FranjaLibre,
} from '../model/franja';
import { BORRADOR, NUEVAS, QUITADAS, cuentaDe } from '../model/borrador';
import type { AccionQueBaja } from '../model/acciones';

/**
 * Blocking, from the app's side.
 *
 * Re-reads the permissions whenever the app comes back to the
 * foreground, because that is exactly when they change: the learner
 * was just in Settings granting one. Without it the screen keeps
 * showing a red chip for something already allowed, and the obvious
 * conclusion is that the app does not work.
 */
export function useBloqueo() {
  const [disponible, setDisponible] = useState<boolean | null>(null);
  const [pasos, setPasos] = useState<readonly PasoLegible[]>([]);
  const [bloqueado, setBloqueado] = useState(false);
  const [appsSeleccionadas, setAppsSeleccionadas] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [sinPasos, setSinPasos] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  /* Whether the free-hours schedule is running in the native engine
     (backend ADR 0059). Read from the engine, never assumed from the
     stored window: the two disagree right after the update. */
  const [horarioActivo, setHorarioActivo] = useState(false);

  const refrescar = useCallback(async () => {
    const hay = await nativo.disponible();
    setDisponible(hay);
    if (!hay) {
      setCargando(false);
      return;
    }

    const [permisos, estado, meta, actividades] = await Promise.all([
      nativo.permisos(),
      nativo.estaBloqueado(),
      nativo.cuantasApps(SELECCION),
      nativo.actividades(),
    ]);

    if (permisos.ok) {
      const crudos = (permisos.valor as { steps?: PasoNativo[] }).steps ?? [];
      /* `permitidos` first: `deviceAdmin` must never reach the
         screen, whatever the module reports. See `PASOS_PROHIBIDOS`
         — preventing uninstall is the one thing Play does not allow
         a self-control app to do. */
      setPasos(permitidos(crudos).map(aLegible));
      /* An empty list from a call that worked is not a failure — it
         is a platform with no steps to grant. Said out loud anyway,
         because an empty section with a heading over it looks like a
         screen that failed to load. */
      setSinPasos(crudos.length === 0);
    } else {
      /* Swallowing this is what made a typo look like a missing
         feature: the section rendered its heading and nothing else,
         with no way to tell "no permissions needed" from "the call
         did not work". */
      setFallo(permisos.motivo);
      setPasos([]);
    }
    if (estado.ok) setBloqueado(estado.valor);
    if (meta.ok) setAppsSeleccionadas(meta.valor?.applicationCount ?? 0);
    if (actividades.ok) setHorarioActivo((actividades.valor ?? []).includes(ACTIVIDAD_HORARIO));

    setCargando(false);
  }, []);

  useEffect(() => {
    void refrescar();

    /* Settings is a different app, so coming back is the only signal
       that a permission may have changed. */
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void refrescar();
    });
    return () => suscripcion.remove();
  }, [refrescar]);

  /**
   * Steps the learner chose to pass over.
   *
   * Loaded once and kept on the device. A skip that is forgotten on
   * restart is not a skip: the step whose state this phone will not
   * report would wall the setup again on every launch, which is the
   * failure this exists to end.
   */
  const [omitidos, setOmitidos] = useState<readonly string[]>([]);

  /* Which data-reading permissions the learner has agreed to after
     reading the disclosure, and which one is on screen right now.
     Separate from `omitidos`: skipping a step is «not now», and
     consent is «I read what you collect and I agree». */
  const [consentidos, setConsentidos] = useState<readonly string[]>([]);
  const [divulgando, setDivulgando] = useState<string | null>(null);

  /* The free hours. Null until read, then the window or «off». Read
     once per mount like the skips: the store is the source, and a
     window changed on this screen is written there before anything
     else happens. */
  const [franja, setFranja] = useState<FranjaLibre | null>(null);
  const [franjaLeida, setFranjaLeida] = useState(false);

  useEffect(() => {
    let vivo = true;
    void almacenPeaje.leerFranja<unknown>().then((guardada) => {
      if (!vivo) return;
      setFranja(leerFranjaGuardada(guardada));
      setFranjaLeida(true);
    });
    void almacenPeaje.leerPermisosOmitidos().then((guardados) => {
      if (vivo && guardados) setOmitidos(guardados);
    });
    void almacenPeaje.leerPermisosConsentidos().then((guardados) => {
      if (vivo && guardados) setConsentidos(guardados);
    });
    return () => {
      vivo = false;
    };
  }, []);

  const siguiente = siguientePendiente(pasos, omitidos);
  const listo = listoParaBloquear(pasos);

  /**
   * Pass over the step in front, and remember it.
   *
   * Only ever a recommended one — `sePuedeOmitir` refuses a required
   * step, and `siguientePendiente` refuses to honour a skip of one,
   * because without those the toll blocks nothing and a setup that
   * calls itself done while the feature is dead is worse than a wall.
   *
   * The step keeps its row. Skipping is not dismissing: it can still
   * be granted later, and on the next launch the app re-reads it, so
   * a learner who does find the right switch sees it turn green
   * without having to undo anything.
   */
  const omitirSiguiente = useCallback(async () => {
    if (!siguiente || !sePuedeOmitir(siguiente)) return;
    const nuevos = [...omitidos, siguiente.id];
    setOmitidos(nuevos);
    await almacenPeaje.guardarPermisosOmitidos(nuevos);
  }, [siguiente, omitidos]);

  /* Sends the learner to the system screen. Private on purpose: for
     a step that reads data, nothing may call this before the
     disclosure has been accepted. `pedirSiguiente` is the door. */
  const abrirAjustesDelPaso = useCallback(
    async (pasoId: string) => {
      setFallo(null);
      const r = await nativo.pedirPermiso(pasoId);
      if (!r.ok) setFallo(r.motivo);
      /* Not refreshed here: the system screen is now in front, and the
         status only settles once the learner comes back — which the
         AppState listener already handles. */
    },
    [],
  );

  /**
   * Asks for the next permission, showing the disclosure first when
   * the step reads data about the learner.
   *
   * Play's User Data policy wants the disclosure «immediately
   * preceded by» the request, so it is interposed here rather than
   * on a settings page somebody has to find. Steps that collect
   * nothing — the overlay, notifications — go straight through:
   * «Cannot be included with other disclosures unrelated to personal
   * and sensitive user data collection» cuts both ways, and a
   * consent screen in front of a harmless permission teaches the
   * learner to tap past the one that matters.
   */
  const pedirSiguiente = useCallback(async () => {
    if (!siguiente) return;

    if (necesitaDivulgacion(siguiente.id) && !yaConsintio(consentidos, siguiente.id)) {
      setDivulgando(siguiente.id);
      return;
    }

    await abrirAjustesDelPaso(siguiente.id);
  }, [siguiente, consentidos, abrirAjustesDelPaso]);

  /** The learner read the disclosure and agreed. Only then, Settings. */
  const aceptarDivulgacion = useCallback(async () => {
    const paso = divulgando;
    if (!paso) return;

    const nuevos = consentidos.includes(paso) ? consentidos : [...consentidos, paso];
    setConsentidos(nuevos);
    setDivulgando(null);
    /* Stored before opening Settings, so a learner who grants the
       permission and never returns to this screen is not asked
       again for something they already agreed to. */
    await almacenPeaje.guardarPermisosConsentidos(nuevos);

    await abrirAjustesDelPaso(paso);
  }, [divulgando, consentidos, abrirAjustesDelPaso]);

  /**
   * «Ahora no», the back button, or anything else that is not a yes.
   *
   * Records nothing. Play: navigating away from the disclosure is
   * not consent, so refusing has to leave the state exactly as it
   * was — the next tap on the button shows the disclosure again.
   */
  const rechazarDivulgacion = useCallback(() => {
    setDivulgando(null);
  }, []);

  const leerSaldos = useCallback(async (): Promise<AppConSaldo[]> => {
    const guardados = await almacenPeaje.leerSaldos<
      Array<{ handle: string; segundos: number; desde: number }>
    >();
    if (!guardados) return [];

    const ahora = Date.now();
    /* Dropped at midnight, because that is when the module expires
       an unspent budget. Anything older than a day is stale by
       definition. */
    const deHoy = guardados.filter(
      (g) => new Date(g.desde).toDateString() === new Date(ahora).toDateString(),
    );

    return deHoy.map((g) => ({ handle: g.handle, segundos: g.segundos }));
  }, []);

  /**
   * Applies the block to whatever is selected.
   *
   * Called after every change in the picker, not from a button. "What
   * is selected is blocked" is a rule that explains itself; a
   * separate Block button leaves a state where something is picked
   * and nothing is blocked, and no label makes that clear.
   */
  const aplicarCon = useCallback(async (
    horario: FranjaLibre | null,
    restaurarTiempoGanado: boolean,
  ) => {
    setFallo(null);

    const meta = await nativo.cuantasApps(SELECCION);

    /* The branch decision lives in `decidirAplicar`, tested on its
       own, because the version inlined here was wrong in a way no
       test caught: `meta.ok === false` fell through to `cuantas = 0`
       and called `unblockAll`. «Volver a bloquear» took the shield
       DOWN, and said nothing. */
    const decision = decidirAplicar(meta, listoParaBloquear(pasos));

    if (decision.tipo === 'no-se-pudo-leer') {
      /* Deliberately changes nothing else: not the count, not
         `bloqueado`. We did not learn anything, so nothing may be
         written down as if we had. */
      setFallo('No pudimos leer tus apps escogidas. Intenta de nuevo.');
      return;
    }

    setAppsSeleccionadas(decision.tipo === 'bloquear' ? decision.cuantas : 0);

    if (decision.tipo === 'soltar') {
      /* Nothing selected means nothing blocked. Leaving an old block
         up after the learner cleared the list would be the app
         refusing to let go — the schedule included. */
      await nativo.dejarDeMonitorear(ACTIVIDAD_HORARIO);
      setHorarioActivo(false);
      const r = await nativo.desbloquearTodo();
      if (!r.ok) setFallo(r.motivo);
      setBloqueado(false);
      return;
    }

    if (decision.tipo === 'faltan-permisos') {
      /* `blockSelection` can return without error while the system
         refuses to act, because Android cannot shield anything
         without usage access. The screen then said "1 app bloqueada"
         over a block that was not happening — reported from a real
         phone, and the worst kind of failure this feature can have:
         it tells a learner they are protected when they are not. */
      setFallo(
        'Faltan permisos. Concédelos arriba y vuelve a escoger tus apps.',
      );
      setBloqueado(false);
      return;
    }

    /* The shield is configured before the block, so the first thing a
       learner sees is already the right screen. */
    await nativo.configurarEscudo(TEXTOS_DEL_ESCUDO);
    await nativo.accionesDelEscudo({
      primaryAction: ACCION_PRINCIPAL,
      secondaryAction: ACCION_SECUNDARIA,
    });

    /* Stopped first even when it is about to start again: updating a
       schedule in place keeps the shields of an interval in progress,
       and an interval `unblockAll` lifted stays lifted. Stopping and
       starting is the only way to get exactly what was asked. */
    await nativo.dejarDeMonitorear(ACTIVIDAD_HORARIO);

    let r;
    if (horario) {
      /* With free hours the block is the schedule alone. The manual
         block goes, because it knows no hours: left up, it would
         shield the apps through the very window it was meant to
         free. `unblockAll` also ends earned time, which the restore
         below hands back as `blockSelection` does. */
      await nativo.desbloquearTodo();
      r = await nativo.monitorear(horarioDelBloqueo(horario));
    } else {
      r = await nativo.bloquear(SELECCION);
    }
    setHorarioActivo(Boolean(horario) && r.ok);
    if (!r.ok) {
      setFallo(r.motivo);
      setBloqueado(false);
      return;
    }

    /* Only when the block was NOT what the learner asked for.

       `blockSelection` cancels every active unlock, so ticking one
       more app in the picker silently took away time already earned.
       Reissuing the grants repairs that.

       But «Volver a bloquear» is the opposite intention, and running
       this there is what made that button useless: the saved balance
       outlives the minutes it bought — nothing deletes it when the
       time runs out, only midnight does — so after spending fifteen
       minutes on Instagram, the record said fifteen still. The block
       went up and this immediately took it back down, one app at a
       time. `isBlocked()` then answered false, truthfully, and the
       screen blamed the permissions.

       Reported from a real phone: «sigue sin bloquear nada ese
       botón», with every permission granted.

       So the restore belongs to the picker, which is the only caller
       whose block was a side effect. A learner who asks for the
       shield gets the shield. */
    if (restaurarTiempoGanado) {
      const vivos = await leerSaldos();
      for (const saldo of vivos) {
        await nativo.desbloqueoTemporal(saldo.segundos, {
          handle: saldo.handle,
          type: 'application',
        });
      }
    }

    /* Asked, not assumed. A call that returned without error is not
       the same as a shield that is up, and this is the one place
       where believing the optimistic answer misleads a learner about
       whether their phone is actually guarded. */
    const confirmado = await nativo.estaBloqueado();
    /* Inside the free hours nothing should be shielded, so «not
       blocked» is the right answer there and not a failure. */
    const esperado = !enFranjaLibre(horario, new Date());
    if (esperado && confirmado.ok && !confirmado.valor) {
      setFallo(
        'El sistema no aplicó el bloqueo. Revisa los permisos de arriba.',
      );
      setBloqueado(false);
      return;
    }

    setBloqueado(confirmado.ok ? confirmado.valor : esperado);
  }, [pasos, leerSaldos]);

  /** Applies the block with the free hours the learner chose. */
  const aplicar = useCallback(
    (restaurarTiempoGanado = false) => aplicarCon(franja, restaurarTiempoGanado),
    [aplicarCon, franja],
  );

  /**
   * Changes the free hours, stores them, and re-applies at once.
   *
   * Written before applying, so a change that the phone then refuses
   * is still the learner's choice on the next launch, and the screen
   * re-applies it from there.
   */
  const cambiarFranja = useCallback(async (nueva: FranjaLibre | null) => {
    setFranja(nueva);
    await almacenPeaje.guardarFranja(franjaParaGuardar(nueva));
    if (appsSeleccionadas > 0 && listoParaBloquear(pasos)) {
      await aplicarCon(nueva, true);
    }
  }, [appsSeleccionadas, pasos, aplicarCon]);

  /**
   * Brings the phone in line with the chosen free hours, when it is
   * not. Called by the setup screen once it has read everything; see
   * `necesitaSincronizar` for when that is.
   */
  const sincronizarHorario = useCallback(async () => {
    if (!franjaLeida) return;
    const hace = necesitaSincronizar({
      franja,
      horarioActivo,
      bloqueado,
      apps: appsSeleccionadas,
      listo: listoParaBloquear(pasos),
    });
    if (hace) await aplicarCon(franja, true);
  }, [franjaLeida, franja, horarioActivo, bloqueado, appsSeleccionadas, pasos, aplicarCon]);

  /**
   * Copies the blocked selection into the draft the picker edits.
   *
   * `conservar` keeps a draft whose removals are still waiting: wiping
   * it on reopening the picker would silently cancel the request.
   */
  const prepararBorrador = useCallback(async (conservar: boolean) => {
    if (conservar) {
      const hay = await nativo.existeSeleccion(BORRADOR);
      if (hay.ok && hay.valor) return;
    }
    await nativo.borrarSeleccion(BORRADOR);
    await nativo.unir(BORRADOR, [SELECCION]);
  }, []);

  /**
   * After a change in the picker: what was added is blocked at once,
   * and what was removed is counted for the wait (backend ADR 0060).
   * Null when the selections could not be read.
   */
  const alCambiarBorrador = useCallback(async (): Promise<{ quitadas: number } | null> => {
    const [hayBorrador, hayBloqueada] = await Promise.all([
      nativo.existeSeleccion(BORRADOR),
      nativo.existeSeleccion(SELECCION),
    ]);
    if (!hayBorrador.ok || !hayBloqueada.ok) {
      setFallo('No pudimos leer tus apps escogidas. Intenta de nuevo.');
      return null;
    }

    let nuevas: number;
    let quitadas: number;
    if (!hayBloqueada.valor) {
      /* Nothing blocked yet: the first pick. Everything is an addition. */
      const meta = hayBorrador.valor ? await nativo.cuantasApps(BORRADOR) : null;
      nuevas = meta?.ok ? cuentaDe(meta.valor) : 0;
      quitadas = 0;
    } else if (!hayBorrador.valor) {
      /* The picker dropped the draft: everything was unticked. */
      nuevas = 0;
      const meta = await nativo.cuantasApps(SELECCION);
      quitadas = meta.ok ? cuentaDe(meta.valor) : 0;
    } else {
      /* `restar` writes nothing when a source is missing, so a stale
         result from the last change would be read as this one's. */
      await nativo.borrarSeleccion(NUEVAS);
      await nativo.borrarSeleccion(QUITADAS);
      await nativo.restar(NUEVAS, BORRADOR, SELECCION);
      await nativo.restar(QUITADAS, SELECCION, BORRADOR);
      const [n, q] = await Promise.all([nativo.cuantasApps(NUEVAS), nativo.cuantasApps(QUITADAS)]);
      nuevas = n.ok ? cuentaDe(n.valor) : 0;
      quitadas = q.ok ? cuentaDe(q.valor) : 0;
    }

    if (nuevas > 0) {
      /* The union of both: the additions go in, the removals stay. */
      await nativo.unir(SELECCION, [SELECCION, BORRADOR]);
      /* `true`: a side effect of the picker, so earned time is handed
         back as before (see `aplicarCon`). */
      await aplicar(true);
    }
    return { quitadas };
  }, [aplicar]);

  /** The draft becomes the blocked selection. Only after the wait and the sentence. */
  const aplicarBorrador = useCallback(async () => {
    await nativo.unir(SELECCION, [BORRADOR]);
    await aplicar(true);
  }, [aplicar]);

  /* The schedule too. «Quitar el bloqueo de todas» used to mean off
     until the learner put it back; `unblockAll` alone would only lift
     today's interval, and the shield would return at the next one
     with nobody having asked. */
  const quitarTodo = useCallback(async () => {
    await nativo.dejarDeMonitorear(ACTIVIDAD_HORARIO);
    setHorarioActivo(false);
    const r = await nativo.desbloquearTodo();
    if (!r.ok) setFallo(r.motivo);
    setBloqueado(false);
  }, []);

  /**
   * Runs what the learner waited and spoke for (backend ADR 0060).
   * Only `useEspera` calls this, after the server heard the sentence.
   */
  const bajarProteccion = useCallback(async (accion: AccionQueBaja) => {
    if (accion.tipo === 'quitar-todo') await quitarTodo();
    else if (accion.tipo === 'franja') await cambiarFranja(accion.nueva);
    else await aplicarBorrador();
  }, [quitarTodo, cambiarFranja, aplicarBorrador]);

  /**
   * Gives every blocked app its own budget of use.
   *
   * One grant per app rather than one for the block. A whole-block
   * grant is replaced by the next one, so answering five questions
   * for Facebook wiped the eight minutes left on Instagram —
   * reported from real use, and exactly what the module says
   * happens.
   *
   * One round of questions still unlocks everything. Each app just
   * keeps its own clock.
   */
  const conceder = useCallback(async (minutos: number) => {
    const segundos = segundosDeDesbloqueo(minutos);
    const tokens = await nativo.tokensDe(SELECCION);

    const objetivos = tokens.ok
      ? objetivosParaDesbloquear(tokens.valor ?? [])
      : [];

    if (objetivos.length === 0) {
      /* No handles to target — an older module, a selection made of
         categories, or a read that failed. The whole-block grant is
         the fallback: worse when several apps are blocked, and far
         better than granting nothing after five answered questions. */
      const r = await nativo.desbloqueoTemporal(segundos);
      if (!r.ok) setFallo(r.motivo);
      return r.ok;
    }

    let alguno = false;
    const concedidos: Array<{ handle: string; segundos: number; desde: number }> = [];

    for (const handle of objetivos) {
      const r = await nativo.desbloqueoTemporal(segundos, {
        handle,
        type: 'application',
      });
      if (r.ok) {
        alguno = true;
        concedidos.push({ handle, segundos, desde: Date.now() });
      }
    }

    /* Written down because the module cannot be asked later: a
       targeted grant is invisible to `getRemainingUnlockSeconds`. */
    if (concedidos.length > 0) await almacenPeaje.guardarSaldos(concedidos);

    if (!alguno) setFallo('No pudimos darte el tiempo. Intenta de nuevo.');
    return alguno;
  }, []);

  /**
   * How much earned time is left, as far as we can tell.
   *
   * The module cannot answer this for targeted grants:
   * `getRemainingUnlockSeconds` reports only the whole-block budget,
   * and says so. So this is what was granted, not what remains — it
   * cannot know how much of it was spent.
   *
   * Which is why the screen says "hasta 15 min" rather than counting
   * down. Showing a number that only goes down when the app is
   * reopened, while the learner watches reels, would be the same
   * kind of lie that started this.
   */

  /**
   * A few seconds so the shield does not interrupt the screen it
   * asked for.
   *
   * Reported from a real phone: tapping Resolverlas opened the
   * exercises and a second later the shield was back, unprompted.
   * The blocked app is still in the foreground while Android
   * switches, and the shield fires on it again.
   *
   * Not a reward — thirty seconds, revoked the moment the learner
   * leaves the toll.
   */
  const respiro = useCallback(async () => {
    await nativo.desbloqueoTemporal(SEGUNDOS_DE_RESPIRO);
  }, []);

  /** Ends the breathing room. The shield comes straight back. */
  const terminarRespiro = useCallback(async () => {
    await nativo.volverABloquear();
  }, []);

  /**
   * Brings the blocked app back to the front, where the platform
   * allows it.
   *
   * Reported from a real phone: the finish button said "Abrir la
   * app" and went to AICFES Inicio instead. After eight questions,
   * a label that lies is the last thing this screen should do.
   */
  const abrirApp = useCallback(async (handle: string) => {
    const r = await nativo.abrirApp(handle);
    return r.ok;
  }, []);

  return {
    disponible,
    cargando,
    pasos,
    /** The call worked and reported nothing to grant. */
    sinPasos,
    siguiente,
    listo,
    bloqueado,
    appsSeleccionadas,
    fallo,
    refrescar,
    pedirSiguiente,
    omitirSiguiente,
    /** The step whose disclosure is on screen, or null. */
    divulgando,
    aceptarDivulgacion,
    rechazarDivulgacion,
    /** True when this step can be passed over: recommended, not required. */
    sePuedeOmitirSiguiente: siguiente ? sePuedeOmitir(siguiente) : false,
    aplicar,
    quitarTodo,
    prepararBorrador,
    alCambiarBorrador,
    aplicarBorrador,
    bajarProteccion,
    /** The free hours, or null when off. Meaningful once `franjaLeida`. */
    franja,
    franjaLeida,
    /** The free-hours schedule is running in the native engine. */
    horarioActivo,
    cambiarFranja,
    sincronizarHorario,
    conceder,
    leerSaldos,
    respiro,
    terminarRespiro,
    abrirApp,
  };
}

export type Bloqueo = ReturnType<typeof useBloqueo>;
