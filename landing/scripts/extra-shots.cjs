// node scripts/extra-shots.cjs <out dir> <url>: the close, and the page with reduced motion.
const { chromium } = require(process.env.PW || "/Users/diegoandresramirezmejia/Dev/portfolio-site/node_modules/playwright");
const [out, url] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(url, { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  const y = await p.evaluate(() => { const s = document.querySelector(".cierre"); return s.getBoundingClientRect().top + scrollY - 60; });
  await p.evaluate((y) => window.scrollTo(0, y), y);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/d-cierre.png` });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const r = await ctx.newPage();
  const errs = [];
  r.on("pageerror", (e) => errs.push(e.message));
  await r.goto(url, { waitUntil: "networkidle" });
  await r.waitForTimeout(1500);
  for (const id of ["momento-2", "momento-3", "veredicto", "nivel"]) {
    const yy = await r.evaluate((id) => { const s = document.getElementById(id); return s.getBoundingClientRect().top + scrollY + 20; }, id);
    await r.evaluate((y) => window.scrollTo(0, y), yy);
    await r.waitForTimeout(900);
    await r.screenshot({ path: `${out}/r-${id}.png` });
  }
  console.log("reduced errores:", errs.length ? errs : "ninguno");
  await b.close();
})();
