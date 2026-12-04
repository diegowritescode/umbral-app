import { describe, expect, it } from 'vitest';
import { leerAccionGuardada, motivoDe, textoDeAccion, type AccionQueBaja } from './acciones';

describe('lo que baja la protección', () => {
  it('nombra lo que se va a bajar', () => {
    expect(textoDeAccion({ tipo: 'quitar-todo' })).toBe('Quitar el bloqueo de todas las apps');
    expect(textoDeAccion({ tipo: 'apps' })).toBe('Soltar las apps que desmarcaste');
    expect(
      textoDeAccion({ tipo: 'franja', nueva: { desde: { hora: 5, minuto: 0 }, hasta: { hora: 11, minuto: 30 } } }),
    ).toBe('Cambiar el horario libre: de 5:00 a 11:30');
  });

  it('el motivo es una de las tres palabras que el servidor acepta, nada sobre apps', () => {
    expect(motivoDe({ tipo: 'quitar-todo' })).toBe('quitar_todo');
    expect(motivoDe({ tipo: 'apps' })).toBe('apps');
    expect(motivoDe({ tipo: 'franja', nueva: null })).toBe('franja');
  });

  it('lo guardado va y vuelve; lo desconocido es null', () => {
    const f: AccionQueBaja = { tipo: 'franja', nueva: { desde: { hora: 5, minuto: 0 }, hasta: { hora: 12, minuto: 0 } } };
    expect(leerAccionGuardada(JSON.parse(JSON.stringify(f)))).toEqual(f);
    expect(leerAccionGuardada({ tipo: 'apps' })).toEqual({ tipo: 'apps' });
    expect(leerAccionGuardada({ tipo: 'franja', nueva: null })).toEqual({ tipo: 'franja', nueva: null });
    expect(leerAccionGuardada({ tipo: 'borrar-todo' })).toBeNull();
    expect(leerAccionGuardada(null)).toBeNull();
  });
});
