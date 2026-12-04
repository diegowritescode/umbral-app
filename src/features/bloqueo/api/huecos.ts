import { nativo } from './nativo';
import { aHuecos, HUECOS_DESDE_MS, type HuecoDelEscudo } from '../model/huecos';

/**
 * The shield's gaps of the last eight days, ready to send. Empty when
 * the module cannot answer (Expo Go, web, an older build): no gaps
 * known is not a gap.
 */
export async function leerHuecos(ahora: number = Date.now()): Promise<HuecoDelEscudo[]> {
  const r = await nativo.huecos(ahora - HUECOS_DESDE_MS);
  return r.ok ? aHuecos(r.valor) : [];
}
