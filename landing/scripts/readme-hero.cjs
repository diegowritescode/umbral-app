// node scripts/readme-hero.cjs <dev server url>
// Makes the README's top image: the doorway of the 3D scene with its three bars lit and the phone
// on its stand showing the paid toll, next to three real app screens (the shield, the call, the
// toll paid). Writes ../docs/assets/readme/hero.jpg (the English page's scene) and hero-es.jpg.
// Run it against the dev server (npm run dev), not a build: it imports the page's own modules to
// render the lit bars from a wide camera, a view that scrolling alone never shows.
const { chromium } = require(process.env.PW || "/Users/diegoandresramirezmejia/Dev/portfolio-site/node_modules/playwright");
const fs = require("fs");
const path = require("path");
const [base] = process.argv.slice(2);
const root = path.join(__dirname, "..");
const shotsDir = path.join(root, "../docs/assets/readme");
const W = 1860, H = 1040;
const img = (p) => `data:image/${p.endsWith(".png") ? "png" : "jpeg"};base64,${fs.readFileSync(p).toString("base64")}`;

async function scene(b, url, out) {
  const p = await b.newPage({ viewport: { width: W / 1.5, height: Math.round(H / 1.5) }, deviceScaleFactor: 1.5 });
  await p.goto(url, { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  await p.addStyleTag({ content: ".nav, .labels, .caption, .hero-copy, .cue, [data-label] { visibility: hidden !important; } .hero::before { display: none !important; }" });
  // Scroll to t = 4.05: the three bars full and glowing, the phone on the paid screen.
  const y = await p.evaluate(() => {
    const r = document.querySelectorAll("[data-block]")[4].getBoundingClientRect();
    return r.top + scrollY + r.height * 0.05 - innerHeight * 0.5;
  });
  await p.evaluate((y) => window.scrollTo(0, y), y);
  await p.waitForTimeout(1600);
  // Then one frame by hand, from the wide camera of t = 2.6, stepped back, the subject on the left.
  await p.evaluate(async () => {
    const res = performance.getEntriesByType("resource").map((e) => e.name);
    const f = await import(res.find((n) => n.includes("@react-three_fiber.js")));
    const tl = await import(res.find((n) => n.includes("/src/scene/timeline.ts")));
    const three = await import(res.find((n) => /deps\/three\.js/.test(n)));
    const { gl, scene, camera, size } = [...f._roots.values()][0].store.getState();
    const pos = new three.Vector3();
    const target = new three.Vector3();
    tl.cameraAt(2.6, pos, target, 1.45);
    camera.position.copy(pos);
    camera.lookAt(target);
    camera.fov = 38;
    camera.setViewOffset(size.width, size.height, size.width * 0.27, 0, size.width, size.height);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    gl.render(scene, camera);
  });
  await p.screenshot({ path: out });
  await p.close();
}

async function compose(b, scenePng, out) {
  const shots = ["escudo.jpg", "peaje-llamada.jpg", "peaje-cumplido.jpg"].map((f) => img(path.join(shotsDir, f)));
  const PW = 280, GAP = 46, X0 = 872, PH = PW / 0.4885, CY = (H - PH) / 2;
  const phones = shots
    .map((s, i) => `<img src="${s}" style="position:absolute;left:${X0 + i * (PW + GAP)}px;top:${CY + (i === 1 ? -34 : 30)}px;width:${PW}px;border-radius:34px;box-shadow:0 0 0 10px #1c1a1f,0 40px 80px -24px rgba(52,40,20,.6);transform:rotate(${[-3, 0, 3][i]}deg);z-index:${[1, 3, 2][i]}">`)
    .join("");
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await p.setContent(`<!doctype html><html><head><style>*{box-sizing:border-box;margin:0} body{width:${W}px;height:${H}px;overflow:hidden;background:#f7f4ee;position:relative}</style></head><body>
<div style="position:absolute;inset:0;background:url(${img(scenePng)}) center / cover no-repeat"></div>
<div style="position:absolute;inset:0;background:radial-gradient(34% 52% at 74% 52%,rgba(247,244,238,.75),rgba(247,244,238,0) 70%)"></div>
${phones}</body></html>`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: out, type: "jpeg", quality: 86 });
  await p.close();
}

(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "umbral-hero-"));
  const url = base.replace(/\/$/, "");
  for (const [lang, page, out] of [["en", "/en/", "hero.jpg"], ["es", "/", "hero-es.jpg"]]) {
    await scene(b, url + page, path.join(tmp, `${lang}.png`));
    await compose(b, path.join(tmp, `${lang}.png`), path.join(shotsDir, out));
  }
  await b.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("listo: ../docs/assets/readme/hero.jpg, hero-es.jpg");
})();
