import type { ResumenDeHoy } from '../api/voz';

/**
 * How today reads on the home screen. Pure, so the wording is testable.
 */
export function tituloDeHoy(hoy: ResumenDeHoy): string {
  if (hoy.aprobados > 0) return 'Peaje de hoy pagado';
  if (hoy.peajes > 0) return 'Peaje de hoy sin terminar';
  return 'Hoy todavía no has hablado';
}

export function minutosHablados(segundos: number): string {
  if (segundos < 60) return segundos <= 0 ? 'Nada hablado hoy' : `${segundos} s hablados hoy`;
  return `${Math.floor(segundos / 60)} min hablados hoy`;
}

export function textoDeRacha(dias: number): string | null {
  if (dias <= 0) return null;
  return dias === 1 ? '1 día seguido' : `${dias} días seguidos`;
}
