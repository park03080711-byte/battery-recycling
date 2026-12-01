import { expect, test } from "@playwright/test";
import { CELLS, cellById, forecast, holdOut, medianRestH, regenEvents, sohOf } from "../components/lab/soh/data";
import { ALL_FULL_H, EST_ERR, ITEMS, makeBatch, myPoint, strategy } from "../components/lab/soh/triage";
import { gradeOf } from "../components/lab/soh/data";
import { TERM } from "../data/glossary";
import { refById } from "../data/references";

/* LAB 04 잔존수명 진단실 — NASA 공개 데이터가 원본 설명서와 맞는지, 다시 계산한 값이 말과 맞는지, 화면이 움직이는지 */

test.describe("데이터 · 계산 (브라우저 없이)", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !!isMobile, "한 번만");

  test("원본 설명서와 같은 조건 · 회차 수", () => {
    expect(CELLS.map((c) => c.id)).toEqual(["B0005", "B0006", "B0007", "B0018"]);
    expect(CELLS.map((c) => c.cap.length)).toEqual([168, 168, 168, 132]);
    expect(CELLS.map((c) => c.cutoffV)).toEqual([2.7, 2.5, 2.2, 2.5]);
    for (const c of CELLS) expect(c.ambientC).toEqual([24]);
    // 널리 인용되는 첫 용량(B0005 1.8565 Ah)과 수명 끝(정격 2 Ah의 70 %) 회차
    expect(cellById("B0005").cap[0]).toBeCloseTo(1.8565, 3);
    expect(CELLS.map((c) => c.eol)).toEqual([125, 109, null, 97]);
    for (const c of CELLS) {
      const s = sohOf(c);
      if (c.eol) expect(s[c.eol - 1]).toBeLessThan(70);
      else expect(Math.min(...s)).toBeGreaterThanOrEqual(70);
    }
  });

  test("방전 곡선은 부하가 걸린 동안만 — 마지막 점이 끝 전압 근처", () => {
    for (const c of CELLS)
      for (const cv of c.curves) {
        const last = cv.pts[cv.pts.length - 1][1];
        expect(Math.abs(last - c.cutoffV), `${c.id} ${cv.cycle}회`).toBeLessThan(0.35);
      }
  });

  test("하루 넘게 쉰 뒤에는 용량이 다시 오른다(본문 문장의 근거)", () => {
    const c = cellById("B0006");
    expect(medianRestH(c)).toBeLessThan(6);
    const long = c.restH.map((h, i) => ({ h, k: i + 1 })).filter((x) => x.h >= 24);
    const ups = new Set(regenEvents(c).map((e) => e.cycle));
    for (const l of long) expect(ups.has(l.k), `${l.k}회째`).toBe(true);
  });

  test("임피던스: 같은 셀 안에서는 뚜렷, 처음 보는 셀에는 수 %p 어긋남", () => {
    for (const c of CELLS) {
      const h = holdOut(c.id);
      expect(h.within).toBeLessThan(-0.4);
      expect(h.rmse).toBeGreaterThan(2);
      expect(h.rmse).toBeLessThan(12);
      expect(h.flips).toBeGreaterThan(0);
    }
  });

  test("수명 예측: 많이 볼수록 실제에 가까워진다", () => {
    const c = cellById("B0005");
    const e = (n: number) => Math.abs(forecast(c, n).pred! - c.eol!);
    expect(e(30)).toBeGreaterThan(100);
    expect(e(120)).toBeLessThan(e(30));
    const f = forecast(c, 60);
    expect(f.lo!).toBeLessThanOrEqual(f.pred!);
    expect(f.hi!).toBeGreaterThanOrEqual(f.pred!);
  });

  test("분류소: 묶음 구성 · 두 단계 전략의 시간과 오판", () => {
    expect(ITEMS.length).toBe(474);
    expect(EST_ERR).toBeGreaterThan(5);
    expect(EST_ERR).toBeLessThan(12);
    const b = makeBatch(1);
    expect(b).toHaveLength(12);
    expect(makeBatch(1).map((p) => `${p.id}${p.k}`)).toEqual(b.map((p) => `${p.id}${p.k}`));
    const mix = { reman: 0, reuse: 0, recycle: 0 };
    for (const p of b) mix[gradeOf(p.soh)]++;
    expect(mix).toEqual({ reman: 5, reuse: 5, recycle: 2 });
    const q = strategy(0),
      two = strategy(6),
      wide = strategy(12);
    expect(q.full).toBe(0);
    expect(q.wrongPct).toBeGreaterThan(20);
    expect(two.wrongPct).toBeLessThan(q.wrongPct);
    expect(two.hours).toBeLessThan(ALL_FULL_H);
    expect(wide.wrong).toBe(0);
    expect(wide.hours).toBeGreaterThan(ALL_FULL_H); // 거의 다 다시 재면 빠른 진단 시간만 더해진다
    const m = myPoint(b, b.map((p) => ({ full: false, grade: gradeOf(p.soh) })))!;
    expect(m.wrong).toBe(0);
    expect(m.hours).toBeCloseTo((474 * 5) / 60, 5);
  });

  test("새 문헌 · 용어", () => {
    expect(refById(106).doi).toBe("10.1016/j.jpowsour.2005.01.006");
    expect(refById(107).doi).toBe("10.1016/j.jpowsour.2016.12.011");
    expect(TERM.regen.t).toBe("용량 회복");
    expect(TERM.sei.t).toBe("SEI");
  });
});

test.describe("화면", () => {
  test("셀 카드 · 분해도 · 근거 목록", async ({ page }) => {
    await page.goto("/lab/remaining-life", { waitUntil: "load" });
    await expect(page.locator(".soh-cells > li")).toHaveCount(4);
    await expect(page.locator(".soh-cells")).toContainText("끝까지 안 내려감");
    await expect(page.locator(".soh-x-list > li")).toHaveCount(4);
    await expect(page.locator("#ref-106")).toBeAttached();
    await expect(page.locator("#ref-D1")).toContainText("Saha");
    await expect(page.locator(".rc-head .mk-public")).toBeVisible();
  });

  test("용량이 줄어드는 길: 단계를 고르면 그림이 그 대목을 짚는다", async ({ page, isMobile }) => {
    await page.goto("/lab/remaining-life", { waitUntil: "load" });
    const box = page.locator(".soh-path");
    await box.scrollIntoViewIfNeeded();
    const pick = (i: number) => (isMobile ? box.locator(".soh-stepper button").nth(i) : box.locator(".soh-steps li").nth(i).locator("button[aria-pressed]"));
    await pick(1).click();
    await expect(box.locator(".soh-callout").first()).toBeVisible();
    await pick(2).click();
    await expect(box.locator(".soh-dim text").first()).toContainText("재제조");
    if (isMobile) await expect(box.locator(".soh-step-now")).toContainText("재제조");
    await box.getByRole("radio", { name: /B0005/ }).click();
    await expect(box.locator(".soh-dim text").first()).toContainText("재제조 74회");
  });

  test("빠른 진단 · 수명 예측: 고르고 끌면 다시 계산", async ({ page }) => {
    await page.goto("/lab/remaining-life", { waitUntil: "load" });
    const imp = page.locator(".soh-imp");
    await imp.scrollIntoViewIfNeeded();
    const before = await imp.locator(".soh-kpis .hot dd").innerText();
    await imp.getByRole("radio", { name: /B0007/ }).click();
    await expect(imp.locator(".soh-kpis .hot dd")).not.toHaveText(before);
    await expect(imp.locator(".soh-kpis .hot dd")).toContainText(`± ${holdOut("B0007").rmse.toFixed(1)}`);

    const rul = page.locator(".soh-rul");
    await rul.scrollIntoViewIfNeeded();
    const range = rul.locator("input[type=range]");
    await range.fill("150");
    await expect(rul.locator(".soh-kpis .hot dd")).toContainText(`${forecast(cellById("B0005"), 150).pred}회`);
    await range.fill("30");
    await expect(rul.locator(".soh-kpis .hot dd")).toContainText(`${forecast(cellById("B0005"), 30).pred}회`);
    await rul.getByRole("radio", { name: /B0007/ }).click();
    await expect(rul.locator(".soh-kpis")).toContainText("안 닿음");
  });

  test("분류소: 판정하면 칸으로 가고, 용량 시험은 실제 값을 보이고, 다 하면 성적서", async ({ page }) => {
    await page.goto("/lab/remaining-life", { waitUntil: "load" });
    const t = page.locator(".tri");
    await t.scrollIntoViewIfNeeded();
    const b = makeBatch(1);
    await expect(t.locator(".tri-read b").nth(1)).toContainText(b[0].est.toFixed(1));
    await t.locator(".tri-acts .grade").first().click();
    await expect(t.locator(".tri-bin").first().locator(".tri-card")).toHaveCount(1);
    await expect(t.locator(".tri-toast")).toContainText(`${b[0].id}의 ${b[0].k}회째`);
    await expect(t.locator(".tri-tb")).toContainText("1 / 12");
    await t.locator(".tri-acts .deep").click();
    await expect(t.locator(".tri-read .real b")).toContainText(b[1].soh.toFixed(1));
    await expect(t.locator(".tri-tb")).toContainText("3시간");
    for (let i = 1; i < 12; i++) await t.locator(".tri-acts .grade").nth(1).click();
    await expect(t.locator(".tri-fin")).toContainText("검사 성적서");
    await expect(t.locator(".tri-table tbody tr")).toHaveCount(12);
    await t.getByRole("button", { name: /내 위치/ }).click();
    await expect(t.locator(".tri-mine")).toContainText("12개");
    await t.locator(".tri-slider input").fill("0");
    await expect(t.locator(".tri-plan .soh-kpis .hot dd")).toContainText(`${strategy(0).wrong}개`);
  });

  test("실험실 첫 화면에 LAB 04", async ({ page }) => {
    await page.goto("/lab", { waitUntil: "load" });
    const card = page.locator('.lf-col.solo a[href="/lab/remaining-life"]');
    await expect(card).toBeVisible();
    await expect(card.locator(".mk-public")).toBeVisible();
  });
});
