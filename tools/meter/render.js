/* 그림 2-2 장면 렌더 → public/basics/meter-*.webp, data/basics/meter.json(화면 귀퉁이 좌표)
   실행: node tools/meter/render.js (저장소 맨 위에서, playwright와 sharp 필요) */
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const sharp = require("sharp");

const TYPE = { ".js": "text/javascript", ".html": "text/html" };
const srv = http.createServer((q, s) => {
  const f = path.join(process.cwd(), decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(process.cwd()) || !fs.existsSync(f)) return s.writeHead(404).end();
  s.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(s);
});
srv.listen(3210, "127.0.0.1", async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 1200, height: 660 }, deviceScaleFactor: 2 });
  p.on("pageerror", (e) => console.error(e.message));
  await p.goto("http://127.0.0.1:3210/tools/meter/scene.html");
  await p.waitForFunction(() => document.title === "ok", null, { timeout: 120000 });
  const png = await p.screenshot({ omitBackground: true });
  fs.writeFileSync("data/basics/meter.json", JSON.stringify({ lcd: await p.evaluate("window.lcd") }));
  for (const w of [900, 1800]) await sharp(png).resize(w).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/basics/meter-${w}.webp`);
  await b.close();
  srv.close();
});
