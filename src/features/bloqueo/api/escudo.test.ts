import { describe, expect, it, vi } from 'vitest';

const llamadas: Array<[string, unknown]> = [];
vi.mock('./nativo', () => ({
  nativo: {
    configurarEscudo: async (c: unknown) => void llamadas.push(['texto', c]),
    accionesDelEscudo: async (c: unknown) => void llamadas.push(['acciones', c]),
  },
}));

describe('refrescarEscudo', () => {
  it('manda al lado nativo los textos y botones de esta versión', async () => {
    /* Reported from a real phone: an APK installed over the old one
       kept «Resolverlas», because the texts were only sent when a block
       was applied. */
    const { refrescarEscudo } = await import('./escudo');
    await refrescarEscudo();
    const [texto, acciones] = llamadas;
    expect(texto?.[0]).toBe('texto');
    expect((texto?.[1] as { primaryButton: { text: string } }).primaryButton.text).toBe('Hablar en inglés');
    expect(acciones).toEqual(['acciones', { primaryAction: { type: 'openApp' }, secondaryAction: expect.anything() }]);
  });
});
