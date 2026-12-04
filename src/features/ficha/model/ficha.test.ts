import { describe, expect, it } from 'vitest';
import { fichaVista, type FichaVista } from './contrato';
import {
  cambiosDePerfil,
  comodasSeguidas,
  ESCALONES,
  lineaDeEleccion,
  lineaDePreguntas,
  nivelParaEntrenar,
  nombreDeEscalon,
  tasaEnTexto,
  tendenciasVisibles,
  textoDeEspera,
} from './ficha';

const AHORA = new Date('2026-12-10T17:00:00Z');

function ficha(cambios: Partial<FichaVista> = {}): FichaVista {
  return {
    escalon: { numero: 2, nombre: 'Contar', descripcion: '…' },
    automatico: 2,
    proximaLlamada: 2,
    ajuste: null,
    perfil: { metas: '', sobreMi: '', escalonElegido: null, suaveHoy: false },
    progreso: { ultimas: [], necesarias: 3, desde: null, diasMinimos: 7, espera: 'llamadas' },
    focos: [],
    tendencias: [],
    llamadasMedidas: 0,
    ...cambios,
  };
}

describe('lo que espera el escalón', () => {
  it('sin llamadas medidas lo dice, no inventa un avance', () => {
    expect(textoDeEspera(ficha(), AHORA)).toBe(
      'Todavía no hay llamadas medidas en este escalón. Cuenta una de 100 palabras o más.',
    );
  });

  it('cuenta las cómodas seguidas desde la más reciente', () => {
    expect(comodasSeguidas(['comoda', 'comoda', 'lucha'])).toBe(2);
    expect(comodasSeguidas(['justa', 'comoda'])).toBe(0);
    const f = ficha({ progreso: { ...ficha().progreso, ultimas: ['comoda', 'justa'] } });
    expect(textoDeEspera(f, AHORA)).toBe('1 de 3 llamadas cómodas seguidas para subir.');
    const g = ficha({ progreso: { ...ficha().progreso, ultimas: ['lucha'] } });
    expect(textoDeEspera(g, AHORA)).toBe('Para subir: 3 llamadas cómodas seguidas, en días distintos.');
  });

  it('esperando días, dice cuántos lleva', () => {
    const f = ficha({
      progreso: { ultimas: ['comoda', 'comoda', 'comoda'], necesarias: 3, desde: '2026-12-07T17:00:00Z', diasMinimos: 7, espera: 'dias' },
    });
    expect(textoDeEspera(f, AHORA)).toBe(
      'Tres llamadas cómodas seguidas. Subes cuando cumplas 7 días en este escalón. Llevas 3 días.',
    );
  });

  it('frenado por las preguntas: dice la regla y cuánto lleva', () => {
    const f = ficha({
      progreso: { ultimas: ['comoda', 'comoda', 'comoda'], necesarias: 3, desde: '2026-12-01T17:00:00Z', diasMinimos: 7, espera: 'preguntas' },
      preguntas: { nivel: 'B1', respondidas: 12, correctas: 7 },
    });
    expect(textoDeEspera(f, AHORA)).toBe(
      'Tres llamadas cómodas. Para subir, también necesitas 7 de cada 10 bien en las preguntas de tu nivel. Llevas 7 bien de 12.',
    );
    const sinDatos = ficha({ progreso: { ...f.progreso }, preguntas: undefined });
    expect(textoDeEspera(sinDatos, AHORA)).toMatch(/de tu nivel\.$/);
  });

  it('el mismo día no basta, y el tope se dice', () => {
    expect(textoDeEspera(ficha({ progreso: { ...ficha().progreso, espera: 'variedad_de_dias' } }), AHORA)).toMatch(/otro día/);
    expect(textoDeEspera(ficha({ progreso: { ...ficha().progreso, espera: 'tope' } }), AHORA)).toBe('Estás en el escalón más alto.');
  });

  it('cuando el automático ya cambió, lo anuncia en la dirección correcta', () => {
    expect(textoDeEspera(ficha({ automatico: 3, progreso: { ...ficha().progreso, espera: null } }), AHORA)).toMatch(/^Umbral te sube al escalón 3/);
    expect(textoDeEspera(ficha({ automatico: 1, progreso: { ...ficha().progreso, espera: null } }), AHORA)).toMatch(/^Umbral te baja al escalón 1/);
  });
});

describe('lo que eligió el aprendiz', () => {
  it('sin elección no hay línea', () => {
    expect(lineaDeEleccion(ficha())).toBeNull();
  });

  it('elegido: dice qué haría Umbral', () => {
    const p = { ...ficha().perfil, escalonElegido: 4 };
    expect(lineaDeEleccion(ficha({ perfil: p, automatico: 2 }))).toBe('Elegiste el escalón 4. Umbral te pondría en el 2.');
    expect(lineaDeEleccion(ficha({ perfil: p, automatico: 4 }))).toBe('Elegiste el escalón 4. Umbral también te pondría ahí.');
  });

  it('suave gana sobre elegido y dice el escalón que de verdad toca', () => {
    const p = { ...ficha().perfil, escalonElegido: 4, suaveHoy: true };
    expect(lineaDeEleccion(ficha({ perfil: p, proximaLlamada: 3 }))).toBe(
      'Hoy vas suave: escalón 3 y sin practicar errores, hasta la medianoche.',
    );
  });
});

describe('preguntas de tu nivel', () => {
  it('un servidor viejo no manda preguntas: no hay línea, no un cero', () => {
    expect(lineaDePreguntas(ficha())).toBeNull();
  });

  it('cero respondidas se dice como cero, no como 0 %', () => {
    expect(lineaDePreguntas(ficha({ preguntas: { nivel: 'B1', respondidas: 0, correctas: 0 } }))).toBe(
      'Preguntas B1 de las últimas dos semanas: todavía ninguna. Empiezan a contar para subir de escalón cuando llevas 10.',
    );
  });

  it('con menos de 10 todavía no frenan, y lo dice', () => {
    expect(lineaDePreguntas(ficha({ preguntas: { nivel: 'A2', respondidas: 4, correctas: 1 } }))).toBe(
      'Preguntas A2 de las últimas dos semanas: 1 de 4 bien. Empiezan a contar para subir de escalón cuando llevas 10.',
    );
  });

  it('el 70 % justo alcanza; por debajo dice qué falta', () => {
    expect(lineaDePreguntas(ficha({ preguntas: { nivel: 'B2', respondidas: 10, correctas: 7 } }))).toBe(
      'Preguntas B2 de las últimas dos semanas: 7 de 10 bien. Suficiente para subir.',
    );
    expect(lineaDePreguntas(ficha({ preguntas: { nivel: 'B2', respondidas: 20, correctas: 13 } }))).toBe(
      'Preguntas B2 de las últimas dos semanas: 13 de 20 bien. Para subir hacen falta 7 de cada 10.',
    );
  });

  it('Entrenar arranca en el nivel del escalón hasta que el aprendiz toca otro', () => {
    expect(nivelParaEntrenar(null, 'B1', 'B2')).toBe('B1');
    expect(nivelParaEntrenar('C1', 'B1', 'B2')).toBe('C1');
    expect(nivelParaEntrenar(null, undefined, 'B2')).toBe('B2');
  });
});

describe('tendencias', () => {
  it('«sin evidencia» no se pinta como «igual»', () => {
    const f = ficha({
      tendencias: [
        { categoria: 'preposicion', nombre: 'Preposición', estado: 'mejorando' },
        { categoria: 'articulo', nombre: 'Artículo', estado: 'sin_evidencia' },
        { categoria: 'cantidad', nombre: 'Cantidad', estado: 'estable' },
        { categoria: 'tiempo_verbal', nombre: 'Tiempo verbal', estado: 'empeorando' },
      ],
    });
    expect(tendenciasVisibles(f).map((t) => `${t.nombre}: ${t.texto}`)).toEqual([
      'Preposición: Mejorando',
      'Cantidad: Igual',
      'Tiempo verbal: Más errores',
    ]);
  });
});

describe('guardar solo lo que cambió', () => {
  const original = { metas: 'Entrevistas', sobreMi: '', escalonElegido: null, suaveHoy: false };

  it('nada cambió: no se manda nada', () => {
    expect(cambiosDePerfil(original, { metas: ' Entrevistas ', sobreMi: '', escalonElegido: null })).toBeNull();
  });

  it('manda solo los campos tocados, recortados', () => {
    expect(cambiosDePerfil(original, { metas: 'Entrevistas', sobreMi: '  Backend en Medellín ', escalonElegido: 3 })).toEqual({
      sobreMi: 'Backend en Medellín',
      escalonElegido: 3,
    });
  });

  it('volver a automático es mandar null, no omitirlo', () => {
    expect(cambiosDePerfil({ ...original, escalonElegido: 4 }, { metas: 'Entrevistas', sobreMi: '', escalonElegido: null })).toEqual({
      escalonElegido: null,
    });
  });
});

describe('textos sueltos', () => {
  it('coma decimal', () => {
    expect(tasaEnTexto(0.84)).toBe('0,8 por cada 100 palabras');
    expect(tasaEnTexto(2)).toBe('2 por cada 100 palabras');
  });

  it('los cinco escalones con nombre, y uno desconocido no rompe', () => {
    expect(ESCALONES.map((e) => e.numero)).toEqual([1, 2, 3, 4, 5]);
    expect(nombreDeEscalon(5)).toBe('Presión real');
    expect(nombreDeEscalon(9)).toBe('Escalón 9');
  });
});

describe('el contrato', () => {
  it('acepta lo que manda el servidor de hoy', () => {
    const delServidor = {
      escalon: { numero: 2, nombre: 'Contar', descripcion: 'Contar lo que pasó…' },
      automatico: 2,
      proximaLlamada: 2,
      ajuste: null,
      perfil: { metas: '', sobreMi: '', escalonElegido: null, suaveHoy: false },
      progreso: { ultimas: [], necesarias: 3, desde: null, diasMinimos: 7, espera: 'llamadas' },
      focos: [],
      tendencias: [{ categoria: 'preposicion', nombre: 'Preposición', estado: 'sin_evidencia' }],
      llamadasMedidas: 0,
    };
    expect(fichaVista.safeParse(delServidor).success).toBe(true);
  });

  it('acepta el nivel y las preguntas de ADR 0056', () => {
    const r = fichaVista.safeParse({
      ...ficha(),
      progreso: { ...ficha().progreso, espera: 'preguntas' },
      nivelDePreguntas: 'B1',
      preguntas: { nivel: 'B1', respondidas: 3, correctas: 2 },
    });
    expect(r.success).toBe(true);
    expect(r.data?.nivelDePreguntas).toBe('B1');
    expect(r.data?.progreso.espera).toBe('preguntas');
  });

  it('un motivo de espera desconocido no tumba la ficha: se lee como ninguno', () => {
    const r = fichaVista.safeParse({ ...ficha(), progreso: { ...ficha().progreso, espera: 'algo_nuevo' } });
    expect(r.success).toBe(true);
    expect(r.data?.progreso.espera).toBeNull();
  });

  it('un nivel raro no tumba la ficha: Entrenar cae al de siempre', () => {
    const r = fichaVista.safeParse({ ...ficha(), nivelDePreguntas: 'Z9', preguntas: { nivel: 'Z9' } });
    expect(r.success).toBe(true);
    expect(r.data?.nivelDePreguntas).toBeUndefined();
    expect(r.data?.preguntas).toBeUndefined();
  });
});
