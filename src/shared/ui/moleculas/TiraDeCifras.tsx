import { View } from 'react-native';
import { Texto } from '../atomos/Texto';

/**
 * The row of figures under the profile header.
 *
 * The reference design's «Courses / Lessons / Words / Streak» strip.
 * Three or four at most: it works because each is one word and one
 * number, and a fifth turns it into a table.
 *
 * Hairlines between, not around. A bordered box here would compete
 * with the card above it.
 */
export function TiraDeCifras({
  cifras,
}: {
  cifras: ReadonlyArray<{ etiqueta: string; valor: string | number }>;
}) {
  if (cifras.length === 0) return null;

  return (
    <View className="flex-row items-stretch">
      {cifras.map((c, i) => (
        <View
          key={c.etiqueta}
          className={`flex-1 items-center gap-0.5 px-1 ${
            i > 0 ? 'border-l border-linea' : ''
          }`}
          /* Read as one phrase. Without this a screen reader says the
             number and the word as two unrelated items, and «7» on
             its own means nothing. */
          accessibilityRole="text"
          accessibilityLabel={`${c.valor} ${c.etiqueta}`}
        >
          <Texto estilo="titulo">{c.valor}</Texto>
          <Texto estilo="apoyo" className="text-center">
            {c.etiqueta}
          </Texto>
        </View>
      ))}
    </View>
  );
}
