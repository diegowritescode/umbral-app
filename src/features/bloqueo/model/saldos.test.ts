import { describe, expect, it } from 'vitest';
import {
  objetivosParaDesbloquear,
  resumenDeSaldos,
  textoDeSaldos,
} from './saldos';

/**
 * One balance per blocked app.
 *
 * Reported from real use: eight minutes left on Instagram, five
 * questions answered for Facebook, and the eight were gone. The
 * module says why — "A new call replaces any active unlock" — and
 * the fix is to grant per target instead.
 */

describe('a qué apps se les da tiempo', () => {
  it('solo aplicaciones', () => {
    /* A category covers apps we cannot enumerate, so granting
       against it hands out time nobody can account for. */
    const objetivos = objetivosParaDesbloquear([
      { handle: 'a1', type: 'application' },
      { handle: 'c1', type: 'category' },
      { handle: 'w1', type: 'webDomain' },
      { handle: 'a2', type: 'application' },
    ]);
    expect(objetivos).toEqual(['a1', 'a2']);
  });

  it('una selección vacía no pide nada', () => {
    expect(objetivosParaDesbloquear([])).toEqual([]);
  });
});

describe('lo que se muestra', () => {
  it('sin saldo, no dice nada', () => {
    expect(textoDeSaldos([])).toBeNull();
    expect(textoDeSaldos([{ handle: 'a', segundos: 0 }])).toBeNull();
  });

  it('con una app, dice que hay tiempo y no cuántos minutos', () => {
    const texto = textoDeSaldos([{ handle: 'a', segundos: 480 }]);
    expect(texto).toBe('Tienes tiempo en 1 app');
    /* The figure is the thing that lied: granted 480 seconds and
       still 480 after seven minutes of use, because nothing updates
       it. No digits at all is the guard — «8» would be the old bug
       and «15» the one Diego reported. */
    expect(texto).not.toMatch(/\d+\s*min/);
  });

  it('con varias, tampoco pone minutos', () => {
    const texto = textoDeSaldos([
      { handle: 'a', segundos: 480 },
      { handle: 'b', segundos: 900 },
    ]);
    expect(texto).toBe('Tienes tiempo en 2 apps');
    /* Neither the sum nor the largest: 23 implies they can be spent
       together and 15 implies it is still 15. */
    expect(texto).not.toContain('23');
    expect(texto).not.toContain('15');
  });

  it('las agotadas no cuentan', () => {
    const texto = textoDeSaldos([
      { handle: 'a', segundos: 0 },
      { handle: 'b', segundos: 600 },
    ]);
    expect(texto).toBe('Tienes tiempo en 1 app');
  });

  it('ningún texto lleva una cifra de minutos', () => {
    /* The whole decision, as one guard. Anyone putting the figure
       back has to delete this and say why. */
    const casos = [
      [{ handle: 'a', segundos: 30 }],
      [{ handle: 'a', segundos: 900 }],
      [
        { handle: 'a', segundos: 60 },
        { handle: 'b', segundos: 900 },
      ],
    ];
    for (const caso of casos) {
      expect(textoDeSaldos(caso)).not.toMatch(/\d+\s*(min|minuto)/);
    }
  });
});

describe('el resumen', () => {
  it('toma el mayor, no el total', () => {
    const r = resumenDeSaldos([
      { handle: 'a', segundos: 120 },
      { handle: 'b', segundos: 600 },
    ]);
    expect(r).toEqual({ conTiempo: 2, minutosMaximos: 10 });
  });
});

/**
 * `isBlocked()` is global, and that is why there is no
 * `saldosVigentes` here any more.
 *
 * It existed for a day, hiding every balance while the shield was up.
 * A second session on a real phone showed the cost: Instagram
 * shielded again, Facebook still inside its own grant, and the card
 * vanished — because "whether ANYTHING is currently shielded" is one
 * flag for the whole block, not one per app.
 *
 * This describe stays as the record. The module has no per-app
 * remaining time and no per-app blocked flag, so nothing in this file
 * may claim either.
 */
describe('lo que no se puede saber', () => {
  it('el texto no promete minutos que nadie puede medir', () => {
    /* Diego's report, as a guard: fifteen granted, fifteen spent,
       and the card still said fifteen. Now it says neither fifteen
       nor zero — it says which apps have time. */
    const quince = [{ handle: 'instagram', segundos: 900 }];
    expect(textoDeSaldos(quince)).toBe('Tienes tiempo en 1 app');
  });

  it('una app agotada y otra viva cuentan por separado', () => {
    /* The bug the `isBlocked()` gate introduced: Facebook's time
       disappeared along with Instagram's. Balances are per app, and
       only the ones at zero drop out. */
    const texto = textoDeSaldos([
      { handle: 'instagram', segundos: 0 },
      { handle: 'facebook', segundos: 600 },
    ]);
    expect(texto).toBe('Tienes tiempo en 1 app');
    expect(texto).not.toBeNull();
  });
});
