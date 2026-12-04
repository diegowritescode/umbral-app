import { z } from 'zod';
import { pedir } from '@/core/http/cliente';
import { almacenPeaje } from '@/core/almacenamiento/peaje';
import { agregarAlBuzon, leerBuzon, vigentes } from '../model/buzon';

/**
 * What the phone tells the server about the shield (backend ADR 0061):
 * emergencies spent and the shield's gaps. Times and reasons only.
 * Which apps never travels; this feature never sees it.
 */

const recibido = z.unknown();

/** The shape the server accepts, field for field. */
export interface HuecoParaEnviar {
  readonly desde: number;
  readonly hasta: number | null;
  readonly motivo: string;
  readonly alcance?: 'otherProfiles';
}

export async function enviarHuecos(huecos: readonly HuecoParaEnviar[]): Promise<boolean> {
  if (huecos.length === 0) return true;
  const r = await pedir({ ruta: '/api/bloqueo/huecos', metodo: 'POST', cuerpo: { huecos }, esquema: recibido });
  return r.ok;
}

/**
 * Sends every emergency still in the box, oldest first, and keeps
 * whatever did not go. Stops at the first failure: with no connection,
 * one try is enough to know.
 */
export async function vaciarBuzon(ahora: number = Date.now()): Promise<void> {
  const pendientes = vigentes(leerBuzon(await almacenPeaje.leerAvisos<unknown>()), ahora);
  let enviados = 0;
  for (const fecha of pendientes) {
    const r = await pedir({
      ruta: '/api/bloqueo/eventos',
      metodo: 'POST',
      cuerpo: { tipo: 'emergencia', fecha },
      esquema: recibido,
    });
    if (!r.ok) break;
    enviados += 1;
  }
  await almacenPeaje.guardarAvisos(pendientes.slice(enviados));
}

/** An emergency was just spent: into the box, then try to send. */
export async function avisarEmergencia(ahora: number = Date.now()): Promise<void> {
  const pendientes = leerBuzon(await almacenPeaje.leerAvisos<unknown>());
  await almacenPeaje.guardarAvisos(agregarAlBuzon(pendientes, ahora));
  await vaciarBuzon(ahora);
}
