/* 그림 4-1 장면 렌더 → public/basics/heat-0…4.webp(넓은 화면) · heat-0…4-s.webp(좁은 화면), data/basics/heat-scene.json(이름표 자리, %)
   실행: node tools/heat/render.js [k …] (저장소 맨 위에서, playwright와 sharp 필요) */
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
const JSON_AT = "data/basics/heat-scene.json";

srv.listen(3213, "127.0.0.1", async () => {
  const only = process.argv.slice(2).map(Number);
  const out = fs.existsSync(JSON_AT) ? JSON.parse(fs.readFileSync(JSON_AT, "utf8")) : {};
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [key, q, size, to] of [["wide", "", { width: 1240, height: 560 }, 1500], ["nar", "&nar", { width: 760, height: 620 }, 900]]) {
    for (const k of [0, 1, 2, 3, 4]) {
      if (only.length && !only.includes(k)) continue;
      const p = await b.newPage({ viewport: size, deviceScaleFactor: 2 });
      p.on("pageerror", (e) => console.error(k, e.message));
      await p.goto(`http://127.0.0.1:3213/tools/heat/scene.html?k=${k}${q}`, { waitUntil: "commit", timeout: 120000 });
      await p.waitForFunction(() => document.title === "ok", null, { timeout: 300000 });
      const png = await p.screenshot();
      const file = `public/basics/heat-${k}${key === "nar" ? "-s" : ""}.webp`;
      const r = await sharp(png).resize(to).webp({ quality: 82 }).toFile(file);
      const geo = await p.evaluate("window.geo");
      if (k === 0 || !out[key]) out[key] = { ...geo, o2: out[key]?.o2 ?? geo.o2 };
      if (k === 3) out[key].o2 = geo.o2; // 산소는 이 단계에만 있다
      console.log(file, r.width, r.height, `${Math.round(r.size / 1024)} KB`);
      await p.close();
    }
  }
  fs.writeFileSync(JSON_AT, JSON.stringify(out) + "\n");
  await b.close();
  srv.close();
});
