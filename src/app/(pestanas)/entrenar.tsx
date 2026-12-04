import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { BarraRespuesta, Boton, Encabezado, Tarjeta, Texto } from '@/shared/ui';
import { Aviso } from '@/shared/ui/Aviso';
import { EsqueletoPregunta } from '@/shared/ui/Esqueleto';
import {
  AREAS,
  NIVELES,
  NIVEL_POR_DEFECTO,
  NOMBRE_AREA,
  NOMBRE_CORTO_AREA,
  type Area,
  type Dificultad,
} from '@/shared/model/ingles';
import { useSesion } from '@/features/sesion/hooks/useSesion';
import { useFicha } from '@/features/ficha/hooks/useFicha';
import { nivelParaEntrenar } from '@/features/ficha/model/ficha';
import { useExamen } from '@/features/examen/hooks/useExamen';
import { PantallaExamen } from '@/features/examen/components/PantallaExamen';
import { PantallaResultados } from '@/features/examen/components/PantallaResultados';

/**
 * Training: pick an area, answer, find out immediately.
 *
 * One route holds the three states of a run because they are one
 * thing — the answers live in the hook, and routing between screens
 * would mean handing them across a boundary. That handoff is exactly
 * where the web version lost them.
 */

/** `MIXTO` is every skill, weighted towards the learner's weak ones. */
type Seleccion = Area | 'MIXTO';
const CANTIDADES = [5, 10, 15] as const;

/**
 * One choice in a row of them.
 *
 * The chosen one is tinted and outlined, not merely bolder: on a
 * cheap screen in daylight a weight change alone is invisible, and a
 * learner who cannot tell which area is selected starts the wrong
 * session.
 */
function Ficha({
  elegida,
  etiqueta,
  alTocar,
  estira = false,
}: {
  elegida: boolean;
  etiqueta: string;
  alTocar: () => void;
  estira?: boolean;
}) {
  return (
    <Pressable
      onPress={alTocar}
      accessibilityRole="radio"
      accessibilityState={{ checked: elegida }}
      className={[
        'min-h-toque justify-center rounded-pildora border-[1.5px] px-4',
        estira ? 'flex-1 items-center' : '',
        elegida ? 'border-acento bg-acento-suave' : 'border-borde-control bg-capa',
      ].join(' ')}
    >
      <Texto
        estilo="cuerpo"
        style={{ fontFamily: 'Inter_600SemiBold' }}
        className={elegida ? 'text-acento-texto' : 'text-texto-apagado'}
      >
        {etiqueta}
      </Texto>
    </Pressable>
  );
}

export default function RutaEntrenar() {
  const router = useRouter();
  const { cargando, autenticado } = useSesion();
  const examen = useExamen();
  const { ficha } = useFicha();

  /* Inicio, «Mis materias» and the weekly report all link here with
     the area they named, so «Practicar Ciencias Naturales» opens
     already aimed instead of on the mixed default.
     
     Applied in an effect keyed on the parameter, NOT as the initial
     state. This is a TAB: it mounts once and stays mounted, so a
     `useState` initialiser runs the first time the learner opens
     «Entrenar» and never again. Diego tapped «Practicar Ciencias
     Naturales», landed on Entrenar, and found MIXTO still selected —
     the screen was already mounted and the initialiser had run long
     before, with no parameter at all.
     
     Keyed on `areaPedida` and not run on every render, which is the
     reason the initialiser was chosen in the first place: a learner
     who arrives aimed at CN and then taps «Matemáticas» must keep
     Matemáticas. The effect fires when the parameter CHANGES, so
     their pick survives every render after it. */
  const { area: areaPedida } = useLocalSearchParams<{ area?: string }>();
  const [area, setArea] = useState<Seleccion>('MIXTO');

  useEffect(() => {
    if ((AREAS as readonly string[]).includes(areaPedida ?? '')) setArea(areaPedida as Area);
  }, [areaPedida]);
  /* Null until the learner taps a level: until then the run follows
     their rung (ADR 0056), and keeps following it when the rung moves
     while this tab stays mounted. A failed file leaves the old default;
     it never guesses a level. */
  const [nivelElegido, setDificultad] = useState<Dificultad | null>(null);
  const nivelDelEscalon = ficha?.nivelDePreguntas;
  const dificultad = nivelParaEntrenar(nivelElegido, nivelDelEscalon, NIVEL_POR_DEFECTO);
  const [cantidad, setCantidad] = useState<number>(5);

  if (cargando) return null;
  if (!autenticado) return <Redirect href="/entrar" />;

  if (examen.estado === 'respondiendo') {
    return <PantallaExamen examen={examen} alTerminar={examen.terminar} />;
  }

  if (examen.estado === 'terminado') {
    return (
      <PantallaResultados
        examen={examen}
        alSalir={() => router.replace('/inicio')}
        alVerPlan={(sessionId) => router.replace(`/plan/${sessionId}`)}
      />
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-fondo">
      <ScrollView contentContainerClassName="gap-6 px-5 py-6">
        <View className="gap-2">
          <Texto estilo="titulo-grande">Entrenar</Texto>
          <Texto estilo="cuerpo" className="text-texto-apagado">
            Hablar es lo que abre las apps. Las preguntas afinan lo que se te escapa al hablar.
          </Texto>
        </View>

        {/* The first door. Speaking is the toll and the point; the
            questions below are the drill for what the call exposes. */}
        <Tarjeta variante="acento" className="gap-3">
          <View className="gap-1">
            <Texto estilo="titulo">Hablar con el coach</Texto>
            <Texto estilo="apoyo">Tres minutos de conversación en inglés, con lo que dices escrito en vivo.</Texto>
          </View>
          <Boton alTocar={() => router.push('/voz')}>Empezar a hablar</Boton>
        </Tarjeta>

        <View className="gap-1">
          <Encabezado rotulo="Preguntas" />
          <Texto estilo="apoyo">
            Sabes al instante si acertaste, y puedes hablar con el tutor cuando no.
          </Texto>
        </View>

        <View className="gap-3">
          <Texto estilo="rotulo">Habilidad</Texto>
          <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
            <Ficha
              elegida={area === 'MIXTO'}
              etiqueta="Todas mezcladas"
              alTocar={() => setArea('MIXTO')}
            />
            {AREAS.map((a) => (
              <Ficha
                key={a}
                elegida={area === a}
                etiqueta={NOMBRE_CORTO_AREA[a]}
                alTocar={() => setArea(a)}
              />
            ))}
          </View>
          {area !== 'MIXTO' ? <Texto estilo="apoyo">{NOMBRE_AREA[area]}</Texto> : null}
        </View>

        <View className="gap-3">
          <Texto estilo="rotulo">Nivel</Texto>
          <View className="flex-row gap-2" accessibilityRole="radiogroup">
            {NIVELES.map((n) => (
              <Ficha key={n} estira elegida={dificultad === n} etiqueta={n} alTocar={() => setDificultad(n)} />
            ))}
          </View>
          {nivelDelEscalon ? (
            <Texto estilo="apoyo">Tu nivel: {nivelDelEscalon}, por tu escalón de conversación.</Texto>
          ) : null}
        </View>

        <View className="gap-3">
          <Texto estilo="rotulo">Cuántas preguntas</Texto>
          <View className="flex-row gap-2" accessibilityRole="radiogroup">
            {CANTIDADES.map((n) => (
              <Ficha
                key={n}
                estira
                elegida={cantidad === n}
                etiqueta={String(n)}
                alTocar={() => setCantidad(n)}
              />
            ))}
          </View>
        </View>

        {/* Blocking apps used to sit here under its own heading. It
            moved to Yo, into «Ajustes»: this screen is where you come
            to answer questions, and that one is a settings page you
            configure once and forget. Its own heading was already an
            admission that it did not belong among the drills. */}

        {examen.preparar.isError ? <Aviso
            mensaje={examen.preparar.error.mensaje}
            detalle={examen.preparar.error.detalle}
          /> : null}

        {examen.preparar.isPending ? (
          /* The bank answers in under a second when it has enough, and
             generating the rest takes minutes. The learner cannot tell
             which is happening, so the skeleton shows the shape of
             what is coming and the line below explains the slow case
             without promising the fast one. */
          <View className="gap-4">
            <EsqueletoPregunta />
            <Texto estilo="apoyo" className="text-center">
              Si nos faltan preguntas, las escribimos ahora. Eso sí puede tardar
              un par de minutos.
            </Texto>
          </View>
        ) : null}
      </ScrollView>

      <BarraRespuesta>
        <Boton
          alTocar={() => examen.preparar.mutate({ area, dificultad, n: cantidad })}
          cargando={examen.preparar.isPending}
        >
          {examen.preparar.isPending ? 'Preparando preguntas…' : 'Empezar'}
        </Boton>
      </BarraRespuesta>

      {/* The tab bar belongs to this state only — the configurator.
          Once `respondiendo` takes over, the screen returns early and
          the bar is gone with it: a tab bar during a live drill is an
          invitation to abandon it. Below the answer bar, because the
          answer bar is what the learner came for. */}
    </SafeAreaView>
  );
}
