import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Redirect, useRouter } from 'expo-router';
import { Boton, Chip, Tarjeta, Texto } from '@/shared/ui';
import { Aviso } from '@/shared/ui/Aviso';
import { Campo } from '@/shared/ui/Campo';
import { EsqueletoPanel } from '@/shared/ui/Esqueleto';
import { useSesion } from '@/features/sesion/hooks/useSesion';
import { useFicha } from '@/features/ficha/hooks/useFicha';
import { SelectorDeEscalon } from '@/features/ficha/components/SelectorDeEscalon';
import { TarjetaRubrica } from '@/features/ficha/components/TarjetaRubrica';
import type { FichaVista } from '@/features/ficha/api/ficha';
import {
  cambiosDePerfil,
  lineaDeEleccion,
  lineaDePreguntas,
  MAX_METAS,
  MAX_SOBRE_MI,
  SENSACION,
  tasaEnTexto,
  tendenciasVisibles,
  textoDeEspera,
} from '@/features/ficha/model/ficha';

/**
 * The learner file: where the coach has you, and what you tell it
 * (ADR 0054, 0055).
 *
 * Read top to bottom it answers four questions: what level am I on
 * and what is it waiting for; what am I practising; am I getting
 * better; and what does the coach know about me. Every sentence comes
 * from `model/ficha.ts`, which is tested; this file only lays them out.
 *
 * Nothing here can change the toll. The rung changes the conversation,
 * never the door.
 */
export default function RutaFicha() {
  const router = useRouter();
  const { cargando: cargandoSesion, autenticado } = useSesion();
  const f = useFicha();

  if (cargandoSesion) return null;
  if (!autenticado) return <Redirect href="/entrar" />;

  return (
    <SafeAreaView className="flex-1 bg-fondo" edges={['top', 'bottom']}>
      {/* The two text boxes sit at the bottom: without this the keyboard
          covers the one being typed into (Expo 58 is edge-to-edge). */}
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerClassName="gap-5 px-5 py-5"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center justify-between gap-3">
          <Texto estilo="titulo-grande">Mi ficha</Texto>
          <Boton variante="plano" ancho={false} alTocar={() => router.back()}>
            Atrás
          </Boton>
        </View>

        {f.cargando && !f.ficha ? <EsqueletoPanel /> : null}

        {/* A file that did not load says so. It never falls back to
            «escalón 2, sin errores», which would be a statement about
            the learner made from nothing. */}
        {!f.ficha && f.fallo ? (
          <View className="gap-3">
            <Aviso mensaje={`No pudimos leer tu ficha. ${f.fallo.mensaje}`} detalle={f.fallo.detalle} />
            <Boton variante="contorno" alTocar={() => void f.recargar()}>
              Reintentar
            </Boton>
          </View>
        ) : null}

        {f.ficha ? (
          <Contenido
            ficha={f.ficha}
            guardar={f.guardar}
            guardando={f.guardando}
            falloAlGuardar={f.falloAlGuardar?.mensaje ?? null}
            cambiarSuave={f.cambiarSuave}
            cambiandoSuave={f.cambiandoSuave}
            falloSuave={f.falloSuave?.mensaje ?? null}
          />
        ) : null}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

function Contenido({
  ficha,
  guardar,
  guardando,
  falloAlGuardar,
  cambiarSuave,
  cambiandoSuave,
  falloSuave,
}: {
  ficha: FichaVista;
  guardar: ReturnType<typeof useFicha>['guardar'];
  guardando: boolean;
  falloAlGuardar: string | null;
  cambiarSuave: (activo: boolean) => void;
  cambiandoSuave: boolean;
  falloSuave: string | null;
}) {
  const eleccion = lineaDeEleccion(ficha);
  const preguntas = lineaDePreguntas(ficha);
  const tendencias = tendenciasVisibles(ficha);

  return (
    <>
      <Tarjeta className="gap-3">
        <Texto estilo="apoyo">Tu escalón</Texto>
        <Texto estilo="titulo">
          {ficha.escalon.numero} · {ficha.escalon.nombre}
        </Texto>
        <Texto estilo="cuerpo">{ficha.escalon.descripcion}</Texto>

        {ficha.progreso.ultimas.length > 0 ? (
          <View className="flex-row flex-wrap gap-2" accessibilityLabel="Tus últimas llamadas medidas">
            {ficha.progreso.ultimas.map((s, i) => (
              <Chip key={i} tono={s === 'comoda' ? 'ganado' : s === 'lucha' ? 'fallo' : 'neutro'}>
                {SENSACION[s]}
              </Chip>
            ))}
          </View>
        ) : null}

        <Texto estilo="apoyo">{textoDeEspera(ficha, new Date())}</Texto>
        {preguntas ? <Texto estilo="apoyo">{preguntas}</Texto> : null}
        {eleccion ? (
          <Texto estilo="apoyo" className="text-acento-texto">
            {eleccion}
          </Texto>
        ) : null}

        <Boton
          variante="contorno"
          cargando={cambiandoSuave}
          alTocar={() => cambiarSuave(!ficha.perfil.suaveHoy)}
          etiqueta={ficha.perfil.suaveHoy ? 'Volver al escalón normal hoy' : 'Hoy más suave: un escalón menos y sin presión'}
        >
          {ficha.perfil.suaveHoy ? 'Volver a lo normal' : 'Hoy más suave'}
        </Boton>
        {falloSuave ? <Aviso mensaje={falloSuave} /> : null}
        <Texto estilo="apoyo">El peaje sigue pidiendo tres minutos en cualquier escalón.</Texto>
      </Tarjeta>

      <View className="gap-3">
        <Texto estilo="rotulo">Lo que practicas</Texto>
        <Tarjeta variante="plana" className="gap-2">
          {ficha.focos.length > 0 ? (
            ficha.focos.map((foco) => (
              <View key={foco.categoria} className="gap-0.5">
                <Texto estilo="cuerpo">{foco.nombre}</Texto>
                <Texto estilo="apoyo">{tasaEnTexto(foco.porCien)}</Texto>
              </View>
            ))
          ) : (
            <Texto estilo="apoyo">
              Aparece cuando un tipo de error se repite en tus llamadas. El coach te da ocasiones de practicarlo.
            </Texto>
          )}
        </Tarjeta>
      </View>

      <View className="gap-3">
        <Texto estilo="rotulo">Cómo vas</Texto>
        <Tarjeta variante="plana" className="gap-2">
          {tendencias.length > 0 ? (
            tendencias.map((t) => (
              <View key={t.categoria} className="flex-row items-center justify-between gap-3">
                <Texto estilo="cuerpo" className="flex-1">
                  {t.nombre}
                </Texto>
                <Chip tono={t.estado === 'mejorando' ? 'ganado' : t.estado === 'empeorando' ? 'fallo' : 'neutro'}>
                  {t.texto}
                </Chip>
              </View>
            ))
          ) : (
            <Texto estilo="apoyo">
              Todavía no hay con qué comparar. Se compara tus últimas 6 llamadas medidas con las 6 anteriores (llevas{' '}
              {ficha.llamadasMedidas}).
            </Texto>
          )}
        </Tarjeta>
      </View>

      {/* Undefined from a server that does not rate yet: no section. */}
      {ficha.rubrica !== undefined ? (
        <View className="gap-3">
          <Texto estilo="rotulo">Tu nivel MCER estimado</Texto>
          <TarjetaRubrica rubrica={ficha.rubrica} />
        </View>
      ) : null}

      <View className="gap-3">
        <Texto estilo="rotulo">Escalón</Texto>
        <Tarjeta variante="plana">
          <SelectorDeEscalon
            elegido={ficha.perfil.escalonElegido}
            automatico={ficha.automatico}
            ocupado={guardando}
            alElegir={(escalon) => guardar({ escalonElegido: escalon })}
          />
        </Tarjeta>
      </View>

      {/* Keyed by what the server holds, so a successful save resets
          the draft to the saved text and «Guardar» goes quiet again. */}
      <EditorDePerfil
        key={`${ficha.perfil.metas}\u0000${ficha.perfil.sobreMi}`}
        ficha={ficha}
        guardar={guardar}
        guardando={guardando}
        falloAlGuardar={falloAlGuardar}
      />
    </>
  );
}

function EditorDePerfil({
  ficha,
  guardar,
  guardando,
  falloAlGuardar,
}: {
  ficha: FichaVista;
  guardar: ReturnType<typeof useFicha>['guardar'];
  guardando: boolean;
  falloAlGuardar: string | null;
}) {
  const [metas, setMetas] = useState(ficha.perfil.metas);
  const [sobreMi, setSobreMi] = useState(ficha.perfil.sobreMi);
  const cambios = cambiosDePerfil(ficha.perfil, { metas, sobreMi, escalonElegido: ficha.perfil.escalonElegido });

  return (
    <View className="gap-3">
      <Texto estilo="rotulo">Lo que el coach sabe de ti</Texto>
      <Texto estilo="apoyo">
        Escríbelo como quieras, en español o en inglés. El coach lo lee antes de cada llamada y lleva la conversación
        hacia tus metas.
      </Texto>
      <Campo
        etiqueta="Mis metas con el inglés"
        valor={metas}
        onCambiar={setMetas}
        multilinea
        maximo={MAX_METAS}
        placeholder="Pasar entrevistas técnicas en inglés. Explicar mis proyectos con soltura."
      />
      <Campo
        etiqueta="Sobre mí"
        valor={sobreMi}
        onCambiar={setSobreMi}
        multilinea
        maximo={MAX_SOBRE_MI}
        placeholder="Desarrollador backend en Medellín. Trabajo con Node, NestJS y AWS."
      />
      {falloAlGuardar ? <Aviso mensaje={falloAlGuardar} /> : null}
      <Boton alTocar={() => cambios && guardar(cambios)} cargando={guardando} deshabilitado={!cambios}>
        {guardando ? 'Guardando…' : 'Guardar'}
      </Boton>
    </View>
  );
}
