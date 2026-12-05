import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Group, NeutralToneMapping, PerspectiveCamera, PointLight, Vector3 } from "three";
import { ease, story } from "../story";
import { Apps, Arch, Bars, Decor, Ground, lightMat, Path, Phone, type BarRefs } from "./models";
import { C } from "./palette";
import { makeScreen } from "./screen";
import { appIn, ARCH, BAR_CENTER_Y, BARS, barFill, barsComplete, barsLift, barsUp, cameraAt, checksAt, PHONE, screenAt, secondsAt, tremor } from "./timeline";

type Label = { el: HTMLElement; at: Vector3; show: (t: number) => number };

function World({ small }: { small: boolean }) {
  const bars = useRef<BarRefs>([]);
  const apps = useRef<Group>(null);
  const glow = useRef<PointLight>(null);
  const screen = useMemo(() => makeScreen(), []);
  const pos = useMemo(() => new Vector3(), []);
  const target = useMemo(() => new Vector3(), []);
  const tmp = useMemo(() => new Vector3(), []);
  const labels = useRef<Label[]>([]);
  const count = useRef<HTMLElement | null>(null);
  const checks = useRef<HTMLElement[]>([]);
  const captions = useRef<HTMLElement[]>([]);
  const { camera, size, invalidate } = useThree();

  useEffect(() => {
    story.invalidate = invalidate;
    const q = (id: string) => document.querySelector<HTMLElement>(`[data-label="${id}"]`);
    const list: Label[] = [];
    const add = (id: string, at: Vector3, show: (t: number) => number) => {
      const el = q(id);
      if (el) list.push({ el, at, show });
    };
    add("n1", new Vector3(PHONE.x + 0.08, PHONE.y + 0.3, PHONE.z), (t) => ease(t, 1.12, 1.24) * (1 - ease(t, 1.86, 1.95)));
    add("n2", new Vector3(PHONE.x + 0.34, PHONE.y + 0.12, PHONE.z), (t) => ease(t, 1.28, 1.4) * (1 - ease(t, 1.86, 1.95)));
    add("n3", new Vector3(PHONE.x - 0.2, PHONE.y - 0.04, PHONE.z + 0.1), (t) => ease(t, 1.44, 1.56) * (1 - ease(t, 1.86, 1.95)));
    add("count", new Vector3(ARCH.x + 1.05, BAR_CENTER_Y + 0.62, ARCH.z), (t) => ease(t, 3.04, 3.16) * (1 - ease(t, 4.08, 4.2)));
    add("checks", new Vector3(ARCH.x + 1.1, BAR_CENTER_Y - 0.2, ARCH.z), (t) => ease(t, 3.12, 3.24) * (1 - ease(t, 4.08, 4.2)));
    add("free", new Vector3(ARCH.x + 0.2, 1.5, -2.55), (t) => ease(t, 4.5, 4.66));
    labels.current = list;
    count.current = document.querySelector<HTMLElement>("[data-count]");
    checks.current = Array.from(document.querySelectorAll<HTMLElement>("[data-check]"));
    captions.current = Array.from(document.querySelectorAll<HTMLElement>("[data-caption]"));
    invalidate();
    return () => {
      story.invalidate = () => {};
    };
  }, [invalidate]);

  useFrame(() => {
    const t = story.t;
    const cam = camera as PerspectiveCamera;
    const W = size.width;
    const H = size.height;
    const aspect = W / H;
    const portrait = aspect < 0.95;

    screen.draw(screenAt(t));

    // The bars: they rise when the toll appears, fill one per minute of voice, glow together when
    // the logo is complete, then shrink into the crown of the doorway so the camera can pass.
    const up = barsUp(t);
    const lift = barsLift(t);
    const complete = barsComplete(t);
    bars.current.forEach((b, i) => {
      if (!b?.group) return;
      const len = BARS[i].len;
      const k = Math.max(0.001, up) * (1 - 0.55 * lift);
      b.group.scale.set(k, k, k);
      b.group.position.y = lift * (0.6 + (i === 1 ? 0.02 : 0.2));
      b.group.visible = up > 0.001;
      const f = barFill(t, i);
      const wob = 1 + 0.06 * tremor(t, i) * (f > 0 && f < 1 ? 1 : 0.35);
      if (b.fill) b.fill.visible = f > 0.002;
      const h = len * f * Math.min(1, wob);
      if (b.body) {
        b.body.scale.y = Math.max(0.0001, h);
        b.body.position.y = h / 2;
      }
      if (b.top) b.top.position.y = h;
    });
    lightMat.emissiveIntensity = 0.35 + 0.9 * complete + 0.25 * lift;
    if (glow.current) {
      const total = (barFill(t, 0) + barFill(t, 1) + barFill(t, 2)) / 3;
      glow.current.intensity = up * (0.4 + 2.2 * total + 1.4 * complete);
      glow.current.position.y = BAR_CENTER_Y + lift * 0.6;
    }

    if (apps.current) {
      // A slow bob, a pure function of t like everything else.
      apps.current.children.forEach((c, i) => {
        if (c.userData.y === undefined) c.userData.y = c.position.y;
        const k = appIn(t, i);
        c.visible = k > 0.001;
        c.scale.setScalar(Math.max(0.001, k));
        c.position.y = c.userData.y - 0.4 * (1 - k) + Math.sin(t * 2.2 + i * 1.3) * 0.035;
      });
    }

    if (count.current) {
      const n = String(secondsAt(t));
      if (count.current.textContent !== n) count.current.textContent = n;
    }
    const ok = checksAt(t);
    checks.current.forEach((el, i) => el.classList.toggle("ok", !!ok[i]));

    // Camera: portrait screens step back for the wide shots, and the frame slides so the subject
    // clears the text (on the left on wide screens, below the caption on phones).
    const close = ease(t, 1.2, 1.5) * (1 - ease(t, 2.1, 2.5));
    const inside = ease(t, 4.2, 4.6);
    const k = portrait ? 1 + Math.min(0.9, (0.95 - aspect) * 1.8) * (1 - 0.55 * close) * (1 - inside) : 1;
    cameraAt(t, pos, target, k);
    cam.position.copy(pos);
    cam.lookAt(target);
    const fov = portrait ? 50 : 38;
    if (cam.fov !== fov) cam.fov = fov;
    if (portrait) cam.setViewOffset(W, H, 0, H * (-0.2 + 0.36 * ease(t, 0.8, 1.15)), W, H);
    else cam.setViewOffset(W, H, -W * 0.16 * (1 - inside * 0.6), 0, W, H);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    // Labels already placed this frame: on a small screen two notifications can land on the same
    // spot, so a later one moves down below the earlier ones.
    const placed: { l: number; t: number; r: number; b: number }[] = [];
    // The caption at rest is in the way too: a label never sits on the text it illustrates.
    for (const c of captions.current) {
      const r = c.getBoundingClientRect();
      if (r.bottom > 0 && r.top < H && r.width > 0) placed.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    }
    for (const lb of labels.current) {
      const o = lb.show(t);
      if (o <= 0.001) {
        if (lb.el.style.opacity !== "0") lb.el.style.opacity = "0";
        continue;
      }
      tmp.copy(lb.at).project(cam);
      // Keep the whole label on screen, whatever its width.
      const hw = Math.min(W / 2, lb.el.offsetWidth / 2 + 12);
      const hh = lb.el.offsetHeight / 2 + 12;
      const x = Math.min(W - hw, Math.max(hw, (tmp.x * 0.5 + 0.5) * W));
      let y = Math.min(H - hh, Math.max(Math.max(96 + hh, 120), (-tmp.y * 0.5 + 0.5) * H));
      const w2 = hw - 12;
      const h2 = hh - 12;
      for (let pass = 0; pass < 3; pass++) {
        for (const q of placed) {
          if (!(x - w2 < q.r && q.l < x + w2 && y - h2 < q.b + 6 && q.t - 6 < y + h2)) continue;
          // Below the obstacle if there is room, otherwise above it.
          const below = q.b + 8 + h2;
          y = below + h2 <= H - 12 ? below : Math.max(96 + hh, q.t - 8 - h2);
        }
      }
      placed.push({ l: x - w2, t: y - h2, r: x + w2, b: y + h2 });
      lb.el.style.opacity = String(o);
      lb.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${(0.9 + 0.1 * o).toFixed(3)})`;
    }
  });

  return (
    <>
      <color attach="background" args={[C.sky]} />
      <fog attach="fog" args={[C.sky, 7.5, 17]} />
      <hemisphereLight args={["#fff6e8", "#c9bfae", 1.2]} />
      <directionalLight position={[-3, 3.2, 4]} intensity={0.55} color="#eef1ff" />
      {/* A low evening sun from the right and behind, so the doorway throws its shadow forward. */}
      <directionalLight
        position={[3.4, 3.1, -2.6]}
        intensity={2.2}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={small ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
      />
      <pointLight ref={glow} position={[ARCH.x, BAR_CENTER_Y, ARCH.z + 0.2]} intensity={0} distance={2.6} color={C.luzGlow} />
      <Ground />
      <Path />
      <Decor />
      <Arch />
      <Bars refs={bars} />
      <Phone texture={screen.texture} />
      <Apps ref={apps} />
    </>
  );
}

export function Scene() {
  const small = typeof window !== "undefined" && window.innerWidth < 800;
  return (
    <Canvas
      className="scene"
      shadows="percentage"
      frameloop="demand"
      dpr={small ? [1, 1.35] : [1, 1.75]}
      camera={{ fov: 38, near: 0.02, far: 60, position: [-2.75, 2.05, 4.35] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
      aria-hidden="true"
    >
      <World small={small} />
    </Canvas>
  );
}
