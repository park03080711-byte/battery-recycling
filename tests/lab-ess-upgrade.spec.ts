import { expect, test } from "@playwright/test";
import { HEAT_FIT, heatModel } from "../components/lab/Charts";
import { heatRuns } from "../data/lab/essData";

/* LAB 01 개선: 발열 모형 맞춤선 · 모바일 실험 과정 · 사진 크게 보기 · CSV 미리보기 */

test.describe("모형 (브라우저 없이)", () => {
  test("1차 지연 모형이 실측과 맞는다: 180초 값 ±0.15 °C, 1회 250초(냉각) ±0.05 °C", () => {
    HEAT_FIT.forEach((f, i) => {
      expect(Math.abs(heatModel(i, 180) - f.r180)).toBeLessThan(0.15);
      const meas = heatRuns[i].find((p) => p[0] === 180)![1]!;
      expect(meas).toBeCloseTo(f.r180, 2);
    });
    const m250 = heatRuns[0].find((p) => p[0] === 250)![1]!;
    expect(Math.abs(heatModel(0, 250) - m250)).toBeLessThan(0.05);
    // 시간상수 평균 87초(본문 · 표 3)
    expect(Math.round(HEAT_FIT.reduce((a, f) => a + f.tau, 0) / 3)).toBe(87);
  });
});

test.describe("화면", () => {
  test("발열 그래프: 모형 맞춤선을 켜면 점선 3개와 식이 나온다", async ({ page }) => {
    await page.goto("/lab/ess-monitoring");
    const btn = page.getByRole("button", { name: "모형 맞춤선" });
    await expect(btn).toHaveAttribute("aria-pressed", "false");
    await btn.click();
    await expect(page.locator("path.lab-fit")).toHaveCount(3);
    await expect(page.locator(".lab-fit-note")).toContainText("τ 61 s");
    await expect(page.locator(".lab-fit-note")).toContainText("1회 A 6.71 °C");
  });

  test("사진을 누르면 크게, 닫기 / CSV 미리보기는 열 설명과 앞 8줄", async ({ page }) => {
    await page.goto("/lab/ess-monitoring");
    await page.locator(".lab-photo-btn").first().click();
    await expect(page.locator("dialog.lab-lightbox")).toBeVisible();
    await page.locator("dialog.lab-lightbox").getByRole("button", { name: "닫기" }).click();
    await expect(page.locator("dialog.lab-lightbox")).toBeHidden();
    await page.locator(".lab-files-wrap summary").click();
    await page.locator(".lab-file", { hasText: "heat_cool_220ohm_run1.csv" }).getByRole("button", { name: "앞 8줄 미리보기" }).click();
    const peek = page.locator(".lab-peek");
    await expect(peek).toContainText("300줄 · 열 6개");
    await expect(peek.locator("tbody tr")).toHaveCount(8);
    await expect(peek).toContainText("셀 표면 온도 · DS18B20");
  });

  test("모바일: 실험 과정은 한 단계씩, 다음 · 모두 펼치기", async ({ page, isMobile }) => {
    test.skip(!isMobile, "모바일 배치만");
    await page.goto("/lab/ess-monitoring");
    const items = page.locator("#lab-process .lab-steps > li");
    await expect(items.nth(0)).toBeVisible();
    await expect(items.nth(1)).toBeHidden();
    await items.nth(0).getByRole("button", { name: "다음 단계 →" }).click();
    await expect(items.nth(1)).toBeVisible();
    await expect(items.nth(0)).toBeHidden();
    await page.getByRole("button", { name: "모두 펼치기" }).click();
    await expect(items.nth(6)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
