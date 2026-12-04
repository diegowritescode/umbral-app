import { z } from 'zod';
import { entorno } from '@/core/config/entorno';
import {
  cabecerasConSesion,
  codigoPorEstado,
  pedir,
  resultadoFallido,
  type Resultado,
} from '@/core/http/cliente';
import { limiteDe } from '@/core/http/model/limite';
import { renovarSesion } from '@/core/http/renovacion';

/**
 * The voice session's contract with the backend.
 *
 * Four calls. Three are ordinary JSON through `pedir`. The fourth —
 * the SDP exchange — is not: WebRTC's offer and answer are plain
 * text, the request carries `application/sdp` and so does a good
 * answer, so it fetches on its own and borrows the client's token
 * logic rather than copying it.
 *
 * The phone never holds a provider key. It sends its offer to our
 * backend, the backend talks to the provider with its own key, and the
 * phone gets back only the answer it needs to open the media path.
 */

/* Under `/api`, like every other route the app calls: the backend
   mounts its controllers behind a global prefix. Spelled without it
   on the first try, the phone got Express's `Cannot POST /voz/sesiones`. */
const RAIZ = '/api/voz/sesiones';

export const origenDeSesion = z.enum(['peaje', 'libre']);
export type OrigenDeSesion = z.infer<typeof origenDeSesion>;

/* The provider's lists, mirrored for the picker. The server validates;
   this only decides what the lab offers. Read from the docs 2026-12-03:
   «for best quality, we recommend using marin or cedar». */
export const VOCES = [
  'marin',
  'cedar',
  'alloy',
  'ash',
  'ballad',
  'coral',
  'echo',
  'sage',
  'shimmer',
  'verse',
] as const;
export type Voz = (typeof VOCES)[number];

export const MODELOS = ['gpt-realtime-2.1-mini', 'gpt-realtime-2.1'] as const;
export type Modelo = (typeof MODELOS)[number];

/** What a practice session may ask for. A toll sends none; the server ignores them there anyway. */
export interface Ajustes {
  readonly voz?: Voz;
  readonly modelo?: Modelo;
}

export const sesionDeVoz = z.object({
  sesionId: z.string().min(1),
  tipo: z.literal('libre'),
  /** What to talk about. Shown as a short label; may be in English. */
  tema: z.string(),
  /* Numbers rather than the literals 180 and 600 the backend sends
     today: the point of sending them is that the client never has to
     hard-code the goal. */
  segundosObjetivo: z.number().int().positive(),
  maxSegundos: z.number().int().positive(),
  modelo: z.string(),
  voz: z.string().optional(),
});
export type SesionDeVoz = z.infer<typeof sesionDeVoz>;

export const motivoDeCierre = z.enum(['completada', 'abandonada', 'emergencia', 'error']);
export type MotivoDeCierre = z.infer<typeof motivoDeCierre>;

export const veredicto = z.object({
  aprobada: z.boolean(),
  segundosDeVoz: z.number(),
  palabrasDistintas: z.number(),
  turnosUsuario: z.number(),
  minutosLiberados: z.number(),
  motivo: z.string(),
});
export type Veredicto = z.infer<typeof veredicto>;

/**
 * The open call as the server measures it. These numbers decide the
 * verdict, so they are the ones the screen shows: the phone's own
 * count said 180 while the server had 165, and the toll refused what
 * the learner had watched reach the goal.
 */
export const progreso = z.object({
  estado: z.string(),
  segundosDeVoz: z.number(),
  palabrasDistintas: z.number(),
  turnosUsuario: z.number(),
  porcentajeEspanol: z.number(),
  objetivo: z.object({
    segundos: z.number(),
    palabrasDistintas: z.number(),
    turnos: z.number(),
    maxPorcentajeEspanol: z.number(),
  }),
  /** Whether closing now would be approved. */
  cumple: z.boolean(),
  motivo: z.string(),
});
export type Progreso = z.infer<typeof progreso>;

export const turno = z.object({
  autor: z.enum(['usuario', 'interlocutor']),
  texto: z.string(),
  orden: z.number(),
});

export const detalleDeSesion = z.object({
  estado: z.string(),
  aprobada: z.boolean().nullable(),
  segundosDeVoz: z.number(),
  turnos: z.array(turno),
});
export type DetalleDeSesion = z.infer<typeof detalleDeSesion>;

/* An SDP body always opens with its version line. Anything else —
   an HTML error page from a proxy, an empty body — is not an answer
   the peer connection could apply, and it fails here with a name.

   Checked, never transformed. Every SDP line ends in CRLF by spec, and
   the parser on Android reads lines up to their terminator: a final
   line without one is dropped. The answer ends in `a=ice-pwd`, which
   is not optional, so a `.trim()` here turned the whole answer into
   «SessionDescription is NULL.» on a real phone. */
const respuestaSdp = z.string().refine((t) => t.trimStart().startsWith('v='), 'No es SDP');

/** The answer with its last line terminated, whatever the server sent. */
export function conTerminador(sdp: string): string {
  return sdp.endsWith('\n') ? sdp : `${sdp}\r\n`;
}

/* The JSON envelope an error comes in, when the server sent one. */
const errorDelApi = z.object({
  ok: z.literal(false).optional(),
  error: z.object({ code: z.string().optional(), message: z.string().optional() }),
});

export function crearSesion(origen: OrigenDeSesion, ajustes?: Ajustes) {
  return pedir({
    ruta: RAIZ,
    metodo: 'POST',
    cuerpo: ajustes ? { origen, ajustes } : { origen },
    esquema: sesionDeVoz,
  });
}

/**
 * Our offer for the provider's answer.
 *
 * The 401 handling mirrors `pedir`: renew once and repeat, then
 * report. A session that aged out while the learner was tapping
 * «Hablar» must not read as «no se pudo abrir la llamada».
 */
export async function intercambiarSdp(
  sesionId: string,
  ofertaSdp: string,
  yaReintentado = false,
): Promise<Resultado<string>> {
  const ruta = `${RAIZ}/${sesionId}/llamada`;

  const cabeceras: Record<string, string> = {
    ...(await cabecerasConSesion()),
    'Content-Type': 'application/sdp',
    Accept: 'application/sdp',
  };

  const abortador = new AbortController();
  const temporizador = setTimeout(() => abortador.abort(), limiteDe(ruta));

  let respuesta: Response;
  try {
    respuesta = await fetch(`${entorno.apiUrl}${ruta}`, {
      method: 'POST',
      headers: cabeceras,
      body: ofertaSdp,
      signal: abortador.signal,
    });
  } catch (error) {
    const agotado = error instanceof Error && error.name === 'AbortError';
    const detalle = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    return resultadoFallido(agotado ? 'tiempo_agotado' : 'sin_red', undefined, undefined, `${detalle} (${ruta})`);
  } finally {
    clearTimeout(temporizador);
  }

  let texto: string;
  try {
    texto = await respuesta.text();
  } catch {
    return resultadoFallido(respuesta.ok ? 'respuesta_invalida' : codigoPorEstado(respuesta.status));
  }

  if (!respuesta.ok) {
    const codigo = codigoPorEstado(respuesta.status);

    if (codigo === 'sin_sesion' && !yaReintentado && (await renovarSesion())) {
      return intercambiarSdp(sesionId, ofertaSdp, true);
    }

    /* Errors do come as JSON, in the API's usual envelope — only the
       happy path is SDP. `SESION_NO_ENCONTRADA` and
       `LLAMADA_RECHAZADA` arrive here. */
    const sobre = errorDelApi.safeParse(comoJson(texto));
    return resultadoFallido(
      codigo,
      sobre.success ? sobre.data.error.message : undefined,
      sobre.success ? sobre.data.error.code : undefined,
    );
  }

  const sdp = respuestaSdp.safeParse(texto);
  if (!sdp.success) return resultadoFallido('respuesta_invalida');

  return { ok: true, datos: conTerminador(sdp.data) };
}

/** What the home screen shows: today's tolls, seconds spoken, the streak. */
export const resumenDeHoy = z.object({
  fecha: z.string(),
  peajes: z.number(),
  aprobados: z.number(),
  segundosHablados: z.number(),
  rachaDias: z.number(),
  ultimaAprobadaEn: z.string().nullable(),
});
export type ResumenDeHoy = z.infer<typeof resumenDeHoy>;

export function leerHoy() {
  return pedir({ ruta: '/api/voz/hoy', metodo: 'GET', esquema: resumenDeHoy });
}

export function cerrarSesion(
  sesionId: string,
  cierre: { motivo: MotivoDeCierre; segundosDeVozCliente: number },
) {
  return pedir({
    ruta: `${RAIZ}/${sesionId}/cerrar`,
    metodo: 'POST',
    cuerpo: cierre,
    esquema: veredicto,
  });
}

export function leerProgreso(sesionId: string) {
  return pedir({ ruta: `${RAIZ}/${sesionId}/progreso`, esquema: progreso });
}

export function verSesion(sesionId: string) {
  return pedir({
    ruta: `${RAIZ}/${sesionId}`,
    esquema: detalleDeSesion,
  });
}

/** Parsed JSON, or undefined for a body that is not JSON. */
function comoJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}
