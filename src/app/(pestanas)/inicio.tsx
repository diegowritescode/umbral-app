import { useEffect } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import { Atajo, Boton, Tarjeta, Texto } from '@/shared/ui';
import { Aviso } from '@/shared/ui/Aviso';
import { AvisoConexion } from '@/shared/conexion/AvisoConexion';
import { EsqueletoPanel } from '@/shared/ui/Esqueleto';
import { useConexion } from '@/shared/conexion/useConexion';
import { AvisoDeTiempo } from '@/features/bloqueo/components/AvisoDeTiempo';
import { useLote } from '@/features/offline/hooks/useLote';
import { useCola } from '@/features/offline/hooks/useCola';
import { useSesion } from '@/features/sesion/hooks/useSesion';
import { useErrorDelDia, usePanel } from '@/features/panel/hooks/usePanel';
import { ResumenErrorDelDia } from '@/features/panel/components/ResumenErrorDelDia';
import { esRespondible } from '@/features/panel/model/errorDelDia';
import { misionesPendientes } from '@/features/panel/model/reglas';
import { useHoy } from '@/features/voz/hooks/useHoy';
import { useFicha } from '@/features/ficha/hooks/useFicha';
import { minutosHablados, textoDeRacha, tituloDeHoy } from '@/features/voz/model/hoy';

/**
 * The dashboard: what to do right now.
 *
 * This had swung too far. Stripping the self-measurement out was
 * right — the level, the XP breakdown, the achievements and the five
 * subject rows all belong on «Yo» — but what was left was a greeting,
 * one line of text and a button, and Diego's word for it was
 * «vacía». A screen that is only correct is not finished.
 *
 * What fills it now is not the measurement coming back. It is the
 * three things the validated design puts on a home screen, in its
 * order:
 *
 *   1. **Today.** The big accent card: whether today's toll is paid,
 *      how long the learner has spoken, and the two ways to practise.
 *      This is the screen's reason to exist and it is above
 *      everything else.
 *   2. **Today's goal.** The day's challenges as a single progress
 *      line, not three cards. The detail is a tap away in «Retos»;
 *      what belongs here is whether there is anything left to do.
 *   3. **Quick practice.** One tile per way to study, where a thumb
 *      reaches it.
 *
 * The streak is back in the corner, as a chip and nothing more. It
 * was moved to «Yo» for a good reason — a dashboard that scores you
 * is not a dashboard — and the reference design puts it here for an
 * equally good one: it is the one number that changes by opening the
 * app today, so seeing it is the reward for having opened it. It is
 * one glyph and one digit, it is not a section, and the full streak
 * with the longest run still lives on «Yo».
 */
export default function RutaInicio() {
  const router = useRouter();
  const { sesion, cargando: cargandoSesion, autenticado } = useSesion();
  const { panel, cargando, fallo, recargar } = usePanel();
  const { pregunta } = useErrorDelDia();
  const resumen = useHoy();
  const ficha = useFicha();
  const conexion = useConexion();
  const lote = useLote();
  const cola = useCola();

  /* Top the offline pool up here, on the screen the learner opens
     most, and only with a connection. The toll runs when there is no
     network, so the questions have to arrive before then. */
  useEffect(() => {
    if (conexion !== 'con-red') return;
    if (!lote.necesitaRelleno) return;
    void lote.rellenar();
  }, [conexion, lote.necesitaRelleno, lote.rellenar]);

  /* And send whatever was answered offline. Same trigger, other
     direction: a toll block cleared without data has to reach the
     server, or the learner's streak disagrees with what they did. */
  useEffect(() => {
    if (conexion !== 'con-red') return;
    if (cola.pendientes === 0) return;
    void cola.sincronizar();
  }, [conexion, cola.pendientes, cola.sincronizar]);

  if (cargandoSesion) return null;
  if (!autenticado) return <Redirect href="/entrar" />;

  const misiones = panel ? misionesPendientes(panel) : [];
  const retoPrincipal = misiones[0] ?? null;

  /* The server knows an email and no name. The part before the `@`
     is the closest thing to one the app has, and «Hola, diego» reads
     as a database row where «Hola, Diego» reads as a greeting. */
  const nombre = (() => {
    const local = sesion?.email?.split('@')[0] ?? '';
    if (!local) return null;
    return local.charAt(0).toUpperCase() + local.slice(1);
  })();

  return (
    <SafeAreaView className="flex-1 bg-fondo">
      <ScrollView
        contentContainerClassName="gap-5 px-5 py-6"
        refreshControl={
          <RefreshControl
            refreshing={cargando}
            onRefresh={() => {
              void recargar();
              void resumen.recargar();
            }}
          />
        }
      >
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-0.5">
            <Texto estilo="titulo-grande">{nombre ? `Hola, ${nombre}` : 'Hola'}</Texto>
            <Texto estilo="apoyo">Tres minutos de inglés abren tus apps.</Texto>
          </View>

          {/* The streak chip: days in a row with a paid toll, as the
              server counted them. One glyph, one number, no card. */}
          {resumen.hoy && textoDeRacha(resumen.hoy.rachaDias) ? (
            <View
              className="flex-row items-center gap-1.5 rounded-pildora bg-fallo-suave px-3 py-1.5"
              accessibilityRole="text"
              accessibilityLabel={`Racha de ${resumen.hoy.rachaDias} días`}
            >
              <Texto estilo="cuerpo">🔥</Texto>
              <Texto estilo="cuerpo" style={{ fontFamily: 'Inter_600SemiBold' }}>
                {resumen.hoy.rachaDias}
              </Texto>
            </View>
          ) : null}
        </View>

        {/* Before the error, because with no network the network is
            the explanation — and a message about the server is
            misleading when the phone never reached it. */}
        <AvisoConexion
          conexion={conexion}
          hayDatos={panel !== null}
          esDeCache={!!panel && !!fallo}
        />

        {fallo && conexion !== 'sin-red' ? (
          <Aviso mensaje={fallo.mensaje} detalle={fallo.detalle} />
        ) : null}

        {/* Only while there is earned time left. The budget is
            usage-based, so nobody can work it out from the clock. */}
        <AvisoDeTiempo alGanarMas={() => router.push('/peaje')} />

        {cargando && !panel ? <EsqueletoPanel /> : null}

        {/* 1. Today. The hero card: whether today's toll is paid, how
            long the learner has spoken, and the two ways to practise.
            It replaced the exam's «weakest subject» card: the one
            question a home screen answers here is «did I speak
            today?». */}
        <Tarjeta variante="acento" className="gap-3">
          <View className="gap-1">
            <Texto estilo="apoyo">Hoy</Texto>
            <Texto estilo="titulo">
              {resumen.hoy ? tituloDeHoy(resumen.hoy) : resumen.cargando ? 'Un momento…' : 'Hoy'}
            </Texto>
            {resumen.hoy ? (
              <Texto estilo="apoyo">{minutosHablados(resumen.hoy.segundosHablados)}</Texto>
            ) : null}
          </View>

          <Boton alTocar={() => router.push('/voz')}>Hablar con el coach</Boton>
          <Boton variante="contorno" alTocar={() => router.push('/entrenar')}>
            Practicar con preguntas
          </Boton>

          {/* «Hoy más suave» (ADR 0055): only once the file has answered,
              because offering to switch it on to somebody who already
              did is a lie the phone told for lack of signal. */}
          {ficha.ficha ? (
            ficha.ficha.perfil.suaveHoy ? (
              <View className="gap-1">
                <Texto estilo="apoyo">
                  Hoy vas suave: un escalón menos y sin presión, hasta la medianoche.
                </Texto>
                <Boton
                  variante="plano"
                  cargando={ficha.cambiandoSuave}
                  alTocar={() => ficha.cambiarSuave(false)}
                  etiqueta="Deshacer «hoy más suave»"
                >
                  Deshacer
                </Boton>
              </View>
            ) : (
              <Boton
                variante="plano"
                cargando={ficha.cambiandoSuave}
                alTocar={() => ficha.cambiarSuave(true)}
                etiqueta="Hoy más suave: un escalón menos y sin presión hasta la medianoche"
              >
                Hoy más suave
              </Boton>
            )
          ) : null}
          {ficha.falloSuave ? <Aviso mensaje={ficha.falloSuave.mensaje} /> : null}
        </Tarjeta>

        {/* Answerable only when the server sent the options and the
            right answer: an older backend sends neither, and an
            invitation to a question that cannot be answered is worse
            than no invitation. */}
        {pregunta && !pregunta.resueltoHoy && esRespondible(pregunta) ? (
          <ResumenErrorDelDia
            pregunta={pregunta}
            onAbrir={() => router.push('/pregunta-del-dia')}
          />
        ) : null}

        {/* 2. Today's goal. One mission, one bar, and a link to the
            rest — not the three stacked cards that «Yo» used to
            carry. What belongs on a dashboard is whether anything is
            left, not the full list. */}
        {retoPrincipal ? (
          <View className="gap-3">
            <View className="flex-row items-baseline justify-between gap-3">
              <Texto estilo="rotulo">Reto de hoy</Texto>
              <Boton variante="plano" ancho={false} alTocar={() => router.push('/retos')}>
                {misiones.length > 1 ? `Ver los ${misiones.length}` : 'Ver todos'}
              </Boton>
            </View>
            <Tarjeta className="gap-2">
              <View className="flex-row items-baseline justify-between gap-3">
                <Texto
                  estilo="cuerpo"
                  style={{ fontFamily: 'Inter_600SemiBold' }}
                  className="flex-1"
                >
                  {retoPrincipal.title}
                </Texto>
                <Texto estilo="apoyo">{retoPrincipal.xpReward} XP</Texto>
              </View>
              <View
                className="h-1.5 overflow-hidden rounded-pildora bg-capa-alta"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <View
                  className="h-full rounded-pildora bg-acento"
                  style={{
                    width: `${Math.min(100, (retoPrincipal.progress / retoPrincipal.target) * 100)}%`,
                  }}
                />
              </View>
              <Texto estilo="apoyo">
                {retoPrincipal.progress} de {retoPrincipal.target}
              </Texto>
            </Tarjeta>
          </View>
        ) : null}

        {/* 3. Quick practice. The ways to study, where a thumb reaches
            them. */}
        <View className="gap-3">
          <Texto estilo="rotulo">Práctica rápida</Texto>
          <View className="flex-row flex-wrap gap-3">
            <Atajo icono="chispa" tono="acento" nombre="Hablar" alTocar={() => router.push('/voz')} />
            <Atajo icono="pesa" tono="neutro" nombre="Preguntas" alTocar={() => router.push('/entrenar')} />
            <Atajo icono="reloj" tono="neutro" nombre="Repaso" alTocar={() => router.push('/repaso')} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
