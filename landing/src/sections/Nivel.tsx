// The level: after each call, two evaluators rate five criteria, each with an exact quote from the
// transcript; the server throws away quotes it cannot find and computes the level. Rules from
// umbral-backend ADR 0062 and its eval (docs/evals/rubrica-habla-2026-12-04.md). The transcript
// and the levels on the card are an example.
//
// The bottom of the card is one slot that each step fills in turn (a quote, the invented quote
// thrown out, the two evaluators, the measurement), so the card has no empty room and keeps one
// height through the scene.
import { motion, useTransform, type MotionValue } from "framer-motion";
import { T } from "../copy";
import { Fit, Scene, Steps, Title } from "./kit";
import { useScene, useSeg, useStep } from "./hooks";

const N = T.nivel;

type Line = { you: boolean; parts: (string | { q: number })[] };
const QUOTES = ["the hard part is the 3D scene", "everything have to play backwards", "because the camera has to cross a doorway"];
const LINES: Line[] = [
  { you: false, parts: ["What are you working on right now?"] },
  { you: true, parts: ["I'm building a landing page for my app, and ", { q: 0 }, ", ", { q: 2 }, "."] },
  { you: false, parts: ["What makes the crossing hard?"] },
  { you: true, parts: ["When you scroll back, ", { q: 1 }, ", so I keep it in one number."] },
];
const LEVELS = ["B1", "B1", "B1", "B1", "B2"];

function Quote({ i, p }: { i: number; p: MotionValue<number> }) {
  // The first quote lights in step one; all of them from step two on.
  const bg = useTransform(p, (v): string => (v > (i === 0 ? 0.04 : 0.2) ? "rgba(245,191,79,0.42)" : "rgba(245,191,79,0)"));
  return <motion.mark style={{ backgroundColor: bg }}>{QUOTES[i]}</motion.mark>;
}

/** One layer of the card's slot, shown between a and b (with a short fade on each side). */
function useLayer(p: MotionValue<number>, a: number, b: number) {
  const inn = useSeg(p, a, a + 0.05);
  const out = useSeg(p, b - 0.05, b);
  return useTransform([inn, out], ([x, y]: number[]) => (a <= 0 ? 1 : x) * (b >= 1 ? 1 : 1 - y));
}

function Art() {
  const { progress: p } = useScene();
  const quote = useLayer(p, 0, 0.27);
  const fake = useLayer(p, 0.27, 0.5);
  const agree = useLayer(p, 0.52, 0.77);
  const evals = useLayer(p, 0.77, 1);
  return (
    <Fit>
      <div className="nivel-art stage stage-nivel">
        <div className="transcript">
          <span className="t-head">{N.transcript}</span>
          {LINES.map((l, i) => (
            <p key={i} className={l.you ? "t-you" : "t-coach"}>
              <b>{l.you ? N.you : N.coach}</b>
              {l.parts.map((part, j) => (typeof part === "string" ? <span key={j}>{part}</span> : <Quote key={j} i={part.q} p={p} />))}
            </p>
          ))}
        </div>
        <div className="rubric">
          <div className="r-head">
            <span className="r-label">{N.levelLabel}</span>
            <span className="r-level">
              B1 <small>{N.levelName}</small>
            </span>
          </div>
          <ul className="r-rows">
            {N.rows.map((name, i) => (
              <li key={name}>
                <span>{name}</span>
                <em>{LEVELS[i]}</em>
              </li>
            ))}
          </ul>
          <div className="r-slot">
            <motion.div className="r-quote" style={{ opacity: quote }}>
              <span>{N.quoteFor}</span>
              <q>{QUOTES[0]}</q>
            </motion.div>
            <motion.div className="r-fake" style={{ opacity: fake }}>
              <s>{N.fake}</s>
              <span>{N.fakeNote}</span>
            </motion.div>
            <motion.div className="r-agree" style={{ opacity: agree }}>
              <span className="r-judges" aria-hidden="true">
                <i>B1</i>
                <i>B1</i>
              </span>
              <span>{N.agree}</span>
            </motion.div>
            <motion.div className="r-eval" style={{ opacity: evals }}>
              {N.evals.map(([b, t]) => (
                <div key={b}>
                  <b>{b}</b>
                  <span>{t}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </Fit>
  );
}

function Copy() {
  const { progress } = useScene();
  const step = useStep(progress, [0.25, 0.5, 0.75]);
  return (
    <div className="rs-copy">
      <p className="eyebrow">{N.eyebrow}</p>
      <Title text={N.title} />
      <p className="rs-lede">{N.lede}</p>
      <Steps steps={N.steps} step={step} />
    </div>
  );
}

export function Nivel() {
  return (
    <Scene id="nivel" length={3.4} tone="light" label={N.label}>
      <div className="rs-stage">
        <Copy />
        <Art />
      </div>
    </Scene>
  );
}
