import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Fallo } from '@/core/http/cliente';
import { leerCuaderno, marcarRepasado } from '../api/peticiones';

const CLAVE = ['cuaderno'] as const;

/** The spoken half of the notebook: what is due, and marking one as reviewed. */
export function useCuaderno() {
  const cliente = useQueryClient();

  const consulta = useQuery({
    queryKey: CLAVE,
    queryFn: async () => {
      const r = await leerCuaderno();
      if (!r.ok) throw r.fallo;
      return r.datos;
    },
    staleTime: 60_000,
  });

  const repasar = useMutation({
    mutationFn: async (id: string) => {
      const r = await marcarRepasado(id);
      if (!r.ok) throw r.fallo;
      return r.datos;
    },
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: CLAVE });
    },
  });

  const recargar = useCallback(() => {
    void cliente.invalidateQueries({ queryKey: CLAVE });
  }, [cliente]);

  return {
    datos: consulta.data ?? null,
    cargando: consulta.isPending,
    fallo: (consulta.error as Fallo | null) ?? null,
    repasar: (id: string) => repasar.mutate(id),
    repasando: repasar.isPending ? (repasar.variables ?? null) : null,
    recargar,
  };
}
