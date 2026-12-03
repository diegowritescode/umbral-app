import { describe, expect, it, vi } from 'vitest';
import { Emisor } from './emisor';

type Eventos = { numero: number; texto: string };

describe('el emisor', () => {
  it('entrega el dato a quien escucha ese evento y a nadie más', () => {
    const emisor = new Emisor<Eventos>();
    const numeros = vi.fn();
    const textos = vi.fn();
    emisor.escuchar('numero', numeros);
    emisor.escuchar('texto', textos);

    emisor.emitir('numero', 7);

    expect(numeros).toHaveBeenCalledWith(7);
    expect(textos).not.toHaveBeenCalled();
  });

  it('la baja deja de entregar, y darse de baja dos veces no rompe', () => {
    const emisor = new Emisor<Eventos>();
    const oyente = vi.fn();
    const baja = emisor.escuchar('numero', oyente);

    baja();
    baja();
    emisor.emitir('numero', 1);

    expect(oyente).not.toHaveBeenCalled();
  });

  it('un oyente que se da de baja durante la emisión no hace saltar al vecino', () => {
    /* The reason listeners are copied before iterating. Deleting from
       a Set while a `for…of` walks it is legal and skips nothing in
       V8, but that is an implementation detail, not a promise. */
    const emisor = new Emisor<Eventos>();
    const segundo = vi.fn();
    const baja = emisor.escuchar('numero', () => baja());
    emisor.escuchar('numero', segundo);

    emisor.emitir('numero', 2);

    expect(segundo).toHaveBeenCalledWith(2);
  });

  it('emitir sin oyentes no hace nada', () => {
    const emisor = new Emisor<Eventos>();
    expect(() => emisor.emitir('texto', 'hola')).not.toThrow();
  });

  it('limpiar suelta a todos', () => {
    const emisor = new Emisor<Eventos>();
    const oyente = vi.fn();
    emisor.escuchar('texto', oyente);

    emisor.limpiar();
    emisor.emitir('texto', 'adiós');

    expect(oyente).not.toHaveBeenCalled();
  });
});
