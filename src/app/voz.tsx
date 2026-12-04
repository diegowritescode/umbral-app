import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import { useSesion } from '@/features/sesion/hooks/useSesion';
import { Boton, Encabezado, Texto } from '@/shared/ui';
import { MODELOS, VOCES, type Ajustes, type Modelo, type Voz } from '@/features/voz/api/voz';
import { PantallaVoz } from '@/features/voz/components/PantallaVoz';
import { useSesionDeVoz } from '@/features/voz/hooks/useSesionDeVoz';
import { loQueFalta } from '@/features/voz/model/progreso';

/**
 * Speaking practice: a call with the coach, outside the toll.
 *
 * The voice and the model can be chosen by hand, to compare them by
 * ear; the toll never offers these knobs (ADR 0046). It started as a
 * dev-only lab and became the «Hablar» door once the call was the
 * product.
 */
export default function RutaVoz() {
  const { cargando, autenticado } = useSesion();

  /* The call starts inside `Llamada`, which only mounts once the
     session is known. Starting it here would open a billed session
     before we know whether this person is signed in. */
  if (cargando) return null;
  if (!autenticado) return <Redirect href="/entrar" />;

  return <Laboratorio />;
}

function Laboratorio() {
  const router = useRouter();
  /* The production defaults, chosen by ear on 2026-12-03 (ADR 0046). */
  const [voz, setVoz] = useState<Voz>('cedar');
  const [modelo, setModelo] = useState<Modelo>('gpt-realtime-2.1');
  /* Each call is a mount; coming back to the picker unmounts it and
     closes whatever was open. */
  const [enLlamada, setEnLlamada] = useState(0);

  if (enLlamada > 0) {
    return (
      <Llamada
        key={enLlamada}
        ajustes={{ voz, modelo }}
        alVolver={() => setEnLlamada(0)}
      />
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-fondo" edges={['top', 'bottom']}>
      <ScrollView contentContainerClassName="gap-6 px-5 py-5">
        <Encabezado rotulo="Hablar con el coach" />
        <Texto estilo="apoyo">Tres minutos de conversación. No cuenta como peaje, pero sí como práctica.</Texto>

        <View className="gap-3">
          <Texto estilo="rotulo">Voz</Texto>
          <View className="flex-row flex-wrap gap-2">
            {VOCES.map((v) => (
              <Opcion key={v} texto={v} elegida={v === voz} alTocar={() => setVoz(v)} />
            ))}
          </View>
          <Texto estilo="apoyo">cedar es la de producción; el proveedor recomienda marin o cedar.</Texto>
        </View>

        <View className="gap-3">
          <Texto estilo="rotulo">Modelo</Texto>
          <View className="flex-row flex-wrap gap-2">
            {MODELOS.map((m) => (
              <Opcion
                key={m}
                texto={m === 'gpt-realtime-2.1' ? '2.1 completo' : '2.1 mini'}
                elegida={m === modelo}
                alTocar={() => setModelo(m)}
              />
            ))}
          </View>
          <Texto estilo="apoyo">El completo cuesta unas tres veces más por sesión.</Texto>
        </View>

        <View className="gap-3 pt-2">
          <Boton alTocar={() => setEnLlamada((n) => n + 1)}>Empezar la llamada</Boton>
          <Boton variante="plano" alTocar={() => router.back()}>
            Volver
          </Boton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* A chip that can be chosen. Selection by weight and a border, not by
   a fill: the accent is kept for the one button that starts the call. */
function Opcion({ texto, elegida, alTocar }: { texto: string; elegida: boolean; alTocar: () => void }) {
  return (
    <Pressable
      onPress={alTocar}
      accessibilityRole="button"
      accessibilityState={{ selected: elegida }}
      className={`min-h-toque justify-center rounded-pildora border px-4 ${
        elegida ? 'border-texto bg-capa' : 'border-linea bg-capa-alta'
      }`}
    >
      <Texto estilo={elegida ? 'opcion' : 'cuerpo'} className={elegida ? '' : 'text-texto-apagado'}>
        {texto}
      </Texto>
    </Pressable>
  );
}

function Llamada({ ajustes, alVolver }: { ajustes: Ajustes; alVolver: () => void }) {
  const voz = useSesionDeVoz({ origen: 'libre', ajustes });

  return (
    <PantallaVoz
      fase={voz.fase}
      motor={voz.motor}
      tema={voz.sesion?.tema ?? null}
      segundos={voz.segundos}
      objetivo={voz.sesion?.segundosObjetivo ?? null}
      hablando={voz.hablando}
      turnos={voz.turnos}
      veredicto={voz.veredicto}
      fallo={voz.fallo}
      detalle={voz.sesion ? `${voz.sesion.voz ?? ajustes.voz} · ${voz.sesion.modelo}` : null}
      cumple={voz.progreso?.cumple ?? false}
      falta={loQueFalta(voz.progreso)}
      alColgar={() => void voz.colgar()}
      alSalir={{ texto: 'Volver', alTocar: alVolver }}
      alReintentar={null}
    />
  );
}
