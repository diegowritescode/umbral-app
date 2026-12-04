// Where everything is at story time t (0 to 5, see story.ts): the camera, the phone's screen, the
// three bars of the voice and the passage through the threshold. All of it is a pure function of
// t, so scrolling back plays the story backwards exactly.
import { Vector3 } from "three";
import { ease, seg, smooth } from "../story";

// ---------- The diorama ----------
// The doorway is Umbral's mark in stone: an arch open at the bottom. Its opening is 1.2 wide and
// 1.6 tall; the three bars of the voice float inside it, short, tall, short, as in the logo.
export const ARCH = new Vector3(0.45, 0, -0.45);
export const ARCH_INNER_W = 1.2;
export const ARCH_LEG = 0.3;
export const ARCH_SPRING = 1.0; // height where the round top starts
export const ARCH_DEPTH = 0.34;
export const BAR_CENTER_Y = 0.86;
export const BARS = [
  { x: -0.34, len: 0.5 },
  { x: 0, len: 1.06 },
  { x: 0.34, len: 0.5 },
];
export const BAR_R = 0.085;

export const PHONE = new Vector3(-1.02, 0.66, 0.72);
export const PHONE_YAW = 0.42;
export const PHONE_TILT = -0.08;

// ---------- The voice ----------
const CALL_A = 3.1;
const CALL_B = 3.86;
export const TARGET_S = 180;

/** Seconds of voice the server has counted. */
export const secondsAt = (t: number) => Math.round(TARGET_S * seg(t, CALL_A, CALL_B));

/** How full each bar is: one bar per minute, left, centre, right. */
export function barFill(t: number, i: number) {
  return Math.min(1, Math.max(0, (TARGET_S * seg(t, CALL_A, CALL_B)) / 60 - i));
}

/** The bars appear when the toll does. Once it is paid they shrink and rise into the crown of the
 * doorway, a lintel of light, and the camera crosses underneath. */
export const barsUp = (t: number) => ease(t, 2.05, 2.4);
export const barsLift = (t: number) => ease(t, 4.12, 4.4);
/** The apps behind the threshold rise into view once the toll is paid, one after another. */
export const appIn = (t: number, i: number) => ease(t, 4.14 + i * 0.05, 4.4 + i * 0.05);
/** A small tremor while the voice is filling the bars: two sines of t, so it plays back the same. */
export function tremor(t: number, i: number) {
  const on = ease(t, 3.08, 3.16) * (1 - ease(t, 3.84, 3.9));
  return on * (0.5 * Math.sin(t * 61 + i * 1.7) + 0.5 * Math.sin(t * 37 + i * 2.9));
}
/** The bars glow together for a moment when all three are full: the logo is complete. */
export const barsComplete = (t: number) => ease(t, 3.86, 3.98) * (1 - ease(t, 4.12, 4.3));

// ---------- The phone ----------
export type Screen =
  | { kind: "home"; badge: number; tap: number }
  | { kind: "shield"; press: number }
  | { kind: "call"; seconds: number; lines: number }
  | { kind: "paid"; press: number }
  | { kind: "open"; seconds: number };

export function screenAt(t: number): Screen {
  if (t < 1.95) {
    const badge = Math.min(12, Math.round(12 * ease(t, 1.1, 1.6)));
    return { kind: "home", badge, tap: ease(t, 1.78, 1.92) };
  }
  if (t < CALL_A - 0.04) return { kind: "shield", press: ease(t, 2.94, 3.04) };
  if (t < 3.94) {
    const s = secondsAt(t);
    return { kind: "call", seconds: s, lines: s < 8 ? 0 : s < 70 ? 1 : s < 140 ? 2 : 3 };
  }
  if (t < 4.16) return { kind: "paid", press: ease(t, 4.06, 4.14) };
  return { kind: "open", seconds: Math.round(15 * 60 - 40 * ease(t, 4.3, 5)) };
}

/** The four conditions of the verdict, ticked as the call reaches each (an example call). */
export function checksAt(t: number) {
  const s = secondsAt(t);
  return [s >= 180, s >= 110, s >= 60, s >= 20];
}

// ---------- Camera ----------
type Shot = { t: number; pos: [number, number, number]; target: [number, number, number] };

const SHOTS: Shot[] = [
  { t: 0.5, pos: [-2.75, 2.05, 4.35], target: [-0.05, 0.86, -0.35] },
  { t: 1.0, pos: [-2.1, 1.55, 3.2], target: [-0.6, 0.78, 0.2] },
  { t: 1.45, pos: [-0.72, 0.8, 2.12], target: [-1.0, 0.68, 0.72] },
  { t: 1.95, pos: [-0.68, 0.78, 1.92], target: [-1.01, 0.68, 0.72] },
  { t: 2.45, pos: [-1.55, 1.25, 2.85], target: [-0.25, 0.8, -0.05] },
  { t: 2.95, pos: [-1.35, 1.1, 2.55], target: [-0.2, 0.78, -0.1] },
  { t: 3.25, pos: [0.28, 1.0, 2.5], target: [0.5, 0.86, -0.45] },
  { t: 3.9, pos: [0.36, 0.98, 2.25], target: [0.48, 0.86, -0.45] },
  { t: 4.2, pos: [0.3, 0.95, 1.55], target: [0.45, 0.9, -0.6] },
  { t: 4.6, pos: [0.45, 0.92, -0.2], target: [0.48, 0.98, -2.2] },
  { t: 5.0, pos: [0.48, 1.0, -0.95], target: [0.62, 1.1, -2.7] },
];

const a = new Vector3();
const b = new Vector3();

export function cameraAt(t: number, pos: Vector3, target: Vector3, k: number) {
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1].t) i++;
  const s0 = SHOTS[i];
  const s1 = SHOTS[i + 1];
  const u = smooth(seg(t, s0.t, s1.t));
  pos.lerpVectors(a.fromArray(s0.pos), b.fromArray(s1.pos), u);
  target.lerpVectors(a.fromArray(s0.target), b.fromArray(s1.target), u);
  // Portrait screens see less sideways, so the camera steps back along its own line of sight.
  if (k !== 1) pos.sub(target).multiplyScalar(k).add(target);
}
