import { describe, expect, it } from 'vitest';
import { interpretar } from './eventos';

/**
 * The data channel's vocabulary, as the engine reads it.
 *
 * What is pinned: the nine events keep their fields, extra fields
 * survive, and nothing the provider could send turns into a thrown
 * error mid-call.
 */

describe('los eventos que el motor entiende', () => {
  it('speech_started trae el inicio en milisegundos del servidor', () => {
    const e = interpretar({
      type: 'input_audio_buffer.speech_started',
      event_id: 'ev_1',
      audio_start_ms: 1250,
      item_id: 'item_1',
    });

    expect(e?.type).toBe('input_audio_buffer.speech_started');
    if (e?.type === 'input_audio_buffer.speech_started') {
      expect(e.audio_start_ms).toBe(1250);
      /* Loose on purpose: a field the engine does not read is kept,
         not stripped, so a log of the raw event stays faithful. */
      expect(e.event_id).toBe('ev_1');
    }
  });

  it('speech_stopped trae el final', () => {
    const e = interpretar({ type: 'input_audio_buffer.speech_stopped', audio_end_ms: 4000 });
    expect(e).toMatchObject({ type: 'input_audio_buffer.speech_stopped', audio_end_ms: 4000 });
  });

  it('la transcripción del usuario y la del interlocutor llegan con su texto', () => {
    const usuario = interpretar({
      type: 'conversation.item.input_audio_transcription.completed',
      transcript: 'I went to the beach.',
      item_id: 'item_2',
    });
    const interlocutor = interpretar({
      type: 'response.output_audio_transcript.done',
      transcript: 'Nice! What did you do there?',
    });

    expect(usuario).toMatchObject({ transcript: 'I went to the beach.' });
    expect(interlocutor).toMatchObject({ transcript: 'Nice! What did you do there?' });
  });

  it('el fragmento de la respuesta trae el delta', () => {
    expect(interpretar({ type: 'response.output_audio_transcript.delta', delta: 'Ni' })).toMatchObject({
      delta: 'Ni',
    });
  });

  it('response.done trae el estado anidado', () => {
    const e = interpretar({
      type: 'response.done',
      response: { id: 'resp_1', status: 'completed', usage: { total_tokens: 42 } },
    });

    expect(e?.type).toBe('response.done');
    if (e?.type === 'response.done') expect(e.response.status).toBe('completed');
  });

  it('error trae el mensaje', () => {
    const e = interpretar({
      type: 'error',
      error: { type: 'invalid_request_error', code: null, message: 'Something broke.' },
    });

    expect(e).toMatchObject({ type: 'error', error: { message: 'Something broke.' } });
  });

  it('los eventos de sesión y de límites pasan aunque no traigan nada más', () => {
    for (const type of ['session.created', 'session.updated', 'rate_limits.updated']) {
      expect(interpretar({ type })?.type).toBe(type);
    }
  });
});

describe('lo que el motor no entiende no lo tumba', () => {
  it('un tipo nuevo es «desconocido» y conserva su nombre', () => {
    const e = interpretar({ type: 'output_audio_buffer.started', response_id: 'r' });
    expect(e).toEqual({ type: 'desconocido', tipoOriginal: 'output_audio_buffer.started' });
  });

  it('un tipo conocido con el cuerpo roto también es «desconocido»', () => {
    /* From the engine's side it is the same: nothing to act on. */
    const e = interpretar({ type: 'input_audio_buffer.speech_started', audio_start_ms: 'pronto' });
    expect(e).toEqual({ type: 'desconocido', tipoOriginal: 'input_audio_buffer.speech_started' });
  });

  it('lo que no es un evento es null', () => {
    expect(interpretar(null)).toBeNull();
    expect(interpretar('hola')).toBeNull();
    expect(interpretar({ sin: 'tipo' })).toBeNull();
    expect(interpretar({ type: 42 })).toBeNull();
  });
});
