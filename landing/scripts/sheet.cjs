// node scripts/sheet.cjs <out.png> <columns> <img1> <img2> ...  (contact sheet, no PIL needed)
const { chromium } = require(process.env.PW || "/Users/diegoandresramirezmejia/Dev/portfolio-site/node_modules/playwright");
const fs = require("fs");
(async () => {
  const [out, cols, ...files] = process.argv.slice(2);
  const imgs = files.map((f) => `<figure><img src="data:image/png;base64,${fs.readFileSync(f).toString("base64")}"><figcaption>${f.split("/").pop()}</figcaption></figure>`).join("");
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1600, height: 800 } });
  await p.setContent(`<style>body{margin:0;background:#888;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px}figure{margin:0}img{width:100%;display:block}figcaption{font:11px monospace;color:#fff}</style>${imgs}`);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
})();
