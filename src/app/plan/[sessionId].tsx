import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Boton } from '@/shared/ui';
import { Aviso } from '@/shared/ui/Aviso';
import { EsqueletoLista } from '@/shared/ui/Esqueleto';
import { useSesion } from '@/features/sesion/hooks/useSesion';
import { useRetroalimentacion } from '@/features/feedback/hooks/useRetroalimentacion';
import { puntosLegibles } from '@/features/feedback/api/esquemas';

/**
 * The plan written after a session.
 *
 * It is not generated on arrival. Writing it costs a model request,
 * and a learner who finished a session may well want to leave — asking
 * first means the ones who want it get it, and the ones who do not are
 * not charged for it.
 */
export default function RutaPlan() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const { cargando: cargandoSesion, autenticado } = useSesion();
  const { plan, cargando, generar } = useRetroalimentacion(sessionId ?? null);

  if (cargandoSesion) return null;
  if (!autenticado) return <Redirect href="/entrar" />;
  if (!sessionId) return <Redirect href="/inicio" />;

  return (
    <SafeAreaView className="flex-1 bg-fondo">
      <ScrollView contentContainerClassName="gap-6 px-5 py-8">
        <View className="gap-2">
          <Text className="text-[12px] font-bold uppercase tracking-widest text-texto-apagado">
            Después de la sesión
          </Text>
          <Text className="text-[26px] font-bold tracking-tight text-texto">
            Tu plan de estudio
          </Text>
        </View>

        {cargando ? <EsqueletoLista filas={3} /> : null}

        {!cargando && !plan ? (
          <View className="gap-3 rounded-2xl border border-linea bg-capa p-5">
            <Text className="text-[14px] leading-6 text-texto-apagado">
              Podemos escribirle un plan a partir de lo que acaba de responder: qué le salió
              bien, qué falló y por dónde seguir.
            </Text>
            <Boton alTocar={() => generar.mutate()} cargando={generar.isPending}>
              {generar.isPending ? 'Escribiendo…' : 'Escribir mi plan'}
            </Boton>
          </View>
        ) : null}

        {generar.isError ? <Aviso mensaje={generar.error.mensaje} detalle={generar.error.detalle} /> : null}

        {plan ? (
          <View className="gap-5">
            {/* Only when there is one. `summary` became optional
                with the schema fix, and an empty bordered card is a
                box the learner has to decide is not broken. */}
            {plan.summary ? (
              <View className="gap-2 rounded-2xl border border-linea bg-capa p-5">
                <Text className="text-[14px] leading-6 text-texto">{plan.summary}</Text>
              </View>
            ) : null}

            {/* Flattened by `puntosLegibles`, because the server
                sends objects and this screen renders lines. The
                three lists carry three different shapes — `{area,
                note}` twice and `{title, detail}` once — and the
                schema used to claim all three were `string[]`,
                which is why this screen never once rendered a
                plan. */}
            <Seccion titulo="Lo que le salió bien" puntos={puntosLegibles(plan.strengths)} />
            <Seccion titulo="Lo que hay que trabajar" puntos={puntosLegibles(plan.weaknesses)} />
            <Seccion titulo="Por dónde seguir" puntos={puntosLegibles(plan.plan)} />
          </View>
        ) : null}

        <Boton variante="contorno" alTocar={() => router.replace('/inicio')}>
          Volver al inicio
        </Boton>
      </ScrollView>
    </SafeAreaView>
  );
}

/** A list, or nothing at all: an empty heading is worse than no heading. */
function Seccion({ titulo, puntos }: { titulo: string; puntos?: string[] | null }) {
  if (!puntos || puntos.length === 0) return null;
  return (
    <View className="gap-2">
      <Text className="text-[13px] font-bold uppercase tracking-widest text-texto-apagado">
        {titulo}
      </Text>
      {puntos.map((p, i) => (
        <View key={i} className="flex-row gap-2 rounded-2xl border border-linea bg-capa p-4">
          <Text className="text-[14px] text-texto-apagado">{'•'}</Text>
          <Text className="flex-1 text-[13.5px] leading-6 text-texto">{p}</Text>
        </View>
      ))}
    </View>
  );
}
