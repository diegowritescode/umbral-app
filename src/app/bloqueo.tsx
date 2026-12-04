import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import { Texto } from '@/shared/ui';
import { useSesion } from '@/features/sesion/hooks/useSesion';
import { PantallaBloqueo } from '@/features/bloqueo/components/PantallaBloqueo';
import { SelectorDeApps } from '@/features/bloqueo/components/SelectorDeApps';
import { useBloqueo } from '@/features/bloqueo/hooks/useBloqueo';
import { BORRADOR, textoDelSelector } from '@/features/bloqueo/model/borrador';
import {
  leerAccionGuardada,
  motivoDe,
  textoDeAccion,
  type AccionQueBaja,
} from '@/features/bloqueo/model/acciones';
import { useEspera } from '@/features/proteccion/hooks/useEspera';
import { TarjetaDeEspera } from '@/features/proteccion/components/TarjetaDeEspera';

/**
 * Setting up which apps the toll guards.
 *
 * Two screens: the setup, and the picker on its own full height. The
 * picker was a 384-pixel box inside a scrolling page, showing four
 * apps on a phone that has sixty — and the learner is choosing what
 * to lock themselves out of.
 *
 * The hooks live here, once, and the setup screen receives them: the
 * picker's changes and the pending wait have to be what the setup
 * screen shows when it comes back. The wait is a different feature
 * (`proteccion`, which talks to the server; `bloqueo` does not), so
 * this route is where the two meet.
 */
export default function RutaBloqueo() {
  const router = useRouter();
  const { cargando, autenticado } = useSesion();
  const [eligiendo, setEligiendo] = useState(false);
  const [quitadas, setQuitadas] = useState(0);
  const bloqueo = useBloqueo();
  const espera = useEspera<AccionQueBaja>({
    ejecutar: bloqueo.bajarProteccion,
    leerAccion: leerAccionGuardada,
    motivoDe,
  });
  const pendiente = espera.solicitud?.accion ?? null;

  /* `fondo` on both screens: the permission steps and the app rows
     are `capa` cards, and a card separates from the page by being
     whiter than it — on white there was nothing to separate from. */
  if (cargando) return <SafeAreaView className="flex-1 bg-fondo" />;
  if (!autenticado) return <Redirect href="/entrar" />;

  /* The picker edits a draft (backend ADR 0060). A draft whose
     removals are still waiting is kept; any other starts over from
     what is blocked now. */
  const abrirSelector = async () => {
    await bloqueo.prepararBorrador(pendiente?.tipo === 'apps');
    setQuitadas(0);
    setEligiendo(true);
  };

  /* Ticking blocks at once; unticking starts the wait. A change that
     leaves nothing unticked drops a pending «apps» request: the
     learner put back what they had removed. */
  const alCambiar = async () => {
    const r = await bloqueo.alCambiarBorrador();
    if (!r) return;
    setQuitadas(r.quitadas);
    if (r.quitadas > 0) await espera.pedir({ tipo: 'apps' });
    else if (pendiente?.tipo === 'apps') await espera.cancelar();
  };

  if (eligiendo) {
    return (
      <SafeAreaView className="flex-1 bg-fondo" edges={['top', 'bottom']}>
        <View className="min-h-toque flex-row items-center justify-between px-5 py-2">
          <Pressable
            onPress={() => setEligiendo(false)}
            accessibilityRole="button"
            className="min-h-toque justify-center pr-3"
          >
            <Texto
              estilo="cuerpo"
              style={{ fontFamily: 'Inter_600SemiBold' }}
              className="text-acento-texto"
            >
              Listo
            </Texto>
          </Pressable>
          <Texto estilo="apoyo" accessibilityLiveRegion="polite">
            {textoDelSelector(quitadas)}
          </Texto>
        </View>

        {/* No Block button: what is ticked is blocked at once. What is
            unticked waits for the ten minutes and the sentence. */}
        <SelectorDeApps seleccion={BORRADOR} alCambiar={() => void alCambiar()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-fondo" edges={['top', 'bottom']}>
      <PantallaBloqueo
        bloqueo={bloqueo}
        espera={{ pendiente, solicitar: espera.pedir, cancelar: espera.cancelar }}
        tarjetaDeEspera={
          <TarjetaDeEspera
            espera={espera}
            titulo={pendiente ? textoDeAccion(pendiente) : ''}
          />
        }
        alElegirApps={() => void abrirSelector()}
        alVolver={() => router.back()}
      />
    </SafeAreaView>
  );
}
