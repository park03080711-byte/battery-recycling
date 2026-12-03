import { expect, test } from "@playwright/test";

/* 도면풍 통일: 밝은 머리 · 표제란 · 근거 표식 하나 */

const heads = [
  { path: "/about", no: "ABOUT" },
  { path: "/topics", no: "TOPICS" },
  { path: "/references", no: "REF" },
  { path: "/lab", no: "LAB" },
  { path: "/lab/ess-monitoring", no: "LAB 01" },
  { path: "/lab/virtual-esp32", no: "LAB 02" },
  { path: "/lab/control-room", no: "LAB 03" },
  { path: "/lab/remaining-life", no: "LAB 04" },
  { path: "/lab/recovery-value", no: "LAB 05" },
  { path: "/topics/safety", no: "주제 06" },
];

for (const h of heads) {
  test(`${h.path}: 밝은 머리 · 표제란 · 제목 한 번`, async ({ page }) => {
    await page.goto(h.path, { waitUntil: "load" });
    await expect(page.locator("header.rc-head")).toHaveCount(1);
    await expect(page.locator(".tblock .tb-no dd").first()).toHaveText(h.no);
    await expect(page.locator("h1")).toHaveCount(1);
    // 머리가 밝으니 헤더는 처음부터 흰 바탕(투명 · 흰 글씨 아님)
    await expect(page.locator("header.header")).not.toHaveClass(/is-overlay/);
  });
}

test("없는 주소도 같은 밝은 머리", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.locator("header.rc-head h1")).toHaveText("페이지를 찾을 수 없습니다");
});

test("근거 표식: 실측 · 모의 · 재계산이 사이트 공통 표식으로", async ({ page }) => {
  await page.goto("/lab", { waitUntil: "load" });
  // 연표의 '실측'과 카드의 '실측'이 같은 표식
  await expect(page.locator(".lf-when .mk-measured")).toHaveCount(1);
  await expect(page.locator(".lab-hub-card .mk-measured")).toHaveCount(2);
  await expect(page.locator(".lab-hub-card .mk-sim")).toHaveCount(1);
  await page.goto("/lab/control-room", { waitUntil: "load" });
  await expect(page.locator(".cr-legend .mk-measured")).toHaveCount(1);
  await expect(page.locator(".cr-legend .mk-recalc")).toHaveCount(1);
  await page.goto("/topics/recycling", { waitUntil: "load" });
  await expect(page.locator(".mk-paper, .mk-policy, .mk-company, .mk-judgement").first()).toBeVisible();
  // 소개 페이지에 두 묶음의 읽는 법
  await page.goto("/about", { waitUntil: "load" });
  for (const k of ["paper", "policy", "company", "judgement", "measured", "datasheet", "sim", "recalc", "assumed", "public"]) {
    await expect(page.locator(`.mk-${k}`).first()).toBeAttached();
  }
});

test("해부도는 짙은 머리라 처음엔 투명 헤더", async ({ page, isMobile }) => {
  test.skip(isMobile, "데스크톱에서만");
  await page.goto("/anatomy", { waitUntil: "load" });
  await expect(page.locator("header.header")).toHaveClass(/is-overlay/);
});
