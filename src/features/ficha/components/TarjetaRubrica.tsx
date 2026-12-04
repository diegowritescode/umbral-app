import { View } from 'react-native';
import { Chip, Tarjeta, Texto } from '@/shared/ui';
import type { RubricasDeLaFicha } from '../model/contrato';
import {
  AVISO_RUBRICA,
  criteriosVisibles,
  lineaDeAcuerdo,
  lineaDeConfianza,
  rastroDeNiveles,
  SIN_RUBRICA,
  subtituloDelNivel,
  textoDeFecha,
  textoDelNivel,
} from '../model/rubrica';

/**
 * The CEFR estimate of the latest rated call (ADR 0062): the level,
 * how the two opinions agreed, and each criterion with what the
 * learner actually said that backs it. Vertical on purpose: a quote
 * next to a chip does not fit on a 384dp phone.
 */
export function TarjetaRubrica({ rubrica }: { rubrica: RubricasDeLaFicha | null }) {
  if (!rubrica) {
    return (
      <Tarjeta variante="plana">
        <Texto estilo="apoyo">{SIN_RUBRICA}</Texto>
      </Tarjeta>
    );
  }
  const r = rubrica.ultima;
  const confianza = lineaDeConfianza(r);
  const rastro = rastroDeNiveles(rubrica);

  return (
    <Tarjeta variante="plana" className="gap-3">
      <View className="gap-0.5">
        <Texto estilo="apoyo">De tu {textoDeFecha(r.fecha)}</Texto>
        <Texto estilo="titulo">{textoDelNivel(r)}</Texto>
        <Texto estilo="cuerpo">{subtituloDelNivel(r)}</Texto>
      </View>
      <Texto estilo="apoyo">{lineaDeAcuerdo(r)}</Texto>
      {confianza ? <Texto estilo="apoyo">{confianza}</Texto> : null}
      {rastro ? <Texto estilo="apoyo">Tus últimas evaluaciones: {rastro}</Texto> : null}

      {criteriosVisibles(r).map((c) => (
        <View key={c.clave} className="gap-1">
          <View className="flex-row items-center justify-between gap-3">
            <Texto estilo="cuerpo" className="flex-1">
              {c.nombre}
            </Texto>
            <Chip tono={c.nivel === '—' ? 'neutro' : 'acento'}>{c.nivel}</Chip>
          </View>
          {c.cita ? <Texto estilo="apoyo">«{c.cita}»</Texto> : null}
          <Texto estilo="apoyo">{c.razon}</Texto>
        </View>
      ))}

      <Texto estilo="apoyo">{AVISO_RUBRICA}</Texto>
    </Tarjeta>
  );
}
