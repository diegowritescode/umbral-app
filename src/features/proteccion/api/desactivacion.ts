import { z } from 'zod';
import { pedir } from '@/core/http/cliente';

/**
 * The spoken sentence that lowers protection (backend ADR 0060).
 *
 * The recording goes up as a file and the server answers whether it
 * said the sentence. When it did, the server has already stored the
 * event; the phone then lowers what was asked. The audio is not kept
 * on either side.
 */
const resultado = z.object({
  coincide: z.boolean(),
  transcripcion: z.string(),
  frase: z.string(),
});

export type ResultadoDeLaFrase = z.infer<typeof resultado>;

/** What is being lowered, as the server names it. Nothing about which apps. */
export type MotivoDeDesactivacion = 'quitar_todo' | 'franja' | 'apps';

export function confirmarFrase(
  uri: string,
  motivo: MotivoDeDesactivacion,
  duracionMs: number,
) {
  const formulario = new FormData();
  formulario.append('motivo', motivo);
  formulario.append('duracionMs', String(Math.round(duracionMs)));
  /* React Native's FormData takes a file as {uri, name, type}. The
     name's extension is how the transcription API tells the format. */
  formulario.append('audio', { uri, name: 'frase.m4a', type: 'audio/mp4' } as unknown as Blob);
  return pedir({
    ruta: '/api/bloqueo/desactivacion',
    metodo: 'POST',
    formulario,
    esquema: resultado,
  });
}
