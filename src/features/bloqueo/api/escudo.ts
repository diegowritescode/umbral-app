import { nativo } from './nativo';
import { ACCION_PRINCIPAL, ACCION_SECUNDARIA, TEXTOS_DEL_ESCUDO } from '../model/escudo';

/**
 * Hands the shield its texts and buttons.
 *
 * The native side keeps them until told otherwise. They used to be
 * sent only when a block was applied, so an APK installed over the
 * old one kept the old shield: reported from a real phone on
 * 4 Dec 2026, the new build still said «Resolverlas». Now it is also
 * sent at every launch (root layout); it is cheap and idempotent.
 */
export async function refrescarEscudo(): Promise<void> {
  await nativo.configurarEscudo(TEXTOS_DEL_ESCUDO);
  await nativo.accionesDelEscudo({
    primaryAction: ACCION_PRINCIPAL,
    secondaryAction: ACCION_SECUNDARIA,
  });
}
