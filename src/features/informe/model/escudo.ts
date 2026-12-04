import type { EscudoDelInforme } from '../api/esquemas';

/**
 * The shield's week, in the learner's words (backend ADR 0061).
 *
 * Plain counts, no sermon: an emergency is an exit the app offers, and
 * lowering protection was their own decision after the wait and the
 * sentence. Gaps come with what to check, because most are the phone's
 * doing, not theirs. Pure: every sentence is tested here.
 */

function veces(n: number): string {
  return n === 1 ? '1 vez' : `${n} veces`;
}

export function hayAlgoDelEscudo(e: EscudoDelInforme): boolean {
  return e.emergencias + e.desactivaciones + e.huecos > 0 || e.minutosSoloOtrosPerfiles > 0;
}

export function lineaDeEmergencias(e: EscudoDelInforme): string | null {
  if (e.emergencias === 0) return null;
  return e.emergencias === 1 ? 'Usaste 1 emergencia.' : `Usaste ${e.emergencias} emergencias.`;
}

export function lineaDeDesactivaciones(e: EscudoDelInforme): string | null {
  if (e.desactivaciones === 0) return null;
  const { quitarTodo, horario, apps } = e.desactivacionesPorMotivo;
  const que = [
    quitarTodo > 0 ? `quitaste el bloqueo de todas${quitarTodo > 1 ? ` (${quitarTodo})` : ''}` : null,
    horario > 0 ? `cambiaste el horario libre${horario > 1 ? ` (${horario})` : ''}` : null,
    apps > 0 ? `soltaste apps${apps > 1 ? ` (${apps})` : ''}` : null,
  ].filter((x): x is string => x !== null);
  const detalle = que.length === 0 ? '' : `: ${que.length === 1 ? que[0] : `${que.slice(0, -1).join(', ')} y ${que[que.length - 1]}`}`;
  return `Bajaste la protección ${veces(e.desactivaciones)}${detalle}.`;
}

export function lineaDeHuecos(e: EscudoDelInforme): string | null {
  if (e.huecos === 0) return null;
  const tiempo = e.tiempoSinEscudo || `${e.minutosSinEscudo} min`;
  const delTelefono = e.huecos - e.huecosPorElUsuario;
  const base = `El escudo faltó ${tiempo} (${veces(e.huecos)}).`;
  if (delTelefono > 0) return `${base} Revisa que Umbral pueda seguir en segundo plano.`;
  return `${base} Fue al apagar el bloqueo o quitar un permiso.`;
}

export function lineaDeOtrosPerfiles(e: EscudoDelInforme): string | null {
  if (e.minutosSoloOtrosPerfiles === 0) return null;
  const tiempo = e.tiempoSoloOtrosPerfiles || `${e.minutosSoloOtrosPerfiles} min`;
  return `Las copias de apps quedaron sin escudo ${tiempo}. Revisa «Reaccionar al instante».`;
}

/** Every line, in order, without the empty ones. */
export function lineasDelEscudo(e: EscudoDelInforme): string[] {
  return [lineaDeEmergencias(e), lineaDeDesactivaciones(e), lineaDeHuecos(e), lineaDeOtrosPerfiles(e)].filter(
    (x): x is string => x !== null,
  );
}
