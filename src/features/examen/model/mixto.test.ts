import { describe, expect, it } from 'vitest';
import { repartirMixto } from './mixto';

/**
 * Mixed practice has to be mixed.
 *
 * The web version asked for a flat number per area, which quietly
 * made every area equally weighted — practice that does not resemble
 * the exam it is preparing for.
 */

const suma = (partes: Array<{ n: number }>) => partes.reduce((s, p) => s + p.n, 0);

describe('repartir una práctica mixta', () => {
  it('las partes suman el total pedido', () => {
    for (const total of [5, 7, 10, 13, 20, 50]) {
      expect(suma(repartirMixto(total, 'B1'))).toBe(total);
    }
  });

  it('ninguna área queda fuera', () => {
    // A "mixed" run missing a subject is not mixed.
    const partes = repartirMixto(5, 'B1');
    expect(partes).toHaveLength(5);
    expect(partes.every((p) => p.n >= 1)).toBe(true);
  });

  it('carga la mano hacia los puntos flojos documentados', () => {
    // Grammar in context and Spanish calques are where the fossilised
    // errors live; interview phrases are few, so a long run must
    // reflect that.
    const partes = repartirMixto(50, 'B1');
    const porArea = Object.fromEntries(partes.map((p) => [p.area, p.n]));
    expect(porArea.GRAM!).toBeGreaterThan(porArea.VOC!);
    expect(porArea.CALCO!).toBeGreaterThan(porArea.FUNC!);
    expect(porArea.ENTREV!).toBeLessThan(porArea.GRAM!);
  });

  it('lleva la dificultad pedida a cada parte', () => {
    expect(repartirMixto(10, 'B2').every((p) => p.dificultad === 'B2')).toBe(true);
  });
});
