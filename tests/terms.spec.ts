import { expect, test } from "@playwright/test";
import { TERMS } from "../data/glossary";

/* 실험실 연표 · 용어 말풍선 · 티커 최종값 */

test("실험실 첫 화면: 세 실험이 연표로 이어지고(LAB 04 · 05는 다른 갈래), 스크롤 없이도 숫자가 최종값", async ({ page }) => {
  await page.goto("/lab", { waitUntil: "load" });
  await expect(page.locator(".lf-col")).toHaveCount(5);
  await expect(page.locator(".lf-col.solo")).toHaveCount(2);
  await expect(page.locator(".lf-col.solo .lf-in").first()).toContainText("NASA");
  await expect(page.locator(".lf-col.solo .lf-in").last()).toContainText("아르곤");
  await expect(page.locator(".lf-when").first()).toContainText("11월 14일");
  await expect(page.locator(".lf-when").first()).toContainText("실측");
  await expect(page.locator(".lf-col").nth(2).locator(".lf-in")).toContainText("LAB 02");
  await page.waitForTimeout(600);
  // 화면 밖 숫자도 0으로 바뀌어 있지 않다 (전체 화면 캡처 · 인쇄 대비)
  const ticks = page.locator(".tick");
  const n = await ticks.count();
  for (let i = 0; i < n; i++) {
    const shown = await ticks.nth(i).textContent();
    const final = await ticks.nth(i).locator("xpath=following-sibling::span[1]").textContent();
    expect(shown, `티커 ${i}`).toBe(final);
  }
});

test("참고문헌에 용어가 모두 있고 주소로 바로 간다", async ({ page }) => {
  await page.goto("/references#term-ahp", { waitUntil: "load" });
  for (const t of TERMS) await expect(page.locator(`#term-${t.id}`)).toHaveCount(1);
  await expect(page.locator("#term-ahp")).toBeInViewport();
});

test("용어 말풍선: 열고 · Esc로 닫고 · '용어 모두 보기'로 이동", async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/lab/control-room", { waitUntil: "load" });
  const btn = page.locator(".term-btn", { hasText: "UDP" });
  await btn.scrollIntoViewIfNeeded();
  if (isMobile) await btn.tap();
  else await btn.hover();
  await expect(btn).toHaveAttribute("aria-expanded", "true");
  const tip = page.locator(`[id="${await btn.getAttribute("aria-controls")}"]`);
  await expect(tip).toBeVisible();
  await expect(tip).toContainText("연결 확인 없이");
  // 말풍선이 화면 안에 있다
  const box = (await tip.boundingBox())!;
  const vw = page.viewportSize()!.width;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vw);
  if (!isMobile) {
    await btn.focus();
    await page.keyboard.press("Escape");
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await btn.click();
    await expect(btn).toHaveAttribute("aria-expanded", "true");
  }
  await tip.getByRole("link", { name: /용어 모두 보기/ }).click();
  await expect(page).toHaveURL(/\/references#term-udp$/);
  expect(errors).toEqual([]);
});
