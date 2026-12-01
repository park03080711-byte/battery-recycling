import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { buildRun, checkCsv } from "../components/lab/control/engine";
import { CAUSES, causeOf, maskTitle, nextPreset } from "../components/lab/control/drill";
import { PRESETS } from "../components/lab/control/presets";
import { RECORDS, loadRecord, runOnRecord } from "../components/lab/sim/onRecord";
import { defaultCards, defaultFlags, defaultParams, defaultPins } from "../components/lab/sim/catalog";
import { defaultPresent } from "../components/lab/sim/engine";

/* 실험실 도구: ① 내 기록 올리기 · ② 실측 기록에 규칙 대어 보기 · ③ 사건 보고서 · ④ 관제 훈련 */

const comm = readFileSync("public/lab/comm_run1.csv", "utf8");
const cfg = { env: "heat" as const, present: defaultPresent(), pins: defaultPins(), cards: defaultCards(), params: defaultParams(), flags: defaultFlags() };

test.describe("엔진 (브라우저 없이)", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !!isMobile, "한 번만");

  test("① CSV 검사: 열 없음 · 다른 형식 · 끊긴 줄", () => {
    const bad = checkCsv("a,b\n1,2\n3,4");
    expect(bad.ok).toBe(false);
    const s2 = checkCsv(readFileSync("public/lab/stage2_run2.csv", "utf8"));
    expect(s2.ok).toBe(false);
    if (!s2.ok) expect(s2.error).toContain("판정 실험");
    const ok = checkCsv(comm);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.warn).toEqual([]);
      expect(buildRun(ok.rows).total).toBe(616);
    }
    // 마지막 줄이 중간에 끊긴 파일
    const cut = checkCsv(comm.trimEnd() + "\n2026-11-14T17:30:00,1794645000000,700,");
    expect(cut.ok).toBe(true);
    if (cut.ok) expect(cut.warn.join(" ")).toContain("칸 수");
  });

  test("② 기본 규칙으로 실측 기록을 다시 돌리면 장치 판정과 1.5초 안 · ΔT 0.05 °C 안", () => {
    const L = loadRecord("comm_run1", comm);
    const o = runOnRecord(cfg, L);
    for (const c of o.cmp) {
      expect(c.rec, c.name).not.toBeNull();
      expect(Math.abs(c.mine! - c.rec!), c.name).toBeLessThan(1.5);
    }
    expect(o.dTGap!).toBeLessThan(0.05);
  });

  test("② 경고 기준을 낮추면 경고가 더 빨리 · 발열 실험에서 식는 동안 잘못된 경보 없음", () => {
    const L = loadRecord("comm_run1", comm);
    const base = runOnRecord(cfg, L).cmp[1].mine!;
    const lower = runOnRecord({ ...cfg, params: { ...cfg.params, "dt.w": 2.5 } }, L).cmp[1].mine!;
    expect(lower).toBeLessThan(base);
    for (const r of RECORDS.filter((x) => x.id.startsWith("heat"))) {
      const o = runOnRecord(cfg, loadRecord(r.id, readFileSync(`public/lab/${r.file}`, "utf8")));
      expect(o.coolRaises, r.id).toBe(0);
    }
  });

  test("④ 훈련 보기는 시나리오를 빠짐없이 덮고, 가린 제목에는 원인이 없다", () => {
    const covered = CAUSES.flatMap((c) => c.presets as readonly string[]);
    for (const p of covered) expect(PRESETS.some((x) => x.id === p), p).toBe(true);
    let prev: string | null = null;
    for (let i = 0; i < 30; i++) {
      const n = nextPreset(prev);
      if (prev) expect(causeOf(n).id).not.toBe(causeOf(prev).id);
      prev = n;
    }
    expect(maskTitle({ kind: "up", es: 1, pc: 1, lv: 2, title: "경고 — 바닥 물 5 mm", detail: "" })).toBe("경고 단계로 올라감");
  });
});

test.describe("관제실 화면", () => {
  test.skip(({ isMobile }) => !!isMobile, "데스크톱에서");

  test("① 내 기록 올리기 → 요약 → 재생, 잘못된 파일은 이유를 알려 준다", async ({ page }) => {
    await page.goto("/lab/control-room", { waitUntil: "load" });
    await page.getByRole("button", { name: /내 기록 올리기/ }).click();
    const input = page.locator(".cr-drop input");
    await input.setInputFiles({ name: "x.csv", mimeType: "text/csv", buffer: Buffer.from("a,b\n1,2\n") });
    await expect(page.locator(".cr-upload-err")).toContainText("필요한 열이 없어요");
    await input.setInputFiles({ name: "my_run.csv", mimeType: "text/csv", buffer: Buffer.from(comm) });
    await expect(page.locator(".cr-upload-sum")).toContainText("기록 616개");
    await expect(page.locator(".cr-upload-err")).toHaveCount(0);
    await page.locator(".cr-start-go").click();
    await expect(page.locator(".cr-src")).toHaveText("my_run");
    await expect(page.locator(".cr-legend")).toContainText("올린 CSV 그대로");
  });

  test("③ 사건 보고서: 확인 시각 · CSV 내려받기", async ({ page }) => {
    await page.goto("/lab/control-room", { waitUntil: "load" });
    await page.locator(".cr-start-go").click();
    await page.evaluate(() => {
      const i = document.querySelector<HTMLInputElement>(".cr-play input[type=range]")!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(i, String(Number(i.max) * 0.7));
      i.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await page.locator(".cr-ackall").click();
    await page.getByRole("button", { name: "사건 보고서" }).click();
    const rep = page.locator(".cr-report");
    await expect(rep).toBeVisible();
    await expect(rep.locator(".cr-report-table tbody tr").first()).toBeVisible();
    await expect(rep).toContainText("히터 켬 → 위험 · 차단");
    await expect(rep.locator("td", { hasText: /\(\+\d+ s\)/ }).first()).toBeVisible();
    const [dl] = await Promise.all([page.waitForEvent("download"), rep.getByRole("button", { name: "사건 CSV" }).click()]);
    expect(dl.suggestedFilename()).toMatch(/^events_.*\.csv$/);
  });

  test("④ 관제 훈련: 원인을 가렸다가 답하면 드러난다", async ({ page }) => {
    await page.goto("/lab/control-room", { waitUntil: "load" });
    await page.getByRole("button", { name: /관제 훈련/ }).click();
    await expect(page.locator(".cr-src")).toHaveText("훈련 문제 1");
    await expect(page.getByRole("button", { name: "사건 보고서" })).toHaveCount(0);
    await expect(page.locator(".cr-start-jumps")).toHaveCount(0);
    await page.locator(".cr-start-go").click();
    await page.waitForTimeout(2500);
    await expect(page.locator(".cr-reason small")).toContainText("답을 고른 뒤");
    await page.locator(".cr-drill-opts button").first().click();
    await expect(page.locator(".cr-drill-res")).toContainText("정답은");
    await expect(page.locator(".cr-drill-tally")).toContainText("1문제 중");
    await expect(page.locator(".cr-reason small")).not.toContainText("답을 고른 뒤");
    await page.getByRole("button", { name: "다음 문제" }).click();
    await expect(page.locator(".cr-src")).toHaveText("훈련 문제 2");
  });
});

test("② LAB 02: 실측 기록에 대어 보기 표 · 그래프", async ({ page, isMobile }) => {
  test.skip(isMobile, "데스크톱에서");
  await page.goto("/lab/virtual-esp32", { waitUntil: "load" });
  const box = page.locator(".sim-onrec");
  await box.scrollIntoViewIfNeeded();
  await expect(box.locator(".sim-onrec-table tbody tr")).toHaveCount(3);
  await expect(box).toContainText("펌웨어 재현");
  await box.locator("select").selectOption("heat1");
  await expect(box.locator(".sim-onrec-table tbody tr").first()).toContainText("판정 없음");
  await expect(box).toContainText("식는 동안");
});
