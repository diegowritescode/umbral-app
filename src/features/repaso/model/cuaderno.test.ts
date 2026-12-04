import { describe, expect, it } from 'vitest';
import { EN_PANTALLA, losDeArriba, nadaQueRepasar, textoDeRestantes, textoDeVeces } from './cuaderno';
import type { ErrorDeHabla } from '../api/esquemas';

function error(id: string): ErrorDeHabla {
  return {
    id,
    original: 'there are very phases',
    corregido: 'there are many phases',
    explicacion: 'very no cuenta cosas.',
    categoria: 'cantidad',
    veces: 1,
    repasos: 0,
    proximaRevision: '2026-12-04T00:00:00.000Z',
    ultimaVezEn: '2026-12-04T00:00:00.000Z',
  };
}

describe('el cuaderno en pantalla', () => {
  it('muestra un puñado y cuenta el resto', () => {
    const ocho = Array.from({ length: 8 }, (_, i) => error(`e${i}`));
    const { mostrados, restantes } = losDeArriba(ocho);
    expect(mostrados).toHaveLength(EN_PANTALLA);
    expect(restantes).toBe(3);
    expect(textoDeRestantes(restantes)).toBe('Y 3 más cuando repases estos.');
    expect(textoDeRestantes(1)).toBe('Y uno más cuando repases estos.');
    expect(textoDeRestantes(0)).toBeNull();
  });

  it('dice cuántas veces volvió', () => {
    expect(textoDeVeces(1)).toBe('Una vez');
    expect(textoDeVeces(3)).toBe('3 veces');
  });

  it('solo hay «nada que repasar» cuando las dos mitades están vacías', () => {
    expect(nadaQueRepasar(0, 0)).toBe(true);
    expect(nadaQueRepasar(0, 2)).toBe(false);
    expect(nadaQueRepasar(1, 0)).toBe(false);
  });
});
