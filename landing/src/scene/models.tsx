// Low-poly models, all made in code: the platform, the doorway (Umbral's mark in stone), the three
// bars of the voice, the phone on its stand, the path, the apps waiting behind the threshold, and a
// few stones. Nothing is loaded, so the scene weighs a few kilobytes and has no licences to check.
import { forwardRef, useMemo, type MutableRefObject } from "react";
import { CapsuleGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, Mesh, Shape, SphereGeometry, Texture } from "three";
import { chamferBox, mat, roundTile } from "./geo";
import { APPS, C } from "./palette";
import { ARCH, ARCH_DEPTH, ARCH_INNER_W, ARCH_LEG, ARCH_SPRING, BAR_CENTER_Y, BAR_R, BARS, PHONE, PHONE_TILT, PHONE_YAW } from "./timeline";

export function Ground() {
  return (
    <group>
      <mesh position={[0, -0.13, 0]} receiveShadow>
        <cylinderGeometry args={[3.5, 3.62, 0.26, 56]} />
        <primitive object={mat(C.floor)} attach="material" />
      </mesh>
      <mesh position={[0, -0.27, 0]} receiveShadow>
        <cylinderGeometry args={[3.68, 3.8, 0.06, 56]} />
        <primitive object={mat(C.floorEdge)} attach="material" />
      </mesh>
      <mesh position={[0, -0.31, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <primitive object={mat(C.sky)} attach="material" />
      </mesh>
    </group>
  );
}

function archShape() {
  const wi = ARCH_INNER_W / 2;
  const wo = wi + ARCH_LEG;
  const s = new Shape();
  s.moveTo(-wo, 0);
  s.lineTo(-wo, ARCH_SPRING);
  s.absarc(0, ARCH_SPRING, wo, Math.PI, 0, true);
  s.lineTo(wo, 0);
  s.lineTo(wi, 0);
  s.lineTo(wi, ARCH_SPRING);
  s.absarc(0, ARCH_SPRING, wi, 0, Math.PI, false);
  s.lineTo(-wi, 0);
  s.closePath();
  return s;
}

/** The doorway, and the stone sill under it: the threshold itself. */
export function Arch() {
  const geo = useMemo(() => {
    const g = new ExtrudeGeometry(archShape(), { depth: ARCH_DEPTH, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1, curveSegments: 9 });
    g.translate(0, 0, -ARCH_DEPTH / 2);
    g.computeVertexNormals();
    return g;
  }, []);
  const wo = ARCH_INNER_W / 2 + ARCH_LEG;
  return (
    <group position={ARCH.toArray()}>
      <mesh geometry={geo} castShadow receiveShadow>
        <primitive object={mat(C.acento, { rough: 0.78 })} attach="material" />
      </mesh>
      <mesh geometry={chamferBox(wo * 2 + 0.24, 0.07, ARCH_DEPTH + 0.34, 0.03)} position={[0, 0.035, 0]} receiveShadow castShadow>
        <primitive object={mat(C.step)} attach="material" />
      </mesh>
    </group>
  );
}

export type BarRefs = {
  group: Group | null;
  ghost: Mesh | null;
  fill: Group | null;
  body: Mesh | null;
  top: Mesh | null;
}[];

const ghostMat = mat(C.ghost, { opacity: 0.55, rough: 0.6 });
export const lightMat = mat(C.luz, { emissive: C.luz, rough: 0.5 });
export const bodyGeo = new CylinderGeometry(BAR_R, BAR_R, 1, 12, 1);
const capGeo = new SphereGeometry(BAR_R, 12, 6);

/** The three bars of the voice, short, tall, short, floating inside the doorway as in the logo. */
export function Bars({ refs }: { refs: MutableRefObject<BarRefs> }) {
  const ghosts = useMemo(() => BARS.map((b) => new CapsuleGeometry(BAR_R * 1.06, b.len, 4, 12)), []);
  return (
    <group position={[ARCH.x, BAR_CENTER_Y, ARCH.z]}>
      {BARS.map((b, i) => (
        <group
          key={i}
          position={[b.x, 0, 0]}
          ref={(g) => {
            refs.current[i] = { ...(refs.current[i] ?? {}), group: g } as BarRefs[number];
          }}
        >
          <mesh
            geometry={ghosts[i]}
            material={ghostMat}
            ref={(m) => {
              refs.current[i] = { ...(refs.current[i] ?? {}), ghost: m } as BarRefs[number];
            }}
          />
          {/* The fill rises from the bottom cap: a sphere, a cylinder scaled to the fill, a sphere on top. */}
          <group
            position={[0, -b.len / 2, 0]}
            ref={(g) => {
              refs.current[i] = { ...(refs.current[i] ?? {}), fill: g } as BarRefs[number];
            }}
          >
            <mesh geometry={capGeo} material={lightMat} />
            <mesh
              geometry={bodyGeo}
              material={lightMat}
              ref={(m) => {
                refs.current[i] = { ...(refs.current[i] ?? {}), body: m } as BarRefs[number];
              }}
            />
            <mesh
              geometry={capGeo}
              material={lightMat}
              ref={(m) => {
                refs.current[i] = { ...(refs.current[i] ?? {}), top: m } as BarRefs[number];
              }}
            />
          </group>
        </group>
      ))}
    </group>
  );
}

/** The phone on a small stand, turned towards the visitor. */
export function Phone({ texture }: { texture: Texture }) {
  return (
    <group position={PHONE.toArray()} rotation={[PHONE_TILT, PHONE_YAW, 0]}>
      <mesh geometry={chamferBox(0.4, 0.82, 0.05, 0.05)} castShadow>
        <primitive object={mat(C.phone, { rough: 0.45, metal: 0.2 })} attach="material" />
      </mesh>
      <mesh position={[0, 0, 0.0262]}>
        <planeGeometry args={[0.362, 0.764]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh geometry={chamferBox(0.3, 0.3, 0.2, 0.04)} position={[0, -0.47, -0.08]} castShadow receiveShadow>
        <primitive object={mat(C.stone)} attach="material" />
      </mesh>
    </group>
  );
}

/** Stepping stones from the phone to the threshold, and on past it. */
export function Path() {
  const stones = useMemo(() => {
    const out: { p: [number, number, number]; r: number; w: number }[] = [];
    const pts: [number, number][] = [
      [-0.62, 0.98],
      [-0.28, 0.66],
      [0.06, 0.4],
      [0.36, 0.22],
      [0.5, -1.2],
      [0.56, -1.62],
      [0.64, -2.04],
    ];
    pts.forEach(([x, z], i) => out.push({ p: [x, 0.012, z], r: (i * 0.7) % 0.6, w: 0.38 - (i % 2) * 0.05 }));
    return out;
  }, []);
  return (
    <group>
      {stones.map((s, i) => (
        <mesh key={i} geometry={chamferBox(s.w, 0.035, 0.28, 0.06)} position={s.p} rotation={[0, s.r, 0]} receiveShadow>
          <primitive object={mat(C.step)} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

/** The apps, waiting behind the threshold: rounded tiles, a colour each and no logos. */
export const Apps = forwardRef<Group>(function Apps(_, ref) {
  const spots: [number, number, number][] = [
    [0.55, 1.05, -2.45],
    [-0.15, 1.35, -2.85],
    [1.25, 1.42, -2.9],
    [-0.62, 0.82, -2.55],
    [1.72, 0.86, -2.6],
  ];
  return (
    <group ref={ref}>
      {APPS.map((a, i) => (
        <group key={a.name} position={spots[i]} rotation={[0, (spots[i][0] - 0.55) * -0.25, 0]}>
          {/* A rounded tile standing up and facing the doorway, with a lighter face like a screen. */}
          <mesh geometry={roundTile(0.5, 0.1, 0.13)} castShadow>
            <primitive object={mat(a.color, { rough: 0.5 })} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0.068]}>
            <circleGeometry args={[0.1, 20]} />
            <primitive object={mat("#ffffff", { opacity: 0.85, rough: 0.4 })} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
});

/** A handful of stones and two plants on the platform's edge. */
export function Decor() {
  const rock = useMemo(() => new IcosahedronGeometry(1, 0), []);
  const rocks: [number, number, number, number][] = [
    [-2.4, 0.08, -0.6, 0.18],
    [-2.15, 0.05, -0.32, 0.1],
    [2.3, 0.1, 0.6, 0.22],
    [2.55, 0.06, 0.95, 0.11],
    [-1.6, 0.05, -1.9, 0.12],
    [1.9, 0.07, -1.5, 0.15],
  ];
  return (
    <group>
      {rocks.map(([x, y, z, s], i) => (
        <mesh key={i} geometry={rock} position={[x, y, z]} scale={[s, s * 0.7, s]} rotation={[i, i * 1.3, 0]} castShadow receiveShadow>
          <primitive object={mat(C.stone)} attach="material" />
        </mesh>
      ))}
      {[
        [-2.05, -1.05],
        [2.1, -0.35],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.11, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.1, 0.22, 8]} />
            <primitive object={mat(C.step)} attach="material" />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <coneGeometry args={[0.2, 0.5, 6]} />
            <primitive object={mat(C.plant)} attach="material" />
          </mesh>
          <mesh position={[0.06, 0.62, 0.02]} castShadow>
            <coneGeometry args={[0.13, 0.34, 6]} />
            <primitive object={mat(C.plant)} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
