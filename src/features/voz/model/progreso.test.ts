import { describe, expect, it } from 'vitest';
import { loQueFalta, segundosEnPantalla } from './progreso';
import type { Progreso } from '../api/voz';

function progreso(extra: Partial<Progreso> = {}): Progreso {
  return {
    estado: 'en_llamada',
    segundosDeVoz: 165,
    palabrasDistintas: 110,
    turnosUsuario: 5,
    porcentajeEspanol: 0,
    objetivo: { segundos: 180, palabrasDistintas: 40, turnos: 3, maxPorcentajeEspanol: 30 },
    cumple: false,
    motivo: 'tiempo_insuficiente',
    ...extra,
  };
}

describe('los segundos en pantalla', () => {
  it('son los del servidor en cuanto hay una lectura', () => {
    /* The reported case: the phone counted 180, the server 165. The
       screen shows 165, because 165 is what decides. */
    expect(segundosEnPantalla(progreso(), 180)).toBe(165);
  });

  it('son los del teléfono hasta la primera lectura', () => {
    expect(segundosEnPantalla(null, 12)).toBe(12);
  });
});

describe('lo que falta', () => {
  it('cuenta los segundos que faltan contra el objetivo del servidor', () => {
    expect(loQueFalta(progreso())).toBe('Te faltan 15 s hablando');
  });

  it('nombra palabras y turnos cuando eso es lo que falta', () => {
    expect(loQueFalta(progreso({ motivo: 'pocas_palabras', palabrasDistintas: 38 }))).toBe(
      'Faltan 2 palabras distintas',
    );
    expect(loQueFalta(progreso({ motivo: 'pocos_turnos', turnosUsuario: 2 }))).toBe('Falta un turno más');
    expect(loQueFalta(progreso({ motivo: 'demasiado_espanol' }))).toBe('Demasiado español: sigue en inglés');
  });

  it('no dice nada cuando ya cumple, ni antes de la primera lectura', () => {
    expect(loQueFalta(progreso({ cumple: true, motivo: 'aprobada', segundosDeVoz: 181 }))).toBeNull();
    expect(loQueFalta(null)).toBeNull();
  });
});
