import { describe, expect, it } from 'vitest';
import { agregarAlBuzon, leerBuzon, MAXIMO_EN_BUZON, vigentes } from './buzon';

const AHORA = Date.UTC(2026, 11, 8, 12, 0);
const DIA = 24 * 60 * 60 * 1000;

describe('el buzón de emergencias', () => {
  it('guarda el momento y los ordena', () => {
    expect(agregarAlBuzon([AHORA - DIA], AHORA)).toEqual([AHORA - DIA, AHORA]);
  });

  it('lo de hace más de 30 días, o del futuro, no se manda', () => {
    expect(vigentes([AHORA - 31 * DIA, AHORA - DIA, AHORA + DIA], AHORA)).toEqual([AHORA - DIA]);
  });

  it('tiene tope y guarda los más nuevos', () => {
    const muchos = Array.from({ length: MAXIMO_EN_BUZON + 3 }, (_, i) => AHORA - i * 1000);
    const r = agregarAlBuzon(muchos, AHORA);
    expect(r).toHaveLength(MAXIMO_EN_BUZON);
    expect(r[r.length - 1]).toBe(AHORA);
  });

  it('lo guardado roto es un buzón vacío', () => {
    expect(leerBuzon(null)).toEqual([]);
    expect(leerBuzon([1, 'x', 2])).toEqual([1, 2]);
  });
});
