// node scripts/perf.cjs <url> <ids separados por coma> [factor]: frame times while scrolling, CPU slowed.
const { chromium } = require(process.env.PW || "/Users/diegoandresramirezmejia/Dev/portfolio-site/node_modules/playwright");
const [url, ids, rate = 4] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await p.context().newCDPSession(p);
  await p.goto(url, { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: +rate });
  for (const id of ids.split(",")) {
    await p.evaluate((id) => { const s = document.getElementById(id); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 10); }, id);
    await p.waitForTimeout(800);
    await p.mouse.move(700, 450);
    await p.evaluate(() => { window.__f = []; let last = performance.now(); const tick = (t) => { window.__f.push(t - last); last = t; if (window.__run) requestAnimationFrame(tick); }; window.__run = true; requestAnimationFrame(tick); });
    const h = await p.evaluate((id) => document.getElementById(id).offsetHeight, id);
    for (let i = 0; i < Math.round(h / 100); i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(16); }
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => { window.__run = false; const f = window.__f.slice(2).sort((a, b) => a - b); return { n: f.length, p50: f[f.length >> 1].toFixed(1), p95: f[Math.floor(f.length * 0.95)].toFixed(1), max: f[f.length - 1].toFixed(0) }; });
    console.log(id, JSON.stringify(r));
  }
  await b.close();
})();
