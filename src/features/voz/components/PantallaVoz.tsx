import { useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Boton, Chip, Cifra, Encabezado, Progreso, Texto } from '@/shared/ui';
import type { Veredicto } from '../api/voz';
import type { FaseDeLaSesion } from '../hooks/useSesionDeVoz';
import type { EstadoDelMotor } from '../model/MotorDeVoz';
import { motivoLegible } from '../model/peaje-por-voz';
import { LISTO_SIGUE_HABLANDO } from '../model/progreso';
import type { Turno } from '../model/transcripcion';

/** A button offered once the call is over, named by what it does. */
export interface SalidaDeLaPantalla {
  readonly texto: string;
  readonly alTocar: () => void;
}

/** The counted way out, same shape as on the question toll. */
export interface EmergenciaEnPantalla {
  readonly texto: string;
  readonly disponible: boolean;
  readonly usar: () => void;
}

/**
 * The conversation screen.
 *
 * Three bands, top to bottom. The headline is the number: seconds of
 * the learner's own voice against the goal, with the bar under it,
 * because talking is the task. Below it the conversation as it
 * happens, the interlocutor's sentence growing word by word and the
 * learner's turn appearing as it is understood — two voices told apart
 * by weight and a small label, never by colour (ADR 0047). At the
 * bottom, what can be done now: hang up, or once closed, the way on.
 */
export function PantallaVoz({
  fase,
  motor,
  tema,
  segundos,
  objetivo,
  hablando,
  turnos,
  veredicto,
  fallo,
  alColgar,
  alSalir,
  alReintentar,
  alternativa,
  emergencia,
  minutosDeEmergencia,
  detalle,
  cumple = false,
  falta = null,
  alCompletar = null,
}: {
  fase: FaseDeLaSesion;
  motor: EstadoDelMotor;
  tema: string | null;
  segundos: number;
  objetivo: number | null;
  hablando: boolean;
  turnos: readonly Turno[];
  veredicto: Veredicto | null;
  fallo: string | null;
  alColgar: () => void;
  /** The way on, once closed. Absent on a toll that was not paid:
      there the only moves are trying again or the emergency. */
  alSalir: SalidaDeLaPantalla | null;
  /** A fresh call, offered when this one did not pass. */
  alReintentar?: SalidaDeLaPantalla | null;
  /** A second route after a failure, such as the question toll. */
  alternativa?: SalidaDeLaPantalla | null;
  emergencia?: EmergenciaEnPantalla | null;
  minutosDeEmergencia?: number;
  /** A small line under the header, for the lab: which voice, which model. */
  detalle?: string | null;
  /** The server says closing now would pass. Shown; never acted on alone. */
  cumple?: boolean;
  /** What is still missing, in one line, while it is not met. */
  falta?: string | null;
  /** Ending the call on purpose once it is met. Null in the lab, where Colgar is enough. */
  alCompletar?: SalidaDeLaPantalla | null;
}) {
  /* The server's word, not `segundos >= objetivo`: the number on screen
     is the server's too, but only the verdict's own rule knows about
     words and turns. */
  const cumplido = cumple;
  const cerrada = fase === 'terminada' || fase === 'fallo';
  const aprobada = veredicto?.aprobada === true;

  return (
    <SafeAreaView className="flex-1 bg-fondo" edges={['top', 'bottom']}>
      <View className="flex-1 gap-4 px-5 pt-5 pb-4">
        <Encabezado
          rotulo="Conversación"
          derecha={tema ? <Chip tono="acento">{tema}</Chip> : undefined}
        />

        {/* The headline. One large number beside a small grey unit, the
            bar confirming it: the hierarchy is size, the only colour is
            the one earned when the goal is reached. */}
        <View className="gap-2.5">
          <View className="flex-row items-end justify-between">
            <Cifra
              valor={segundos}
              unidad={`de ${objetivo ?? '…'} s hablando`}
              tono={cumplido ? 'ganado' : 'texto'}
            />
            <Texto estilo="apoyo">{estadoEnUnaLinea(fase, motor, hablando)}</Texto>
          </View>
          <Progreso
            hechas={Math.min(segundos, objetivo ?? segundos)}
            total={objetivo ?? Math.max(segundos, 1)}
            dicho={`${segundos} de ${objetivo ?? '…'} segundos hablando`}
          />
          {detalle ? <Texto estilo="apoyo">{detalle}</Texto> : null}
          {!cerrada && cumplido ? (
            <Texto estilo="apoyo" className="text-ganado">
              {LISTO_SIGUE_HABLANDO}
            </Texto>
          ) : !cerrada && falta ? (
            <Texto estilo="apoyo">{falta}</Texto>
          ) : null}
        </View>

        <Conversacion turnos={turnos} fase={fase} motor={motor} fallo={fallo} />

        {veredicto ? <Resumen veredicto={veredicto} /> : null}

        {/* A call that broke after it had started keeps its words in
            the card, so the reason goes below them. One that never
            started has nothing to show there but the reason itself:
            the card says it (see `Conversacion`). */}
        {fallo && turnos.length > 0 ? (
          <Texto estilo="apoyo" className="text-center text-alerta">
            {fallo}
          </Texto>
        ) : null}

        <View className="gap-3">
          {cerrada ? (
            <>
              {alSalir ? (
                <Boton variante={aprobada ? 'ganado' : 'principal'} alTocar={alSalir.alTocar}>
                  {alSalir.texto}
                </Boton>
              ) : null}
              {!aprobada && alReintentar ? (
                <Boton variante={alSalir ? 'contorno' : 'principal'} alTocar={alReintentar.alTocar}>
                  {alReintentar.texto}
                </Boton>
              ) : null}
              {!aprobada && alternativa ? (
                <Boton variante="contorno" alTocar={alternativa.alTocar}>
                  {alternativa.texto}
                </Boton>
              ) : null}
            </>
          ) : cumplido && alCompletar ? (
            <>
              {/* Met: the one move is to finish on purpose. Hanging up
                  and the question door are gone; the call stays open
                  for as long as the learner keeps talking. */}
              <Boton variante="ganado" alTocar={alCompletar.alTocar} cargando={fase === 'cerrando'}>
                {alCompletar.texto}
              </Boton>
            </>
          ) : (
            <>
              <Boton
                variante="contorno"
                alTocar={alColgar}
                cargando={fase === 'cerrando'}
                etiqueta="Colgar la llamada"
              >
                Colgar
              </Boton>
              {/* The other door, open from the start: somewhere one
                  cannot speak (a bus, a meeting) is not an emergency,
                  and the question block is the honest alternative. */}
              {alternativa ? (
                <Boton variante="plano" alTocar={alternativa.alTocar}>
                  {alternativa.texto}
                </Boton>
              ) : null}
            </>
          )}

          {/* The way out when there is a real reason, below everything
              else and never while the toll is already paid. It names
              what it costs before the tap, as on the question toll. */}
          {emergencia && !aprobada ? (
            <View className="gap-1.5 border-t border-linea pt-4">
              <Pressable
                onPress={emergencia.disponible ? emergencia.usar : undefined}
                disabled={!emergencia.disponible}
                accessibilityRole="button"
                accessibilityState={{ disabled: !emergencia.disponible }}
                className="min-h-toque justify-center"
              >
                <Texto
                  estilo="apoyo"
                  className={`text-center ${emergencia.disponible ? '' : 'opacity-40'}`}
                >
                  {emergencia.texto}
                </Texto>
              </Pressable>
              {emergencia.disponible && minutosDeEmergencia ? (
                <Texto estilo="apoyo" className="text-center">
                  {minutosDeEmergencia} minutos, sin hablar. Se cuenta.
                </Texto>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

/**
 * The transcript, newest at the bottom and kept there as it grows.
 *
 * White on the tinted background, which is how a card separates in
 * this system. The interlocutor's words carry the reading weight; the
 * learner's are lighter and labelled «Tú», because they are the echo of
 * what was understood, not the thing to read.
 */
function Conversacion({
  turnos,
  fase,
  motor,
  fallo,
}: {
  turnos: readonly Turno[];
  fase: FaseDeLaSesion;
  motor: EstadoDelMotor;
  fallo: string | null;
}) {
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    lista.current?.scrollToEnd({ animated: true });
  }, [turnos]);

  return (
    <View className="flex-1 rounded-tarjeta bg-capa px-4 py-3">
      {turnos.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-2 px-2">
          <Texto estilo="apoyo" className="text-center">
            {vacioEnUnaLinea(fase, motor)}
          </Texto>
          {/* The reason, where the eye already is. The first field
              report read «La llamada no llegó a empezar» and never saw
              the line under the card, so there is no second place. */}
          {(fase === 'fallo' || fase === 'terminada') && fallo ? (
            <Texto estilo="cuerpo" className="text-center text-alerta">
              {fallo}
            </Texto>
          ) : null}
        </View>
      ) : (
        <ScrollView
          ref={lista}
          contentContainerClassName="gap-3 py-1"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}
        >
          {turnos.map((turno, i) => (
            <View key={`${i}-${turno.autor}`} className="gap-0.5">
              <Texto estilo="rotulo">{turno.autor === 'usuario' ? 'Tú' : 'Coach'}</Texto>
              <Texto
                estilo={turno.autor === 'usuario' ? 'cuerpo' : 'opcion'}
                className={turno.autor === 'usuario' ? 'text-texto-apagado' : ''}
              >
                {turno.texto}
                {turno.parcial ? '…' : ''}
              </Texto>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function estadoEnUnaLinea(fase: FaseDeLaSesion, motor: EstadoDelMotor, hablando: boolean): string {
  if (fase === 'fallo') return 'Se cortó';
  if (fase === 'terminada') return 'Terminada';
  if (fase === 'cerrando') return 'Cerrando…';
  switch (motor) {
    case 'conectando':
      return 'Conectando…';
    case 'escuchando':
      return hablando ? 'Te oigo' : 'Te escucho';
    case 'hablando':
      return 'Escucha';
    case 'error':
      return 'Se cortó';
    default:
      return 'Preparando…';
  }
}

function vacioEnUnaLinea(fase: FaseDeLaSesion, motor: EstadoDelMotor): string {
  if (fase === 'fallo') return 'La llamada no llegó a empezar.';
  if (fase === 'terminada') return 'La llamada terminó.';
  if (motor === 'escuchando' || motor === 'hablando') return 'Lo que se diga aparece aquí.';
  return 'Abriendo la llamada…';
}

function Resumen({ veredicto }: { veredicto: Veredicto }) {
  return (
    <View className="items-center gap-1">
      <Texto estilo="titulo" className="text-center">
        {veredicto.aprobada ? 'Listo' : 'Terminaste'}
      </Texto>
      <Texto estilo="apoyo">
        {veredicto.segundosDeVoz} s de voz · {veredicto.palabrasDistintas} palabras distintas ·{' '}
        {veredicto.turnosUsuario} turnos
      </Texto>
      {veredicto.aprobada ? (
        <Texto estilo="apoyo" className="text-ganado">
          Vale por {veredicto.minutosLiberados} minutos
        </Texto>
      ) : (
        <Texto estilo="apoyo" className="text-center">
          {motivoLegible(veredicto.motivo)}
        </Texto>
      )}
    </View>
  );
}
