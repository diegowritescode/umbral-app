import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Lifting the block has to be reversible from the same screen.
 *
 * Reported from a real phone, and it was a dead end with no way out:
 *
 *   «le doy al botón de quitar bloqueo de todas, sale 2 apps
 *   escogidas sin bloquear, entonces automáticamente se desbloquean
 *   las dos, peeeero ya no hay manera de volver a bloquearlas»
 *
 * Why it happened: the rule is «lo escogido está bloqueado», and the
 * only thing that applies it is `onSelectionChange` in the picker.
 * `quitarTodo` leaves apps selected and unblocked, which that rule
 * cannot describe — and reopening the picker without touching
 * anything fires no change, so nothing re-applies. The learner is
 * left permanently at «escogidas, sin bloquear», with the blocking
 * feature off and no button that turns it back on.
 *
 * This is a guard over the source rather than a render test: what
 * broke was the absence of a control, and that is visible in the
 * file. It reads `PantallaBloqueo` because that is the screen that
 * has to offer the way back.
 */

const PANTALLA = join(
  __dirname,
  'components',
  'PantallaBloqueo.tsx',
);

const fuente = readFileSync(PANTALLA, 'utf8');

describe('se puede volver a bloquear', () => {
  it('la pantalla ofrece volver a bloquear', () => {
    /* The literal a learner reads. Not a function name — the bug was
       that nothing on screen said this. */
    expect(fuente).toContain('Volver a bloquear');
  });

  it('ese botón llama a aplicar, que es lo que bloquea', () => {
    /* `quitarTodo` calls `unblockAll`; only `aplicar` calls
       `blockSelection`. A button labelled «Volver a bloquear» that
       wired anything else would be a label that lies. */
    expect(fuente).toMatch(/Volver a bloquear[\s\S]{0,200}|aplicar\(\)[\s\S]{0,200}Volver a bloquear/);
    expect(fuente).toContain('bloqueo.aplicar()');
  });

  it('los dos botones se excluyen según el estado real del sistema', () => {
    /* «Quitar» while blocked, «Volver a bloquear» while not. Both at
       once would leave neither as the answer, and the state that
       decides has to be `bloqueado` — what the system reports — not a
       flag this screen keeps about which button was pressed.

       Since the free hours (ADR 0059) the choice goes through
       `estadoDeLasApps`, which is executed in `franja.test.ts`: still
       the system's answer, plus whether the engine runs the schedule,
       so «horario libre» offers «Quitar» and never a «Volver a
       bloquear» that would only put the same schedule back. */
    expect(fuente).toContain('bloqueado: bloqueo.bloqueado');
    expect(fuente).toContain('horarioActivo: bloqueo.horarioActivo');
    expect(fuente).toContain("estado !== 'sin-bloquear' ? (");
    expect(fuente).toContain('Quitar el bloqueo de todas');
  });

  it('no se inventa una bandera para recordar el botón', () => {
    /* Diego proposed one. It is not needed and would drift: selected
       apps with no block IS that situation, however it was reached —
       including a system that dropped the block by itself, which no
       flag would have recorded. */
    expect(fuente).not.toMatch(/quitoTodo|yaQuito|desbloqueoManual/);
  });
});
