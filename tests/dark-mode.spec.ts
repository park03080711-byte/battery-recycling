import { expect, test, type Page } from "@playwright/test";
import { lowContrast, wake } from "./contrast";

/* 다크 모드 — 화면 모드 전환 · 기억 · 인쇄 · 모든 페이지 글자 대비 */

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
const LABS = ["/lab", "/lab/ess-monitoring", "/lab/virtual-esp32", "/lab/control-room", "/lab/remaining-life", "/lab/recovery-value"];
const DARK_PAGES = ["/", "/topics", "/about", "/references", "/anatomy", "/basics/battery", "/nope-404", ...SLUGS.map((s) => `/topics/${s}`), ...LABS];

const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
const setPref = (page: Page, p: "dark" | "light" | null) =>
  page.addInitScript((v) => {
    try {
      if (v) localStorage.setItem("rc-theme", v);
      else localStorage.removeItem("rc-theme");
    } catch {}
  }, p);

test.describe("화면 모드 전환", () => {
  test("자동: 기기 설정을 따르고, 설정이 바뀌면 바로 따라간다", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/topics");
    expect(await theme(page)).toBe("dark");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(13, 19, 32)");
    await page.goto("/");
    expect(await theme(page)).toBe("dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(() => theme(page)).toBe("light");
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

  test("페이지 이동: 홈에서 실험실로 옮겨도 고른 모드 그대로", async ({ page, isMobile }) => {
    test.skip(isMobile, "윗메뉴는 데스크톱에서");
    await setPref(page, "dark");
    await page.goto("/about");
    expect(await theme(page)).toBe("dark");
    await page.locator(".gnb").getByRole("link", { name: "실험실" }).click();
    await page.waitForURL("**/lab");
    expect(await theme(page)).toBe("dark");
    await page.locator(".theme-btn").click(); // 어둡게 → 자동(테스트 기본: 밝게)
    await expect.poll(() => theme(page)).toBe("light");
    await page.goBack();
    expect(await theme(page)).toBe("light");
  });

  test("인쇄는 늘 밝게", async ({ page }) => {
    await setPref(page, "dark");
    await page.goto("/topics/recycling");
    await page.emulateMedia({ media: "print" });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(255, 255, 255)");
  });
});

test.describe("어둡게: 글자 대비 4.5:1 (큰 글자 3:1)", () => {
  test.skip(({ isMobile }) => isMobile, "데스크톱에서 한 번만 잰다");
  for (const p of DARK_PAGES)
    test(p, async ({ page }) => {
      await setPref(page, "dark");
      await page.goto(p);
      expect(await theme(page)).toBe("dark");
      await wake(page);
      expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
    });
});

test.describe("어둡게: 실험실을 움직인 뒤에도 대비 유지", () => {
  test.skip(({ isMobile }) => isMobile, "데스크톱에서 한 번만 잰다");
  const cases: [string, string, (page: Page) => Promise<void>][] = [
    ["LAB 02 결과 바로 보기", "/lab/virtual-esp32", (page) => page.getByRole("button", { name: "결과 바로 보기" }).click()],
    ["LAB 03 위험 · 차단 순간", "/lab/control-room", (page) => page.locator(".cr-start-jumps button", { hasText: "위험 · 차단" }).click()],
    ["LAB 05 LFP 고르기", "/lab/recovery-value", (page) => page.locator(".rv-chems button", { hasText: "LFP" }).click()],
  ];
  for (const [name, path, act] of cases)
    test(name, async ({ page }) => {
      await setPref(page, "dark");
      await page.goto(path);
      await act(page);
      await page.waitForTimeout(1500);
      await wake(page);
      expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
    });
});

/* 밝은 모드도 같은 기준. 홈 · 해부도는 어두운 구획의 바탕이 그라데이션 · 그림이라 이 측정기가 바탕을 못 읽어 뺀다(어둡게 쪽에서 잰다) */
test.describe("밝게: 글자 대비 4.5:1 (큰 글자 3:1)", () => {
  test.skip(({ isMobile }) => isMobile, "데스크톱에서 한 번만 잰다");
  for (const p of DARK_PAGES.filter((x) => x !== "/" && x !== "/anatomy"))
    test(p, async ({ page }) => {
      await setPref(page, "light");
      await page.goto(p);
      expect(await theme(page)).toBe("light");
      await wake(page);
      expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
    });
});
