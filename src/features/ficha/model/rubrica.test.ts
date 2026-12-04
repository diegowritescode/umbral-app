import { describe, expect, it } from 'vitest';
import { fichaVista, type RubricaVista, type RubricasDeLaFicha } from './contrato';
import {
  criteriosVisibles,
  lineaDeAcuerdo,
  lineaDeConfianza,
  rastroDeNiveles,
  subtituloDelNivel,
  textoDeFecha,
  textoDelNivel,
} from './rubrica';

const CRITERIOS = ['alcance', 'correccion', 'fluidez', 'interaccion', 'coherencia'];

function rubrica(cambios: Partial<RubricaVista> = {}): RubricaVista {
  return {
    fecha: '2026-12-04T15:00:00.000Z',
    nivel: 'B1',
    rango: null,
    acuerdo: 'coinciden',
    confianza: 'alta',
    criterios: CRITERIOS.map((c) => ({
      criterio: c,
      nombre: c,
      nivel: 'B1',
      evidencia: ['we added indexes and now'],
      razon: 'porque sí',
    })),
    segunda: { nivel: 'B1' },
    ...cambios,
  };
}

const BASE = {
  escalon: { numero: 2, nombre: 'Contar', descripcion: '…' },
  automatico: 2,
  proximaLlamada: 2,
  ajuste: null,
  perfil: { metas: '', sobreMi: '', escalonElegido: null, suaveHoy: false },
  progreso: { ultimas: [], necesarias: 3, desde: null, diasMinimos: 7, espera: 'llamadas' },
  focos: [],
  tendencias: [],
  llamadasMedidas: 0,
};

describe('el contrato de la rúbrica', () => {
  it('un servidor que no evalúa no manda nada: undefined, no null', () => {
    expect(fichaVista.parse(BASE).rubrica).toBeUndefined();
  });

  it('sin llamadas evaluadas llega null', () => {
    expect(fichaVista.parse({ ...BASE, rubrica: null }).rubrica).toBeNull();
  });

  it('una rúbrica que no se lee no rompe la ficha', () => {
    const f = fichaVista.parse({ ...BASE, rubrica: { ultima: { nivel: 'B3' }, recientes: 'x' } });
    expect(f.rubrica).toBeUndefined();
    expect(f.escalon.numero).toBe(2);
  });

  it('lee la que manda el servidor', () => {
    const ultima = rubrica();
    const f = fichaVista.parse({ ...BASE, rubrica: { ultima, recientes: [{ fecha: ultima.fecha, nivel: 'B1', rango: null }] } });
    expect(f.rubrica?.ultima.nivel).toBe('B1');
  });
});

describe('lo que dice la tarjeta', () => {
  it('un nivel, o un rango cuando las opiniones quedan lejos', () => {
    expect(textoDelNivel(rubrica())).toBe('B1');
    expect(subtituloDelNivel(rubrica())).toBe('Intermedio');
    const lejos = rubrica({ nivel: null, rango: ['A2', 'C1'], acuerdo: 'discrepan' });
    expect(textoDelNivel(lejos)).toBe('A2–C1');
    expect(subtituloDelNivel(lejos)).toBe('Entre básico y avanzado');
    expect(lineaDeAcuerdo(lejos)).toMatch(/rango/);
  });

  it('dice cómo se relacionaron las dos opiniones', () => {
    expect(lineaDeAcuerdo(rubrica({ acuerdo: 'cerca' }))).toMatch(/más bajo/);
    expect(lineaDeAcuerdo(rubrica({ acuerdo: 'sin_segunda', segunda: null }))).toMatch(/solo respondió un evaluador/);
  });

  it('la confianza alta no se dice; la baja explica por qué', () => {
    expect(lineaDeConfianza(rubrica())).toBeNull();
    expect(lineaDeConfianza(rubrica({ confianza: 'baja' }))).toMatch(/poco material/);
  });

  it('cada criterio lleva su cita; uno sin citas dice que no tiene nivel', () => {
    const r = rubrica();
    const sinCita = { ...r, criterios: [{ ...r.criterios[0]!, nivel: null, evidencia: [] }, ...r.criterios.slice(1)] };
    const [primero, segundo] = criteriosVisibles(sinCita) as [
      ReturnType<typeof criteriosVisibles>[number],
      ReturnType<typeof criteriosVisibles>[number],
    ];
    expect(primero.nivel).toBe('—');
    expect(primero.cita).toBeNull();
    expect(primero.razon).toMatch(/Sin nivel/);
    expect(segundo.cita).toBe('we added indexes and now');
  });

  it('el rastro va del más viejo al más nuevo, y con una sola llamada no hay rastro', () => {
    const f: RubricasDeLaFicha = {
      ultima: rubrica({ nivel: 'B2' }),
      recientes: [
        { fecha: '2026-12-04', nivel: 'B2', rango: null },
        { fecha: '2026-12-03', nivel: null, rango: ['A2', 'B2'] },
        { fecha: '2026-12-02', nivel: 'B1', rango: null },
      ],
    };
    expect(rastroDeNiveles(f)).toBe('B1 · A2–B2 · B2');
    expect(rastroDeNiveles({ ...f, recientes: f.recientes.slice(0, 1) })).toBeNull();
  });

  it('una fecha rota no se pinta como fecha', () => {
    expect(textoDeFecha('no-es-fecha')).toBe('tu última llamada evaluada');
    expect(textoDeFecha('2026-12-04T15:00:00.000Z')).toMatch(/^llamada del /);
  });
});
