import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * How a question gets answered, pinned per screen.
 *
 * Three mechanics live in this app and only two of them were ever
 * decided. Reported from real use: «noto varios sistemas para
 * responder preguntas… no sé si deberíamos mantener un patrón fijo».
 *
 * **Study screens resolve on the tap.** The toll, repaso, the daily
 * error — and now entrenar. One attempt, the verdict at once.
 * `TarjetaErrorDelDia` says why: «Letting them keep trying until the
 * border turns green teaches the border, not the question.»
 *
 * **Scored screens never resolve.** A duel cannot say whether the
 * first player was right while the second is still answering, and a
 * mock exam showing `correcta` would leak the answer key into a
 * sitting. Both are documented at their own call sites.
 *
 * Entrenar was the exception, with a «Responder» step that nothing
 * justified — while the screen that launches it promised «Sabes al
 * instante si acertaste». `docs/SISTEMA.md` presented the confirm
 * step as the skeleton all four answering screens shared; three of
 * the four never followed it.
 *
 * This file is a source-reading guard, which is the weaker kind: it
 * sees a shape, not a behaviour. It exists because the drift it
 * catches IS a shape — a handler wired to `setElegida` instead of to
 * the answer — and because nothing at all watched this before.
 */

const RAIZ = join(__dirname, '..', '..');
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), 'utf8');

/** Study: the tap is the answer. */
const RESUELVEN_AL_TOCAR = [
  'features/examen/components/PantallaExamen.tsx',
  'features/offline/components/PantallaPeaje.tsx',
  'features/repaso/components/PantallaRepaso.tsx',
  'features/panel/components/TarjetaErrorDelDia.tsx',
] as const;

/** Scored: no verdict on this screen, by design. */
const NUNCA_REVELAN = [
  'features/duelos/components/PantallaRondaDeDuelo.tsx',
  'features/simulacro/components/PantallaSimulacro.tsx',
] as const;

describe('las pantallas de estudio resuelven al tocar', () => {
  for (const ruta of RESUELVEN_AL_TOCAR) {
    it(`${ruta.split('/').pop()} no pide un segundo toque`, () => {
      const fuente = leer(ruta);

      /* The handler must not merely record the choice. A tap wired
         straight to `setElegida` is the confirm pattern: it selects
         and waits for a button. */
      expect(fuente).not.toMatch(/alTocar=\{[^}]*\(\)\s*=>\s*setElegida\(/);

      /* And no button offers to submit it afterwards. */
      expect(fuente).not.toContain(">Responder<");
      expect(fuente).not.toMatch(/'Responder'/);
      expect(fuente).not.toMatch(/'Comprobar'/);
    });
  }

  it('entrenar cumple lo que promete la pantalla que lo abre', () => {
    /* The mismatch that started this. The copy said one thing and
       the screen did the other, and the copy was right. */
    const entrenar = leer('app/(pestanas)/entrenar.tsx');
    expect(entrenar).toContain('Sabes al instante si acertaste');

    const pantalla = leer('features/examen/components/PantallaExamen.tsx');
    expect(pantalla).toMatch(/alTocar=\{respondida \? undefined : \(\) => confirmar\(letra\)\}/);
  });

  it('un solo intento: no se puede cambiar la respuesta', () => {
    /* Every study screen guards on the choice already existing, not
       on a separate «submitted» flag. Retouching until the border
       turns green teaches the border. */
    for (const ruta of RESUELVEN_AL_TOCAR) {
      const fuente = leer(ruta);
      expect(
        /if \(elegida !== null/.test(fuente) || /if \(respondida\) return/.test(fuente),
        `${ruta} no guarda contra un segundo intento`,
      ).toBe(true);
    }
  });
});

describe('las pantallas calificadas no dan veredicto', () => {
  for (const ruta of NUNCA_REVELAN) {
    it(`${ruta.split('/').pop()} no pinta la correcta`, () => {
      const fuente = leer(ruta);
      /* `correcta` and `fallada` are the resolved states of `Opcion`.
         On a duel they would hand the answer to the player who went
         first; on a sitting they are the answer key. */
      expect(fuente).not.toMatch(/'correcta'/);
      expect(fuente).not.toMatch(/'fallada'/);
    });
  }
});
