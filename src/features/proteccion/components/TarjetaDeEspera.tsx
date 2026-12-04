import { useState } from 'react';
import { View } from 'react-native';
import { Boton, Tarjeta, Texto } from '@/shared/ui';
import { useFrase } from '../hooks/useFrase';
import type { Espera } from '../hooks/useEspera';
import { FRASE_DE_SALIDA, textoDeFaltan, textoDeHora } from '../model/espera';

/**
 * The pending request to lower protection: the wait, then the sentence
 * (backend ADR 0060).
 *
 * Says what will be lowered, when it can be, and how to stop it. The
 * sentence is shown word for word, because it has to be said word for
 * word: the server accepts no paraphrase.
 */
export function TarjetaDeEspera<A>({
  espera,
  titulo,
}: {
  espera: Espera<A>;
  /** What will be lowered, in the caller's words. */
  titulo: string;
}) {
  const { solicitud, fase, aviso } = espera;

  if (!solicitud || !fase) {
    return aviso ? (
      <Tarjeta variante="plana">
        <Texto estilo="apoyo">{aviso}</Texto>
      </Tarjeta>
    ) : null;
  }

  return (
    <Tarjeta className="gap-3">
      <Texto estilo="opcion" style={{ fontFamily: 'Inter_600SemiBold' }}>
        {titulo}
      </Texto>

      {fase.fase === 'esperando' ? (
        <Texto estilo="apoyo" accessibilityLiveRegion="polite">
          {`Podrás hacerlo a las ${textoDeHora(fase.listaEn)}. ${textoDeFaltan(fase.faltanMs)}.`}
        </Texto>
      ) : fase.fase === 'lista' ? (
        <DecirLaFrase espera={espera} venceEn={fase.venceEn} />
      ) : null}

      <Boton variante="plano" alTocar={() => void espera.cancelar()}>
        Mejor no, dejarlo como está
      </Boton>
    </Tarjeta>
  );
}

type Paso = 'quieto' | 'grabando' | 'enviando';

function DecirLaFrase<A>({ espera, venceEn }: { espera: Espera<A>; venceEn: number }) {
  const frase = useFrase();
  const [paso, setPaso] = useState<Paso>('quieto');
  const [respuesta, setRespuesta] = useState<string | null>(null);

  /* One flow from the tap to the answer: `grabar` resolves when the
     recording ends, by «Terminar» or by the ten-second cap. */
  const empezar = async () => {
    setRespuesta(null);
    setPaso('grabando');
    const grabacion = await frase.grabar();
    if (!grabacion) {
      setPaso('quieto');
      return;
    }
    setPaso('enviando');
    const r = await espera.confirmar(grabacion.uri, grabacion.duracionMs);
    setPaso('quieto');
    if ('fallo' in r) setRespuesta(r.fallo);
    else if (!r.coincide) {
      setRespuesta(
        r.transcripcion
          ? `Escuchamos: «${r.transcripcion}». Tiene que ser la frase exacta, en inglés.`
          : 'No escuchamos nada. Habla cerca del teléfono e intenta de nuevo.',
      );
    }
  };

  return (
    <View className="gap-3">
      <Texto estilo="apoyo">Ya puedes. Di en voz alta, en inglés:</Texto>
      <Texto estilo="pregunta">{`«${FRASE_DE_SALIDA}»`}</Texto>

      {paso === 'grabando' ? (
        <Boton alTocar={() => void frase.terminar()}>{`Terminar (${frase.segundos} s)`}</Boton>
      ) : (
        <Boton cargando={paso === 'enviando'} alTocar={() => void empezar()}>
          Grabar la frase
        </Boton>
      )}

      {respuesta || frase.fallo ? (
        <Texto estilo="apoyo" accessibilityLiveRegion="polite">
          {respuesta ?? frase.fallo}
        </Texto>
      ) : null}

      <Texto estilo="apoyo">{`Vale hasta las ${textoDeHora(venceEn)}.`}</Texto>
    </View>
  );
}
