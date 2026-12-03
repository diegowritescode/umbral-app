import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Boton, Texto } from '@/shared/ui';
import { Aviso } from '@/shared/ui/Aviso';
import { useAccionesSesion, useSesion } from '@/features/sesion/hooks/useSesion';

/**
 * Where the verification email's link lands when the app is installed.
 *
 * The https link `languagelock.deviego.xyz/verificar?token=…` opens here through
 * an Android App Link instead of the browser. This reads the token once,
 * confirms the account, stores the session the registration withheld, and
 * sends the learner to «inicio» — the same place a fresh sign-in goes.
 *
 * Reached only from outside the app, so there is no in-app link to it.
 * Already signed in? Nothing to confirm — go straight in.
 */
export default function RutaVerificar() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { autenticado, cargando } = useSesion();
  const { verificar } = useAccionesSesion();

  /* Fire once. The token is one-time, so a second run — React re-render
     or a screen remount — would spend a token that is already burned and
     show a spurious error. */
  const corrio = useRef(false);

  useEffect(() => {
    if (corrio.current) return;
    if (!token) return;
    corrio.current = true;
    verificar.mutate(
      { token },
      { onSuccess: () => router.replace('/inicio') },
    );
  }, [token, verificar, router]);

  /* A session already in hand means this link is stale but harmless. */
  if (!cargando && autenticado) return <Redirect href="/inicio" />;

  return (
    <SafeAreaView className="flex-1 bg-fondo">
      <View className="flex-1 justify-center gap-6 px-5 py-10">
        {!token ? (
          <View className="gap-4">
            <Texto estilo="titulo-grande">Enlace incompleto</Texto>
            <Texto estilo="apoyo">
              Este enlace no trae el código de confirmación. Pídelo de nuevo
              desde la pantalla de entrar.
            </Texto>
            <Boton alTocar={() => router.replace('/entrar')}>Ir a entrar</Boton>
          </View>
        ) : verificar.isError ? (
          <View className="gap-4">
            <Texto estilo="titulo-grande">Ese enlace ya no sirve</Texto>
            <Aviso mensaje={verificar.error.mensaje} detalle={verificar.error.detalle} />
            <Boton alTocar={() => router.replace('/entrar')}>Ir a entrar</Boton>
          </View>
        ) : (
          <View className="gap-2">
            <Texto estilo="titulo-grande">Confirmando tu correo…</Texto>
            <Texto estilo="apoyo">Un momento, ya casi entras.</Texto>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
