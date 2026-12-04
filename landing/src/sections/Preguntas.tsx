// The question door: when you can't talk, ten questions; a mistake adds one, up to fourteen, and
// the explanation stays four seconds. Rules from umbral-app costoDelError.ts. The question is a
// real one from the bank, shown as an example.
import { motion, useTransform, type MotionValue } from "framer-motion";
import { Scene, Steps, Title, type Step } from "./kit";
import { useScene, useSeg, useStep } from "./hooks";

const STEPS: Step[] = [
  {
    title: "Diez preguntas, de inglés de trabajo",
    tag: "sin red, o sin poder hablar",
    body: "Gramática en contexto, vocabulario técnico, frases para reuniones, calcos del español y entrevista. A tu nivel, y sin repetir lo que respondiste en el último mes.",
  },
  {
    title: "Un error suma una pregunta",
    tag: "nunca más de 14",
    body: "Y la explicación se queda cuatro segundos en pantalla antes de seguir, para que la leas de verdad.",
  },
  {
    title: "Los mismos quince minutos",
    tag: "la puerta de atrás también enseña",
    body: "Responder abre lo mismo que la llamada. Pero el botón grande de la pantalla de pausa sigue siendo «Hablar en inglés».",
  },
];

const OPTIONS = ["critically", "bug critical", "critical", "priority high"];
const RIGHT = 2;
const PICK_WRONG = 0;

function Slots({ p }: { p: MotionValue<number> }) {
  // 10 slots, then an 11th after the mistake; ghosts show the cap of 14.
  const answered = useTransform(p, [0.05, 0.3, 0.38, 0.62, 0.7, 0.95], [0, 3, 3, 4, 4, 11]);
  return (
    <div className="slots" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <Slot key={i} i={i} p={p} answered={answered} />
      ))}
    </div>
  );
}

function Slot({ i, p, answered }: { i: number; p: MotionValue<number>; answered: MotionValue<number> }) {
  const extra = i === 10;
  const ghost = i > 10;
  const shown = useTransform(p, (v) => (extra ? (v > 0.42 ? 1 : 0) : ghost ? (v > 0.42 ? 0.5 : 0) : 1));
  const on = useTransform(answered, (a) => (a > i + 0.5 ? 1 : 0));
  return (
    <motion.span className={`slot${extra ? " extra" : ""}${ghost ? " ghost" : ""}${i === 3 ? " wrongslot" : ""}`} style={{ opacity: shown }}>
      <motion.i style={{ scaleY: on }} />
    </motion.span>
  );
}

function Art() {
  const { progress: p } = useScene();
  const wrong = useSeg(p, 0.36, 0.42);
  const right = useSeg(p, 0.52, 0.56);
  const why = useSeg(p, 0.42, 0.48);
  const done = useSeg(p, 0.86, 0.92);
  const whyH = useTransform(why, (v) => `${(v * 7).toFixed(2)}rem`);
  const hold = useTransform(p, [0.44, 0.6], [4, 0], { clamp: true });
  return (
    <div className="preguntas-art stage stage-preguntas">
      <div className="qcard">
        <div className="q-top">
          <span className="q-area">LinkedIn · ejemplo</span>
          <span className="q-n">4 de 10</span>
        </div>
        <p className="q-context">Slack message: We found a ____ bug in the payment flow that blocks deployment.</p>
        <p className="q-text">Complete the gap with the most natural option.</p>
        <ul className="q-options">
          {OPTIONS.map((o, i) => (
            <Option key={o} letter={"ABCD"[i]} text={o} mode={i === PICK_WRONG ? "wrong" : i === RIGHT ? "right" : "none"} wrong={wrong} right={right} />
          ))}
        </ul>
        <motion.div className="q-why" style={{ height: whyH, opacity: why }}>
          <b>Por qué no</b>
          <span>«Critically» es adverbio; antes de «bug» va un adjetivo: «a critical bug».</span>
          <HoldCount v={hold} />
        </motion.div>
      </div>
      <Slots p={p} />
      <motion.div className="q-done" style={{ opacity: done }}>
        <b>15:00</b>
        <span>de uso, igual que con la llamada</span>
      </motion.div>
    </div>
  );
}

function HoldCount({ v }: { v: MotionValue<number> }) {
  const label = useTransform(v, (x) => (x > 0.05 ? `Sigues en ${Math.ceil(x)} s` : "Ya puedes seguir"));
  return <motion.em className="q-hold">{label}</motion.em>;
}

function Option({ letter, text, mode, wrong, right }: { letter: string; text: string; mode: "wrong" | "right" | "none"; wrong: MotionValue<number>; right: MotionValue<number> }) {
  const v = mode === "wrong" ? wrong : right;
  const bg = useTransform(v, [0, 1], ["#ffffff", mode === "wrong" ? "#faf0df" : mode === "right" ? "#e5f3ea" : "#ffffff"]);
  const ring = useTransform(v, [0, 1], ["inset 0 0 0 1.5px #e4dfd5", mode === "wrong" ? "inset 0 0 0 2px #935508" : mode === "right" ? "inset 0 0 0 2px #1f7a4e" : "inset 0 0 0 1.5px #e4dfd5"]);
  return (
    <motion.li className={`q-opt q-${mode}`} style={mode === "none" ? undefined : { background: bg, boxShadow: ring }}>
      <span className="q-letter">{letter}</span>
      {text}
    </motion.li>
  );
}

function Copy() {
  const { progress } = useScene();
  const step = useStep(progress, [0.34, 0.68]);
  return (
    <div className="rs-copy">
      <p className="eyebrow">Si no puedes hablar</p>
      <Title text="¿En el bus, en una reunión? *Diez preguntas.*" />
      <p className="rs-lede">«Ver opciones» en la pantalla de pausa ofrece la otra puerta: responder en vez de hablar. Sin red, es la única.</p>
      <Steps steps={STEPS} step={step} />
    </div>
  );
}

export function Preguntas() {
  return (
    <Scene id="preguntas" length={3} tone="light" label="La puerta de las preguntas">
      <div className="rs-stage">
        <Copy />
        <Art />
      </div>
    </Scene>
  );
}
