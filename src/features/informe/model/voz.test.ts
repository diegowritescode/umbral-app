import { describe, expect, it } from 'vitest';
import { datosDelInforme, type VozDelInforme } from '../api/esquemas';
import {
  comparacionDeErrores,
  conComa,
  lineaDeCategoria,
  lineaDeErrores,
  lineaDePeajes,
  lineaDePreguntasDelNivel,
  lineaDeSuaves,
  lineaDeVoz,
  lineasDeEscalon,
} from './voz';

function voz(cambios: Partial<VozDelInforme> = {}): VozDelInforme {
  return {
    llamadas: 5,
    minutosHablados: 18,
    palabras: 1470,
    peajesPagados: 5,
    peajesAbandonados: 1,
    llamadasSuaves: 1,
    escalon: { alEmpezar: 2, alTerminar: 3, cambios: [{ de: 2, a: 3, porEleccion: false }] },
    erroresPor100: 1.3,
    erroresPor100Anterior: 2.4,
    categorias: [{ categoria: 'preposicion', nombre: 'Preposición', errores: 9, porCien: 0.6 }],
    tendencias: [],
    preguntasDelNivel: { nivel: 'B2', respondidas: 12, correctas: 6, aciertoPorcentaje: 50, frenanLaSubida: true },
    ...cambios,
  };
}

describe('la voz de la semana', () => {
  it('cuánto habló, en singular y plural', () => {
    expect(lineaDeVoz(voz())).toBe('Hablaste 18 minutos en 5 llamadas.');
    expect(lineaDeVoz(voz({ llamadas: 1, minutosHablados: 1 }))).toBe('Hablaste 1 minuto en 1 llamada.');
  });

  it('una semana sin llamadas se dice, no se esconde', () => {
    expect(lineaDeVoz(voz({ llamadas: 0, minutosHablados: 0 }))).toBe('No hablaste con el coach esa semana.');
  });

  it('peajes pagados y a medias, sin fracciones', () => {
    expect(lineaDePeajes(voz())).toBe('5 peajes pagados y 1 peaje a medias.');
    expect(lineaDePeajes(voz({ peajesPagados: 1, peajesAbandonados: 0 }))).toBe('1 peaje pagado.');
    expect(lineaDePeajes(voz({ peajesPagados: 0, peajesAbandonados: 2 }))).toBe('2 peajes a medias.');
    expect(lineaDePeajes(voz({ peajesPagados: 0, peajesAbandonados: 0 }))).toBeNull();
  });

  it('subir, elegir y bajar se dicen distinto', () => {
    const v = voz({
      escalon: {
        alEmpezar: 2,
        alTerminar: 3,
        cambios: [
          { de: 2, a: 3, porEleccion: false },
          { de: 3, a: 4, porEleccion: true },
          { de: 4, a: 3, porEleccion: false },
        ],
      },
    });
    expect(lineasDeEscalon(v)).toEqual([
      'Subiste al escalón 3 · Explicar.',
      'Elegiste el escalón 4 · Defender.',
      'Umbral te bajó al escalón 3 para que respires.',
    ]);
  });

  it('sin cambios dice dónde siguió; sin escalón no dice nada', () => {
    expect(lineasDeEscalon(voz({ escalon: { alEmpezar: 2, alTerminar: 2, cambios: [] } }))).toEqual([
      'Seguiste en el escalón 2 · Contar.',
    ]);
    expect(lineasDeEscalon(voz({ escalon: { alEmpezar: null, alTerminar: null, cambios: [] } }))).toEqual([]);
  });

  it('los días suaves se cuentan sin llamarlos retroceso', () => {
    expect(lineaDeSuaves(voz())).toBe('1 llamada en «hoy más suave».');
    expect(lineaDeSuaves(voz({ llamadasSuaves: 0 }))).toBeNull();
  });

  it('errores con coma decimal, comparados solo si hay con qué', () => {
    expect(lineaDeErrores(voz())).toBe('1,3 errores por cada 100 palabras. La semana anterior, 2,4.');
    expect(comparacionDeErrores(voz())).toBe('menos');
    expect(lineaDeErrores(voz({ erroresPor100Anterior: null }))).toBe('1,3 errores por cada 100 palabras.');
    expect(comparacionDeErrores(voz({ erroresPor100Anterior: null }))).toBeNull();
    expect(lineaDeErrores(voz({ erroresPor100: null }))).toBeNull();
    expect(comparacionDeErrores(voz({ erroresPor100: 3 }))).toBe('mas');
    expect(conComa(2)).toBe('2');
  });

  it('una categoría dice cuántos y cada cuánto', () => {
    expect(lineaDeCategoria(voz().categorias[0]!)).toBe('9 errores · 0,6 por cada 100 palabras');
  });

  it('las preguntas del nivel, y si frenan la subida', () => {
    expect(lineaDePreguntasDelNivel(voz())).toBe(
      'Preguntas B2 de las últimas dos semanas: 6 de 12 bien. Para subir de escalón hacen falta 7 de cada 10.',
    );
    const sinFreno = voz({
      preguntasDelNivel: { nivel: 'B1', respondidas: 10, correctas: 8, aciertoPorcentaje: 80, frenanLaSubida: false },
    });
    expect(lineaDePreguntasDelNivel(sinFreno)).toBe('Preguntas B1 de las últimas dos semanas: 8 de 10 bien.');
    expect(
      lineaDePreguntasDelNivel(
        voz({ preguntasDelNivel: { nivel: 'B1', respondidas: 0, correctas: 0, aciertoPorcentaje: null, frenanLaSubida: false } }),
      ),
    ).toBeNull();
    expect(lineaDePreguntasDelNivel(voz({ preguntasDelNivel: null }))).toBeNull();
  });
});

describe('el contrato del informe', () => {
  const base = {
    semana: 'del 23 al 29 de noviembre',
    sesionesEstaSemana: 1,
    minutosEstaSemana: 8,
    temasDebiles: [],
    semana7dias: null,
    planAnterior: [],
    semanaVacia: false,
  };

  it('lee un informe viejo, con el ritmo del examen y sin voz', () => {
    const r = datosDelInforme.safeParse({
      ...base,
      porArea: [{ area: 'GRAM', aciertoPorcentaje: 40, delta: -5 }],
      segundosPorPregunta: 90,
      segundosDelExamenReal: 64,
    });
    expect(r.success).toBe(true);
    expect(r.data?.voz).toBeUndefined();
  });

  it('lee uno nuevo, con voz y un delta sin con qué comparar', () => {
    const r = datosDelInforme.safeParse({
      ...base,
      porArea: [{ area: 'CALCO', aciertoPorcentaje: 50, respondidas: 12, delta: null }],
      voz: voz(),
    });
    expect(r.success).toBe(true);
    expect(r.data?.voz?.minutosHablados).toBe(18);
  });

  it('una voz rota se cae sola, no tumba el informe', () => {
    const r = datosDelInforme.safeParse({ ...base, porArea: [], voz: { llamadas: 'muchas' } });
    expect(r.success).toBe(true);
    expect(r.data?.voz).toBeUndefined();
  });
});
