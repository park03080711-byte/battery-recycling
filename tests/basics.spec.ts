import { expect, test } from "@playwright/test";
import { CATHODES, N_ION, arrived, progress } from "../components/basics/ion";
import { CD, CV_FILL, EFF, T_ALL, at, hms } from "../components/basics/charge";
import { CELL_AH, CELL_V, pack } from "../components/basics/pack";
import { QUIZ } from "../components/basics/quizData";
import { lowContrast, wake } from "./contrast";

test("작동원리 계산: 방전 끝은 모두 양극, 충전 끝은 모두 음극", () => {
  for (let i = 0; i < N_ION; i++) {
    expect(progress(i, 0)).toBe(0);
    expect(progress(i, 1)).toBeCloseTo(1, 9);
  }
  expect(arrived(0)).toBe(0);
  expect(CATHODES.lco.cell).toBeCloseTo(3.84, 2);
  expect(CATHODES.lfp.v - CATHODES.lfp.cell).toBeCloseTo(0.16, 2);
});

test("충전 · 방전 버튼이 양쪽으로 끝까지 움직인다", async ({ page }) => {
  await page.goto("/basics/battery");
  const range = page.getByRole("slider").first();
  await page.getByRole("button", { name: "충전 전기를 넣는다" }).click();
  await expect(page.locator(".bs-eq")).toContainText("→ LiₓC₆");
  await expect(range).toHaveValue("100", { timeout: 15000 });
  await page.getByRole("button", { name: "방전 전기를 쓴다" }).click();
  await expect(page.locator(".bs-eq")).toContainText("→ LiCoO₂");
  await expect(range).toHaveValue("0", { timeout: 15000 });
});

test("움직임 줄이기: 한 칸씩 넘어간다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/basics/battery");
  await page.getByRole("button", { name: "방전 전기를 쓴다" }).click();
  await expect(page.getByRole("slider").first()).toHaveValue("50", { timeout: 4000 });
});

for (const theme of ["light", "dark"])
  test(`양극을 바꿔도 대비 유지 (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("rc-theme", t), theme);
    await page.goto("/basics/battery");
    await page.getByRole("button", { name: /LiFePO₄/ }).click();
    await expect(page.locator(".bs-volt-r .big")).toHaveText("3.3 V");
    await wake(page);
    expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
  });

test("충전 · 방전 기록: 원본 용량과 맞고, 4.2 V에서 정전압으로 바뀐다", () => {
  // 직접 적분한 방전량이 원본 Capacity와 1 % 안
  expect(Math.abs(CD.discharge.ah / CD.discharge.capacity - 1)).toBeLessThan(0.01);
  expect(at(CD.cvAt).v).toBeCloseTo(4.2, 1);
  expect(at(CD.cvAt - 60).phase).toBe("cc");
  expect(at(CD.cvAt + 60).phase).toBe("cv");
  expect(CV_FILL).toBeGreaterThan(0.7);
  expect(CV_FILL).toBeLessThan(0.75);
  expect(EFF).toBeCloseTo(0.86, 2);
  expect(at(T_ALL).fill).toBeCloseTo(0, 6);
  expect(hms(1 / 0.75)).toBe("1시간 20분");
});

test("충전 곡선 · C-rate 조작", async ({ page }) => {
  await page.goto("/basics/battery");
  await page.getByRole("button", { name: "방전", exact: true }).click();
  await expect(page.locator(".bs-read h4")).toContainText("방전");
  await expect(page.locator(".bs-read .k-i dd")).toHaveText("2.01 A");
  await page.getByRole("button", { name: /^100 Ah/ }).click();
  await page.locator(".bs-rate .rows button", { hasText: "0.5C" }).click();
  await expect(page.locator(".bs-rate .out")).toContainText("2시간");
  await expect(page.locator(".bs-rate .out .big")).toHaveText("50 A");
});

test("직렬 · 병렬 계산: 약한 묶음이 용량을 정하고, 묶음이 통째로 끊기면 멈춘다", () => {
  expect(CELL_V).toBeCloseTo(3.56, 2);
  expect(pack(4, 1).wh).toBeCloseTo(pack(1, 4).wh, 9);
  expect(pack(96, 2).v).toBeCloseTo(96 * CELL_V, 9);
  expect(pack(4, 2, new Set([4])).ah).toBeCloseTo(CELL_AH, 9);
  expect(pack(4, 2, new Set([4])).v).toBeCloseTo(4 * CELL_V, 9);
  expect(pack(4, 1, new Set([2])).dead).toBe(true);
});

test("직렬 · 병렬 조작", async ({ page }) => {
  await page.goto("/basics/battery");
  await page.getByRole("button", { name: /^직렬 4/ }).click();
  await page.getByRole("button", { name: "셀 하나 끊어 보기" }).click();
  await expect(page.locator(".bs-out .k-v")).toContainText("0.0 V");
  await page.getByRole("button", { name: "모두 되돌리기" }).click();
  await page.getByRole("button", { name: /^해부도 팩/ }).click();
  await expect(page.locator(".bs-pk .pc")).toHaveCount(192);
  await expect(page.locator(".bs-out .k-v dd")).toHaveText("342 V");
});

test("차례의 다섯 항목이 모두 절로 이어진다", async ({ page }) => {
  await page.goto("/basics/battery");
  const to = await page.locator(".bs-index a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  expect(to).toHaveLength(5);
  for (const h of to) await expect(page.locator(h)).toHaveCount(1);
  for (const q of QUIZ) await expect(page.locator(q.to)).toHaveCount(1);
});

test("확인표 · 확인 문제", async ({ page }) => {
  await page.goto("/basics/battery");
  await page.getByLabel("반지 · 목걸이 같은 금속을 뺐다").check();
  await expect(page.locator(".bs-chk .n b")).toHaveText("1");
  for (const [i, q] of QUIZ.entries()) await page.locator(".bs-quiz li").nth(i).getByRole("button").nth(i === 0 ? (q.ok + 1) % 3 : q.ok).click();
  await expect(page.locator(".bs-quiz .res")).toContainText("5문제 가운데 4문제를 맞았어요");
  await expect(page.locator(".bs-quiz li").first()).toContainText("고른 답");
  await wake(page);
  expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
});
