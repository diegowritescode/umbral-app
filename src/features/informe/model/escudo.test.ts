import { describe, expect, it } from 'vitest';
import { escudoDelInforme, type EscudoDelInforme } from '../api/esquemas';
import { hayAlgoDelEscudo, lineaDeDesactivaciones, lineaDeHuecos, lineasDelEscudo } from './escudo';

const vacio: EscudoDelInforme = escudoDelInforme.parse({});

describe('tu escudo en el informe', () => {
  it('una semana sin nada no muestra la sección', () => {
    expect(hayAlgoDelEscudo(vacio)).toBe(false);
    expect(lineasDelEscudo(vacio)).toEqual([]);
  });

  it('cuenta sin regañar', () => {
    const e = { ...vacio, emergencias: 2, desactivaciones: 1, desactivacionesPorMotivo: { quitarTodo: 0, horario: 1, apps: 0 } };
    expect(lineasDelEscudo(e)).toEqual(['Usaste 2 emergencias.', 'Bajaste la protección 1 vez: cambiaste el horario libre.']);
  });

  it('varias desactivaciones de varios tipos', () => {
    const e = { ...vacio, desactivaciones: 4, desactivacionesPorMotivo: { quitarTodo: 2, horario: 1, apps: 1 } };
    expect(lineaDeDesactivaciones(e)).toBe(
      'Bajaste la protección 4 veces: quitaste el bloqueo de todas (2), cambiaste el horario libre y soltaste apps.',
    );
  });

  it('los huecos del teléfono traen qué revisar; los suyos no', () => {
    const delTelefono = { ...vacio, huecos: 2, minutosSinEscudo: 25, tiempoSinEscudo: '25 min' };
    expect(lineaDeHuecos(delTelefono)).toBe('El escudo faltó 25 min (2 veces). Revisa que Umbral pueda seguir en segundo plano.');
    const suyos = { ...delTelefono, huecosPorElUsuario: 2 };
    expect(lineaDeHuecos(suyos)).toBe('El escudo faltó 25 min (2 veces). Fue al apagar el bloqueo o quitar un permiso.');
  });

  it('las copias de apps van aparte', () => {
    const e = { ...vacio, minutosSoloOtrosPerfiles: 60, tiempoSoloOtrosPerfiles: '1 h' };
    expect(hayAlgoDelEscudo(e)).toBe(true);
    expect(lineasDelEscudo(e)).toEqual(['Las copias de apps quedaron sin escudo 1 h. Revisa «Reaccionar al instante».']);
  });
});
