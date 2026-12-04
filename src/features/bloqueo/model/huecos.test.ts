import { describe, expect, it } from 'vitest';
import { aHuecos, HUECOS_MAXIMOS } from './huecos';

const T = Date.UTC(2026, 11, 8, 15, 0);

describe('los huecos del escudo', () => {
  it('viajan solo cuatro campos: tiempos, motivo y alcance', () => {
    const [h] = aHuecos([{ from: T, to: T + 60_000, reason: 'killedBySystem', scope: 'otherProfiles', extra: 'x' }]);
    expect(Object.keys(h!).sort()).toEqual(['alcance', 'desde', 'hasta', 'motivo']);
    expect(aHuecos([{ from: T, to: null, reason: 'stoppedByUser' }])).toEqual([
      { desde: T, hasta: null, motivo: 'stoppedByUser' },
    ]);
  });

  it('descarta lo roto; un motivo desconocido es «unknown»', () => {
    expect(aHuecos('nada')).toEqual([]);
    expect(aHuecos([{ from: 'ayer', to: null }, { from: T, to: T - 1, reason: 'unknown' }])).toEqual([]);
    expect(aHuecos([{ from: T, to: null, reason: 'nuevoMotivo' }])[0]!.motivo).toBe('unknown');
  });

  it('pasado el tope, guarda los más recientes', () => {
    const muchos = Array.from({ length: HUECOS_MAXIMOS + 5 }, (_, i) => ({ from: T + i, to: null, reason: 'unknown' }));
    const r = aHuecos(muchos);
    expect(r).toHaveLength(HUECOS_MAXIMOS);
    expect(r[0]!.desde).toBe(T + 5);
  });
});
