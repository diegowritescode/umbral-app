import { describe, expect, it } from 'vitest';
import { colgarAlIrseAlFondo } from './fondo';

describe('irse al fondo durante la llamada', () => {
  it('cuelga la llamada en curso', () => {
    expect(colgarAlIrseAlFondo('en-llamada', 'background')).toBe(true);
  });

  it('no cuelga antes de la llamada: el diálogo del micrófono también pausa la app', () => {
    expect(colgarAlIrseAlFondo('preparando', 'background')).toBe(false);
  });

  it('no hace nada cuando ya terminó o está cerrando', () => {
    expect(colgarAlIrseAlFondo('cerrando', 'background')).toBe(false);
    expect(colgarAlIrseAlFondo('terminada', 'background')).toBe(false);
    expect(colgarAlIrseAlFondo('fallo', 'background')).toBe(false);
  });

  it('volver al frente nunca cuelga', () => {
    expect(colgarAlIrseAlFondo('en-llamada', 'active')).toBe(false);
  });
});
