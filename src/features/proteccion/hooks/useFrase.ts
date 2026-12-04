import { useCallback, useRef, useState } from 'react';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { SEGUNDOS_MAXIMOS_DE_GRABACION } from '../model/espera';

/* `HIGH_QUALITY` and not `LOW_QUALITY`: on Android the low preset
   records 3gp/AMR, which the transcription API does not accept. Mono
   at 64 kbps keeps a ten-second clip near 80 KB. */
const OPCIONES = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64_000 };

export interface Grabacion {
  readonly uri: string;
  readonly duracionMs: number;
}

interface EnCurso {
  readonly inicio: number;
  readonly temporizador: ReturnType<typeof setTimeout>;
  readonly resolver: (g: Grabacion | null) => void;
}

/**
 * Records the sentence.
 *
 * `grabar()` starts and resolves when the recording ends, whether the
 * learner pressed «Terminar» (`terminar()`) or ten seconds passed. One
 * promise for both ways out, so the clip is sent exactly once and a
 * learner who walks away does not upload a minute of street noise.
 * The ten seconds are this hook's own timer; the recorder's
 * `forDuration`, a second later, is only the backstop.
 */
export function useFrase() {
  const grabadora = useAudioRecorder(OPCIONES);
  const estado = useAudioRecorderState(grabadora, 250);
  const [fallo, setFallo] = useState<string | null>(null);
  const enCurso = useRef<EnCurso | null>(null);

  const terminar = useCallback(async () => {
    const actual = enCurso.current;
    if (!actual) return;
    enCurso.current = null;
    clearTimeout(actual.temporizador);
    try {
      await grabadora.stop();
    } catch {
      /* Already stopped by the backstop: the file is there all the same. */
    }
    await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    const uri = grabadora.uri;
    if (!uri) {
      setFallo('La grabación no quedó guardada. Intenta de nuevo.');
      actual.resolver(null);
      return;
    }
    actual.resolver({
      uri,
      duracionMs: Math.min(Date.now() - actual.inicio, SEGUNDOS_MAXIMOS_DE_GRABACION * 1000),
    });
  }, [grabadora]);

  const grabar = useCallback(async (): Promise<Grabacion | null> => {
    setFallo(null);
    const permiso = await requestRecordingPermissionsAsync();
    if (!permiso.granted) {
      setFallo('Sin permiso de micrófono no podemos escuchar la frase. Actívalo en Ajustes.');
      return null;
    }
    try {
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await grabadora.prepareToRecordAsync();
      grabadora.record({ forDuration: SEGUNDOS_MAXIMOS_DE_GRABACION + 1 });
    } catch (error) {
      setFallo(`No pudimos grabar: ${String(error)}`);
      return null;
    }
    return new Promise<Grabacion | null>((resolver) => {
      enCurso.current = {
        inicio: Date.now(),
        resolver,
        temporizador: setTimeout(() => void terminar(), SEGUNDOS_MAXIMOS_DE_GRABACION * 1000),
      };
    });
  }, [grabadora, terminar]);

  return {
    grabando: estado.isRecording,
    segundos: Math.floor((estado.durationMillis ?? 0) / 1000),
    fallo,
    grabar,
    terminar,
  };
}
