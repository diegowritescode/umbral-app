// The sections that are not pinned: the notebook, the house rules, the honest state and the dark
// close, where the mark draws itself. Sources in copy.ts.
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { AUTHOR_URL, NOTEBOOK } from "../copy";
import { scrollToId } from "../story";
import { Reveal, Words } from "../ui/Words";

const RETURNS = [1, 3, 7, 14, 30];

export function Cuaderno() {
  return (
    <section id="cuaderno" className="rs-band" data-tone="light" aria-label="El cuaderno de errores">
      <div className="wrap">
        <Reveal className="band-head">
          <p className="eyebrow">Lo que queda</p>
          <Words text="Lo que dijiste, *y cómo se dice.*" />
          <p className="rs-lede">
            Después de colgar, los errores de la llamada van a un cuaderno, con la frase exacta que dijiste. Otros bloqueadores te devuelven tiempo. Este te deja algo.
          </p>
        </Reveal>
        <div className="notebook">
          {NOTEBOOK.map((n) => (
            <Reveal key={n.said} className="note-card">
              <span className="nc-said">
                Dijiste: <q>{n.said}</q>
              </span>
              <b className="nc-right">{n.right}</b>
              <span className="nc-why">{n.why}</span>
              <span className="nc-tag">{n.tag}</span>
            </Reveal>
          ))}
        </div>
        <Reveal className="returns">
          <span className="returns-t">Cada error vuelve a repaso a los</span>
          <ol>
            {RETURNS.map((d) => (
              <li key={d}>
                <b>{d}</b>
                <span>{d === 1 ? "día" : "días"}</span>
              </li>
            ))}
          </ol>
          <span className="returns-note">Frases reales del cuaderno de quien hizo Umbral. Si un error se repite en las llamadas, el coach te da ocasiones de practicarlo.</span>
        </Reveal>
      </div>
    </section>
  );
}

const RULES = [
  { t: "Nunca un castigo", d: "Nada en pantalla dice «bloqueado» ni «fallaste». Lo que cierra el paso siempre dice cómo se pasa." },
  { t: "Dos emergencias al día", d: "Cinco minutos sin hablar, para lo que no puede esperar. Quedan registradas y nunca cuentan como peaje pagado." },
  { t: "Hoy más suave", d: "Para un día malo: un escalón menos y sin insistir en tus errores de siempre hasta la medianoche. El peaje no cambia." },
  { t: "Tú escoges las apps", d: "El peaje lo pones tú, sobre ti mismo, en las apps que tú escojas. Es autocontrol, no vigilancia." },
  { t: "Tu uso no sale del teléfono", d: "Qué apps abres y cuánto rato se queda en el celular. Una prueba automática revisa que nunca viaje al servidor." },
  { t: "Las claves viven en el servidor", d: "El teléfono nunca tiene la llave de la IA: la llamada se arma en el servidor, que también la mide." },
];

export function Reglas() {
  return (
    <section id="reglas" className="rs-band" data-tone="light" aria-label="Las reglas de la casa">
      <div className="wrap">
        <Reveal className="band-head">
          <p className="eyebrow">Las reglas de la casa</p>
          <Words text="Siempre hay *cómo pasar.*" />
        </Reveal>
        <ul className="features">
          {RULES.map((r) => (
            <li key={r.t}>
              <b>{r.t}</b>
              <span>{r.d}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const STATE = [
  { ok: true, t: "Funciona todos los días en el teléfono de quien la hizo, con llamadas reales al coach." },
  { ok: true, t: "Android, instalada desde un APK propio." },
  { ok: true, t: "717 pruebas automáticas en la app y 485 en el servidor (4 de diciembre de 2026)." },
  { ok: false, t: "No está en Google Play ni en iPhone." },
  { ok: false, t: "El registro está cerrado: hoy es para una persona. Cada llamada cuesta dinero de verdad en IA." },
];

export function Estado() {
  return (
    <section id="estado" className="rs-band" data-tone="light" aria-label="En qué estado está">
      <div className="wrap estado-grid">
        <Reveal className="band-head">
          <p className="eyebrow">Estado</p>
          <Words text="Hecha para una persona. *Y la usa.*" />
          <p className="rs-lede">Umbral nació para resolver un problema propio. Esto es lo que hay hoy, sin adornos.</p>
        </Reveal>
        <ul className="state">
          {STATE.map((s) => (
            <li key={s.t} className={s.ok ? "ok" : "no"}>
              <i aria-hidden="true">{s.ok ? "✓" : "–"}</i>
              <span>{s.t}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Cierre() {
  const ref = useRef<HTMLElement>(null);
  const reduced = !!useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const arch = useTransform(scrollYProgress, (v) => (reduced ? 1 : Math.min(1, Math.max(0, (v - 0.15) / 0.45))));
  const bar = (i: number) => useTransform(scrollYProgress, (v) => (reduced ? 1 : Math.min(1, Math.max(0, (v - 0.55 - i * 0.1) / 0.15))));
  const b0 = bar(0);
  const b1 = bar(1);
  const b2 = bar(2);
  return (
    <section ref={ref} className="rs-band cierre" data-tone="dark" aria-label="Cierre">
      <div className="wrap cierre-grid">
        <Reveal>
          <p className="eyebrow">Umbral</p>
          <Words text="Otros te devuelven tiempo. *Umbral te deja inglés.*" />
          <p className="cierre-text">
            Tres minutos de inglés cada vez que ibas a abrir una app. Tu nivel y tus errores, guardados. La puerta sigue ahí, y se abre hablando.
          </p>
          <div className="actions">
            <a className="btn primary" href={AUTHOR_URL} rel="noopener">
              Conoce a quien la hizo
            </a>
            <a
              className="btn ghost"
              href="#inicio"
              onClick={(e) => {
                e.preventDefault();
                scrollToId("inicio");
              }}
            >
              Volver a la puerta
            </a>
          </div>
          <p className="cierre-fine">Hoy no se puede descargar: el registro está cerrado.</p>
        </Reveal>
        <div className="cierre-art" aria-hidden="true">
          <svg viewBox="0 0 64 64" className="closing-mark">
            <motion.path d="M13 56V32a19 19 0 0 1 38 0v24" fill="none" stroke="#8fa2ff" strokeWidth="9" strokeLinecap="round" style={{ pathLength: arch }} />
            <motion.path d="M24 50V38" fill="none" stroke="#f5bf4f" strokeWidth="6" strokeLinecap="round" style={{ pathLength: b0, opacity: b0 }} />
            <motion.path d="M32 57V31" fill="none" stroke="#f5bf4f" strokeWidth="6" strokeLinecap="round" style={{ pathLength: b1, opacity: b1 }} />
            <motion.path d="M40 50V38" fill="none" stroke="#f5bf4f" strokeWidth="6" strokeLinecap="round" style={{ pathLength: b2, opacity: b2 }} />
          </svg>
        </div>
      </div>
    </section>
  );
}
