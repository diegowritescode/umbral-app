import { z } from 'zod';
import { pedir } from '@/core/http/cliente';
import { registrarRenovador } from '@/core/http/renovacion';
import { almacenSesion } from '@/core/almacenamiento/sesion';
import { respuestaAuth, respuestaRegistro } from './esquemas';

/**
 * Auth calls. Public: they are how a session begins, so they send no
 * token and must not fail for the lack of one.
 */

export function entrar(email: string, password: string) {
  return pedir({
    ruta: '/api/auth/login',
    metodo: 'POST',
    cuerpo: { email, password },
    esquema: respuestaAuth,
    conSesion: false,
  });
}

export function registrar(params: {
  email: string;
  password: string;
  nombre?: string;
}) {
  return pedir({
    ruta: '/api/auth/register',
    metodo: 'POST',
    cuerpo: params,
    /* Register has two shapes: a session (mailer off) or a pending
       verification with no token (mailer on). */
    esquema: respuestaRegistro,
    conSesion: false,
  });
}

/**
 * Trade a refresh token for a new access token.
 *
 * Public like the others: the access token it carries may well be the
 * expired one, and sending it would only invite a 401 from the very
 * call meant to fix that.
 */
export function renovar(refreshToken: string) {
  return pedir({
    ruta: '/api/auth/refresh',
    metodo: 'POST',
    cuerpo: { refreshToken },
    esquema: respuestaAuth,
    conSesion: false,
  });
}

/**
 * Confirms an account from the token in the verification email link.
 *
 * The email's https link opens the app through an Android App Link; the
 * verify screen reads the token and calls this. On success the backend
 * issues the session the registration withheld. Public, like the other
 * auth calls: there is no session yet to carry.
 */
export function verificar(token: string) {
  return pedir({
    ruta: '/api/auth/verificar',
    metodo: 'POST',
    cuerpo: { token },
    esquema: respuestaAuth,
    conSesion: false,
  });
}

/**
 * Ends the session on the server: revokes the refresh token so it cannot
 * be exchanged again.
 *
 * Native has no cookie jar, so the refresh token goes in the body, read
 * from the keystore. Best-effort: a missing token or a network failure is
 * swallowed, because the local session is cleared regardless by the caller.
 */
export async function salirServidor(): Promise<void> {
  try {
    const sesion = await almacenSesion.leer();
    await pedir({
      ruta: '/api/auth/logout',
      metodo: 'POST',
      cuerpo: { refreshToken: sesion?.refreshToken },
      esquema: z.unknown(),
      conSesion: false,
    });
  } catch {
    /* Ignored: logout is best-effort and the local session is cleared anyway. */
  }
}

/**
 * Teach the HTTP client how to renew.
 *
 * Registered rather than imported because the dependency only runs
 * one way: the client cannot import this module, which imports the
 * client. Called once at startup.
 */
export function conectarRenovacion(): void {
  registrarRenovador(async (refreshToken) => {
    const r = await renovar(refreshToken);
    if (!r.ok) return null;
    return {
      token: r.datos.token,
      userId: r.datos.userId,
      email: r.datos.email,
      refreshToken: r.datos.refreshToken,
      refreshTokenExpiresAt: r.datos.refreshTokenExpiresAt,
    };
  });
}
