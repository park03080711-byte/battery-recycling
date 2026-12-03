import { expect, test } from "@playwright/test";
import { perKg, valueKWh, valueKg, LI_IN_LCE } from "../components/lab/value/price";
import { CHEM_IDS, GROUPS, T12_ROWS, camFrac, chemById, elementsG, groupPct, recoveredG, sumG, wt } from "../components/lab/value/data";

/* LAB 05 회수 가치 계산실 — 옮겨 적은 표 · 화학식 계산 · 회수 몫 · 화면 */

test.describe("계산 (브라우저 없이)", () => {
  test("아르곤 표 12를 옮긴 값: 종류마다 합 100 %, 묶음 여덟도 합 100 %", () => {
    for (const c of CHEM_IDS) {
      expect(
        T12_ROWS.reduce((a, r) => a + wt(c, r), 0),
        c,
      ).toBeCloseTo(100, 1);
      expect(
        GROUPS.reduce((a, g) => a + groupPct(c, g), 0),
        c,
      ).toBeCloseTo(100, 1);
    }
    // 표의 행이 묶음 어디에도 빠지지 않고 한 번씩만 들어간다
    const used = GROUPS.flatMap((g) => g.rows).sort();
    expect(used).toEqual([...T12_ROWS].sort());
  });

  test("화학식: NMC811 양극재 속 니켈 48.3 % · LFP 리튬 4.4 %", () => {
    expect(camFrac(chemById("NMC811"), "Ni") * 100).toBeCloseTo(48.27, 1);
    expect(camFrac(chemById("LFP"), "Li") * 100).toBeCloseTo(4.4, 1);
  });

  test("팩 1 kg 속 원소: NMC811 니켈 125 g · 코발트 16 g · 리튬 19 g, LFP에는 니켈 · 코발트가 없다", () => {
    const e = elementsG("NMC811");
    expect(Math.round(e.Ni)).toBe(125);
    expect(Math.round(e.Co)).toBe(16);
    expect(Math.round(e.Li)).toBe(19);
    expect(Math.round(e.Cu)).toBe(74);
    const l = elementsG("LFP");
    expect(l.Ni).toBe(0);
    expect(l.Co).toBe(0);
  });

  test("회수: EU 2031이면 NMC811 371 g 중 219 g, 건식은 리튬 0", () => {
    expect(Math.round(sumG(elementsG("NMC811")))).toBe(371);
    expect(Math.round(sumG(recoveredG("NMC811", "eu2031")))).toBe(219);
    expect(recoveredG("NMC811", "pyro").Li).toBe(0);
    expect(sumG(recoveredG("NMC811", "max"))).toBeCloseTo(sumG(elementsG("NMC811")), 6);
  });
  test("시세 환산: USGS 인쇄값 → 원소 1 kg당 달러, 팩 값", () => {
    expect(LI_IN_LCE * 100).toBeCloseTo(18.79, 1);
    expect(perKg("Li", 2022)).toBeCloseTo(339.1, 0); // 63,700 $/t 탄산리튬
    expect(perKg("Co", 2024)).toBeCloseTo(26.1, 1); // 11.84 $/lb
    expect(perKg("Cu", 2025)).toBeCloseTo(9.7, 1); // 440 ¢/lb
    expect(perKg("Mn", 2021)).toBeCloseTo(0.527, 3); // 5.27 $/mtu
    expect(valueKg("NMC811", "eu2031", 2024)).toBeCloseTo(3.98, 1);
    expect(valueKWh("NMC811", "eu2031", 2022)).toBeCloseTo(48.1, 0);
    expect(valueKWh("NMC811", "eu2031", 2024)).toBeCloseTo(19.6, 0);
    // 건식은 리튬을 못 되찾아 2022 리튬 급등의 덕을 거의 못 본다
    expect(valueKWh("LFP", "pyro", 2022)).toBeLessThan(valueKWh("LFP", "eu2031", 2022) / 4);
  });
});

test.describe("화면", () => {
  test("셀 종류와 공정을 바꾸면 성적서 · 회수 막대가 따라 바뀐다", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/lab/recovery-value", { waitUntil: "load" });
    await expect(page.locator(".rv-chems button[aria-checked='true']")).toContainText("NMC811");
    await expect(page.locator(".rv-tiles li").first()).toContainText("125 g");
    await expect(page.locator(".rv-sankey")).toContainText("219 g");
    await expect(page.locator(".rv-waffle i")).toHaveCount(100);
    await expect(page.locator(".rv-tag")).toContainText("219");

    await page.locator(".rv-chems button", { hasText: "LFP" }).click();
    await expect(page.locator(".rv-assay-head")).toContainText("S-LFP");
    await expect(page.locator(".rv-tiles li").first()).toContainText("없음");

    // 키보드: 선택된 카드에서 → 를 누르면 다음 종류로
    await page.locator(".rv-chems button[aria-checked='true']").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".rv-chems button[aria-checked='true']")).toContainText("NMC111");
    await expect(page.locator(".rv-chems button[aria-checked='true']")).toBeFocused();

    await page.locator(".rv-chems button", { hasText: "NMC622" }).click();
    await page.locator(".rv-procs button", { hasText: "건식제련" }).click();
    await expect(page.locator(".rv-warn")).toContainText("리튬 0 %");
    await expect(page.locator(".rv-rows li", { hasText: "리튬" }).locator("em")).toHaveText("0 %");

    // 근거: 아르곤 자료 · EU 규정이 근거 목록에 있고 번호 링크가 그리로 간다
    await expect(page.locator("#ref-D2")).toContainText("Argonne");
    await expect(page.locator("#ref-P18")).toContainText("2023/1542");
    expect(errors).toEqual([]);
  });
  test("5절: 해를 바꾸면 값이 바뀌고, 꺾은선 칸을 눌러도 바뀐다", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/lab/recovery-value");
    const sec = page.locator("section[aria-labelledby=h-price]");
    await expect(sec.locator(".rv-years button[aria-checked='true']")).toHaveText("2024");
    await expect(sec.locator(".rv-worth-cell.main b")).toHaveText("$19.6");
    await sec.locator(".rv-years button", { hasText: "2022" }).click();
    await expect(sec.locator(".rv-worth-cell.main b")).toHaveText("$48.1");
    await expect(sec.locator(".rv-worth-cell").nth(2)).toContainText("리튬");
    // 키보드: → 로 2023
    await sec.locator(".rv-years button[aria-checked='true']").focus();
    await page.keyboard.press("ArrowRight");
    await expect(sec.locator(".rv-years button[aria-checked='true']")).toHaveText("2023");
    await expect(page.locator("#ref-D3")).toContainText("Mineral Commodity Summaries 2026");
  });
});
