import { describe, expect, it } from 'vitest';
import {
  ESPERA_MS,
  faseDe,
  leerSolicitudGuardada,
  textoDeFaltan,
  textoDeHora,
  VIGENCIA_MS,
  type Solicitud,
} from './espera';

const T0 = new Date(2026, 11, 4, 14, 0).getTime();
const s: Solicitud<string> = { accion: 'quitar', pedidaEn: T0 };

describe('la espera de diez minutos', () => {
  it('espera diez minutos exactos', () => {
    expect(faseDe(s, T0)).toEqual({ fase: 'esperando', faltanMs: ESPERA_MS, listaEn: T0 + ESPERA_MS });
    expect(faseDe(s, T0 + ESPERA_MS - 1).fase).toBe('esperando');
    expect(faseDe(s, T0 + ESPERA_MS)).toEqual({ fase: 'lista', venceEn: T0 + ESPERA_MS + VIGENCIA_MS });
  });

  it('lista dura media hora y luego vence: no se puede dejar armada', () => {
    expect(faseDe(s, T0 + ESPERA_MS + VIGENCIA_MS - 1).fase).toBe('lista');
    expect(faseDe(s, T0 + ESPERA_MS + VIGENCIA_MS).fase).toBe('vencida');
  });

  it('un reloj atrasado no deja la espera colgada para siempre', () => {
    expect(faseDe(s, T0 - 60_000)).toEqual({ fase: 'esperando', faltanMs: ESPERA_MS, listaEn: T0 - 60_000 + ESPERA_MS });
  });
});

describe('textos', () => {
  it('cuenta en minutos y en segundos al final', () => {
    expect(textoDeFaltan(ESPERA_MS)).toBe('Faltan 10 min');
    expect(textoDeFaltan(61_000)).toBe('Faltan 2 min');
    expect(textoDeFaltan(60_000)).toBe('Falta 1 min');
    expect(textoDeFaltan(40_000)).toBe('Faltan 40 s');
  });

  it('la hora va en el reloj del teléfono', () => {
    expect(textoDeHora(new Date(2026, 11, 4, 9, 5).getTime())).toBe('9:05');
  });
});

describe('lo guardado', () => {
  const leer = (v: unknown) => (v === 'quitar' || v === 'apps' ? v : null);

  it('ida y vuelta', () => {
    expect(leerSolicitudGuardada(JSON.parse(JSON.stringify(s)), leer)).toEqual(s);
  });

  it('roto, o una acción que el dueño no reconoce, es «no hay solicitud»', () => {
    expect(leerSolicitudGuardada(null, leer)).toBeNull();
    expect(leerSolicitudGuardada({ accion: 'borrar-todo', pedidaEn: T0 }, leer)).toBeNull();
    expect(leerSolicitudGuardada({ accion: 'apps', pedidaEn: 'ayer' }, leer)).toBeNull();
  });
});
