import { describe, expect, it } from 'vitest';
import { alCambiarEstadoDeApp } from './respiro';

describe('el respiro del peaje sigue a la pantalla', () => {
  it('irse al fondo sin pagar lo revoca: el escudo vuelve', () => {
    expect(alCambiarEstadoDeApp('background', false)).toBe('revocar');
  });

  it('volver al frente sin pagar lo concede otra vez, para el próximo cambio de app', () => {
    expect(alCambiarEstadoDeApp('active', false)).toBe('conceder');
  });

  it('con minutos ya ganados no toca nada: relock se los llevaría', () => {
    expect(alCambiarEstadoDeApp('background', true)).toBe('nada');
    expect(alCambiarEstadoDeApp('active', true)).toBe('nada');
  });

  it('las transiciones que no son irse no hacen nada', () => {
    expect(alCambiarEstadoDeApp('inactive', false)).toBe('nada');
    expect(alCambiarEstadoDeApp('unknown', false)).toBe('nada');
  });
});
