import { describe, expect, it } from 'vitest';
import {
  alEmpezarHabla,
  alPararHabla,
  alcanzaTope,
  CONTADOR_VACIO,
  cumpleObjetivo,
  segundosAcumulados,
} from './contador';

/**
 * The toll's meter. Every case here is something a real call produces
 * when a packet is late or lost, and none of them may inflate the
 * count or make it go backwards.
 */

describe('un segmento normal', () => {
  it('empieza en cero', () => {
    expect(segundosAcumulados(CONTADOR_VACIO)).toBe(0);
    expect(cumpleObjetivo(CONTADOR_VACIO, 1)).toBe(false);
  });

  it('cuenta lo que hay entre started y stopped', () => {
    const estado = alPararHabla(alEmpezarHabla(CONTADOR_VACIO, 1000), 4500);

    expect(estado.segmentosCerradosMs).toBe(3500);
    expect(estado.inicioAbiertoMs).toBeNull();
    /* Whole seconds, floored: 3,5 s is three on screen. */
    expect(segundosAcumulados(estado)).toBe(3);
  });

  it('acumula varios segmentos', () => {
    let estado = CONTADOR_VACIO;
    estado = alPararHabla(alEmpezarHabla(estado, 0), 2000);
    estado = alPararHabla(alEmpezarHabla(estado, 10_000), 13_000);

    expect(segundosAcumulados(estado)).toBe(5);
  });
});

describe('el segmento abierto', () => {
  it('se ve en la lectura en vivo, pero no cuenta sin cerrarse', () => {
    const estado = alEmpezarHabla(CONTADOR_VACIO, 1000);

    expect(segundosAcumulados(estado, 3999)).toBe(2);
    expect(segundosAcumulados(estado)).toBe(0);
    expect(cumpleObjetivo(estado, 2)).toBe(false);
  });

  it('un «ahora» anterior al inicio no resta', () => {
    /* The two clocks can disagree by a few milliseconds right after a
       start. A negative open segment would make the number dip. */
    const estado = alPararHabla(alEmpezarHabla(CONTADOR_VACIO, 0), 5000);
    const abierto = alEmpezarHabla(estado, 9000);

    expect(segundosAcumulados(abierto, 8900)).toBe(5);
  });
});

describe('los casos que un paquete perdido produce', () => {
  it('stopped sin started se ignora', () => {
    const estado = alPararHabla(CONTADOR_VACIO, 5000);

    expect(estado).toBe(CONTADOR_VACIO);
    expect(segundosAcumulados(estado)).toBe(0);
  });

  it('dos started seguidos: el primero se descarta, nunca se paga con silencio', () => {
    let estado = alEmpezarHabla(CONTADOR_VACIO, 1000);
    estado = alEmpezarHabla(estado, 5000);
    estado = alPararHabla(estado, 7000);

    /* 2 s from the second start, not 6 s from the first. */
    expect(segundosAcumulados(estado)).toBe(2);
  });

  it('un final anterior a su inicio suma cero, no resta', () => {
    const estado = alPararHabla(alEmpezarHabla(CONTADOR_VACIO, 5000), 4000);

    expect(estado.segmentosCerradosMs).toBe(0);
    expect(estado.inicioAbiertoMs).toBeNull();
  });
});

describe('el objetivo y el tope', () => {
  it('el objetivo se cumple exactamente en el límite, con segmentos cerrados', () => {
    const casi = alPararHabla(alEmpezarHabla(CONTADOR_VACIO, 0), 179_999);
    const justo = alPararHabla(alEmpezarHabla(CONTADOR_VACIO, 0), 180_000);

    expect(cumpleObjetivo(casi, 180)).toBe(false);
    expect(cumpleObjetivo(justo, 180)).toBe(true);
  });

  it('un segmento abierto no cumple el objetivo aunque la lectura en vivo lo alcance', () => {
    const estado = alEmpezarHabla(CONTADOR_VACIO, 0);

    expect(segundosAcumulados(estado, 200_000)).toBe(200);
    expect(cumpleObjetivo(estado, 180)).toBe(false);
  });

  it('el tope sí mira el segmento abierto: es un control de costo', () => {
    const estado = alEmpezarHabla(CONTADOR_VACIO, 0);

    expect(alcanzaTope(estado, 600, 599_999)).toBe(false);
    expect(alcanzaTope(estado, 600, 600_000)).toBe(true);
  });
});
