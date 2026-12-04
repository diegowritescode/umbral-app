// node scripts/story-shots.cjs <out dir> <url> [d|m]
// Captures the 3D story at fixed values of t and each pinned scene at several points, desktop
// (1440x900) and phone (390x844), and prints console errors. Uses the Playwright of another local
// project (no install here) with the system Chrome.
const { chromium } = require(process.env.PW || "/Users/diegoandresramirezmejia/Dev/portfolio-site/node_modules/playwright");
const fs = require("fs");
const [out, url, only] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const TS = [0.5, 1.5, 1.85, 2.5, 3.3, 3.6, 3.95, 4.3, 4.6, 4.95];
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const sizes = [["d", { width: 1440, height: 900 }], ["m", { width: 390, height: 844 }]].filter(([n]) => !only || n === only);
  for (const [name, vp] of sizes) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: name === "m" ? 2 : 1 });
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 200)));
    await p.goto(url, { waitUntil: "networkidle" });
    await p.waitForTimeout(2500);
    // The story: scroll so that t lands on each value (t = block + progress past mid-screen).
    for (const t of TS) {
      const y = await p.evaluate((t) => {
        const blocks = [...document.querySelectorAll("[data-block]")];
        const i = Math.min(blocks.length - 1, Math.floor(t));
        const r = blocks[i].getBoundingClientRect();
        const top = r.top + scrollY;
        return top + r.height * (t - i) - innerHeight * 0.5;
      }, t);
      await p.evaluate((y) => window.scrollTo(0, y), y);
      await p.waitForTimeout(1300);
      await p.screenshot({ path: `${out}/${name}-t${t.toFixed(2)}.png` });
    }
    const secs = await p.evaluate(() => [...document.querySelectorAll(".cycle > section[id], .cycle section[id]")].map((s) => ({ id: s.id, top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight })));
    for (const s of secs) {
      const pinned = s.h > vp.height * 1.5;
      for (const f of pinned ? [0.1, 0.3, 0.55, 0.8, 0.98] : [0]) {
        await p.evaluate((y) => window.scrollTo(0, y), pinned ? s.top + (s.h - vp.height) * f : s.top - 40);
        await p.waitForTimeout(900);
        await p.screenshot({ path: `${out}/${name}-${s.id}-${String(Math.round(f * 100)).padStart(3, "0")}.png` });
      }
    }
    console.log(name, "errores:", errs.length ? errs : "ninguno");
    await p.close();
  }
  await b.close();
})();
