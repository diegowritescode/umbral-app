import { useEffect, useRef, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Boton, Chip, Encabezado, Tarjeta, Texto } from '@/shared/ui';
import { ModalDivulgacion } from './ModalDivulgacion';
import { DIVULGACION_USO_DE_APPS, divulgacionPara } from '../model/divulgacion';
import { Aviso } from '@/shared/ui/Aviso';
import { EsqueletoLista } from '@/shared/ui/Esqueleto';
import { ChipDePermiso } from './ChipDePermiso';
import { ordenar, textoDelBoton } from '../model/permisos';
import type { Bloqueo } from '../hooks/useBloqueo';
import type { EsperaDelBloqueo } from '../model/acciones';
import { EditorDeFranja } from './EditorDeFranja';
import {
  estadoDeLasApps,
  liberaMasTiempo,
  textoDeHorarioLibre,
  type FranjaLibre,
} from '../model/franja';

/**
 * Setting up the toll: permissions, then apps.
 *
 * In that order because it is the order that works — the picker is
 * useless until the permissions are granted, and showing it first
 * teaches a learner that the feature is broken.
 *
 * There is exactly one `principal` button here and it moves: while a
 * permission is pending it is the one that asks for it, and once they
 * are all in it becomes the one that picks the apps. Whatever the
 * learner has to do next is the only filled button on the screen, so
 * «Volver» is flat and never competes with it.
 */
export function PantallaBloqueo({
  bloqueo,
  espera,
  tarjetaDeEspera,
  alElegirApps,
  alVolver,
}: {
  /* Owned by the route, which also hosts the picker: one instance, so
     what the picker changes is what this screen shows. */
  bloqueo: Bloqueo;
  /* The wait before lowering protection (backend ADR 0060). It lives
     in `proteccion`, which talks to the server; this screen only asks
     for it and shows the card the route renders. */
  espera: EsperaDelBloqueo;
  tarjetaDeEspera: ReactNode;
  alElegirApps: () => void;
  alVolver: () => void;
}) {

  /* Once per visit, after everything is read: the first launch after
     the update holds the old all-day block, and the free hours exist
     only on paper until something applies them (`necesitaSincronizar`). */
  const sincronizado = useRef(false);
  const { cargando, franjaLeida, sincronizarHorario } = bloqueo;
  useEffect(() => {
    if (cargando || !franjaLeida || sincronizado.current) return;
    sincronizado.current = true;
    void sincronizarHorario();
  }, [cargando, franjaLeida, sincronizarHorario]);

  if (bloqueo.cargando) {
    return (
      <View className="flex-1 px-5 py-6">
        <EsqueletoLista filas={4} />
      </View>
    );
  }

  if (bloqueo.disponible === false) {
    return (
      <View className="flex-1 justify-center gap-4 px-5">
        <Texto estilo="titulo">Aquí no podemos bloquear apps</Texto>
        <Texto estilo="apoyo">
          Esta función necesita la app instalada en un Android. Todo lo demás
          funciona igual.
        </Texto>
        <Boton variante="contorno" alTocar={alVolver}>
          Volver
        </Boton>
      </View>
    );
  }

  /* How many are in, for the chip beside the heading. A learner part
     way through six permissions has no other way to see how far along
     they are, and the rows themselves do not add up. */
  const concedidos = bloqueo.pasos.filter((p) => p.concedido).length;

  /* Pending but nothing left to ask for: every remaining permission
     is restricted by the system. */
  const todoRestringido =
    !bloqueo.siguiente && bloqueo.pasos.some((p) => !p.concedido);

  const estado = estadoDeLasApps({
    bloqueado: bloqueo.bloqueado,
    horarioActivo: bloqueo.horarioActivo,
    franja: bloqueo.franja,
    ahora: new Date(),
  });
  /* A window that frees any minute the old one kept blocked is less
     protection, and waits like the rest (backend ADR 0060). A narrower
     one, or none, applies at once. */
  const guardarFranja = async (nueva: FranjaLibre | null) => {
    if (liberaMasTiempo(bloqueo.franja, nueva)) await espera.solicitar({ tipo: 'franja', nueva });
    else await bloqueo.cambiarFranja(nueva);
  };
  const esperandoQuitar = espera.pendiente?.tipo === 'quitar-todo';

  const n = bloqueo.appsSeleccionadas;
  const resumen =
    estado === 'bloqueadas'
      ? `${n} ${n === 1 ? 'app bloqueada' : 'apps bloqueadas'}`
      : estado === 'horario-libre'
        ? `${n} ${n === 1 ? 'app escogida' : 'apps escogidas'}, en horario libre`
        : `${n} ${n === 1 ? 'app escogida, sin bloquear' : 'apps escogidas, sin bloquear'}`;

  return (
    <>
      {/* Opens from the permission button, never on its own: Play
          requires the disclosure «immediately preceded by» the
          request. Rendered here rather than inside the button so the
          back gesture reaches `onRequestClose`. */}
      <ModalDivulgacion
        texto={(bloqueo.divulgando && divulgacionPara(bloqueo.divulgando)) || DIVULGACION_USO_DE_APPS}
        visible={bloqueo.divulgando !== null}
        onAceptar={() => void bloqueo.aceptarDivulgacion()}
        onRechazar={bloqueo.rechazarDivulgacion}
      />

      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-5 py-6">
      <View className="gap-2">
        <Texto estilo="titulo-grande">Bloquear apps</Texto>
        <Texto estilo="apoyo">
          Cuando abras una app bloqueada, te pedimos tres minutos de inglés
          hablado con el coach. Si no puedes hablar, diez preguntas.
        </Texto>
      </View>

      {bloqueo.fallo ? <Aviso mensaje={bloqueo.fallo} /> : null}

      <View className="gap-2.5">
        <Encabezado
          rotulo="Permisos"
          derecha={
            bloqueo.pasos.length > 0 ? (
              <Chip tono={bloqueo.listo ? 'ganado' : 'neutro'}>
                {concedidos} de {bloqueo.pasos.length}
              </Chip>
            ) : undefined
          }
        />

        {ordenar(bloqueo.pasos).map((paso) => (
          <ChipDePermiso key={paso.id} paso={paso} />
        ))}

        {/* A heading with nothing under it reads as a screen that
            failed to load — which is exactly how a wrong method name
            surfaced once. Every case now says something. */}
        {bloqueo.pasos.length === 0 ? (
          <Tarjeta variante="plana">
            <Texto estilo="apoyo">
              {bloqueo.sinPasos
                ? 'Este teléfono no pide permisos extra.'
                : 'No pudimos leer los permisos. Cierra y vuelve a abrir la app.'}
            </Texto>
          </Tarjeta>
        ) : null}

        {bloqueo.siguiente ? (
          <>
            {/* The button names what it will ask for. "Pedir el
                siguiente" told the learner nothing about what screen
                was about to open, which is why it read as a gamble. */}
            <Boton alTocar={() => void bloqueo.pedirSiguiente()}>
              {textoDelBoton(bloqueo.siguiente)}
            </Boton>

            {/* The way past a step this phone will not report.
                Reported from a Xiaomi: «Seguir viva en segundo plano»
                is read from the system's battery-optimization list,
                while MIUI's own «Permitir uso en segundo plano» is a
                different switch that does not write to it. The
                learner turns it on, Settings shows it on, and the app
                still reads it off — truthfully, because it is not the
                same setting.

                Without this the queue stopped there for good: the
                button kept naming that step, and the optional ones
                behind it could never be reached. One recommended step
                walled the whole setup.

                Flat and below, never beside: skipping is the lesser
                answer, and a learner who can grant it should. The
                line underneath says what it costs, because a skip
                offered without a consequence reads as "this does not
                matter", and then nobody grants it. */}
            {bloqueo.sePuedeOmitirSiguiente ? (
              <>
                <Boton variante="plano" alTocar={() => void bloqueo.omitirSiguiente()}>
                  Ya lo activé, o lo dejo así
                </Boton>
                <Texto estilo="apoyo" className="text-center">
                  Lo saltamos y seguimos. Si tu teléfono no nos deja verlo, el
                  bloqueo igual funciona: puede fallar si Android nos apaga.
                </Texto>
              </>
            ) : null}
          </>
        ) : todoRestringido ? (
          /* Permissions are pending but every one of them is
             restricted by the system, so there is nothing this app
             can ask for. Without this the heading sat above six
             ungranted rows and no button at all, which reads as a
             screen that failed — the same failure mode the empty
             list above already learned to avoid.

             Settings is the only way through, so the screen says so
             and opens it.

             A flat card and not a raised one: the thing to act on is
             the button under it, and this is the explanation of why
             there is no other way forward. */
          <Tarjeta variante="plana" className="gap-3">
            <Texto estilo="apoyo">
              Estos permisos los da Android, no la app. Ábrelos en los ajustes
              del teléfono y vuelve.
            </Texto>
            <Boton alTocar={() => void Linking.openSettings()}>
              Abrir los ajustes
            </Boton>
          </Tarjeta>
        ) : null}
      </View>

      <View className="gap-2.5">
        <Encabezado rotulo="Qué se bloquea" />

        {tarjetaDeEspera}

        {bloqueo.listo ? (
          <>
            {bloqueo.appsSeleccionadas === 0 ? (
              /* Nothing picked yet, so this is what the screen is for
                 and it gets the filled button — unless a permission is
                 still asking above.

                 `listo` counts only the required steps, so an optional
                 one left pending puts a permission button and this one
                 on screen together. Two filled buttons make neither of
                 them the answer, and the permission is the one the
                 learner is already looking at. */
              <Boton
                variante={bloqueo.siguiente ? 'contorno' : 'principal'}
                alTocar={alElegirApps}
              >
                Escoger apps
              </Boton>
            ) : (
              <Pressable
                onPress={alElegirApps}
                accessibilityRole="button"
                accessibilityLabel={`${resumen}. Cambiar`}
              >
                <Tarjeta className="flex-row items-center justify-between gap-3">
                  {/* "Bloqueada" only when the system says it is. The
                      screen used to say it on the strength of a selection
                      being saved, which is not the same thing and told a
                      learner they were protected when they were not. */}
                  <View className="flex-1 gap-0.5">
                    <Texto estilo="opcion" style={{ fontFamily: 'Inter_600SemiBold' }}>
                      {bloqueo.appsSeleccionadas === 1
                        ? '1 app'
                        : `${bloqueo.appsSeleccionadas} apps`}
                    </Texto>
                    <Texto estilo="apoyo">
                      {estado === 'bloqueadas'
                        ? 'Bloqueadas ahora'
                        : estado === 'horario-libre' && bloqueo.franja
                          ? textoDeHorarioLibre(bloqueo.franja)
                          : 'Escogidas, sin bloquear'}
                    </Texto>
                  </View>
                  <Texto estilo="cuerpo" className="text-acento-texto">
                    Cambiar
                  </Texto>
                </Tarjeta>
              </Pressable>
            )}

            {/* Lifting the block is reversible, and it has to be from
                here. «Lo escogido está bloqueado» is the rule, and
                `quitarTodo` is the one thing that breaks it: it leaves
                apps selected and unblocked. The only way back used to
                be a CHANGE in the picker — opening it and leaving
                without touching anything fires no `onSelectionChange`,
                so nothing re-applied and the learner was stuck with
                «2 apps, escogidas, sin bloquear» for good. Reported
                from a real phone.

                No flag records that the button was pressed, because
                the state already says it: selected apps and no block
                IS that situation, however it was reached — including a
                system that dropped the block on its own. */}
            {bloqueo.appsSeleccionadas > 0 ? (
              estado !== 'sin-bloquear' ? (
                /* Not `quitarTodo` directly: it waits ten minutes and
                   asks for the sentence (backend ADR 0060). Hidden
                   while that request is pending, because the card
                   above is already it. */
                esperandoQuitar ? null : (
                  <Boton
                    variante="plano"
                    alTocar={() => void espera.solicitar({ tipo: 'quitar-todo' })}
                  >
                    Quitar el bloqueo de todas
                  </Boton>
                )
              ) : (
                <>
                  <Boton variante="principal" alTocar={() => void bloqueo.aplicar()}>
                    Volver a bloquear
                  </Boton>
                  {/* The failure belongs next to the button that
                      caused it. There is an `Aviso` at the top of
                      this screen already, and it is why the first
                      version of this button looked dead: tapping it
                      failed, the card appeared a full screen above
                      the fold, and all the learner saw was the
                      layout shift down a little. Reported exactly
                      that way — «solo cambia el scroll, lo sube un
                      poco, pero no bloquea nada». */}
                  {bloqueo.fallo ? <Aviso mensaje={bloqueo.fallo} /> : null}
                </>
              )
            ) : null}
          </>
        ) : (
          /* Flat, because there is nothing to act on here: the action
             is the permission button above. */
          <Tarjeta variante="plana">
            <Texto estilo="apoyo">
              Primero los permisos de arriba. Sin ellos no podemos bloquear nada.
            </Texto>
          </Tarjeta>
        )}
      </View>

      {/* Only once the shield can work: free hours for a block that
          cannot go up are a setting with nothing to act on. */}
      {bloqueo.listo && bloqueo.franjaLeida ? (
        <EditorDeFranja
          key={JSON.stringify(bloqueo.franja)}
          franja={bloqueo.franja}
          alGuardar={guardarFranja}
        />
      ) : null}

      {/* Flat: the screen's own action is one of the buttons above,
          and a second outlined button at the bottom pulled the eye
          away from it. */}
      <Boton variante="plano" alTocar={alVolver}>
        Volver
      </Boton>
      </ScrollView>
    </>
  );
}
