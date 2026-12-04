import { Platform } from 'react-native';

/**
 * The native blocking module, behind one door.
 *
 * Imported lazily and never at module scope. Two reasons, both of
 * which have already cost a debugging session: the module does not
 * exist in Expo Go or in a web build, and a top-level import there
 * takes the whole screen down rather than the one feature.
 *
 * Every call returns a result instead of throwing. A learner whose
 * phone refuses a native call should see the app work with blocking
 * off, not a crash.
 */

export type ResultadoNativo<T> =
  | { readonly ok: true; readonly valor: T }
  | { readonly ok: false; readonly motivo: string };

let cache: Promise<unknown> | null = null;

/**
 * Anything callable on the native module.
 *
 * `Function` would say the same thing and say it worse: it accepts
 * any function-like value and gives back `any`, so a typo in a
 * method name type-checks and fails on the phone. This at least
 * keeps the arguments and the return unknown, which is honest —
 * nothing here knows the native signatures.
 */
type MetodoNativo = (...args: unknown[]) => unknown;

/** The module, or null where it cannot exist. */
async function modulo(): Promise<Record<string, MetodoNativo> | null> {
  if (Platform.OS === 'web') return null;
  if (!cache) cache = import('expo-screen-time').then((m) => m.default ?? m);
  try {
    return (await cache) as Record<string, MetodoNativo>;
  } catch {
    /* A build without the native side compiled in — Expo Go, or a
       preview APK built before the plugin was declared. Reported as
       absent rather than as an error, because that is what it is. */
    cache = null;
    return null;
  }
}

export async function disponible(): Promise<boolean> {
  return (await modulo()) !== null;
}

async function llamar<T>(
  nombre: string,
  ...args: unknown[]
): Promise<ResultadoNativo<T>> {
  const m = await modulo();
  if (!m) return { ok: false, motivo: 'El bloqueo no está disponible en este dispositivo.' };

  const fn = m[nombre];
  if (typeof fn !== 'function') {
    /* A module that exists but lacks the call means a version
       mismatch. Named, because "no funcionó" would send someone
       looking at permissions for an hour. */
    return { ok: false, motivo: `Esta versión del módulo no tiene ${nombre}.` };
  }

  try {
    return { ok: true, valor: (await fn.apply(m, args)) as T };
  } catch (error) {
    return { ok: false, motivo: String(error) };
  }
}

export const nativo = {
  disponible,

  capacidades: () => llamar<Record<string, unknown>>('getCapabilities'),

  /* `getScreenTimePermissionsAsync`, not `...PermissionStatus`. The
     wrong name shipped once: the wrapper correctly reported "this
     version of the module has no such call" and the screen showed an
     empty Permisos section, so it read as a missing feature rather
     than a typo. */
  permisos: () => llamar<Record<string, unknown>>('getScreenTimePermissionsAsync'),

  pedirPermiso: (step?: string) =>
    llamar<Record<string, unknown>>(
      'requestScreenTimePermissionsAsync',
      step ? { step } : undefined,
    ),

  /** Whether anything is shielded right now. */
  estaBloqueado: () => llamar<boolean>('isBlocked'),

  bloquear: (seleccionId: string) => llamar<void>('blockSelection', seleccionId),

  desbloquearTodo: () => llamar<void>('unblockAll'),

  /**
   * Lifts the shield for `segundos` of *use*, not of clock.
   *
   * With a `target`, only that app — and crucially, a later grant on
   * a *different* target does not replace it. Without one it is a
   * single whole-block budget that every new call wipes, which cost
   * a learner eight earned minutes the first time two apps were
   * blocked at once.
   */
  desbloqueoTemporal: (segundos: number, target?: { handle: string; type: string }) =>
    llamar<Record<string, unknown>>(
      'temporaryUnlock',
      segundos,
      target ? { target } : undefined,
    ),

  /** The handles of everything in a selection. */
  tokensDe: (seleccionId: string) =>
    llamar<Array<{ handle: string; type: string }> | null>('getTokens', seleccionId),

  segundosRestantes: () => llamar<number>('getRemainingUnlockSeconds'),

  /* Ends every active unlock and puts the shield back. Used when the
     learner leaves the toll without finishing: the breathing room
     granted on arrival must not outlive the screen it was for. */
  volverABloquear: () => llamar<void>('relock'),

  /* Brings a blocked app back to the front, where the platform
     allows it (`getCapabilities().openApplication`). On a phone that
     does not, the learner switches apps themselves — which is why
     the button must not promise more than it can do. */
  abrirApp: (handle: string) => llamar<void>('openApplication', handle),

  cuantasApps: (seleccionId: string) =>
    llamar<{ applicationCount?: number } | null>('getSelectionMetadata', seleccionId),

  configurarEscudo: (config: unknown) => llamar<void>('setShieldConfig', config),

  accionesDelEscudo: (config: unknown) => llamar<void>('setShieldActions', config),

  /* A daily schedule that blocks a selection during its interval
     (backend ADR 0059). Kept by the native engine, so it holds with
     the app closed and after a reboot. Same name again updates in
     place, but an interval in progress keeps its shields — which is
     why `aplicar` stops it first rather than relying on that. */
  monitorear: (config: unknown) => llamar<void>('startMonitoring', config),

  /* Stops one schedule and lifts its shields; the manual block and the
     other schedules are untouched. */
  dejarDeMonitorear: (nombre: string) => llamar<void>('stopMonitoring', nombre),

  /* The schedules this app started (the module's own meters are not
     listed). How the screen tells «the shield is down because the free
     hours are on» from «the shield is down». */
  actividades: () => llamar<string[]>('getMonitoredActivities'),

  /* Stretches when the shield should have applied and could not
     (backend ADR 0061): times, a reason and a scope, never an app. */
  huecos: (desde?: number) => llamar<unknown[]>('getEnforcementGaps', desde),

  /* Selection arithmetic (backend ADR 0060). `unir` saves the union of
     the sources under the target, which may be one of them;
     `restar` saves `de` minus `menos`, and writes nothing if either is
     missing — which is why callers delete the target first. */
  unir: (destino: string, fuentes: string[]) => llamar<void>('mergeSelections', destino, fuentes),

  restar: (destino: string, de: string, menos: string) =>
    llamar<void>('subtractSelection', destino, de, menos),

  borrarSeleccion: (id: string) => llamar<void>('deleteSelection', id),

  existeSeleccion: (id: string) => llamar<boolean>('hasSelection', id),

  /* Presses on the shield since the last read, oldest first. Reading
     clears them — hence "drain" — so whoever calls this owns them. */
  pulsacionesDelEscudo: () =>
    llamar<Array<{ button: string; timestamp: number }>>('drainShieldInteractions'),
};
