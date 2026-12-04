import { expect, test, type Page } from "@playwright/test";

/* 다크 모드 1부 — 화면 모드 전환 · 범위(아직 맞추지 않은 홈 · 실험실은 밝게) · 글자 대비 */

const SLUGS = [
  "remanufacturing",
  "reuse",
  "recycling",
  "upcycling",
  "soh-diagnosis",
  "safety",
  "automated-disassembly",
  "byproduct-recovery",
  "traceability",
  "certification",
  "lca",
  "techno-economic",
  "supply-chain",
  "design-for-disassembly",
];
const DARK_PAGES = ["/topics", "/about", "/references", "/anatomy", "/nope-404", ...SLUGS.map((s) => `/topics/${s}`)];

const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
const setPref = (page: Page, p: "dark" | "light" | null) =>
  page.addInitScript((v) => {
    try {
      if (v) localStorage.setItem("rc-theme", v);
      else localStorage.removeItem("rc-theme");
    } catch {}
  }, p);

test.describe("화면 모드 전환", () => {
  test("자동: 기기 설정을 따르고, 홈 · 실험실은 아직 밝게", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/topics");
    expect(await theme(page)).toBe("dark");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(13, 19, 32)");
    await page.goto("/lab");
    expect(await theme(page)).toBe("light");
    await page.goto("/");
    expect(await theme(page)).toBe("light");
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/about");
    expect(await theme(page)).toBe("light");
  });

  test("버튼: 자동 → 밝게 → 어둡게 → 자동, 새로고침해도 기억", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/references");
    const btn = page.locator(".theme-btn");
    await expect(btn).toHaveAttribute("aria-label", /화면 모드: 자동/);
    await btn.click();
    await expect(btn).toHaveAttribute("data-pref", "light");
    await btn.click();
    await expect(btn).toHaveAttribute("data-pref", "dark");
    expect(await theme(page)).toBe("dark");
    await page.reload();
    expect(await theme(page)).toBe("dark");
    await expect(page.locator(".theme-btn")).toHaveAttribute("aria-label", /어둡게 — 누르면 자동/);
    await page.locator(".theme-btn").click();
    expect(await theme(page)).toBe("light");
  });

  test("번쩍임 없음: 첫 HTML의 <head>에서 바로 모드를 건다", async ({ page }) => {
    const res = await page.request.get("/topics");
    const html = await res.text();
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head).toContain("rc-theme");
    expect(head).toContain("data-theme");
  });

  test("페이지 이동: 어두운 주제 페이지 → 실험실로 옮기면 밝게, 돌아오면 다시 어둡게", async ({ page, isMobile }) => {
    test.skip(isMobile, "윗메뉴는 데스크톱에서");
    await setPref(page, "dark");
    await page.goto("/about");
    expect(await theme(page)).toBe("dark");
    await page.locator(".gnb").getByRole("link", { name: "실험실" }).click();
    await page.waitForURL("**/lab");
    await expect.poll(() => theme(page)).toBe("light");
    await page.goBack();
    await expect.poll(() => theme(page)).toBe("dark");
  });

  test("인쇄는 늘 밝게", async ({ page }) => {
    await setPref(page, "dark");
    await page.goto("/topics/recycling");
    await page.emulateMedia({ media: "print" });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(255, 255, 255)");
  });
});

/* 글자마다 실제 바탕(조상 바탕색을 겹쳐 계산)과의 대비를 잰다. 사진 위 글자 · 숨긴 글자 · 비활성 버튼은 뺀다.
   SVG 글자는 바로 앞 도형(배지 원 · 사각형) 안에 놓였으면 그 채움을 바탕으로 본다. */
async function lowContrast(page: Page) {
  return page.evaluate(() => {
    const parse = (c: string): number[] | null => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const v = m[1]
        .split(/[,\s/]+/)
        .filter(Boolean)
        .map(Number);
      return [v[0], v[1], v[2], v[3] ?? 1];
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
      let bg = [13, 19, 32, 1];
      for (let i = stack.length - 1; i >= 0; i--) bg = blend(stack[i], bg);
      return { bg, photo };
    };
    const bad: string[] = [];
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
      let fg = parse(svgText ? cs.fill : cs.color);
      if (!fg) continue;
      const base = bgOf(svgText ? el.closest("svg")!.parentElement : el);
      if (base.photo) continue;
      let bg = base.bg;
      if (svgText) {
        const prev = el.previousElementSibling;
        const pr = prev?.getBoundingClientRect();
        const inside = pr && r.left + r.width / 2 > pr.left && r.left + r.width / 2 < pr.right && r.top + r.height / 2 > pr.top && r.top + r.height / 2 < pr.bottom;
        const pf = inside && /^(circle|rect)$/.test(prev!.tagName) ? parse(getComputedStyle(prev!).fill) : null;
        if (pf && pf[3] > 0) bg = blend(pf, bg);
      }
      let op = 1;
      for (let e: Element | null = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      if (op < 0.05) continue;
      if (fg[3] < 1) fg = blend(fg, bg);
      if (op < 1) fg = blend([fg[0], fg[1], fg[2], op], bg);
      const size = parseFloat(cs.fontSize);
      const need = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5;
      const c = ratio(fg, bg);
      if (c < need) bad.push(`${tag}.${(el.getAttribute("class") || "").split(" ")[0]} "${own.slice(0, 20)}" ${c.toFixed(2)}`);
    }
    return bad;
  });
}

test.describe("어둡게: 글자 대비 4.5:1 (큰 글자 3:1)", () => {
  test.skip(({ isMobile }) => isMobile, "데스크톱에서 한 번만 잰다");
  for (const p of DARK_PAGES)
    test(p, async ({ page }) => {
      await setPref(page, "dark");
      await page.goto(p);
      expect(await theme(page)).toBe("dark");
      // 끝까지 내려 지연 등장 요소를 깨운다
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 700) {
          scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 30));
        }
        scrollTo(0, 0);
      });
      await page.waitForTimeout(300);
      expect(await lowContrast(page)).toEqual([]);
    });
});
