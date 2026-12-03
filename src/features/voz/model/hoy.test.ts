import { describe, expect, it } from 'vitest';
import { minutosHablados, textoDeRacha, tituloDeHoy } from './hoy';

const base = { fecha: '2026-12-03', peajes: 0, aprobados: 0, segundosHablados: 0, rachaDias: 0, ultimaAprobadaEn: null };

describe('cómo se lee hoy', () => {
  it('pagado, sin terminar, o nada todavía', () => {
    expect(tituloDeHoy({ ...base, peajes: 1, aprobados: 1 })).toBe('Peaje de hoy pagado');
    expect(tituloDeHoy({ ...base, peajes: 2, aprobados: 0 })).toBe('Peaje de hoy sin terminar');
    expect(tituloDeHoy(base)).toBe('Hoy todavía no has hablado');
  });

  it('segundos bajo el minuto, minutos enteros después', () => {
    expect(minutosHablados(0)).toBe('Nada hablado hoy');
    expect(minutosHablados(45)).toBe('45 s hablados hoy');
    expect(minutosHablados(200)).toBe('3 min hablados hoy');
  });

  it('la racha solo se nombra cuando existe', () => {
    expect(textoDeRacha(0)).toBeNull();
    expect(textoDeRacha(1)).toBe('1 día seguido');
    expect(textoDeRacha(4)).toBe('4 días seguidos');
  });
});
