import { useQuery } from '@tanstack/react-query';
import type { Fallo } from '@/core/http/cliente';
import { leerHoy } from '../api/voz';

/**
 * Today's speaking, as the server counted it.
 *
 * The home screen's one number set. Fresh for a minute: closing a
 * call and coming back must show the toll as paid, and opening the
 * app twice in a row must not fetch twice.
 */
export function useHoy() {
  const consulta = useQuery({
    queryKey: ['voz', 'hoy'],
    queryFn: async () => {
      const r = await leerHoy();
      if (!r.ok) throw r.fallo;
      return r.datos;
    },
    staleTime: 60_000,
  });

  return {
    hoy: consulta.data ?? null,
    cargando: consulta.isPending,
    fallo: (consulta.error as Fallo | null) ?? null,
    recargar: consulta.refetch,
  };
}
