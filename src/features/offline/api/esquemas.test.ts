import { describe, expect, it } from 'vitest';
import { lote } from './esquemas';

/* Exactly the keys LoteOfflineService.aPregunta sends (umbral-backend):
   no `figura`, because the English bank has no figures. */
const COMO_LO_MANDA_EL_SERVIDOR = {
  id: 'cmx1',
  area: 'GRAM',
  dificultad: 'B1',
  contexto: null,
  pregunta: 'Choose the right option: I ___ here since 2023.',
  opciones: { A: 'work', B: 'have worked', C: 'am working', D: 'worked' },
  respuesta_correcta: 'B',
  explicaciones: { A: 'a', B: 'b', C: 'c', D: 'd' },
};

describe('el lote del peaje', () => {
  it('acepta las preguntas tal como las manda el servidor, sin figura', () => {
    /* Reported from a real phone, 4 Dec 2026: «no pudimos traer más»
       with thirty good questions in the response, because the schema
       required `figura` and the server never sends it. */
    const r = lote.safeParse([COMO_LO_MANDA_EL_SERVIDOR, { ...COMO_LO_MANDA_EL_SERVIDOR, id: 'cmx2' }]);
    expect(r.success).toBe(true);
  });

  it('una figura que sí llega se conserva, y null también vale', () => {
    expect(lote.parse([{ ...COMO_LO_MANDA_EL_SERVIDOR, figura: null }])[0]?.figura).toBeNull();
    expect(lote.parse([{ ...COMO_LO_MANDA_EL_SERVIDOR, figura: { tipo: 'x' } }])[0]?.figura).toEqual({ tipo: 'x' });
  });
});
