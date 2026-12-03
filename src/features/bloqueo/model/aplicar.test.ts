import { describe, expect, it } from 'vitest';
import { debeRestaurarTiempo, decidirAplicar } from './aplicar';

/**
 * «Volver a bloquear» must never unblock.
 *
 * The first version of that button did, on a real phone, and nothing
 * on screen said so. The guard that was supposed to protect it read
 * the source file and checked the button existed — which it did. A
 * test that reads a file cannot catch a branch that runs.
 */

describe('qué hace aplicar antes de tocar el sistema', () => {
  it('una lectura fallida NO se trata como selección vacía', () => {
    /* The bug, as one assertion. `{ ok: false }` used to produce
       `cuantas = 0`, which is the «soltar» branch, which calls
       `unblockAll`. */
    const d = decidirAplicar({ ok: false }, true);
    expect(d.tipo).toBe('no-se-pudo-leer');
    expect(d.tipo).not.toBe('soltar');
  });

  it('una lectura fallida nunca ordena bloquear a ciegas', () => {
    /* The other direction: refusing to unblock must not become
       blocking on data we do not have. */
    expect(decidirAplicar({ ok: false }, true).tipo).not.toBe('bloquear');
    expect(decidirAplicar({ ok: false }, false).tipo).toBe('no-se-pudo-leer');
  });

  it('sin apps escogidas, suelta el bloqueo', () => {
    expect(decidirAplicar({ ok: true, valor: { applicationCount: 0 } }, true).tipo).toBe(
      'soltar',
    );
    /* A read that worked and returned nothing is genuinely empty. */
    expect(decidirAplicar({ ok: true, valor: null }, true).tipo).toBe('soltar');
    expect(decidirAplicar({ ok: true, valor: {} }, true).tipo).toBe('soltar');
  });

  it('con apps y permisos, bloquea', () => {
    /* Diego's screen exactly: two apps, required permissions granted,
       block lifted. This is the case that did nothing. */
    const d = decidirAplicar({ ok: true, valor: { applicationCount: 2 } }, true);
    expect(d).toEqual({ tipo: 'bloquear', cuantas: 2 });
  });

  it('con apps pero sin permisos, no miente', () => {
    expect(
      decidirAplicar({ ok: true, valor: { applicationCount: 2 } }, false).tipo,
    ).toBe('faltan-permisos');
  });

  it('ningún camino termina en soltar salvo la selección vacía', () => {
    /* The whole decision as one guard. «Volver a bloquear» reaches
       this with apps selected; if any of those inputs can reach
       «soltar», the button can unblock again. */
    const conApps = [
      decidirAplicar({ ok: true, valor: { applicationCount: 1 } }, true),
      decidirAplicar({ ok: true, valor: { applicationCount: 2 } }, false),
      decidirAplicar({ ok: false }, true),
      decidirAplicar({ ok: false }, false),
    ];
    for (const d of conApps) {
      expect(d.tipo).not.toBe('soltar');
    }
  });
});

describe('cuándo se devuelve el tiempo ganado', () => {
  it('el botón de volver a bloquear nunca lo devuelve', () => {
    /* The bug, as one assertion. Restoring here undoes the very
       block the learner just asked for, because the saved balance
       outlives the minutes it bought. */
    expect(debeRestaurarTiempo('boton')).toBe(false);
  });

  it('el selector sí, porque su bloqueo fue un efecto secundario', () => {
    /* `blockSelection` cancels active unlocks. Ticking one more app
       must not silently take away time already earned. */
    expect(debeRestaurarTiempo('selector')).toBe(true);
  });
});
