import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Boton, Tarjeta, Texto } from '@/shared/ui';
import { useBloqueo } from '../hooks/useBloqueo';
import { textoDeSaldos, type AppConSaldo } from '../model/saldos';

/**
 * The earned time, when there is any.
 *
 * The first version read `getRemainingUnlockSeconds`, a single
 * whole-block number — and said 15 while Instagram had 0, because
 * answering for a second app had replaced the first app's budget
 * rather than adding to it.
 *
 * Then each app got its own grant, and this showed what was granted
 * rather than counting down, because the module cannot report what is
 * left on a targeted one.
 *
 * Two sessions on a real phone killed that figure for good. It said
 * 15 after the fifteen were spent and Instagram was shielded again.
 * An attempt to gate it on `isBlocked()` then hid Facebook's live
 * time too, because that call is "whether ANYTHING is shielded" — the
 * whole block, not one app.
 *
 * So the minutes are gone, by decision. Nothing available here knows
 * how much is left in any app, and a figure that only ever repeats
 * itself is worse than none: it invites the arithmetic it cannot
 * support. The card now says which apps have time and admits it
 * cannot say how much.
 *
 * This is also the validated design's «Tienes tiempo» card, and there
 * is one of them rather than two. That card's subject is this
 * component's subject exactly, and a second card beside it would have
 * to re-read the same per-app balances through the same `AppState`
 * listener to say the same thing — two places to get the number wrong
 * instead of one. So the accent panel moved in here.
 */
export function AvisoDeTiempo({ alGanarMas }: { alGanarMas?: () => void }) {
  const bloqueo = useBloqueo();
  const [saldos, setSaldos] = useState<readonly AppConSaldo[]>([]);

  useEffect(() => {
    let vivo = true;

    const leer = async () => {
      const s = await bloqueo.leerSaldos();
      if (vivo) setSaldos(s);
    };

    void leer();

    /* Coming back from a blocked app is when this changed. */
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void leer();
    });

    return () => {
      vivo = false;
      suscripcion.remove();
    };
    /* `bloqueo` is rebuilt every render; depending on it would loop. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Still the gate on rendering at all, so «no earned time» stays one
     decision made in one place. */
  const texto = textoDeSaldos(saldos);
  if (!texto) return null;

  return (
    <Tarjeta variante="acento" className="gap-3">
      {/* No figure. There was one, and it never moved: it read 15
          while seven of the fifteen had already gone, because nothing
          updates it and the module cannot be asked. A number that
          only ever repeats itself teaches the learner the app lies,
          where this sentence just says less. */}
      <Texto estilo="rotulo">{texto}</Texto>
      <Texto estilo="apoyo">
        Cada app tiene su propio tiempo y solo corre cuando estás adentro. No
        sabemos cuánto te queda en cada una: lo sabrás cuando vuelva el bloqueo.
        A medianoche se van.
      </Texto>
      {/* Only when the screen said where more time comes from. A
          caller that cannot offer the toll — or is the toll — gets the
          card without a button rather than a button that loops. */}
      {alGanarMas ? (
        <Boton variante="contorno" alTocar={alGanarMas}>
          Ganar más tiempo
        </Boton>
      ) : null}
    </Tarjeta>
  );
}
