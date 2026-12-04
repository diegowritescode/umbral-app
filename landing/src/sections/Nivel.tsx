// The level: after each call, two evaluators rate five criteria, each with an exact quote from the
// transcript; the server throws away quotes it cannot find and computes the level. Rules from
// umbral-backend ADR 0062 and its eval (docs/evals/rubrica-habla-2026-12-04.md). The transcript
// and the levels on the card are an example.
import { motion, useTransform, type MotionValue } from "framer-motion";
import { Scene, Steps, Title, type Step } from "./kit";
import { useScene, useSeg, useStep } from "./hooks";

const STEPS: Step[] = [
  {
    title: "Cada nota cita lo que dijiste",
    tag: "cinco criterios",
    body: "Vocabulario, gramática, fluidez, conversación y coherencia. Cada uno trae la frase tuya que lo justifica, palabra por palabra.",
  },
  {
    title: "Una cita inventada se descarta",
    tag: "el servidor la busca",
    body: "Si la frase no está en la transcripción, esa nota no cuenta. El nivel lo calcula el servidor con lo que queda, no el modelo.",
  },
  {
    title: "Dos evaluadores distintos",
    tag: "si dudan, te lo dice",
    body: "Si coinciden o se separan un nivel, ves el más bajo. Si se separan más, ves el rango. Nunca un número sin explicación.",
  },
  {
    title: "Y se midió",
    tag: "26 conversaciones escritas a mano",
    body: "El 100 % quedó a un nivel o menos de la etiqueta, y el 42 % exacto. Tiende a subir medio nivel: por eso muestra la opinión más baja.",
  },
];

type Line = { who: "COACH" | "TÚ"; parts: (string | { q: number })[] };
const QUOTES = ["the hard part is the 3D scene", "everything have to play backwards", "because the camera has to cross a doorway"];
const LINES: Line[] = [
  { who: "COACH", parts: ["What are you working on right now?"] },
  { who: "TÚ", parts: ["I'm building a landing page for my app, and ", { q: 0 }, ", ", { q: 2 }, "."] },
  { who: "COACH", parts: ["What makes the crossing hard?"] },
  { who: "TÚ", parts: ["When you scroll back, ", { q: 1 }, ", so I keep it in one number."] },
];

const ROWS = [
  { name: "Vocabulario", level: "B1", q: 0 },
  { name: "Gramática", level: "B1", q: 1 },
  { name: "Fluidez", level: "B1", q: -1 },
  { name: "Conversación", level: "B1", q: 2 },
  { name: "Coherencia", level: "B2", q: 2 },
];

function Quote({ i, p }: { i: number; p: MotionValue<number> }) {
  // The first quote lights in step one; all of them from step two on.
  const bg = useTransform(p, (v): string => (v > (i === 0 ? 0.04 : 0.2) ? "rgba(245,191,79,0.42)" : "rgba(245,191,79,0)"));
  return <motion.mark style={{ backgroundColor: bg }}>{QUOTES[i]}</motion.mark>;
}

function Art() {
  const { progress: p } = useScene();
  const fake = useSeg(p, 0.27, 0.33);
  const fakeGone = useSeg(p, 0.42, 0.48);
  const second = useSeg(p, 0.52, 0.58);
  const eval_ = useSeg(p, 0.77, 0.83);
  const fakeShown = useTransform([fake, fakeGone], ([a, b]: number[]) => a * (1 - b));
  return (
    <div className="nivel-art stage stage-nivel">
      <div className="transcript">
        <span className="t-head">Transcripción · ejemplo</span>
        {LINES.map((l, i) => (
          <p key={i} className={l.who === "TÚ" ? "t-you" : "t-coach"}>
            <b>{l.who}</b>
            {l.parts.map((part, j) => (typeof part === "string" ? <span key={j}>{part}</span> : <Quote key={j} i={part.q} p={p} />))}
          </p>
        ))}
      </div>
      <div className="rubric">
        <div className="r-head">
          <span className="r-label">Tu nivel MCER estimado</span>
          <span className="r-level">
            B1 <small>Intermedio</small>
          </span>
          <motion.span className="r-agree" style={{ opacity: second }}>
            Dos evaluadores distintos llegaron al mismo nivel.
          </motion.span>
        </div>
        <ul className="r-rows">
          {ROWS.map((r) => (
            <li key={r.name}>
              <span>{r.name}</span>
              <em>{r.level}</em>
            </li>
          ))}
        </ul>
        <motion.div className="r-fake" style={{ opacity: fakeShown }}>
          <s>«I have been working in Silicon Valley for ten years»</s>
          <span>No está en la transcripción: descartada</span>
        </motion.div>
        <motion.div className="r-eval" style={{ opacity: eval_ }}>
          <div>
            <b>100 %</b>
            <span>a un nivel o menos</span>
          </div>
          <div>
            <b>42 %</b>
            <span>nivel exacto</span>
          </div>
          <div>
            <b>+0,35</b>
            <span>tiende a subir</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Copy() {
  const { progress } = useScene();
  const step = useStep(progress, [0.25, 0.5, 0.75]);
  return (
    <div className="rs-copy">
      <p className="eyebrow">Tu nivel</p>
      <Title text="Dos evaluadores. *Cada nota con su cita.*" />
      <p className="rs-lede">Después de cada llamada, Umbral estima tu nivel en la escala europea de idiomas (MCER, de A1 a C2). Es una estimación, no un examen oficial.</p>
      <Steps steps={STEPS} step={step} />
    </div>
  );
}

export function Nivel() {
  return (
    <Scene id="nivel" length={3.4} tone="light" label="Cómo se estima tu nivel">
      <div className="rs-stage">
        <Copy />
        <Art />
      </div>
    </Scene>
  );
}
