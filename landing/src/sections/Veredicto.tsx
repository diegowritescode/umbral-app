// The verdict: the doorway's three bars fill with the seconds of voice, and four meters show the
// four conditions the server checks. Rules from umbral-backend .env.example and metricas.ts.
import { motion, useTransform, type MotionValue } from "framer-motion";
import { Count, Grow, Scene, Steps, Title, type Step } from "./kit";
import { useScene, useSeg, useStep } from "./hooks";

const STEPS: Step[] = [
  {
    title: "180 segundos de tu voz",
    tag: "una barra por minuto",
    body: "Cuenta solo cuando hablas tú. Lo que dice el coach no suma, y el silencio tampoco.",
  },
  {
    title: "40 palabras distintas",
    tag: "no vale repetir «yes»",
    body: "Tres minutos diciendo lo mismo no pagan. Hace falta decir cosas.",
  },
  {
    title: "Tres turnos",
    tag: "es una conversación",
    body: "Hablas, el coach responde, vuelves a hablar. Un monólogo de tres minutos no es practicar a conversar.",
  },
  {
    title: "No más de 30 % de español",
    tag: "se vale trabarse",
    body: "Si te falta una palabra, puedes decirla en español. Pero la llamada tiene que ser en inglés.",
  },
];

function Meter({ p, a, b, label, max, unit, zone }: { p: MotionValue<number>; a: number; b: number; label: string; max: number; unit: string; zone?: boolean }) {
  const v = useSeg(p, a, b);
  const n = useTransform(v, (x) => x * max);
  const lit = useTransform(v, (x) => (x >= 0.999 ? 1 : 0));
  return (
    <li className="meter">
      <span className="meter-label">{label}</span>
      <span className="meter-track">
        {zone ? <span className="meter-zone" /> : <motion.span className="meter-fill" style={{ scaleX: v }} />}
        {zone ? <motion.span className="meter-zone-on" style={{ opacity: v }} /> : null}
      </span>
      <span className="meter-v">
        {zone ? "≤ 30 %" : <Count value={n} format={(x) => `${Math.round(x)} ${unit}`} />}
        <motion.i className="meter-ok" style={{ opacity: lit }} aria-hidden="true" />
      </span>
    </li>
  );
}

function Art() {
  const { progress: p } = useScene();
  // The seconds fill the bars during the first step: one bar per minute.
  const s = useSeg(p, 0.03, 0.24);
  const b0 = useTransform(s, [0, 1 / 3], [0, 1], { clamp: true });
  const b1 = useTransform(s, [1 / 3, 2 / 3], [0, 1], { clamp: true });
  const b2 = useTransform(s, [2 / 3, 1], [0, 1], { clamp: true });
  const glow = useTransform(p, [0.24, 0.3], [0, 1], { clamp: true });
  return (
    <div className="veredicto-art stage stage-veredicto">
      <div className="big-mark">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path className="mark-arch" d="M13 56V32a19 19 0 0 1 38 0v24" fill="none" strokeWidth="9" strokeLinecap="round" />
          <path className="mark-ghost" d="M24 50V38M32 57V31M40 50V38" fill="none" strokeWidth="6" strokeLinecap="round" />
          <Bar d="M24 50V38" v={b0} />
          <Bar d="M32 57V31" v={b1} />
          <Bar d="M40 50V38" v={b2} />
        </svg>
        <motion.span className="big-mark-glow" style={{ opacity: glow }} />
      </div>
      <ul className="meters">
        <Meter p={p} a={0.03} b={0.24} label="Tu voz" max={180} unit="s" />
        <Meter p={p} a={0.28} b={0.47} label="Palabras distintas" max={40} unit="" />
        <Meter p={p} a={0.53} b={0.72} label="Turnos" max={3} unit="" />
        <Meter p={p} a={0.78} b={0.95} label="Español" max={30} unit="%" zone />
      </ul>
      <p className="art-note">El teléfono muestra un contador. Los minutos los da el veredicto del servidor, con los eventos de la propia llamada.</p>
    </div>
  );
}

function Bar({ d, v }: { d: string; v: MotionValue<number> }) {
  return <Grow d={d} p={v} a={0} b={1} className="mark-bar" width={6} />;
}

function Copy() {
  const { progress } = useScene();
  const step = useStep(progress, [0.26, 0.5, 0.75]);
  return (
    <div className="rs-copy">
      <p className="eyebrow">El peaje</p>
      <Title text="El teléfono muestra. *El servidor decide.*" />
      <p className="rs-lede">Cuatro condiciones, las mismas para todos los días. Si cuelgas antes, la app vuelve a bloquear y la llamada no cuenta.</p>
      <Steps steps={STEPS} step={step} />
    </div>
  );
}

export function Veredicto() {
  return (
    <Scene id="veredicto" length={3.4} tone="light" label="Cómo se paga el peaje">
      <div className="rs-stage">
        <Copy />
        <Art />
      </div>
    </Scene>
  );
}
