// The sections that are not pinned: the notebook, the house rules, the honest state and the dark
// close, where the mark draws itself. Sources in copy.ts.
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { RELEASES_URL, T } from "../copy";
import { scrollToId } from "../story";
import { Reveal, Words } from "../ui/Words";

const RETURNS = [1, 3, 7, 14, 30];

export function Cuaderno() {
  return (
    <section id="cuaderno" className="rs-band" data-tone="light" aria-label={T.cuaderno.label}>
      <div className="wrap">
        <Reveal className="band-head">
          <p className="eyebrow">{T.cuaderno.eyebrow}</p>
          <Words text={T.cuaderno.title} />
          <p className="rs-lede">{T.cuaderno.lede}</p>
        </Reveal>
        <div className="notebook">
          {T.cuaderno.entries.map((n) => (
            <Reveal key={n.said} className="note-card">
              <span className="nc-said">
                {T.cuaderno.said} <q>{n.said}</q>
              </span>
              <b className="nc-right">{n.right}</b>
              <span className="nc-why">{n.why}</span>
              <span className="nc-tag">{n.tag}</span>
            </Reveal>
          ))}
        </div>
        <Reveal className="returns">
          <span className="returns-t">{T.cuaderno.returns}</span>
          <ol>
            {RETURNS.map((d) => (
              <li key={d}>
                <b>{d}</b>
                <span>{d === 1 ? T.cuaderno.day : T.cuaderno.days}</span>
              </li>
            ))}
          </ol>
          <span className="returns-note">{T.cuaderno.note}</span>
        </Reveal>
      </div>
    </section>
  );
}

export function Reglas() {
  return (
    <section id="reglas" className="rs-band" data-tone="light" aria-label={T.reglas.label}>
      <div className="wrap">
        <Reveal className="band-head">
          <p className="eyebrow">{T.reglas.eyebrow}</p>
          <Words text={T.reglas.title} />
        </Reveal>
        <ul className="features">
          {T.reglas.rules.map((r) => (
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

export function Estado() {
  return (
    <section id="estado" className="rs-band" data-tone="light" aria-label={T.estado.label}>
      <div className="wrap estado-grid">
        <Reveal className="band-head">
          <p className="eyebrow">{T.estado.eyebrow}</p>
          <Words text={T.estado.title} />
          <p className="rs-lede">{T.estado.lede}</p>
        </Reveal>
        <ul className="state">
          {T.estado.items.map((s) => (
            <li key={s.t} className={s.kind}>
              <i aria-hidden="true">{s.kind === "ok" ? "✓" : "–"}</i>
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
    <section ref={ref} className="rs-band cierre" data-tone="dark" aria-label={T.cierre.label}>
      <div className="wrap cierre-grid">
        <Reveal>
          <p className="eyebrow">{T.cierre.eyebrow}</p>
          <Words text={T.cierre.title} />
          <p className="cierre-text">{T.cierre.text}</p>
          <div className="actions">
            <a className="btn primary" href={RELEASES_URL} rel="noopener">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="btn-icon">
                <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {T.cierre.download}
            </a>
            <a
              className="btn ghost"
              href="#inicio"
              onClick={(e) => {
                e.preventDefault();
                scrollToId("inicio");
              }}
            >
              {T.cierre.back}
            </a>
          </div>
          <p className="cierre-fine">{T.cierre.fine}</p>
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
