import { expect, test } from "@playwright/test";

/* 실험실 배경: 모눈(토큰) + 머리 뒤 데이터 상징. 선 모양 = 근거 종류(실측 실선 · 모의 파선 · 공개 점선) */
const PAGES = [
  { u: "/lab/ess-monitoring", kind: "ess", dash: "none", cap: "실측" },
  { u: "/lab/virtual-esp32", kind: "sim", dash: "14", cap: "모의" },
  { u: "/lab/control-room", kind: "control", dash: null, cap: "616" },
  { u: "/lab/remaining-life", kind: "soh", dash: "1", cap: "NASA" },
  { u: "/lab/recovery-value", kind: "value", dash: "1", cap: "NMC811" },
] as const;

for (const p of PAGES) {
  test(`${p.u}: 상징 ${p.kind} · 장식이라 읽지 않음 · 근거 종류에 맞는 선`, async ({ page }) => {
    await page.goto(p.u);
    const m = page.locator(`.lab-motif-${p.kind}`);
    await expect(m).toHaveCount(1);
    await expect(m).toHaveAttribute("aria-hidden", "true");
    await expect(m.locator(".lab-motif-cap")).toContainText(p.cap);
    if (p.kind === "control") await expect(m.locator("circle")).toHaveCount(616);
    else {
      const dash = await m
        .locator(p.kind === "value" ? "rect" : "polyline")
        .first()
        .evaluate((e) => getComputedStyle(e).strokeDasharray);
      if (p.dash === "none") expect(dash).toBe("none");
      else expect(dash.startsWith(p.dash!)).toBe(true);
    }
    // 상징은 클릭을 막지 않는다
    expect(await m.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe("none");
  });
}

test("실험실 목록은 모눈만, 주제 페이지는 모눈 없음", async ({ page }) => {
  await page.goto("/lab");
  await expect(page.locator(".lab-motif")).toHaveCount(0);
  expect(await page.locator(".rc.lab").evaluate((e) => getComputedStyle(e).backgroundImage)).toContain("linear-gradient");
  await page.goto("/topics/reuse");
  expect(
    await page
      .locator(".rc")
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundImage),
  ).toBe("none");
});
