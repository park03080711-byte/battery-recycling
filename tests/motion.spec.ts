import { expect, test, type Page } from "@playwright/test";

/* 이동 · 읽기 개선: 주제 카드 → 주제 머리 이어짐, 이전 · 다음 방향 슬라이드, 읽은 정도, 숫자 티커 */

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
};

test("주제 카드를 누르면 번호 · 제목이 주제 머리로 이어진다 (스크롤은 맨 위)", async ({ page, browserName, isMobile }) => {
  test.skip(browserName !== "chromium" || isMobile, "전환 이름 확인은 데스크톱 Chromium에서");
  const errors = errorsOf(page);
  await page.goto("/topics", { waitUntil: "networkidle" });
  const card = page.locator(".tp-card h3 a").nth(4);
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await page.waitForTimeout(800);
  // 전환이 시작될 때 붙은 이름을 모은다
  await page.evaluate(() => {
    const w = window as unknown as { __vt: string[] };
    w.__vt = [];
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((cb: ViewTransitionUpdateCallback) => {
      const t = start(cb);
      t.ready.then(() => {
        for (const a of document.getAnimations()) {
          const pe = (a.effect as KeyframeEffect | null)?.pseudoElement;
          if (pe) w.__vt.push(pe);
        }
      });
      return t;
    }) as typeof document.startViewTransition;
  });
  await card.click();
  await expect(page).toHaveURL(/\/topics\/soh-diagnosis$/);
  await page.waitForTimeout(700);
  const names = await page.evaluate(() => (window as unknown as { __vt: string[] }).__vt);
  // 짝이 맞으면 group과 new가 모두 생긴다 (짝이 없으면 old만 남음)
  expect(names).toContain("::view-transition-group(t-title-soh-diagnosis)");
  expect(names).toContain("::view-transition-new(t-title-soh-diagnosis)");
  expect(names).toContain("::view-transition-group(t-no-soh-diagnosis)");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(errors).toEqual([]);
});

test("이전 · 다음 주제로 넘어가고 다시 돌아온다 (아래 쪽 넘김)", async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto("/topics/soh-diagnosis", { waitUntil: "load" });
  await page.locator(".rc-pager a").last().click();
  await expect(page).toHaveURL(/\/topics\/safety$/);
  await expect(page.locator("h1").first()).toContainText("안전 관리");
  await page.locator(".rc-pager a").first().click();
  await expect(page).toHaveURL(/\/topics\/soh-diagnosis$/);
  await expect(page.locator("h1").first()).toContainText("잔존수명");
  expect(errors).toEqual([]);
});

test("목차의 읽은 정도가 스크롤을 따라간다", async ({ page }) => {
  await page.goto("/topics/safety", { waitUntil: "load" });
  const pct = page.locator(".rc-toc-prog b");
  await expect(pct).toHaveText("0%");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.5));
  await expect(pct).not.toHaveText("0%");
  const n = Number((await pct.textContent())!.replace("%", ""));
  expect(n).toBeGreaterThan(30);
  expect(n).toBeLessThan(80);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(pct).toHaveText("100%");
});

test("숫자 티커: 화면 밖 숫자는 들어오면 최종값에 닿고, 화면 낭독용 값은 처음부터 최종값", async ({ page }) => {
  await page.goto("/lab", { waitUntil: "load" });
  const ticks = page.locator("dd .tick");
  const count = await ticks.count();
  expect(count).toBeGreaterThan(3);
  const last = ticks.nth(count - 1);
  const final = await last.locator("xpath=following-sibling::span[1]").textContent();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toHaveText(final!, { timeout: 3000 });
});

test("동작 줄이기: 숫자를 굴리지 않고 오류도 없다", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const errors = errorsOf(page);
  await page.goto("/", { waitUntil: "load" });
  const tick = page.locator(".tick").first();
  const sr = await tick.locator("xpath=following-sibling::span[1]").textContent();
  await expect(tick).toHaveText(sr!);
  await page.goto("/topics/reuse", { waitUntil: "load" });
  await page.locator(".rc-pager a").last().click();
  await expect(page).toHaveURL(/\/topics\/recycling$/);
  expect(errors).toEqual([]);
  await ctx.close();
});
