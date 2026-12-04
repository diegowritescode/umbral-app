import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * What the toll remembers between launches.
 *
 * `AsyncStorage` and not `SecureStore`: none of this is a secret, and
 * the toll has to work with no connection on a phone whose data ran
 * out — which is most phones, late in the month. The keystore would
 * buy nothing and cost a read that can fail.
 *
 * Every read returns the safe value on failure rather than throwing.
 * A corrupted block should start a new one, never leave a learner
 * staring at a crash with their phone locked.
 *
 * Generic in what it stores, because `core` must not know about a
 * feature's shapes — the layer test says so, and it is right: the
 * store's job is bytes and failure handling, and what those bytes
 * mean belongs to the feature that wrote them.
 */
const CLAVE_SESION = 'aicfes.peaje.sesion';
const CLAVE_EMERGENCIAS = 'aicfes.peaje.emergencias';
const CLAVE_DESBLOQUEO = 'aicfes.peaje.desbloqueoHasta';
const CLAVE_APP = 'aicfes.peaje.appBloqueada';
const CLAVE_SALDOS = 'aicfes.peaje.saldos';
/* Permission steps the learner chose to pass over. Persisted because
   a skip that is forgotten on restart is not a skip: the step the
   phone will not report would wall the setup again on every launch. */
const CLAVE_OMITIDOS = 'aicfes.bloqueo.permisosOmitidos';
/* Which permissions the learner agreed to AFTER reading the
   disclosure. Separate from the granted state: the OS owns whether a
   permission is on, and this owns whether they were told first. A
   learner who revokes it in Settings has withdrawn the agreement
   too, so the screen re-asks. */
const CLAVE_CONSENTIDOS = 'aicfes.bloqueo.permisosConsentidos';
/* The free hours (backend ADR 0059): the window, or an explicit «off».
   Absent means never chosen, which the feature reads as its default. */
const CLAVE_FRANJA = 'aicfes.bloqueo.franjaLibre';
/* A pending request to lower protection and when it was made (backend
   ADR 0060). Stored because the wait must survive closing the app:
   a wait that restarts on every launch is a wall, not a wait. */
const CLAVE_SOLICITUD = 'aicfes.bloqueo.solicitud';
/* Emergencies spent and not yet told to the server, by moment (backend
   ADR 0061). Often spent offline, so they wait here with their date. */
const CLAVE_AVISOS = 'aicfes.bloqueo.avisosPendientes';

async function leerJson<T>(clave: string): Promise<T | null> {
  try {
    const crudo = await AsyncStorage.getItem(clave);
    if (!crudo) return null;
    return JSON.parse(crudo) as T;
  } catch {
    /* Unparseable is the same as absent. The alternative — throwing
       into a screen the learner cannot leave — is worse than losing
       two answered questions. */
    return null;
  }
}

async function escribirJson(clave: string, valor: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* A block that cannot be saved still works for this run. Silence
       is right here, unlike in the session store, where a write that
       fails means the next launch signs the learner out. */
  }
}

export const almacenPeaje = {
  leerSesion: <T>() => leerJson<T>(CLAVE_SESION),

  leerPermisosOmitidos: () => leerJson<string[]>(CLAVE_OMITIDOS),

  guardarPermisosOmitidos: (ids: readonly string[]) =>
    escribirJson(CLAVE_OMITIDOS, ids),

  leerPermisosConsentidos: () => leerJson<string[]>(CLAVE_CONSENTIDOS),

  guardarPermisosConsentidos: (ids: readonly string[]) =>
    escribirJson(CLAVE_CONSENTIDOS, ids),

  leerFranja: <T>() => leerJson<T>(CLAVE_FRANJA),

  guardarFranja: (franja: unknown) => escribirJson(CLAVE_FRANJA, franja),

  leerAvisos: <T>() => leerJson<T>(CLAVE_AVISOS),

  guardarAvisos: (avisos: unknown) => escribirJson(CLAVE_AVISOS, avisos),

  leerSolicitud: <T>() => leerJson<T>(CLAVE_SOLICITUD),

  guardarSolicitud: (solicitud: unknown) => escribirJson(CLAVE_SOLICITUD, solicitud),

  async borrarSolicitud(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CLAVE_SOLICITUD);
    } catch {
      // Left behind, it expires on its own (VIGENCIA_MS).
    }
  },

  guardarSesion: (sesion: unknown) => escribirJson(CLAVE_SESION, sesion),

  async borrarSesion(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CLAVE_SESION);
    } catch {
      // Nothing useful to do; the next block overwrites it anyway.
    }
  },

  leerEmergencias: <T>() => leerJson<T>(CLAVE_EMERGENCIAS),

  /* Which app the shield was guarding, written when the toll opens
     and read when it is cleared. Stored rather than passed because
     the two happen in different components — the root layout notices
     the arrival, and the screen shows the result minutes later. */
  leerAppBloqueada: () => leerJson<string>(CLAVE_APP),

  guardarAppBloqueada: (handle: string) => escribirJson(CLAVE_APP, handle),

  /* What was granted to each app, and when. Kept here because the
     module cannot be asked: a targeted grant is invisible to
     `getRemainingUnlockSeconds`, which reports only the whole-block
     budget. */
  leerSaldos: <T>() => leerJson<T>(CLAVE_SALDOS),

  guardarSaldos: (saldos: unknown) => escribirJson(CLAVE_SALDOS, saldos),

  guardarEmergencias: (uso: unknown) => escribirJson(CLAVE_EMERGENCIAS, uso),

  /**
   * When the current unlock runs out, as an upper bound.
   *
   * The native layer meters the real budget — it only runs down while
   * a blocked app is in the foreground — so this is what the screen
   * can say before asking the native side. Stored so that the shield
   * does not re-block a learner who just paid and then closed the app.
   */
  async leerDesbloqueoHasta(): Promise<Date | null> {
    const iso = await leerJson<string>(CLAVE_DESBLOQUEO);
    if (!iso) return null;
    const fecha = new Date(iso);
    return Number.isFinite(fecha.getTime()) ? fecha : null;
  },

  guardarDesbloqueoHasta: (hasta: Date) =>
    escribirJson(CLAVE_DESBLOQUEO, hasta.toISOString()),
};
