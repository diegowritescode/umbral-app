import { useCallback, useEffect, useState } from 'react';
import { almacenPeaje } from '@/core/almacenamiento/peaje';
import {
  puedeUsarEmergencia,
  quedanHoy,
  usarEmergencia,
  type UsoDeEmergencia,
} from '../model/emergencia';

/**
 * The daily emergency count, on its own.
 *
 * Split from the question block so the voice toll can offer the same
 * exit without drawing questions from the pool. Both tolls share one
 * count: an emergency is an emergency whichever door was open.
 */
export function useEmergencias() {
  const [emergencias, setEmergencias] = useState<UsoDeEmergencia | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    void (async () => {
      const uso = await almacenPeaje.leerEmergencias<UsoDeEmergencia>();
      if (!vivo) return;
      setEmergencias(uso);
      setCargando(false);
    })();
    return () => {
      vivo = false;
    };
  }, []);

  const gastar = useCallback((): boolean => {
    if (!puedeUsarEmergencia(emergencias)) return false;
    const siguiente = usarEmergencia(emergencias);
    setEmergencias(siguiente);
    void almacenPeaje.guardarEmergencias(siguiente);
    return true;
  }, [emergencias]);

  return {
    cargando,
    restantes: quedanHoy(emergencias),
    puedeUsar: puedeUsarEmergencia(emergencias),
    gastar,
  };
}
