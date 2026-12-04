import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Fallo } from '@/core/http/cliente';
import { cambiarSuave, guardarPerfil, leerFicha, type CambiosDePerfil, type FichaVista } from '../api/ficha';

export const CLAVE_FICHA = ['ficha'] as const;

/**
 * The learner file: read it, save the profile, toggle «hoy más suave».
 *
 * Both writes answer with the whole file, which goes straight into the
 * cache: the screen shows what the server decided, not what the phone
 * hoped it would.
 */
export function useFicha() {
  const cliente = useQueryClient();

  const consulta = useQuery({
    queryKey: CLAVE_FICHA,
    queryFn: async () => {
      const r = await leerFicha();
      if (!r.ok) throw r.fallo;
      return r.datos;
    },
    staleTime: 60_000,
  });

  const alGuardar = (datos: FichaVista) => cliente.setQueryData(CLAVE_FICHA, datos);

  const guardar = useMutation({
    mutationFn: async (cambios: CambiosDePerfil) => {
      const r = await guardarPerfil(cambios);
      if (!r.ok) throw r.fallo;
      return r.datos;
    },
    onSuccess: alGuardar,
  });

  const suave = useMutation({
    mutationFn: async (activo: boolean) => {
      const r = await cambiarSuave(activo);
      if (!r.ok) throw r.fallo;
      return r.datos;
    },
    onSuccess: alGuardar,
  });

  return {
    ficha: consulta.data ?? null,
    cargando: consulta.isPending,
    fallo: (consulta.error as Fallo | null) ?? null,
    recargar: consulta.refetch,
    guardar: (cambios: CambiosDePerfil) => guardar.mutate(cambios),
    guardando: guardar.isPending,
    falloAlGuardar: (guardar.error as Fallo | null) ?? null,
    cambiarSuave: (activo: boolean) => suave.mutate(activo),
    cambiandoSuave: suave.isPending,
    falloSuave: (suave.error as Fallo | null) ?? null,
  };
}
