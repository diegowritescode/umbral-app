// node scripts/preview-images.cjs <base url> [social]
// Makes the link previews from the real page: a clean frame of the 3D scene (the doorway with the
// three bars lit) composed with the mark and the title, for the Spanish and the English page
// (public/og.jpg, public/og-en.jpg), and the repository's social preview from real app screens
// (../docs/assets/social-preview.png, uploaded by hand in GitHub: Settings, Social preview). The same
// image is the README's banner, with a Spanish twin for README.es.md (social-preview-es.png).
// With "social", it makes only the two repository images.
const { chromium } = require(process.env.PW || "/Users/diegoandresramirezmejia/Dev/portfolio-site/node_modules/playwright");
const fs = require("fs");
const path = require("path");
const [base] = process.argv.slice(2);
const root = path.join(__dirname, "..");
const font = (p) => `data:font/woff2;base64,${fs.readFileSync(path.join(root, "node_modules", p)).toString("base64")}`;
const img = (p) => `data:image/${p.endsWith(".png") ? "png" : "jpeg"};base64,${fs.readFileSync(p).toString("base64")}`;
const FONTS = `
@font-face { font-family: N; src: url(${font("@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2")}); font-weight: 200 1000; }
@font-face { font-family: I; src: url(${font("@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")}); font-weight: 100 900; }
@font-face { font-family: S; src: url(${font("@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2")}); font-style: italic; }
@font-face { font-family: M; src: url(${font("@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2")}); font-weight: 100 800; }`;
const MARK = `<svg viewBox="0 0 64 64" width="56" height="56"><path d="M13 56V32a19 19 0 0 1 38 0v24" fill="none" stroke="#2f4bd6" stroke-width="9" stroke-linecap="round"/><path d="M24 50V38M32 57V31M40 50V38" fill="none" stroke="#935508" stroke-width="6" stroke-linecap="round"/></svg>`;

async function sceneFrame(b, url, out) {
  const p = await b.newPage({ viewport: { width: 1500, height: 940 }, deviceScaleFactor: 1.6 });
  await p.goto(url, { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  await p.addStyleTag({ content: ".nav, .labels, .caption, .hero-copy, .cue { visibility: hidden !important; } .hero::before { display: none !important; }" });
  const y = await p.evaluate(() => {
    const t = 3.97;
    const blocks = [...document.querySelectorAll("[data-block]")];
    const r = blocks[3].getBoundingClientRect();
    return r.top + scrollY + r.height * (t - 3) - innerHeight * 0.5;
  });
  await p.evaluate((y) => window.scrollTo(0, y), y);
  await p.waitForTimeout(1600);
  await p.screenshot({ path: out });
  await p.close();
}

async function compose(b, html, w, h, out) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.setContent(`<!doctype html><html><head><style>${FONTS} *{box-sizing:border-box;margin:0} body{width:${w}px;height:${h}px;overflow:hidden;background:#f7f4ee;color:#1c1a1f}</style></head><body>${html}</body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out, type: out.endsWith(".png") ? "png" : "jpeg", quality: out.endsWith(".png") ? undefined : 88 });
  await p.close();
}

const og = (scene, t) => `
<div style="position:absolute;inset:0;background:url(${scene}) 70% 50% / cover no-repeat"></div>
<div style="position:absolute;inset:0;background:linear-gradient(90deg,#f7f4ee 0%,rgba(247,244,238,.96) 34%,rgba(247,244,238,.55) 54%,rgba(247,244,238,0) 70%)"></div>
<div style="position:absolute;left:64px;top:56px;bottom:52px;width:600px;display:flex;flex-direction:column">
  <div style="display:flex;align-items:center;gap:14px">${MARK}<span style="font:900 38px N;letter-spacing:-.01em">Umbral</span></div>
  <h1 style="margin-top:44px;font:900 74px/0.98 N;letter-spacing:-.035em">${t.a}<br><span style="font:italic 400 84px/1 S;color:#2f4bd6;letter-spacing:-.01em;background:linear-gradient(transparent 64%,rgba(47,75,214,.2) 64%,rgba(47,75,214,.2) 92%,transparent 92%)">${t.b}</span></h1>
  <p style="margin-top:26px;font:450 27px/1.42 I;color:#3b3731;max-width:540px">${t.sub}</p>
  <p style="margin-top:auto;font:500 21px M;letter-spacing:.02em;color:#2440c4">${t.url}</p>
</div>`;

const SOCIAL = {
  en: {
    h1: `Three minutes<br>of English <span style="font:italic 400 72px/1 S;color:#2f4bd6">and<br>you're in.</span>`,
    sub: "An Android app that keeps the apps you choose closed until you speak English for three minutes with an AI voice coach.",
    chips: ["Expo + React Native", "WebRTC voice", "CEFR rubric with quotes"],
  },
  es: {
    h1: `Tres minutos<br>de inglés <span style="font:italic 400 72px/1 S;color:#2f4bd6">y<br>entras.</span>`,
    sub: "Una app de Android que deja cerradas las apps que escoges hasta que hablas inglés tres minutos con un coach de voz con IA.",
    chips: ["Expo + React Native", "Voz por WebRTC", "Rúbrica MCER con citas"],
  },
};

const social = (shots, t) => `
<div style="position:absolute;inset:0;background:radial-gradient(46% 70% at 80% 40%,rgba(47,75,214,.13),transparent 70%),radial-gradient(30% 50% at 96% 96%,rgba(245,191,79,.25),transparent 70%)"></div>
<div style="position:absolute;left:72px;top:64px;bottom:60px;width:610px;display:flex;flex-direction:column">
  <div style="display:flex;align-items:center;gap:14px">${MARK}<span style="font:900 38px N">Umbral</span></div>
  <h1 style="margin-top:36px;font:900 64px/0.98 N;letter-spacing:-.035em">${t.h1}</h1>
  <p style="margin-top:22px;font:450 23px/1.45 I;color:#3b3731;max-width:560px">${t.sub}</p>
  <div style="margin-top:22px;display:flex;flex-wrap:wrap;gap:10px">${t.chips.map((c) => `<span style="font:500 15px M;padding:7px 12px;border-radius:999px;background:#e9edfb;color:#2440c4">${c}</span>`).join("")}</div>
  <p style="margin-top:auto;font:500 20px M;color:#625d55">github.com/diegowritescode/umbral-app</p>
</div>
${shots
  .map(
    (s, i) => `<img src="${s}" style="position:absolute;top:${[110, 70, 120][i]}px;left:${[735, 875, 1015][i]}px;width:220px;border-radius:26px;box-shadow:0 0 0 7px #1c1a1f,0 30px 60px -20px rgba(52,40,20,.55);transform:rotate(${[-6, 0, 6][i]}deg);z-index:${[1, 3, 2][i]}">`,
  )
  .join("")}`;

(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "umbral-og-"));
  const onlySocial = process.argv[3] === "social";
  if (!onlySocial) {
  await sceneFrame(b, base.replace(/\/$/, "") + "/", path.join(tmp, "es.png"));
  await sceneFrame(b, base.replace(/\/$/, "") + "/en/", path.join(tmp, "en.png"));
  await compose(b, og(img(path.join(tmp, "es.png")), { a: "Tres minutos<br>de inglés", b: "y entras.", sub: "Un bloqueador de apps que se abre hablando inglés con un coach de voz.", url: "umbral.deviego.xyz · Android" }), 1200, 630, path.join(root, "public/og.jpg"));
  await compose(b, og(img(path.join(tmp, "en.png")), { a: "Three minutes<br>of English", b: "and you're in.", sub: "An app blocker that opens when you speak English with a voice coach.", url: "umbral.deviego.xyz/en · Android" }), 1200, 630, path.join(root, "public/og-en.jpg"));
  }
  const shots = ["peaje-llamada.jpg", "peaje-cumplido.jpg", "repaso.jpg"].map((f) => img(path.join(root, "../docs/assets/readme", f)));
  await compose(b, social(shots, SOCIAL.en), 1280, 640, path.join(root, "../docs/assets/social-preview.png"));
  await compose(b, social(shots, SOCIAL.es), 1280, 640, path.join(root, "../docs/assets/social-preview-es.png"));
  await b.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(onlySocial ? "listo: ../docs/assets/social-preview.png, social-preview-es.png" : "listo: public/og.jpg, public/og-en.jpg, ../docs/assets/social-preview.png, social-preview-es.png");
})();
