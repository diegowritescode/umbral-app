import type { ResumenDeHoy } from '../api/voz';

/**
 * How today reads on the home screen. Pure, so the wording is testable.
 *
 * A toll is not a daily thing: every one paid opens fifteen minutes of
 * use in each blocked app, and the shield comes back when they run
 * out. So the title counts tolls instead of calling one "today's".
 */
export function tituloDeHoy(hoy: ResumenDeHoy): string {
  if (hoy.aprobados === 1) return '1 peaje pagado hoy';
  if (hoy.aprobados > 1) return `${hoy.aprobados} peajes pagados hoy`;
  if (hoy.peajes > 0) return 'Ningún peaje pagado hoy';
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
