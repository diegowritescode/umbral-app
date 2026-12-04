/**
 * The shield's gaps, as the module reports them (backend ADR 0061).
 *
 * `getEnforcementGaps` gives times, a reason and a scope. Nothing about
 * which apps: the module does not give JavaScript package names. This
 * file only renames and checks; sending is `proteccion`'s job, because
 * this feature makes no requests (`el-uso-no-viaja`).
 */

/** How far back the phone looks on every launch. A week and a day, so the report's week is always covered. */
export const HUECOS_DESDE_MS = 8 * 24 * 60 * 60 * 1000;

/** The server takes at most this many per request. */
export const HUECOS_MAXIMOS = 100;

const MOTIVOS = new Set(['stoppedByUser', 'permissionRevoked', 'killedBySystem', 'authorizationRevoked', 'unknown']);

export interface HuecoDelEscudo {
  readonly desde: number;
  readonly hasta: number | null;
  readonly motivo: string;
  readonly alcance?: 'otherProfiles';
}

/**
 * From the module's shape to the server's: exactly four fields, no
 * more (the server refuses any other). Anything malformed is dropped;
 * past the cap, the newest are kept.
 */
export function aHuecos(crudos: unknown): HuecoDelEscudo[] {
  if (!Array.isArray(crudos)) return [];
  const validos: HuecoDelEscudo[] = [];
  for (const c of crudos) {
    if (!c || typeof c !== 'object') continue;
    const g = c as { from?: unknown; to?: unknown; reason?: unknown; scope?: unknown };
    if (typeof g.from !== 'number' || !Number.isFinite(g.from)) continue;
    if (g.to !== null && (typeof g.to !== 'number' || g.to < g.from)) continue;
    const motivo = typeof g.reason === 'string' && MOTIVOS.has(g.reason) ? g.reason : 'unknown';
    validos.push({
      desde: Math.round(g.from),
      hasta: g.to === null ? null : Math.round(g.to as number),
      motivo,
      ...(g.scope === 'otherProfiles' ? { alcance: 'otherProfiles' as const } : {}),
    });
  }
  return validos.sort((a, b) => a.desde - b.desde).slice(-HUECOS_MAXIMOS);
}
