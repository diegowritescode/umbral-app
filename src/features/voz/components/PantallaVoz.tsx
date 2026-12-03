import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Boton, Chip, Cifra, Encabezado, Texto } from '@/shared/ui';
import type { Veredicto } from '../api/voz';
import type { FaseDeLaSesion } from '../hooks/useSesionDeVoz';
import type { EstadoDelMotor } from '../model/MotorDeVoz';
import { motivoLegible } from '../model/peaje-por-voz';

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
 * The call, on screen.
 *
 * Three things and a button: where the call is, in words a learner
 * reads in a glance; how many seconds they have spoken against the
 * goal, as the one big number; and the topic, as a short label so
 * they know what to talk about when they go blank.
 *
 * Nothing in English that could be read aloud. The interlocutor's
 * sentences never appear here — reading English off a screen is not
 * speaking it, and a transcript on screen is what a learner would read
 * back to pay the toll without talking. The one exception is behind
 * `__DEV__`: the learner's own last sentence, small and grey, so a
 * developer can see whether the provider heard what was said.
 */

export function PantallaVoz({
  fase,
  motor,
  tema,
  segundos,
  objetivo,
  hablando,
  veredicto,
  fallo,
  ultimaDelUsuario,
  alColgar,
  alSalir,
  alReintentar,
  alternativa,
  emergencia,
  minutosDeEmergencia,
}: {
  fase: FaseDeLaSesion;
  motor: EstadoDelMotor;
  tema: string | null;
  segundos: number;
  /** Null until the session answers; the figure then reads «de … segundos». */
  objetivo: number | null;
  hablando: boolean;
  veredicto: Veredicto | null;
  fallo: string | null;
  ultimaDelUsuario: string | null;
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
}) {
  const cumplido = objetivo !== null && segundos >= objetivo;
  const cerrada = fase === 'terminada' || fase === 'fallo';
  const aprobada = veredicto?.aprobada === true;

  return (
    <SafeAreaView className="flex-1 bg-fondo" edges={['top', 'bottom']}>
      <View className="flex-1 gap-6 px-5 py-5">
        <Encabezado
          rotulo="Conversación"
          derecha={tema ? <Chip tono="acento">{tema}</Chip> : undefined}
        />

        <View className="flex-1 items-center justify-center gap-6">
          <Texto estilo="titulo-grande" className="text-center">
            {titular(fase, motor, veredicto)}
          </Texto>

          <Cifra
            valor={segundos}
            unidad={`de ${objetivo ?? '…'} segundos`}
            tono={cumplido ? 'ganado' : 'texto'}
          />

          {/* One quiet line under the number: whether the microphone
              is picking you up right now. It is the feedback that
              tells a learner the counter is alive. */}
          {fase === 'en-llamada' ? (
            <Texto estilo="apoyo">{hablando ? 'Te estoy oyendo' : 'Cuando quieras'}</Texto>
          ) : null}

          {veredicto ? <Resumen veredicto={veredicto} /> : null}

          {fallo ? (
            <Texto estilo="apoyo" className="text-center text-alerta">
              {fallo}
            </Texto>
          ) : null}

          {__DEV__ && ultimaDelUsuario ? (
            <Texto estilo="apoyo" className="text-center">
              {ultimaDelUsuario}
            </Texto>
          ) : null}
        </View>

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
          ) : (
            <Boton
              variante="contorno"
              alTocar={alColgar}
              cargando={fase === 'cerrando'}
              etiqueta="Colgar la llamada"
            >
              Colgar
            </Boton>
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

/** The state, in one line a learner reads without thinking. */
function titular(fase: FaseDeLaSesion, motor: EstadoDelMotor, veredicto: Veredicto | null): string {
  if (fase === 'fallo') return 'Se cortó';
  if (fase === 'terminada') return veredicto?.aprobada ? 'Listo' : 'Terminaste';
  if (fase === 'cerrando') return 'Cerrando…';
  if (fase === 'preparando' && motor === 'inactivo') return 'Preparando…';

  switch (motor) {
    case 'conectando':
      return 'Conectando…';
    case 'escuchando':
      return 'Habla, te escucho';
    case 'hablando':
      return 'Escucha';
    case 'error':
      return 'Se cortó';
    default:
      return 'Preparando…';
  }
}

/**
 * What the server made of the call. Numbers, not praise: the verdict
 * is the server's and this only reads it back.
 */
function Resumen({ veredicto }: { veredicto: Veredicto }) {
  return (
    <View className="items-center gap-1">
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
