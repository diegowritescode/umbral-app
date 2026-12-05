// The Umbral landing: a 3D story of one evening (the phone, the doorway, the three bars of the
// voice, the crossing) that moves with the scroll, then scenes that explain the verdict, the
// question door, the level and the notebook, and the honest state. Every word is in copy.ts, in
// Spanish and English.
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { RELEASES_URL, REPO_URL, T } from "./copy";
import { ease, onStory, startStory, story } from "./story";
import { Sections } from "./sections/Sections";
import { Mark } from "./ui/Mark";
import { Words } from "./ui/Words";
import "./landing.css";

const Scene = lazy(() => import("./scene/Scene").then((m) => ({ default: m.Scene })));

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const SECTIONS = T.nav.links.map((n) => n.href.slice(1));

function HeroTitle() {
  const [a, b] = T.hero.title;
  return (
    <h1 className="hero-title" aria-label={`${a} ${b.replace(/\*/g, "")}`}>
      <span className="line" style={{ "--i": 0 } as CSSProperties} aria-hidden="true">
        <span>{a}</span>
      </span>
      <span className="line" style={{ "--i": 1 } as CSSProperties} aria-hidden="true">
        <span className="accent hl">{b.replace(/\*/g, "")}</span>
      </span>
    </h1>
  );
}

export default function Landing() {
  const storyRef = useRef<HTMLElement>(null);
  const webgl = useMemo(hasWebGL, []);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => startStory(storyRef.current!), []);
  useEffect(() => {
    // Each caption's heading assembles as its moment arrives.
    const caps = Array.from(document.querySelectorAll<HTMLElement>("[data-caption]"));
    return onStory((t) => {
      caps.forEach((el, k) => {
        const p = story.reduced ? 1 : ease(t, k + 1 - 0.32, k + 1 + 0.08);
        el.style.setProperty("--p", p.toFixed(3));
      });
    });
  }, []);
  useEffect(() => {
    // The phone's screen is drawn with the page fonts, so wait for them (briefly).
    let done = false;
    const go = () => {
      if (!done) {
        done = true;
        setFontsReady(true);
      }
    };
    document.fonts?.ready.then(go, go);
    const t = setTimeout(go, 1800);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>(".nav");
    const solid = document.querySelector<HTMLElement>(".solid");
    const tones = Array.from(document.querySelectorAll<HTMLElement>(".cycle [data-tone]"));
    const links = Array.from(document.querySelectorAll<HTMLElement>("[data-nav]"));
    const check = () => {
      if (!nav || !solid) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      nav.style.setProperty("--read", String(max > 0 ? window.scrollY / max : 0));
      let current = "";
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.45) current = id;
      }
      links.forEach((a) => a.classList.toggle("on", a.dataset.nav === current));
      if (solid.getBoundingClientRect().top > 64) return void (nav.dataset.over = "scene");
      const under = tones.find((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 40 && r.bottom > 40;
      });
      nav.dataset.over = under?.dataset.tone === "dark" ? "dark" : "solid";
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  return (
    <div className="landing">
      <div className={`scene-wrap${webgl ? "" : " no-webgl"}`} aria-hidden="true">
        {webgl && fontsReady ? (
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        ) : null}
      </div>

      <header className="nav">
        <div className="nav-pill">
          <a className="brand" href="#inicio" aria-label={T.nav.home}>
            <Mark />
            <span className="brand-word">Umbral</span>
          </a>
          <nav aria-label={T.nav.sections}>
            {T.nav.links.map((n) => (
              <a key={n.href} href={n.href} data-nav={n.href.slice(1)}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <a className="nav-lang" href={T.other.href} hrefLang={T.other.lang} lang={T.other.lang} aria-label={T.other.label} title={T.other.label}>
              {T.other.short}
            </a>
            <a className="nav-call" href="#momento-3">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 10v4M12 7v10M16 10v4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
              {T.nav.call}
            </a>
            <a className="nav-cta" href={RELEASES_URL} rel="noopener">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="long">{T.nav.download}</span>
              <span className="short">{T.nav.downloadShort}</span>
            </a>
          </div>
          <span className="nav-progress" aria-hidden="true" />
        </div>
      </header>

      <main>
        <section className="story" ref={storyRef} aria-label={T.story}>
          <div className="block hero" data-block id="inicio">
            <div className="wrap">
              <div className="hero-copy">
                <p className="eyebrow">{T.hero.eyebrow}</p>
                <HeroTitle />
                <p className="hero-sub">{T.hero.body}</p>
                <div className="actions">
                  <a className="btn primary" href="#momento-1">
                    {T.hero.primary}
                  </a>
                  <a className="btn ghost" href="#veredicto">
                    {T.hero.secondary}
                  </a>
                </div>
                <ul className="hero-meta">
                  {T.hero.chips.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="cue" aria-hidden="true">
              <span>{T.hero.cue}</span>
              <i />
            </div>
          </div>

          {T.moments.map((m, i) => (
            <div key={m.n} className={`block step step-${i + 1}`} data-block id={`momento-${i + 1}`}>
              <div className="wrap">
                <article className="caption" data-caption={i + 1}>
                  <div className="cap-top">
                    <span className="cap-num">{m.n}</span>
                    <span className="kicker">{m.kicker}</span>
                    <span className="cap-dots" aria-hidden="true">
                      {T.moments.map((_, d) => (
                        <i key={d} className={d === i ? "on" : d < i ? "done" : undefined} />
                      ))}
                    </span>
                  </div>
                  <Words text={m.title} />
                  <p>{m.text}</p>
                  {m.fine ? <p className="fine">{m.fine}</p> : null}
                </article>
              </div>
            </div>
          ))}
        </section>

        {/* Labels that ride on the 3D scene, placed by it */}
        <div className="labels" aria-hidden="true">
          {T.labels.notes.map(([app, text], i) => (
            <div key={app} className="label note" data-label={`n${i + 1}`}>
              <i className="app" style={{ background: ["#2f6fb5", "#d9497a", "#d6453d"][i] }} />
              <span>
                <b>{app}</b> {text}
              </span>
            </div>
          ))}
          <div className="label count" data-label="count">
            <span className="count-n">
              <b className="num" data-count>
                0
              </b>
              <em>{T.labels.countOf}</em>
            </span>
            <span>{T.labels.countSub}</span>
          </div>
          <ul className="label checks" data-label="checks">
            {T.labels.checks.map((c) => (
              <li key={c} data-check>
                {c}
              </li>
            ))}
            <li className="ex">{T.labels.example}</li>
          </ul>
          <div className="label free" data-label="free">
            <b>15:00</b>
            <span>{T.labels.freeSub}</span>
          </div>
        </div>

        <div className="solid">
          <Sections />
          <footer className="foot">
            <div className="wrap foot-row">
              <span className="brand-sm">
                <Mark /> Umbral
              </span>
              <span>{T.foot.place}</span>
              <a className="foot-link" href={REPO_URL} rel="noopener">
                {T.foot.code}
              </a>
              <a className="foot-link" href={T.other.href} hrefLang={T.other.lang} lang={T.other.lang}>
                {T.other.label}
              </a>
              <span className="foot-note">{T.foot.disclaimer}</span>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
