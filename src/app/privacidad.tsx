import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import { Boton, Tarjeta, Texto } from '@/shared/ui';
import { useSesion } from '@/features/sesion/hooks/useSesion';

/**
 * What the app keeps, said plainly.
 *
 * This screen used to hold the switches of the social half of the
 * app — who could find this learner, what they got to see, and the
 * guardian's authorisation under both. That half is gone, and so are
 * the switches: there is nobody left to be found by.
 *
 * What remains is the statement that was always at the bottom, which
 * is the one thing a privacy screen owes whoever opens it.
 */
export default function RutaPrivacidad() {
  const router = useRouter();
  const { cargando, autenticado } = useSesion();

  if (cargando) return null;
  if (!autenticado) return <Redirect href="/entrar" />;

  return (
    <SafeAreaView className="flex-1 bg-fondo" edges={['top', 'bottom']}>
      <ScrollView contentContainerClassName="gap-6 px-5 py-5">
        <View className="flex-row items-center justify-between gap-3">
          <Texto estilo="titulo-grande">Privacidad</Texto>
          <Boton variante="plano" ancho={false} alTocar={() => router.back()}>
            Atrás
          </Boton>
        </View>

        <Tarjeta className="gap-2">
          <Texto estilo="cuerpo" style={{ fontFamily: 'Inter_600SemiBold' }}>
            Qué compartimos
          </Texto>
          <Texto estilo="apoyo">
            Nunca mostramos tu correo, tu plan ni a qué hora usas la app.
          </Texto>
          {/* True by construction, and pinned by
              `features/bloqueo/model/el-uso-no-viaja.test.ts`. */}
          <Texto estilo="apoyo">
            Qué apps bloqueas y cuánto las usas se queda en tu teléfono.
          </Texto>
        </Tarjeta>
      </ScrollView>
    </SafeAreaView>
  );
}
