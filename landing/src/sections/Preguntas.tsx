// The question door: when you can't talk, ten questions; a mistake adds one, up to fourteen, and
// the explanation stays four seconds. Rules from umbral-app costoDelError.ts. The question is a
// real one from the bank, shown as an example.
//
// Every part that changes has a slot of its own, so the drawing keeps one height through the scene:
// the instruction gives way to the explanation in the same place, and the count of answers gives
// way to the fifteen minutes. That is what lets Fit scale it once, on any screen.
import { motion, useTransform, type MotionValue } from "framer-motion";
import { T } from "../copy";
import { Fit, Scene, Steps, Title } from "./kit";
import { useScene, useSeg, useStep } from "./hooks";

const Q = T.preguntas;
const OPTIONS = ["critically", "bug critical", "critical", "priority high"];
const RIGHT = 2;
const PICK_WRONG = 0;
// Answered questions along the scene: three, then the mistake on the fourth, then up to eleven.
const ANSWERED: [number[], number[]] = [
  [0.05, 0.3, 0.38, 0.62, 0.7, 0.95],
  [0, 3, 3, 4, 4, 11],
];

function Slots({ p }: { p: MotionValue<number> }) {
  // 10 slots, then an 11th after the mistake; ghosts show the cap of 14.
  const answered = useTransform(p, ANSWERED[0], ANSWERED[1]);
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
  // Each slot hands over in turn, never both at once: the old line leaves, then the new one comes.
  const why = useSeg(p, 0.42, 0.47);
  const hintOut = useSeg(p, 0.37, 0.42);
  const hint = useTransform(hintOut, (v) => 1 - v);
  const done = useSeg(p, 0.87, 0.92);
  const countOut = useSeg(p, 0.82, 0.87);
  const counting = useTransform(countOut, (v) => 1 - v);
  const hold = useTransform(p, [0.44, 0.6], [4, 0], { clamp: true });
  const answered = useTransform(p, ANSWERED[0], ANSWERED[1]);
  const counter = useTransform([answered, p], ([a, v]: number[]) => Q.counter(Math.round(a), v > 0.42 ? 11 : 10));
  return (
    <Fit>
      <div className="preguntas-art stage stage-preguntas">
        <div className="qcard">
          <div className="q-top">
            <span className="q-area">{Q.area}</span>
            <span className="q-n">{Q.n}</span>
          </div>
          <p className="q-context">{Q.context}</p>
          <ul className="q-options">
            {OPTIONS.map((o, i) => (
              <Option key={o} letter={"ABCD"[i]} text={o} mode={i === PICK_WRONG ? "wrong" : i === RIGHT ? "right" : "none"} wrong={wrong} right={right} />
            ))}
          </ul>
          <div className="q-slot">
            <motion.p className="q-text" style={{ opacity: hint }}>
              {Q.hint}
            </motion.p>
            <motion.div className="q-why" style={{ opacity: why }}>
              <b>{Q.whyTitle}</b>
              <span>{Q.why}</span>
              <HoldCount v={hold} />
            </motion.div>
          </div>
        </div>
        <Slots p={p} />
        <div className="q-foot">
          <motion.span className="q-count" style={{ opacity: counting }}>
            {counter}
          </motion.span>
          <motion.div className="q-done" style={{ opacity: done }}>
            <b>15:00</b>
            <span>{Q.doneSub}</span>
          </motion.div>
        </div>
      </div>
    </Fit>
  );
}

function HoldCount({ v }: { v: MotionValue<number> }) {
  const label = useTransform(v, (x) => (x > 0.05 ? Q.hold(Math.ceil(x)) : Q.ready));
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
      <p className="eyebrow">{Q.eyebrow}</p>
      <Title text={Q.title} />
      <p className="rs-lede">{Q.lede}</p>
      <Steps steps={Q.steps} step={step} />
    </div>
  );
}

export function Preguntas() {
  return (
    <Scene id="preguntas" length={3} tone="light" label={Q.label}>
      <div className="rs-stage">
        <Copy />
        <Art />
      </div>
    </Scene>
  );
}
