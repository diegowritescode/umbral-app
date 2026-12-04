import { describe, expect, it } from 'vitest';
import { decidirPuerta } from './puerta';
import { BASE } from './costoDelError';

describe('la puerta de preguntas', () => {
  it('con preguntas para un bloque entero no pide nada', () => {
    expect(decidirPuerta(BASE, 'con-red')).toBe('seguir');
    expect(decidirPuerta(BASE + 5, 'sin-red')).toBe('seguir');
  });

  it('con red y pocas preguntas, las trae antes de empezar', () => {
    /* The reported case: the pool had none, the phone had network,
       and the toll said it was out of questions. */
    expect(decidirPuerta(0, 'con-red')).toBe('traer');
    expect(decidirPuerta(BASE - 1, 'con-red')).toBe('traer');
  });

  it('sin saber si hay red, lo intenta', () => {
    expect(decidirPuerta(0, 'desconocido')).toBe('traer');
  });

  it('sin red sigue con lo que hay: la puerta offline es esa', () => {
    expect(decidirPuerta(3, 'sin-red')).toBe('seguir');
    expect(decidirPuerta(0, 'sin-red')).toBe('seguir');
  });
});
