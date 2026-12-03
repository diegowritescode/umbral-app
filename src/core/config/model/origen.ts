/**
 * Which server the app talks to, as a pure decision.
 *
 * Two sources name a URL. `expo.extra.apiUrl` in `app.json` is
 * production, baked into every build. `EXPO_PUBLIC_API_URL` comes from
 * the environment: from a `.env` file when Metro serves the bundle,
 * from `eas.json` when EAS builds one.
 *
 * They used to be read in one fixed order, config first, and that made
 * the development client useless against a backend running on the Mac:
 * `app.json` always had a value, so the `.env` pointing at the laptop's
 * Wi-Fi address was never consulted, and every request from the phone
 * went to production.
 *
 * So the order depends on where the code runs. In development the
 * environment wins when it has something to say, because a developer
 * who wrote a `.env` meant it. In a build the config stays first: the
 * store APK must never be redirected by a stray variable.
 *
 * Pure so it can be tested on Node; `entorno.ts` imports expo-constants
 * and cannot be.
 */

export interface FuentesDeApiUrl {
  /** `__DEV__`: a bundle served by Metro rather than a build. */
  readonly enDesarrollo: boolean;
  /** `expo.extra.apiUrl` in `app.json`. */
  readonly deConfig: string | undefined;
  /** `EXPO_PUBLIC_API_URL`, however it reached the bundle. */
  readonly deEntorno: string | undefined;
}

/** Undefined when neither source has a value; the caller decides how loud to be. */
export function resolverApiUrl({ enDesarrollo, deConfig, deEntorno }: FuentesDeApiUrl): string | undefined {
  /* An empty string is «nothing to say», not a URL. A `.env` with the
     line commented out, or `EXPO_PUBLIC_API_URL=` left blank, must fall
     through to the config rather than point the app at nowhere. */
  const entorno = deEntorno?.trim() ? deEntorno.trim() : undefined;
  const config = deConfig?.trim() ? deConfig.trim() : undefined;

  if (enDesarrollo && entorno) return entorno;
  return config ?? entorno;
}
