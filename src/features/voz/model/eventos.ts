import { z } from 'zod';

/**
 * What the provider says over the data channel, validated at the edge.
 *
 * OpenAI Realtime sends JSON events on the `oai-events` channel. The
 * engine acts on nine of them and must survive the rest: new event
 * types appear between model versions, and a field the engine never
 * reads must not break a call in progress.
 *
 * So every schema is loose — unknown keys pass through — and anything
 * with a `type` the engine does not know becomes `desconocido` instead
 * of an exception. A payload that is not even an object is `null`,
 * which the engine drops.
 *
 * Field names are the provider's, in snake_case. Renaming them here
 * would mean a second vocabulary to keep in step with the docs.
 */

const hablaEmpezo = z.looseObject({
  type: z.literal('input_audio_buffer.speech_started'),
  /** Milliseconds since the session's audio began — the server's clock. */
  audio_start_ms: z.number(),
  item_id: z.string().optional(),
});

const hablaParo = z.looseObject({
  type: z.literal('input_audio_buffer.speech_stopped'),
  audio_end_ms: z.number(),
  item_id: z.string().optional(),
});

const fragmentoDelUsuario = z.looseObject({
  type: z.literal('conversation.item.input_audio_transcription.delta'),
  delta: z.string().optional(),
  item_id: z.string().optional(),
});

const transcripcionDelUsuario = z.looseObject({
  type: z.literal('conversation.item.input_audio_transcription.completed'),
  transcript: z.string(),
  item_id: z.string().optional(),
});

const fragmentoDelInterlocutor = z.looseObject({
  type: z.literal('response.output_audio_transcript.delta'),
  delta: z.string(),
});

const transcripcionDelInterlocutor = z.looseObject({
  type: z.literal('response.output_audio_transcript.done'),
  transcript: z.string(),
});

const respuestaTerminada = z.looseObject({
  type: z.literal('response.done'),
  response: z.looseObject({
    /** `completed`, `cancelled`, `incomplete` or `failed`. Kept open. */
    status: z.string(),
    usage: z.unknown().optional(),
  }),
});

const errorDelServidor = z.looseObject({
  type: z.literal('error'),
  error: z.looseObject({
    message: z.string(),
    code: z.string().nullable().optional(),
  }),
});

const sesionCreada = z.looseObject({ type: z.literal('session.created') });
const sesionActualizada = z.looseObject({ type: z.literal('session.updated') });
const limitesActualizados = z.looseObject({ type: z.literal('rate_limits.updated') });

export const eventoConocido = z.discriminatedUnion('type', [
  hablaEmpezo,
  hablaParo,
  fragmentoDelUsuario,
  transcripcionDelUsuario,
  fragmentoDelInterlocutor,
  transcripcionDelInterlocutor,
  respuestaTerminada,
  errorDelServidor,
  sesionCreada,
  sesionActualizada,
  limitesActualizados,
]);

export type EventoConocido = z.infer<typeof eventoConocido>;

/** An event the engine has no schema for. Its type is kept for the log. */
export interface EventoDesconocido {
  readonly type: 'desconocido';
  readonly tipoOriginal: string;
}

export type EventoDelServidor = EventoConocido | EventoDesconocido;

/* The minimum any event has. Used to tell «unknown type» apart from
   «not an event at all». */
const cualquierEvento = z.looseObject({ type: z.string() });

/**
 * The typed event, `desconocido` for a type without a schema — or for
 * a known type whose payload does not match, which is the same thing
 * from the engine's side: nothing it can act on — and `null` for a
 * payload that is not an event.
 */
export function interpretar(json: unknown): EventoDelServidor | null {
  const conocido = eventoConocido.safeParse(json);
  if (conocido.success) return conocido.data;

  const generico = cualquierEvento.safeParse(json);
  if (generico.success) return { type: 'desconocido', tipoOriginal: generico.data.type };

  return null;
}
