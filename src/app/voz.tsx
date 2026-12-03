import { Redirect, useRouter } from 'expo-router';
import { useSesion } from '@/features/sesion/hooks/useSesion';
import { PantallaVoz } from '@/features/voz/components/PantallaVoz';
import { useSesionDeVoz } from '@/features/voz/hooks/useSesionDeVoz';

/**
 * The voice call, as a route.
 *
 * Reached from «Yo» in a development bundle while the toll is being
 * built. Needs a session like every other screen: the backend opens
 * the call against the learner's quota.
 */
export default function RutaVoz() {
  const { cargando, autenticado } = useSesion();

  /* The call starts inside `Llamada`, which only mounts once the
     session is known. Starting it here would open a billed session
     before we know whether this person is signed in. */
  if (cargando) return null;
  if (!autenticado) return <Redirect href="/entrar" />;

  return <Llamada />;
}

function Llamada() {
  const router = useRouter();
  const voz = useSesionDeVoz();

  return (
    <PantallaVoz
      fase={voz.fase}
      motor={voz.motor}
      tema={voz.sesion?.tema ?? null}
      segundos={voz.segundos}
      objetivo={voz.sesion?.segundosObjetivo ?? null}
      hablando={voz.hablando}
      veredicto={voz.veredicto}
      fallo={voz.fallo}
      ultimaDelUsuario={voz.ultimaDelUsuario}
      alColgar={() => void voz.colgar()}
      alSalir={{ texto: 'Volver', alTocar: () => router.back() }}
      alReintentar={null}
    />
  );
}
