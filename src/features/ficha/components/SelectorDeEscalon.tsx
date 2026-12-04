import { Pressable, View } from 'react-native';
import { Texto } from '@/shared/ui';
import { ESCALONES, nombreDeEscalon } from '../model/ficha';

/**
 * Automatic, or one of the five rungs, as a radio list.
 *
 * Vertical on purpose: six options with a name and a line each do not
 * fit in a row on a 384dp phone, and a truncated rung name is a choice
 * the learner cannot read. Tapping saves at once; there is nothing to
 * confirm about a choice that can be undone with the next tap.
 */
export function SelectorDeEscalon({
  elegido,
  automatico,
  ocupado,
  alElegir,
}: {
  elegido: number | null;
  automatico: number;
  ocupado: boolean;
  alElegir: (escalon: number | null) => void;
}) {
  const opciones: { valor: number | null; titulo: string; detalle: string }[] = [
    {
      valor: null,
      titulo: 'Automático',
      detalle: `Umbral elige según tus llamadas. Hoy: ${automatico} · ${nombreDeEscalon(automatico)}.`,
    },
    ...ESCALONES.map((e) => ({ valor: e.numero, titulo: `${e.numero} · ${e.nombre}`, detalle: e.descripcion })),
  ];

  return (
    <View accessibilityRole="radiogroup" className="gap-1">
      {opciones.map((o) => {
        const marcado = o.valor === elegido;
        return (
          <Pressable
            key={o.titulo}
            onPress={() => {
              if (!marcado) alElegir(o.valor);
            }}
            disabled={ocupado}
            accessibilityRole="radio"
            accessibilityState={{ checked: marcado, disabled: ocupado }}
            accessibilityLabel={`${o.titulo}. ${o.detalle}`}
            className={`min-h-toque flex-row items-center gap-3 rounded-medio px-3 py-2.5 ${
              marcado ? 'bg-acento-suave' : ''
            }`}
          >
            <View
              className={`h-5 w-5 items-center justify-center rounded-pildora border-2 ${
                marcado ? 'border-acento' : 'border-borde-control'
              }`}
            >
              {marcado ? <View className="h-2.5 w-2.5 rounded-pildora bg-acento" /> : null}
            </View>
            <View className="flex-1 gap-0.5">
              <Texto estilo="cuerpo">{o.titulo}</Texto>
              <Texto estilo="apoyo">{o.detalle}</Texto>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
