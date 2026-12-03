import { expect, test } from "@playwright/test";
import { ENVS, autoPins, defaultCards, defaultFlags, defaultParams, defaultPins } from "../components/lab/sim/catalog";
import { SEED, Sim, defaultPresent } from "../components/lab/sim/engine";
import type { PartId } from "../components/lab/sim/catalog";

/* LAB 02 3차: 도전 과제 · 흐린 비교선 · 모바일 배치 */

const base = (present: PartId[], cards = {}, params = {}) => ({
  present,
  pins: autoPins(new Set(present), defaultPins()).pins,
  cards: { ...defaultCards(), ...cards },
  params: { ...defaultParams(), ...params },
  flags: defaultFlags(),
  seed: SEED,
});
const verdicts = (cfg: ReturnType<typeof base>) => ENVS.flatMap((e) => (e.variants ?? [undefined]).map((v) => new Sim({ ...cfg, env: e.id, variant: v?.id }).runAll().score().verdict));

test.describe("도전 과제는 풀 수 있다 (브라우저 없이)", () => {
  test("기본 설정: 접촉 불량은 늦고, 현장은 놓친다 — 과제 2 · 5가 처음부터 풀려 있지 않다", () => {
    const cfg = base(defaultPresent());
    expect(new Sim({ ...cfg, env: "sensor", variant: "contact" }).runAll().score().verdict).not.toBe("pass");
    expect(new Sim({ ...cfg, env: "leak" }).runAll().score().verdict).not.toBe("pass");
  });
  test("부품 4종(DS18B20 · NTC · 션트 · 릴레이) + 가열 대비 확인 → 온도 환경 넷 통과", () => {
    const cfg = base(["ds", "ntc", "shunt", "relay"], { heatcheck: true });
    for (const [env, variant] of [["heat"], ["room"], ["sensor", "cut"], ["sensor", "contact"]] as const) expect(new Sim({ ...cfg, env, variant }).runAll().score().verdict).toBe("pass");
  });
  test("주의 기준 1.0 °C로도 발열 · 방 온도 변화 통과", () => {
    const cfg = base(defaultPresent(), {}, { "dt.c": 1.0 });
    expect(new Sim({ ...cfg, env: "heat" }).runAll().score().verdict).toBe("pass");
    expect(new Sim({ ...cfg, env: "room" }).runAll().score().verdict).toBe("pass");
  });
  test("완벽한 관제: 부품 8종 조합으로 모든 환경 통과", () => {
    const cfg = base(["ds", "ntc", "shunt", "relay", "dht", "sonar", "reed", "accel"], { heatcheck: true });
    expect(verdicts(cfg).every((v) => v === "pass")).toBe(true);
  });
});

test.describe("화면", () => {
  test("미리보기 선 → 실행하면 첫 과제 달성 · 머리 카드 1/6 → 규칙을 바꾸면 직전 실행 회색 선", async ({ page }) => {
    await page.goto("/lab/virtual-esp32");
    await page.evaluate(() => localStorage.removeItem("rc-sim-missions"));
    await page.reload();
    const chart = page.locator(".sim-chart");
    await expect(chart.locator(".sim-ghost-key.preview")).toBeVisible();
    await page.getByRole("button", { name: "결과 바로 보기" }).click();
    await expect(page.locator(".sim-mission.got")).toHaveCount(1);
    await expect(page.locator(".sim-herocard")).toContainText("1 / 6");
    await expect(chart.locator(".sim-ghost-key.preview")).toHaveCount(0);
    // 규칙을 바꾸면(주의 기준 1.0) 같은 환경의 직전 실행이 회색 선으로 남고, 과제 3도 풀린다
    await page.getByRole("tab", { name: /판정 규칙/ }).click();
    await page.locator(".sim-params input[type=number]").first().fill("1");
    await expect(chart.locator(".sim-ghost-key.prev")).toContainText("직전 실행");
    await expect(page.locator(".sim-mission.got")).toHaveCount(2);
    // 기록 지우기
    await page.locator("#sim-missions").getByRole("button", { name: "기록 지우기" }).click();
    await expect(page.locator(".sim-herocard")).toContainText("0 / 6");
  });

  test("모바일: 실행 버튼 바로 아래에 그래프, 실행 중 스크롤하면 하단 상태바", async ({ page, isMobile }) => {
    test.skip(!isMobile, "모바일 배치만");
    await page.goto("/lab/virtual-esp32");
    const gap = await page.evaluate(() => document.querySelector(".sim-chart")!.getBoundingClientRect().top - document.querySelector(".sim-ctrl")!.getBoundingClientRect().top);
    expect(gap).toBeLessThan(700);
    await page.getByRole("button", { name: "▶ 실행" }).click();
    await page.locator(".sim-serial").scrollIntoViewIfNeeded();
    await expect(page.locator(".sim-minibar")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
