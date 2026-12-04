import { pedir } from '@/core/http/cliente';
import { fichaVista, type CambiosDePerfil } from '../model/contrato';

export type { CambiosDePerfil, FichaVista } from '../model/contrato';

/**
 * The learner file's contract with the backend (ADR 0054, 0055).
 *
 * Three calls: read the file, save what the learner wrote or chose,
 * and turn «hoy más suave» on or off. The two writes answer with the
 * whole file, so the screen never has to guess what the server made
 * of a change.
 */

export function leerFicha() {
  return pedir({ ruta: '/api/ficha', esquema: fichaVista });
}

export function guardarPerfil(cambios: CambiosDePerfil) {
  return pedir({ ruta: '/api/ficha/perfil', metodo: 'PUT', cuerpo: cambios, esquema: fichaVista });
}

export function cambiarSuave(activo: boolean) {
  return pedir({ ruta: '/api/ficha/suave', metodo: 'POST', cuerpo: { activo }, esquema: fichaVista });
}
