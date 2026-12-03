import { describe, expect, it } from 'vitest';
import { resolverApiUrl } from './origen';

/**
 * The rule that decides which backend the phone talks to.
 *
 * It exists because the development client could not reach a backend
 * on the Mac: `app.json` always names production, and the old `??`
 * never let the `.env` through.
 */

const PRODUCCION = 'https://languagelock-backend.deviego.xyz';
const MAC = 'http://192.168.1.7:3077';

describe('en desarrollo manda el entorno', () => {
  it('la variable del .env gana sobre app.json', () => {
    expect(resolverApiUrl({ enDesarrollo: true, deConfig: PRODUCCION, deEntorno: MAC })).toBe(MAC);
  });

  it('sin variable, cae a app.json', () => {
    expect(resolverApiUrl({ enDesarrollo: true, deConfig: PRODUCCION, deEntorno: undefined })).toBe(
      PRODUCCION,
    );
  });

  it('una variable vacía no es una URL', () => {
    /* `EXPO_PUBLIC_API_URL=` left blank in a `.env` must not point the
       app at an empty string. */
    expect(resolverApiUrl({ enDesarrollo: true, deConfig: PRODUCCION, deEntorno: '   ' })).toBe(
      PRODUCCION,
    );
  });
});

describe('en un build manda app.json', () => {
  it('la config gana aunque haya variable', () => {
    /* The store build must never be redirected by a variable that
       leaked into the build environment. */
    expect(resolverApiUrl({ enDesarrollo: false, deConfig: PRODUCCION, deEntorno: MAC })).toBe(
      PRODUCCION,
    );
  });

  it('sin config, la variable sigue siendo el respaldo', () => {
    expect(resolverApiUrl({ enDesarrollo: false, deConfig: undefined, deEntorno: MAC })).toBe(MAC);
  });

  it('sin ninguna de las dos devuelve undefined, para que entorno.ts falle en voz alta', () => {
    expect(
      resolverApiUrl({ enDesarrollo: false, deConfig: undefined, deEntorno: undefined }),
    ).toBeUndefined();
  });
});
