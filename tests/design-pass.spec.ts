import { expect, test } from "@playwright/test";

/* 디자인 정리: 참고문헌 분류 바로가기 · 촘촘히 보기 / 해부도 부품 → 주제 / 주제 숫자 카드(모바일) / 관제실 미리보기 / 푸터 */

test("참고문헌: 분류 바로가기 · 촘촘히 보기는 길이를 줄이고 새로 고쳐도 기억", async ({ page }) => {
  await page.goto("/references");
  const jump = page.locator(".rx-jump nav a");
  await expect(jump.first()).toContainText("해외");
  await expect(page.locator(".rx-jump nav")).toContainText("정책 자료");
  const h1 = await page.evaluate(() => document.body.scrollHeight);
  await page.getByRole("button", { name: "촘촘히" }).click();
  await expect(page.locator(".rx")).toHaveClass(/is-dense/);
  const h2 = await page.evaluate(() => document.body.scrollHeight);
  expect(h2).toBeLessThan(h1 * 0.7);
  await page.reload();
  await expect(page.locator(".rx")).toHaveClass(/is-dense/);
  await page.getByRole("button", { name: "카드" }).click();
  await expect(page.locator(".rx")).not.toHaveClass(/is-dense/);
  // 정책 자료로 바로 가기
  await page.locator(".rx-jump nav a", { hasText: "정책 자료" }).click();
  await expect(page).toHaveURL(/#policy$/);
});

test("참고문헌: 결과가 없을 때 안내 상자에 여백이 있다(--sp-5)", async ({ page }) => {
  await page.goto("/references?q=zzzzqqq");
  const pad = await page.locator(".rx-empty").evaluate((e) => parseFloat(getComputedStyle(e).paddingTop));
  expect(pad).toBeGreaterThan(20);
});

test("해부도: 부품 4개 → 이어지는 주제 링크 12개 · 주제 9개", async ({ page }) => {
  await page.goto("/anatomy");
  await expect(page.locator(".anat-map > li")).toHaveCount(4);
  await expect(page.locator(".anat-map-body ul a")).toHaveCount(12);
  await expect(page.locator(".anat-more-count")).toContainText("9");
  await expect(page.locator(".anat-map-body ul a").first()).toHaveAttribute("href", /\/topics\//);
});

test("관제실: 재생 전엔 미리보기 길, 재생하면 사라진다", async ({ page }) => {
  await page.goto("/lab/control-room");
  await expect(page.locator(".cr-preview")).toHaveCount(1);
  await page.locator(".cr-start-go").click();
  await expect(page.locator(".cr-preview")).toHaveCount(0);
});

test("모바일: 주제 숫자 카드는 옆으로 넘기고, 푸터 링크는 한 줄에 여러 개", async ({ page, isMobile }) => {
  test.skip(!isMobile, "모바일 배치만");
  await page.goto("/topics/reuse");
  const row = page.locator(".rc-kpis");
  const [sw, cw] = await row.evaluate((e) => [e.scrollWidth, e.clientWidth]);
  expect(sw).toBeGreaterThan(cw + 100);
  const tops = await page
    .locator(".footer-links > div")
    .first()
    .locator("a")
    .evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBeLessThan(tops.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  // 카드 속 말풍선(절대 위치)이 넘김 줄 밖으로 새면 모바일 화면 전체가 넓어진다
  expect(await page.evaluate(() => innerWidth)).toBeLessThanOrEqual(await page.evaluate(() => screen.width));
});
