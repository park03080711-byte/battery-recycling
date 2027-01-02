/* 셀 그림 렌더 → public/basics/cell-*.webp(그림 3-1), why-*.webp(그림 3-2), haz-*.webp(4절), tank.webp(그림 1-2), metal-*.webp(그림 1-3), size.webp(그림 2-1), data/basics/cells.json(가로세로)
   실행: node tools/cells/render.js [장면 …] (저장소 맨 위에서, playwright와 sharp 필요) */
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

/* 장면: [그림 크기, 찍는 횟수, 잘라 낼 자리(배율 2), 저장할 너비] — 자리를 비우면 투명한 가장자리를 잘라 낸다 */
const haz = (top) => [[600, 400], 48, [100, top, 1040, 660], 660]; // top으로 네 장면의 바닥 높이를 맞춘다
const SCENES = {
  cyl: [[560, 440], 96, [380, 30, 710, 810], 430],
  pri: [[640, 440], 96, [200, 30, 1060, 810], 640],
  pou: [[640, 440], 40, [200, 30, 1060, 810], 640],
  side: [[560, 166], 16, null, 660],
  tank: [[520, 330], 16, null, 520],
  size: [[760, 460], 64, null, 900],
  // 그림 1-3: 두 그림의 눈금이 같아야 해서 자르는 자리와 너비도 같다
  nmc: [[520, 300], 96, [0, 30, 1040, 540], 720],
  lfp: [[520, 300], 96, [0, 30, 1040, 540], 720],
  // 그림 3-2: 원통형(왼쪽) · 각형(오른쪽)을 나란히
  fit: [[500, 290], 96, [0, 30, 1000, 520], 1000],
  push: [[500, 290], 96, [0, 30, 1000, 520], 1000],
  cool: [[500, 290], 96, [0, 30, 1000, 520], 1000],
  over: haz(14),
  short: haz(-28),
  hit: haz(-44),
  heat: haz(84),
};
const FILE = { cyl: "cell-cyl", pri: "cell-pri", pou: "cell-pou", side: "cell-side", tank: "tank", nmc: "metal-nmc", lfp: "metal-lfp", size: "size", fit: "why-fit", push: "why-push", cool: "why-cool", over: "haz-over", short: "haz-short", hit: "haz-hit", heat: "haz-heat" };
const JSON_AT = "data/basics/cells.json";
/* 그림 1-3: 팩 1 kWh의 양극에 든 금속의 무게(g) — components/basics/cost.ts의 계산과 같은지 tests/basics.spec.ts가 견준다 */
const METAL = { nmc: { Ni: 518.2, Co: 173.5 }, lfp: { Fe: 683.2 } };
const RHO = { Ni: 8.908, Co: 8.9, Fe: 7.874 }; // 밀도 g/cm³
/** 정육면체로 뭉쳤을 때 한 변(cm) */
const edge = (k, g) => +Math.cbrt(g / RHO[k]).toFixed(3);

/** 불투명도가 min을 넘는 화소가 차지하는 자리 */
async function solid(png, min) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > min) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

srv.listen(3212, "127.0.0.1", async () => {
  const only = process.argv.slice(2);
  const size = fs.existsSync(JSON_AT) ? JSON.parse(fs.readFileSync(JSON_AT, "utf8")) : {};
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [k, [[w, h], n, cut, out]] of Object.entries(SCENES)) {
    if (only.length && !only.includes(k)) continue;
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    p.on("pageerror", (e) => console.error(k, e.message));
    await p.goto(`http://127.0.0.1:3212/tools/cells/scene.html?s=${k}&w=${w}&h=${h}&n=${n}${METAL[k] ? `&m=${Object.entries(METAL[k]).map(([e, g]) => `${e}:${edge(e, g)}`)}` : ""}`, { waitUntil: "commit", timeout: 120000 });
    await p.waitForFunction(() => document.title === "ok", null, { timeout: 400000 });
    const png = await p.screenshot({ omitBackground: true });
    if (process.env.RAW) fs.writeFileSync(path.join(process.env.RAW, `${k}.png`), png);
    const [left, top, width, height] = cut || (await solid(png, k === "tank" ? 40 : k === "size" ? 7 : 120));
    const up = Math.max(0, -top); // 그림 위로 모자란 만큼 투명하게 덧댄다
    const src = up ? await sharp(png).extend({ top: up, background: "#0000" }).png().toBuffer() : png;
    const r = await sharp(src).extract({ left, top: top + up, width, height }).resize(out).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/basics/${FILE[k]}.webp`);
    size[k] = [r.width, r.height];
    // 물탱크: 수면(가운데 높이) · 바닥 높이와 양쪽 벽을 그림 좌표(0~1)로 — 화면에서 수면을 전위에 맞출 때 쓴다
    if (k === "tank") {
      const at = await p.evaluate(() => ({ lv: window.at(1.35, 0, 0), bot: window.at(0, -1.02, 1.35), l: window.at(-1.35, 0, 0), r: window.at(1.35, 0, 0) }));
      const X = (v) => +((v * 2 - left) / width).toFixed(4), Y = (v) => +((v * 2 - top) / height).toFixed(4);
      size.tankAt = { lv: Y(at.lv[1]), bot: Y(at.bot[1]), l: X(at.l[0]), r: X(at.r[0]) };
    }
    // 금속 덩어리: 무게 · 한 변의 길이와, 이름을 그 아래에 놓을 가로 자리(0~1)
    if (METAL[k]) {
      const at = await p.evaluate(() => window.blocks.map(([e, x, z]) => [e, window.at(x, 0, z)[0]]));
      size.metal = { ...size.metal, ...Object.fromEntries(at.map(([e, x]) => [e, { g: METAL[k][e], cm: edge(e, METAL[k][e]), x: +((x * 2 - left) / width).toFixed(3) }])) };
    }
    // 크기 비교: 두 셀의 양 끝과 굵기를 그림 좌표(0~1)로 — 치수선을 그릴 때 쓴다
    if (k === "size") {
      const at = await p.evaluate(() => {
        // 카메라가 e만큼 내려다볼 때 누운 원통의 위 · 아래 테두리
        const e = Math.atan2(13.5 - 0.46, 30.8 - 0.9), C = Math.cos(e), S = Math.sin(e);
        const top = (x, r, z) => window.at(x, r + r * C, z - r * S), low = (x, r, z) => window.at(x, r - r * C, z + r * S);
        return { l: top(-3.25, 0.912, -1.05), r: top(3.25, 0.912, -1.05), rl: low(3.25, 0.912, -1.05), al: low(-3.25, 0.7125, 3.15), ar: low(1.8, 0.7125, 3.15) };
      });
      size.sizeAt = Object.fromEntries(Object.entries(at).map(([n, v]) => [n, [+((v[0] * 2 - left) / width).toFixed(4), +((v[1] * 2 - top) / height).toFixed(4)]]));
    }
    console.log(k, r.width, r.height, `${Math.round(r.size / 1024)} KB`);
    await p.close();
  }
  fs.writeFileSync(JSON_AT, JSON.stringify(size) + "\n");
  await b.close();
  srv.close();
});
