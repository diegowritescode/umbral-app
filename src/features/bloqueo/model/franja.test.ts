import { describe, expect, it } from 'vitest';
import {
  ACTIVIDAD_HORARIO,
  enFranjaLibre,
  estadoDeLasApps,
  formatoHora,
  FRANJA_POR_DEFECTO,
  franjaParaGuardar,
  horarioDelBloqueo,
  leerFranjaGuardada,
  liberaMasTiempo,
  minutosLibres,
  moverHora,
  necesitaSincronizar,
  problemaDeFranja,
  textoDeFranja,
  textoDeHorarioLibre,
} from './franja';

const a = (h: number, m = 0) => new Date(2026, 11, 4, h, m);

describe('el horario libre', () => {
  it('por defecto es el del brief: de 5 a 10', () => {
    expect(textoDeFranja(FRANJA_POR_DEFECTO)).toBe('Sin bloqueo de 5:00 a 10:00, todos los días.');
    expect(minutosLibres(FRANJA_POR_DEFECTO)).toBe(300);
  });

  it('libre de 5:00 a 9:59; a las 10:00 vuelve el escudo', () => {
    expect(enFranjaLibre(FRANJA_POR_DEFECTO, a(4, 59))).toBe(false);
    expect(enFranjaLibre(FRANJA_POR_DEFECTO, a(5, 0))).toBe(true);
    expect(enFranjaLibre(FRANJA_POR_DEFECTO, a(9, 59))).toBe(true);
    expect(enFranjaLibre(FRANJA_POR_DEFECTO, a(10, 0))).toBe(false);
  });

  it('una franja que cruza la medianoche también funciona', () => {
    const noche = { desde: { hora: 22, minuto: 0 }, hasta: { hora: 6, minuto: 30 } };
    expect(enFranjaLibre(noche, a(23))).toBe(true);
    expect(enFranjaLibre(noche, a(3))).toBe(true);
    expect(enFranjaLibre(noche, a(6, 30))).toBe(false);
    expect(enFranjaLibre(noche, a(12))).toBe(false);
    expect(minutosLibres(noche)).toBe(510);
  });

  it('sin franja nunca es horario libre', () => {
    expect(enFranjaLibre(null, a(7))).toBe(false);
    expect(textoDeFranja(null)).toBe('Sin horario libre: el bloqueo dura todo el día.');
  });

  it('el horario nativo bloquea el complemento: del fin de la franja a su inicio', () => {
    expect(horarioDelBloqueo(FRANJA_POR_DEFECTO)).toEqual({
      activityName: ACTIVIDAD_HORARIO,
      selectionId: 'peaje',
      schedule: { intervalStart: { hour: 10, minute: 0 }, intervalEnd: { hour: 5, minute: 0 }, repeats: true },
    });
  });

  it('rechaza franjas que el módulo no acepta', () => {
    const h = (hora: number, minuto = 0) => ({ hora, minuto });
    expect(problemaDeFranja({ desde: h(5), hasta: h(5) })).toMatch(/misma hora/);
    expect(problemaDeFranja({ desde: h(5), hasta: h(5, 10) })).toMatch(/al menos 15/);
    expect(problemaDeFranja({ desde: h(5), hasta: h(4, 50) })).toMatch(/bloqueo tiene que durar/);
    expect(problemaDeFranja(FRANJA_POR_DEFECTO)).toBeNull();
  });

  it('mueve de a media hora y da la vuelta al reloj', () => {
    expect(moverHora({ hora: 23, minuto: 30 }, 1)).toEqual({ hora: 0, minuto: 0 });
    expect(moverHora({ hora: 0, minuto: 0 }, -1)).toEqual({ hora: 23, minuto: 30 });
    expect(formatoHora({ hora: 9, minuto: 5 })).toBe('9:05');
    expect(textoDeHorarioLibre(FRANJA_POR_DEFECTO)).toBe('Horario libre: el escudo vuelve a las 10:00');
  });

  it('sabe cuándo un cambio libera más tiempo (eso pide la espera)', () => {
    const h = (hora: number) => ({ hora, minuto: 0 });
    expect(liberaMasTiempo(FRANJA_POR_DEFECTO, { desde: h(5), hasta: h(11) })).toBe(true);
    expect(liberaMasTiempo(FRANJA_POR_DEFECTO, { desde: h(6), hasta: h(9) })).toBe(false);
    expect(liberaMasTiempo(FRANJA_POR_DEFECTO, null)).toBe(false);
    expect(liberaMasTiempo(null, FRANJA_POR_DEFECTO)).toBe(true);
  });

  it('lo guardado roto vuelve al defecto, nunca a «sin franja»; «apagada» se respeta', () => {
    expect(leerFranjaGuardada(null)).toEqual(FRANJA_POR_DEFECTO);
    expect(leerFranjaGuardada({ desde: { hora: 30, minuto: 0 }, hasta: { hora: 1, minuto: 0 } })).toEqual(FRANJA_POR_DEFECTO);
    expect(leerFranjaGuardada({ apagada: true })).toBeNull();
    const f = { desde: { hora: 6, minuto: 0 }, hasta: { hora: 9, minuto: 30 } };
    expect(leerFranjaGuardada(franjaParaGuardar(f))).toEqual(f);
    expect(leerFranjaGuardada(franjaParaGuardar(null))).toBeNull();
  });
});

describe('el estado que muestra la tarjeta', () => {
  const base = { bloqueado: false, horarioActivo: true, franja: FRANJA_POR_DEFECTO, ahora: a(7) };

  it('en el horario libre no dice «sin bloquear»', () => {
    expect(estadoDeLasApps(base)).toBe('horario-libre');
  });

  it('fuera del horario, sin escudo, sí lo dice', () => {
    expect(estadoDeLasApps({ ...base, ahora: a(12) })).toBe('sin-bloquear');
  });

  it('sin el horario nativo puesto, la franja guardada no basta para decir «libre»', () => {
    expect(estadoDeLasApps({ ...base, horarioActivo: false })).toBe('sin-bloquear');
  });

  it('bloqueadas gana siempre', () => {
    expect(estadoDeLasApps({ ...base, bloqueado: true })).toBe('bloqueadas');
  });
});

describe('cuándo sincronizar el horario con el teléfono', () => {
  const base = { franja: FRANJA_POR_DEFECTO, horarioActivo: false, bloqueado: true, apps: 2, listo: true };

  it('tras la actualización: bloqueo de todo el día y sin horario, sincroniza', () => {
    expect(necesitaSincronizar(base)).toBe(true);
  });

  it('un escudo quitado a propósito no se vuelve a poner', () => {
    expect(necesitaSincronizar({ ...base, bloqueado: false })).toBe(false);
  });

  it('con el horario ya puesto no hace nada', () => {
    expect(necesitaSincronizar({ ...base, horarioActivo: true })).toBe(false);
  });

  it('franja apagada con el horario todavía puesto: sincroniza', () => {
    expect(necesitaSincronizar({ ...base, franja: null, horarioActivo: true })).toBe(true);
  });

  it('sin apps o sin permisos, nunca', () => {
    expect(necesitaSincronizar({ ...base, apps: 0 })).toBe(false);
    expect(necesitaSincronizar({ ...base, listo: false })).toBe(false);
  });
});
