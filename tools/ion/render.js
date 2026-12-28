/* 그림 1-1 장면 렌더 → public/basics/ion-*.webp, data/basics/ion-scene.json(투영 · 전선 · 조각 자리)
   겹: base(전극 · 전선) · sep(이온 앞에 얹는 분리막) · on/off(전구) · chg(충전기). 넓은 화면용과 좁은 화면용(-s) 두 벌
   실행: node tools/ion/render.js (저장소 맨 위에서, playwright와 sharp 필요) */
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

/** 투명한 가장자리를 잘라 낸 자리(배율 2 → 원래 좌표) */
async function bbox(png) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 3) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

srv.listen(3211, "127.0.0.1", async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const out = {};
  for (const [key, q, size] of [["wide", "", { width: 1200, height: 700 }], ["nar", "?nar", { width: 920, height: 950 }]]) {
    const p = await b.newPage({ viewport: size, deviceScaleFactor: 2 });
    p.on("pageerror", (e) => console.error(e.message));
    await p.goto(`http://127.0.0.1:3211/tools/ion/scene.html${q}`);
    await p.waitForFunction(() => document.title === "ok", null, { timeout: 180000 });
    const geo = await p.evaluate("window.geo");
    const tag = key === "nar" ? "-s" : "";
    geo.part = {};
    for (const w of ["base", "sep", "off", "on", "chg"]) {
      await p.evaluate((x) => window.show(x), w);
      const png = await p.screenshot({ omitBackground: true });
      const file = `public/basics/ion-${w}${tag}.webp`;
      // 휴대폰용은 화면에서 작게 쓰이므로 크기를 줄인다
      const k = key === "nar" ? 0.5 : 0.68;
      if (w === "base") await sharp(png).resize(Math.round(size.width * 2 * k)).webp({ quality: 80, alphaQuality: 88 }).toFile(file);
      else {
        const a = await bbox(png);
        await sharp(png).extract(a).resize(Math.round(a.width * k)).webp({ quality: 84, alphaQuality: 92 }).toFile(file);
        geo.part[w] = [a.left / 2, a.top / 2, a.width / 2, a.height / 2];
      }
    }
    out[key] = geo;
    await p.close();
  }
  fs.writeFileSync("data/basics/ion-scene.json", JSON.stringify(out));
  await b.close();
  srv.close();
});
