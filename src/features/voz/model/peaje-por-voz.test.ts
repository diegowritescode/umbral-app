import { describe, expect, it } from 'vitest';
import { caerAPreguntas, decidirModo, minutosAConceder, motivoLegible, puertaPedida } from './peaje-por-voz';

describe('decidirModo', () => {
  it('con red, la puerta es la voz', () => {
    expect(decidirModo('con-red', false)).toBe('voz');
    expect(decidirModo('con-red', true)).toBe('voz');
  });

  it('sin red, la puerta son las preguntas', () => {
    expect(decidirModo('sin-red', false)).toBe('preguntas');
    expect(decidirModo('sin-red', true)).toBe('preguntas');
  });

  it('sin saber, espera; vencido el plazo, asume red', () => {
    expect(decidirModo('desconocido', false)).toBe('esperando');
    expect(decidirModo('desconocido', true)).toBe('voz');
  });
});

describe('caerAPreguntas', () => {
  it('solo cuando falló antes de que hubiera llamada y no hay red', () => {
    expect(caerAPreguntas('fallo', false, 'sin-red')).toBe(true);
    expect(caerAPreguntas('fallo', false, 'desconocido')).toBe(true);
    expect(caerAPreguntas('fallo', true, 'sin-red')).toBe(false);
    expect(caerAPreguntas('terminada', false, 'sin-red')).toBe(false);
    expect(caerAPreguntas('preparando', false, 'sin-red')).toBe(false);
  });

  it('con red, un fallo del servidor se muestra, no se esconde', () => {
    expect(caerAPreguntas('fallo', false, 'con-red')).toBe(false);
  });
});

describe('motivoLegible', () => {
  it('traduce cada motivo del servidor a una frase', () => {
    for (const m of [
      'tiempo_insuficiente',
      'pocas_palabras',
      'pocos_turnos',
      'demasiado_espanol',
      'abandonada',
      'tiempo_maximo',
      'emergencia',
      'error',
    ]) {
      const frase = motivoLegible(m);
      expect(frase).not.toContain('_');
      expect(frase.length).toBeGreaterThan(8);
    }
  });

  it('no filtra un identificador desconocido', () => {
    expect(motivoLegible('algo_nuevo_del_servidor')).toBe('Esta vez no alcanzó.');
  });
});

describe('minutosAConceder', () => {
  const base = { segundosDeVoz: 180, palabrasDistintas: 50, turnosUsuario: 4, motivo: 'aprobada' };

  it('concede lo que dijo el servidor, no una constante local', () => {
    expect(minutosAConceder({ ...base, aprobada: true, minutosLiberados: 15 })).toBe(15);
    expect(minutosAConceder({ ...base, aprobada: true, minutosLiberados: 7 })).toBe(7);
  });

  it('nada si no aprobó, aunque el número venga puesto', () => {
    expect(minutosAConceder({ ...base, aprobada: false, minutosLiberados: 15 })).toBe(0);
    expect(minutosAConceder(null)).toBe(0);
  });
});

describe('puertaPedida', () => {
  it('solo `preguntas` abre directo la puerta de preguntas', () => {
    expect(puertaPedida('preguntas')).toBe('preguntas');
    for (const otro of [undefined, '', 'voz', ['preguntas'], 1]) expect(puertaPedida(otro)).toBeNull();
  });
});
