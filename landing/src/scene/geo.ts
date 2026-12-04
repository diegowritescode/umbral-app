// Shared low-poly building blocks: chamfered boxes and cached flat-shaded materials.
import {
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  MeshStandardMaterial,
  Shape,
} from "three";

const mats = new Map<string, MeshStandardMaterial>();

export function mat(color: string, opts: { rough?: number; metal?: number; opacity?: number; emissive?: string } = {}) {
  const key = `${color}|${opts.rough ?? 0.92}|${opts.metal ?? 0}|${opts.opacity ?? 1}|${opts.emissive ?? ""}`;
  let m = mats.get(key);
  if (!m) {
    m = new MeshStandardMaterial({
      color: new Color(color),
      roughness: opts.rough ?? 0.92,
      metalness: opts.metal ?? 0,
      flatShading: true,
      transparent: (opts.opacity ?? 1) < 1,
      opacity: opts.opacity ?? 1,
      emissive: opts.emissive ? new Color(opts.emissive) : new Color("#000000"),
    });
    mats.set(key, m);
  }
  return m;
}

const boxes = new Map<string, BufferGeometry>();

/** A box with chamfered vertical edges, centered on the origin. */
export function chamferBox(w: number, h: number, d: number, r = 0.04) {
  const key = `${w}|${h}|${d}|${r}`;
  const g = boxes.get(key);
  if (g) return g;
  const s = new Shape();
  const x = w / 2 - r;
  const z = d / 2 - r;
  s.moveTo(-x, -d / 2);
  s.lineTo(x, -d / 2);
  s.lineTo(w / 2, -z);
  s.lineTo(w / 2, z);
  s.lineTo(x, d / 2);
  s.lineTo(-x, d / 2);
  s.lineTo(-w / 2, z);
  s.lineTo(-w / 2, -z);
  s.closePath();
  const e = new ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: 0, bevelSegments: 1 });
  e.rotateX(-Math.PI / 2);
  e.translate(0, -(h - 2 * r) / 2, 0);
  e.computeVertexNormals();
  boxes.set(key, e);
  return e;
}

/** A plastic bottle turned on a lathe, about 24 cm tall, base at y = 0. */

const tiles = new Map<string, BufferGeometry>();

/** A square with round corners, `d` deep, facing +z and centred on the origin: an app icon. */
export function roundTile(s: number, d: number, r: number) {
  const key = `${s}|${d}|${r}`;
  const g = tiles.get(key);
  if (g) return g;
  const h = s / 2;
  const sh = new Shape();
  sh.moveTo(-h + r, -h);
  sh.lineTo(h - r, -h);
  sh.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false);
  sh.lineTo(h, h - r);
  sh.absarc(h - r, h - r, r, 0, Math.PI / 2, false);
  sh.lineTo(-h + r, h);
  sh.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false);
  sh.lineTo(-h, -h + r);
  sh.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  const e = new ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1, curveSegments: 5 });
  e.translate(0, 0, -d / 2);
  e.computeVertexNormals();
  tiles.set(key, e);
  return e;
}
