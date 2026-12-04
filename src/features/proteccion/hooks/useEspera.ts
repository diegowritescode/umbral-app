import { useCallback, useEffect, useState } from 'react';
import { almacenPeaje } from '@/core/almacenamiento/peaje';
import {
  confirmarFrase,
  type MotivoDeDesactivacion,
  type ResultadoDeLaFrase,
} from '../api/desactivacion';
import { faseDe, leerSolicitudGuardada, type Solicitud } from '../model/espera';

/**
 * A pending request to lower protection, its clock, and the sentence
 * that confirms it (backend ADR 0060).
 *
 * One request at a time. A new one replaces the old and starts the
 * wait again, so unticking one more app does not ride on a wait that
 * was nearly over.
 *
 * Generic in what is lowered: the caller owns the action, how to read
 * it back from storage, how to name it for the server, and how to run
 * it once the sentence is heard.
 */
export function useEspera<A>({
  ejecutar,
  leerAccion,
  motivoDe,
}: {
  ejecutar: (accion: A) => Promise<void>;
  leerAccion: (valor: unknown) => A | null;
  motivoDe: (accion: A) => MotivoDeDesactivacion;
}) {
  const [solicitud, setSolicitud] = useState<Solicitud<A> | null>(null);
  const [ahora, setAhora] = useState(() => Date.now());
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    void almacenPeaje.leerSolicitud<unknown>().then(async (g) => {
      const leida = leerSolicitudGuardada(g, leerAccion);
      /* One that expired while the app was closed is dropped here and
         said once, rather than shown as a wait that cannot finish. */
      if (leida && faseDe(leida, Date.now()).fase === 'vencida') {
        await almacenPeaje.borrarSolicitud();
        if (vivo) setAviso('La espera venció. Si todavía lo quieres, pídelo otra vez.');
        return;
      }
      if (vivo) setSolicitud(leida);
    });
    return () => {
      vivo = false;
    };
    // Read once per mount; `leerAccion` is a module function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* A one-second clock, only while there is something to count. */
  useEffect(() => {
    if (!solicitud) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [solicitud]);

  /* One that expires with the screen open is hidden at once, derived
     rather than cleared in an effect; the store forgets it on the next
     request or the next launch. */
  const faseCruda = solicitud ? faseDe(solicitud, ahora) : null;
  const vencida = faseCruda?.fase === 'vencida';
  const vigente = vencida ? null : solicitud;
  const fase = vencida ? null : faseCruda;

  const pedir = useCallback(async (accion: A) => {
    const nueva = { accion, pedidaEn: Date.now() };
    setAviso(null);
    setAhora(nueva.pedidaEn);
    setSolicitud(nueva);
    await almacenPeaje.guardarSolicitud(nueva);
  }, []);

  const cancelar = useCallback(async () => {
    setSolicitud(null);
    await almacenPeaje.borrarSolicitud();
  }, []);

  /**
   * Sends the recording. Lowers protection only when the server heard
   * the sentence, and only then forgets the request.
   */
  const confirmar = useCallback(
    async (uri: string, duracionMs: number): Promise<ResultadoDeLaFrase | { fallo: string }> => {
      if (!solicitud) return { fallo: 'No hay nada pendiente.' };
      if (faseDe(solicitud, Date.now()).fase !== 'lista') return { fallo: 'Todavía no termina la espera.' };
      const r = await confirmarFrase(uri, motivoDe(solicitud.accion), duracionMs);
      if (!r.ok) return { fallo: r.fallo.mensaje };
      if (r.datos.coincide) {
        await ejecutar(solicitud.accion);
        await cancelar();
      }
      return r.datos;
    },
    [solicitud, ejecutar, cancelar, motivoDe],
  );

  return {
    solicitud: vigente,
    fase,
    aviso: vencida ? 'La espera venció. Si todavía lo quieres, pídelo otra vez.' : aviso,
    pedir,
    cancelar,
    confirmar,
  };
}

export type Espera<A> = ReturnType<typeof useEspera<A>>;
