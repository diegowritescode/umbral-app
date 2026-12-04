import { describe, expect, it } from 'vitest';
import { BORRADOR, cuentaDe, textoDelSelector } from './borrador';
import { SELECCION } from './escudo';

describe('el borrador del selector', () => {
  it('es otra selección que la bloqueada', () => {
    expect(BORRADOR).not.toBe(SELECCION);
  });

  it('cuenta todo lo que hay; lo ausente cuenta como vacío', () => {
    expect(cuentaDe({ applicationCount: 2, categoryCount: 1, webDomainCount: 0 })).toBe(3);
    expect(cuentaDe(null)).toBe(0);
    expect(cuentaDe(undefined)).toBe(0);
  });

  it('el encabezado dice que desmarcar espera', () => {
    expect(textoDelSelector(0)).toBe('Marcar bloquea al instante');
    expect(textoDelSelector(1)).toBe('1 app se suelta tras la espera');
    expect(textoDelSelector(3)).toBe('3 apps se sueltan tras la espera');
  });
});
