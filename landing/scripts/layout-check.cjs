// node scripts/layout-check.cjs <base url> [out dir for screenshots]
// Measures the layout instead of eyeballing it: for each screen size and each language, it scrolls
// through the 3D story and every pinned scene and checks, with the boxes the browser reports, that
// nothing collides (the bar, the titles, the drawings, the steps, the captions and the labels),
// that nothing leaves the screen, and that the page never scrolls sideways. Prints one line per
// problem and the smallest scale Fit had to use. Exit code 1 if anything collides.
const { chromium } = require(process.env.PW || "/Users/diegoandresramirezmejia/Dev/portfolio-site/node_modules/playwright");
const fs = require("fs");
const [base, out] = process.argv.slice(2);
if (out) fs.mkdirSync(out, { recursive: true });
const SIZES = [
  [360, 640], [375, 667], [390, 844], [393, 740], [412, 915], [430, 932],
  [768, 1024], [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [844, 390],
];
const LANGS = [["es", "/"], ["en", "/en/"]];
const SCENES = ["veredicto", "preguntas", "nivel"];
const FS = [0.04, 0.18, 0.32, 0.46, 0.6, 0.74, 0.88, 0.98];
const TS = [0.5, 1.5, 1.85, 2.5, 3.3, 3.6, 3.95, 4.3, 4.6, 4.95];

const measure = () => {
  const vis = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return null;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    return { l: r.left, t: r.top, r: r.right, b: r.bottom };
  };
  const hit = (a, b, tol = 1) => a && b && a.l < b.r - tol && b.l < a.r - tol && a.t < b.b - tol && b.t < a.b - tol;
  return { vis: vis.toString(), hit: hit.toString() };
};

(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const problems = [];
  const scales = [];
  for (const [w, h] of SIZES) {
    for (const [lang, path] of LANGS) {
      const tag = `${lang} ${w}x${h}`;
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const errs = [];
      p.on("pageerror", (e) => errs.push(e.message));
      p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 160)));
      // Injected through the browser, not as a <script>, so it also runs under the strict CSP.
      await p.addInitScript({ content: `window.__vis=${measure().vis}; window.__hit=${measure().hit};` });
      await p.goto(base.replace(/\/$/, "") + path, { waitUntil: "networkidle" });
      await p.waitForTimeout(1500);
      // The bar: every visible item inside the pill, none on top of another.
      const nav = await p.evaluate(() => {
        const pill = document.querySelector(".nav-pill").getBoundingClientRect();
        const items = [...document.querySelectorAll(".nav-pill .brand, .nav-pill nav a, .nav-actions > a")].map((el) => [el.className || el.textContent, __vis(el)]).filter(([, r]) => r);
        const bad = [];
        for (const [n, r] of items) if (r.l < pill.left - 1 || r.r > pill.right + 1) bad.push(`${n} sale de la barra`);
        for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (__hit(items[i][1], items[j][1])) bad.push(`${items[i][0]} choca con ${items[j][0]}`);
        return bad;
      });
      nav.forEach((m) => problems.push(`${tag} barra: ${m}`));
      // The story.
      for (const t of TS) {
        const y = await p.evaluate((t) => {
          const blocks = [...document.querySelectorAll("[data-block]")];
          const i = Math.min(blocks.length - 1, Math.floor(t));
          const r = blocks[i].getBoundingClientRect();
          return r.top + scrollY + r.height * (t - i) - innerHeight * 0.5;
        }, t);
        await p.evaluate((y) => window.scrollTo(0, y), y);
        await p.waitForTimeout(450);
        const bad = await p.evaluate(() => {
          const out = [];
          const navR = __vis(document.querySelector(".nav-pill"));
          // Only captions at rest (their sticky frame stuck at the top): on the way in and out they
          // scroll under the bar like any content, and that is not a collision.
          const caps = [...document.querySelectorAll(".caption")]
            .filter((el) => Math.abs(el.closest(".wrap").getBoundingClientRect().top) < 2)
            .map(__vis)
            .filter((r) => r && r.b > 0 && r.t < innerHeight);
          const labels = [...document.querySelectorAll(".label")].filter((el) => parseFloat(el.style.opacity || "0") > 0.3).map((el) => [el.dataset.label, __vis(el)]).filter(([, r]) => r);
          for (const c of caps) if (__hit(c, navR)) out.push("el texto del momento choca con la barra");
          for (const [n, r] of labels) {
            if (__hit(r, navR)) out.push(`etiqueta ${n} choca con la barra`);
            for (const c of caps) if (__hit(r, c, 4)) out.push(`etiqueta ${n} choca con el texto del momento`);
            if (r.l < -1 || r.r > innerWidth + 1 || r.b > innerHeight + 1) out.push(`etiqueta ${n} sale de la pantalla`);
          }
          for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) if (__hit(labels[i][1], labels[j][1], 4)) out.push(`etiqueta ${labels[i][0]} choca con ${labels[j][0]}`);
          if (document.documentElement.scrollWidth > innerWidth + 1) out.push("la página se desplaza de lado");
          return out;
        });
        bad.forEach((m) => problems.push(`${tag} t=${t}: ${m}`));
        if (out && (t === 1.5 || t === 3.6)) await p.screenshot({ path: `${out}/${lang}-${w}x${h}-t${t}.png` });
      }
      // The pinned scenes.
      for (const id of SCENES) {
        const geo = await p.evaluate((id) => {
          const s = document.getElementById(id);
          return { top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight };
        }, id);
        for (const f of FS) {
          await p.evaluate((y) => window.scrollTo(0, y), geo.top + (geo.h - h) * f);
          await p.waitForTimeout(f === FS[0] ? 700 : 420);
          const r = await p.evaluate((id) => {
            const s = document.getElementById(id);
            // A scene that lies flat (reduced motion, or a phone held sideways) scrolls like any
            // content: only its own parts must not collide.
            const flat = s.classList.contains("still");
            const navR = __vis(document.querySelector(".nav-pill"));
            const title = __vis(s.querySelector(".rs-title"));
            const eyebrow = __vis(s.querySelector(".rs-copy .eyebrow"));
            const art = __vis(s.querySelector(".fit-inner"));
            const step = __vis(s.querySelector(".rs-step.on")) || __vis(s.querySelector(".rs-step"));
            const scale = parseFloat(s.querySelector(".fit-inner")?.dataset.scale || "1");
            const boxes = [["barra", flat ? null : navR], ["antetítulo", eyebrow], ["título", title], ["dibujo", art], ["paso", flat ? null : step]];
            const out = [];
            for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (__hit(boxes[i][1], boxes[j][1])) out.push(`${boxes[i][0]} choca con ${boxes[j][0]}`);
            if (!flat) for (const [n, b] of boxes.slice(1)) if (b && (b.b > innerHeight + 1 || b.t < -1 || b.l < -1 || b.r > innerWidth + 1)) out.push(`${n} sale de la pantalla`);
            if (document.documentElement.scrollWidth > innerWidth + 1) out.push("la página se desplaza de lado");
            // Nothing inside the drawing may stick out of its lit stage.
            const stage = s.querySelector(".stage");
            if (stage) {
              const sr = stage.getBoundingClientRect();
              for (const el of stage.querySelectorAll("*")) {
                const cs = getComputedStyle(el);
                if (cs.display === "none" || parseFloat(cs.opacity) === 0) continue;
                const r = el.getBoundingClientRect();
                if (r.width && (r.right > sr.right + 1 || r.left < sr.left - 1 || r.bottom > sr.bottom + 1)) {
                  out.push(`${el.className || el.tagName} se sale del dibujo`);
                  break;
                }
              }
            }
            return { out, scale };
          }, id);
          scales.push([r.scale, `${tag} ${id}`]);
          r.out.forEach((m) => problems.push(`${tag} ${id} ${Math.round(f * 100)}%: ${m}`));
          if (out && (f === 0.46 || f === 0.88)) await p.screenshot({ path: `${out}/${lang}-${w}x${h}-${id}-${Math.round(f * 100)}.png` });
        }
      }
      // The bands and the close: only that nothing scrolls sideways.
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await p.waitForTimeout(500);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) problems.push(`${tag} final: la página se desplaza de lado`);
      if (out) await p.screenshot({ path: `${out}/${lang}-${w}x${h}-cierre.png` });
      if (errs.length) problems.push(`${tag} consola: ${errs.join(" | ")}`);
      await p.close();
    }
  }
  await b.close();
  scales.sort((a, b) => a[0] - b[0]);
  const uniq = [...new Set(problems)];
  console.log(uniq.length ? uniq.join("\n") : "sin choques");
  const per = {};
  for (const [s, n] of scales) {
    const k = n.split(" ").slice(0, 2).join(" ") + " " + n.split(" ")[2];
    per[k] = Math.min(per[k] ?? 1, s);
  }
  console.log("escala mínima del dibujo por pantalla:\n" + Object.entries(per).filter(([, s]) => s < 0.999).map(([k, s]) => `  ${k}: ${s}`).join("\n"));
  process.exit(uniq.length ? 1 : 0);
})();
