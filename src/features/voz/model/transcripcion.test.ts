import { describe, expect, it } from 'vitest';
import { aplicarTranscripcion, fraseEnCurso, type Turno } from './transcripcion';

const vacio: readonly Turno[] = [];

describe('aplicarTranscripcion', () => {
  it('una frase que llega en fragmentos es una sola línea que crece', () => {
    let t = aplicarTranscripcion(vacio, { autor: 'interlocutor', texto: 'How', parcial: true });
    t = aplicarTranscripcion(t, { autor: 'interlocutor', texto: 'How was', parcial: true });
    t = aplicarTranscripcion(t, { autor: 'interlocutor', texto: 'How was your day?', parcial: true });
    expect(t).toHaveLength(1);
    expect(t[0]).toEqual({ autor: 'interlocutor', texto: 'How was your day?', parcial: true });
  });

  it('el final cierra la línea abierta en vez de añadir otra', () => {
    let t = aplicarTranscripcion(vacio, { autor: 'interlocutor', texto: 'How was', parcial: true });
    t = aplicarTranscripcion(t, { autor: 'interlocutor', texto: 'How was your day?', parcial: false });
    expect(t).toEqual([{ autor: 'interlocutor', texto: 'How was your day?', parcial: false }]);
  });

  it('cada lado tiene su propia línea abierta', () => {
    let t = aplicarTranscripcion(vacio, { autor: 'interlocutor', texto: 'Tell me', parcial: true });
    t = aplicarTranscripcion(t, { autor: 'usuario', texto: 'I went', parcial: true });
    t = aplicarTranscripcion(t, { autor: 'interlocutor', texto: 'Tell me more', parcial: true });
    expect(t.map((x) => x.texto)).toEqual(['Tell me more', 'I went']);
    expect(fraseEnCurso(t, 'interlocutor')).toBe('Tell me more');
    expect(fraseEnCurso(t, 'usuario')).toBe('I went');
  });

  it('un final sin texto no deja una línea vacía', () => {
    expect(aplicarTranscripcion(vacio, { autor: 'usuario', texto: '  ', parcial: false })).toEqual([]);
    const abierta = aplicarTranscripcion(vacio, { autor: 'usuario', texto: 'eh', parcial: true });
    expect(aplicarTranscripcion(abierta, { autor: 'usuario', texto: '', parcial: false })).toEqual([]);
  });

  it('la lista no crece sin límite: se queda con lo último', () => {
    let t = vacio;
    for (let i = 0; i < 12; i++) {
      t = aplicarTranscripcion(t, { autor: i % 2 ? 'usuario' : 'interlocutor', texto: `turno ${i}`, parcial: false }, 5);
    }
    expect(t.map((x) => x.texto)).toEqual(['turno 7', 'turno 8', 'turno 9', 'turno 10', 'turno 11']);
  });

  it('sin línea abierta no hay frase en curso', () => {
    const t = aplicarTranscripcion(vacio, { autor: 'interlocutor', texto: 'Done.', parcial: false });
    expect(fraseEnCurso(t, 'interlocutor')).toBeNull();
  });
});
