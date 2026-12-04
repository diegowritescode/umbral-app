import { useState } from 'react';
import { View } from 'react-native';
import { Boton, Encabezado, Tarjeta, Texto } from '@/shared/ui';
import {
  FRANJA_POR_DEFECTO,
  formatoHora,
  liberaMasTiempo,
  moverHora,
  problemaDeFranja,
  textoDeFranja,
  type FranjaLibre,
  type Hora,
} from '../model/franja';

/**
 * The free hours: when the shield is off every day (backend ADR 0059).
 *
 * A draft and a save button rather than applying on every tap: each
 * application stops and restarts the native schedule, and a window
 * that passes through an invalid shape on its way to the one the
 * learner wants (start and end on the same half hour) must never
 * reach the phone.
 *
 * The parent keys it by the saved window, so a save starts a fresh
 * draft from what was stored instead of syncing state in an effect.
 *
 * Half-hour steps. Nobody's mornings are planned to the minute, and
 * two buttons are faster to hit on a moving motorbike's handlebar
 * than a time picker.
 */
export function EditorDeFranja({
  franja,
  alGuardar,
}: {
  franja: FranjaLibre | null;
  alGuardar: (nueva: FranjaLibre | null) => Promise<void>;
}) {
  const [borrador, setBorrador] = useState<FranjaLibre | null>(franja);
  const [guardando, setGuardando] = useState(false);

  const cambiado = JSON.stringify(borrador) !== JSON.stringify(franja);
  const problema = borrador ? problemaDeFranja(borrador) : null;

  const guardar = async () => {
    setGuardando(true);
    try {
      await alGuardar(borrador);
    } finally {
      setGuardando(false);
    }
  };

  const mover = (lado: 'desde' | 'hasta', pasos: number) => {
    if (!borrador) return;
    setBorrador({ ...borrador, [lado]: moverHora(borrador[lado], pasos) });
  };

  return (
    <View className="gap-2.5">
      <Encabezado rotulo="Horario sin bloqueo" />
      <Tarjeta variante="plana" className="gap-3">
        <Texto estilo="apoyo">{textoDeFranja(borrador)}</Texto>

        {borrador ? (
          <>
            <FilaDeHora
              rotulo="Desde"
              hora={borrador.desde}
              alMover={(p) => mover('desde', p)}
            />
            <FilaDeHora
              rotulo="Hasta"
              hora={borrador.hasta}
              alMover={(p) => mover('hasta', p)}
            />
          </>
        ) : null}

        {problema ? <Texto estilo="apoyo">{problema}</Texto> : null}

        {/* Said before the tap, so the wait is not a surprise. */}
        {cambiado && !problema && liberaMasTiempo(franja, borrador) ? (
          <Texto estilo="apoyo">
            Esto deja más tiempo sin bloqueo: pide 10 minutos de espera y decir la frase.
          </Texto>
        ) : null}

        {cambiado ? (
          <Boton
            variante="contorno"
            cargando={guardando}
            deshabilitado={problema !== null}
            alTocar={() => void guardar()}
          >
            Guardar horario
          </Boton>
        ) : null}

        <Boton
          variante="plano"
          alTocar={() => setBorrador(borrador ? null : (franja ?? FRANJA_POR_DEFECTO))}
        >
          {borrador ? 'Bloquear todo el día' : 'Poner un horario libre'}
        </Boton>
      </Tarjeta>
    </View>
  );
}

function FilaDeHora({
  rotulo,
  hora,
  alMover,
}: {
  rotulo: string;
  hora: Hora;
  alMover: (mediasHoras: number) => void;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Texto estilo="cuerpo">{rotulo}</Texto>
      <View className="flex-row items-center gap-2">
        <Boton
          variante="contorno"
          tamano="compacto"
          ancho={false}
          etiqueta={`${rotulo}: media hora antes`}
          alTocar={() => alMover(-1)}
        >
          −
        </Boton>
        <Texto
          estilo="opcion"
          className="min-w-[52px] text-center"
          style={{ fontFamily: 'Inter_600SemiBold' }}
          accessibilityLabel={`${rotulo} las ${formatoHora(hora)}`}
        >
          {formatoHora(hora)}
        </Texto>
        <Boton
          variante="contorno"
          tamano="compacto"
          ancho={false}
          etiqueta={`${rotulo}: media hora después`}
          alTocar={() => alMover(1)}
        >
          +
        </Boton>
      </View>
    </View>
  );
}
