import type { Page } from "@playwright/test";

export type Low = { sig: string; text: string; ratio: number; need: number; fg: string; bg: string };

/* 화면의 글자마다 실제 바탕과의 대비를 잰다(WCAG: 4.5:1, 큰 글자 3:1).
   · 바탕 = 조상들의 바탕색을 겹쳐 계산. 사진 위 글자는 뺀다
   · SVG 글자는 같은 그림 안에서 앞에 그려진 사각형 · 원 · 타원이 글자 가운데를 덮으면 그 채움을 바탕으로 본다
   · 숨긴 글자, 비활성 버튼, 일부러 흐리게 둔 비활성 상태(누적 불투명도 0.9 미만)는 뺀다 */
export function lowContrast(page: Page): Promise<Low[]> {
  return page.evaluate(() => {
    // 계산된 색이 oklab() · color-mix() 꼴로 올 수도 있어, 1×1 캔버스에 칠해 sRGB로 읽는다
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1;
    const cx2 = cv.getContext("2d", { willReadFrequently: true })!;
    const memo = new Map<string, number[] | null>();
    const parse = (c: string): number[] | null => {
      if (!c || c === "none" || c.startsWith("url(")) return null;
      if (memo.has(c)) return memo.get(c)!;
      cx2.clearRect(0, 0, 1, 1);
      cx2.fillStyle = "rgba(0, 0, 0, 0)";
      cx2.fillStyle = c;
      cx2.fillRect(0, 0, 1, 1);
      const d = cx2.getImageData(0, 0, 1, 1).data;
      const out = d[3] === 0 ? [0, 0, 0, 0] : [d[0], d[1], d[2], d[3] / 255];
      memo.set(c, out);
      return out;
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (x: number) => ((x /= 255) <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a: number[], b: number[]) => {
      const [x, y] = [lum(a), lum(b)];
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    const blend = (t: number[], b: number[]) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
    const dark = document.documentElement.dataset.theme === "dark";
    const bgOf = (el: Element | null) => {
      const stack: number[][] = [];
      let photo = false;
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        const c = parse(cs.backgroundColor);
        if (cs.backgroundImage.includes("url(") && !cs.backgroundImage.includes("svg")) photo = true;
        if (c && c[3] > 0) {
          stack.push(c);
          if (c[3] >= 0.99) break;
        }
      }
      let bg = dark ? [13, 19, 32, 1] : [255, 255, 255, 1];
      for (let i = stack.length - 1; i >= 0; i--) bg = blend(stack[i], bg);
      return { bg, photo };
    };
    const opacityOf = (el: Element) => {
      let op = 1;
      for (let e: Element | null = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      return op;
    };
    const sig = (el: Element) => {
      const cls = (el.getAttribute("class") || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".");
      const pc = (el.parentElement?.getAttribute("class") || "").trim().split(/\s+/)[0];
      return `${pc ? "." + pc + " > " : ""}${el.tagName.toLowerCase()}${cls ? "." + cls : ""}`;
    };
    const hex = (c: number[]) => c.slice(0, 3).map((x) => Math.round(x)).join(",");
    const out: { sig: string; text: string; ratio: number; need: number; fg: string; bg: string }[] = [];
    for (const el of document.querySelectorAll("body *")) {
      const tag = el.tagName.toLowerCase();
      const svgText = tag === "text";
      if (el.closest("svg") && !svgText) continue;
      if (!svgText && el.closest("[aria-hidden=true]")) continue;
      if ((el as HTMLButtonElement).disabled) continue;
      const own = svgText
        ? el.textContent!.trim()
        : [...el.childNodes]
            .filter((n) => n.nodeType === 3)
            .map((n) => n.textContent)
            .join("")
            .trim();
      if (!own) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width < 2 || r.height < 2 || cs.visibility === "hidden" || cs.display === "none") continue;
      const op = opacityOf(el);
      if (op < 0.9) continue;
      let fg = parse(svgText ? cs.fill : cs.color);
      if (!fg) continue;
      const svg = el.closest("svg");
      const base = bgOf(svgText ? svg!.parentElement : el);
      if (base.photo) continue;
      let bg = base.bg;
      if (svgText) {
        const cx = r.left + r.width / 2,
          cy = r.top + r.height / 2;
        let hit: Element | null = null;
        for (const sh of svg!.querySelectorAll("rect, circle, ellipse")) {
          if (sh.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING) break; // 글자 뒤에 그린 도형은 바탕이 아님
          if (sh.closest("defs, mask, clipPath, marker, pattern")) continue;
          const b = sh.getBoundingClientRect();
          const f = parse(getComputedStyle(sh).fill);
          if (f && f[3] > 0 && +getComputedStyle(sh).fillOpacity * opacityOf(sh) > 0.3 && cx > b.left && cx < b.right && cy > b.top && cy < b.bottom) hit = sh;
        }
        if (hit) {
          const f = parse(getComputedStyle(hit).fill)!;
          bg = blend([f[0], f[1], f[2], f[3] * +getComputedStyle(hit).fillOpacity], bg);
        }
      }
      if (fg[3] < 1) fg = blend(fg, bg);
      if (op < 1) fg = blend([fg[0], fg[1], fg[2], op], bg);
      const size = parseFloat(cs.fontSize);
      const need = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5;
      const c = ratio(fg, bg);
      if (c < need) out.push({ sig: sig(el), text: own.slice(0, 24), ratio: +c.toFixed(2), need, fg: hex(fg), bg: hex(bg) });
    }
    return out;
  });
}

/** 끝까지 내려 지연 등장 요소를 깨운 뒤 맨 위로 */
export async function wake(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
}
