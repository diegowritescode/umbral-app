import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The one route that does not go through `pedir`, held to the same
 * rules: it carries the session, it names its failures the same way,
 * and it refuses an answer that is not SDP.
 */

vi.mock('@/core/config/entorno', () => ({
  entorno: { apiUrl: 'https://api.test', esProduccion: true },
}));

const leer = vi.fn();
vi.mock('@/core/almacenamiento/sesion', () => ({
  almacenSesion: { leer: () => leer(), guardar: vi.fn(), borrar: vi.fn() },
}));

const { conTerminador, crearSesion, intercambiarSdp } = await import('./voz');

const OFERTA = 'v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\ns=-\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
const RESPUESTA = 'v=0\r\no=- 2 2 IN IP4 0.0.0.0\r\ns=-\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';

function texto(cuerpo: string, estado = 200): Promise<Response> {
  return Promise.resolve({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: () => Promise.resolve(cuerpo),
    json: () => Promise.resolve(JSON.parse(cuerpo)),
  } as unknown as Response);
}

beforeEach(() => {
  leer.mockReset();
  leer.mockResolvedValue({ token: 't0k3n', userId: 'u1', email: 'a@b.c' });
  vi.unstubAllGlobals();
});

describe('intercambiarSdp', () => {
  it('manda la oferta como application/sdp con el token, y devuelve la respuesta en texto', async () => {
    const fetchFalso = vi.fn(() => texto(RESPUESTA));
    vi.stubGlobal('fetch', fetchFalso);

    const r = await intercambiarSdp('ses_1', OFERTA);

    expect(r.ok).toBe(true);
    /* Byte for byte, final CRLF included. Trimming it dropped the last
       line on Android: `a=ice-pwd`, and with it the whole answer. */
    if (r.ok) expect(r.datos).toBe(RESPUESTA);

    expect(fetchFalso).toHaveBeenCalledTimes(1);
    const [url, opciones] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.test/api/voz/sesiones/ses_1/llamada');
    expect(opciones.method).toBe('POST');
    /* The body is the SDP itself, not JSON around it. */
    expect(opciones.body).toBe(OFERTA);
    expect(opciones.headers).toMatchObject({
      'Content-Type': 'application/sdp',
      Authorization: 'Bearer t0k3n',
      'X-Cliente': 'movil',
    });
  });

  it('un error llega en el sobre JSON de siempre y conserva el código del API', async () => {
    vi.stubGlobal('fetch', () =>
      texto(
        JSON.stringify({
          ok: false,
          error: { code: 'SESION_NO_ENCONTRADA', message: 'Esa sesión no existe.' },
        }),
        404,
      ),
    );

    const r = await intercambiarSdp('ses_x', OFERTA);

    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.fallo.codigoApi).toBe('SESION_NO_ENCONTRADA');
      expect(r.fallo.mensaje).toBe('Esa sesión no existe.');
    }
  });

  it('un 429 se lee como cuota agotada', async () => {
    vi.stubGlobal('fetch', () =>
      texto(JSON.stringify({ ok: false, error: { code: 'CUOTA_AGOTADA', message: 'Mañana sigues.' } }), 429),
    );

    const r = await intercambiarSdp('ses_1', OFERTA);

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fallo.codigo).toBe('sin_cuota');
  });

  it('una respuesta sin salto final lo recibe, y una con él no cambia', async () => {
    expect(conTerminador(RESPUESTA)).toBe(RESPUESTA);
    expect(conTerminador(RESPUESTA.trimEnd())).toBe(`${RESPUESTA.trimEnd()}\r\n`);
    expect(conTerminador('v=0\no=- 1 1 IN IP4 0.0.0.0\n')).toBe('v=0\no=- 1 1 IN IP4 0.0.0.0\n');
  });

  it('un 200 que no es SDP se detiene en la frontera', async () => {
    /* A proxy's HTML page, or an envelope where SDP was expected. The
       peer connection would reject it later with a message nobody can
       read; this names it here. */
    vi.stubGlobal('fetch', () => texto('<html>Bad gateway</html>'));

    const r = await intercambiarSdp('ses_1', OFERTA);

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fallo.codigo).toBe('respuesta_invalida');
  });

  it('sin red falla como el resto del cliente', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Network request failed')));

    const r = await intercambiarSdp('ses_1', OFERTA);

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fallo.codigo).toBe('sin_red');
  });
});

describe('crearSesion', () => {
  it('manda los ajustes solo cuando los hay', async () => {
    const fetchFalso = vi.fn(() =>
      texto(
        JSON.stringify({
          ok: true,
          data: { sesionId: 'ses_1', tipo: 'libre', tema: 'x', segundosObjetivo: 180, maxSegundos: 600, modelo: 'm', voz: 'cedar' },
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchFalso);

    await crearSesion('libre', { voz: 'cedar', modelo: 'gpt-realtime-2.1' });
    const [, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ origen: 'libre', ajustes: { voz: 'cedar', modelo: 'gpt-realtime-2.1' } });

    await crearSesion('peaje');
    const [, init2] = fetchFalso.mock.calls[1] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init2.body))).toEqual({ origen: 'peaje' });
  });

  it('valida la forma de la sesión', async () => {
    vi.stubGlobal('fetch', () =>
      texto(
        JSON.stringify({
          ok: true,
          data: {
            sesionId: 'ses_1',
            tipo: 'libre',
            tema: 'Your weekend',
            segundosObjetivo: 180,
            maxSegundos: 600,
            modelo: 'gpt-realtime',
          },
        }),
      ),
    );

    const r = await crearSesion('libre');

    expect(r.ok).toBe(true);
    if (r.ok) expect(r.datos.segundosObjetivo).toBe(180);
  });

  it('una sesión sin id no entra a la app', async () => {
    vi.stubGlobal('fetch', () =>
      texto(JSON.stringify({ ok: true, data: { tipo: 'libre', tema: 'x', segundosObjetivo: 180, maxSegundos: 600, modelo: 'm' } })),
    );

    const r = await crearSesion('peaje');

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fallo.codigo).toBe('respuesta_invalida');
  });
});
