import { expect, test } from "@playwright/test";
import { CATHODES, N_ION, arrived, progress } from "../components/basics/ion";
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
  const range = page.getByRole("slider");
  await page.getByRole("button", { name: /^충전/ }).click();
  await expect(page.locator(".bs-eq")).toContainText("→ LiₓC₆");
  await expect(range).toHaveValue("100", { timeout: 15000 });
  await page.getByRole("button", { name: /^방전/ }).click();
  await expect(page.locator(".bs-eq")).toContainText("→ LiCoO₂");
  await expect(range).toHaveValue("0", { timeout: 15000 });
});

test("움직임 줄이기: 한 칸씩 넘어간다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/basics/battery");
  await page.getByRole("button", { name: /^방전/ }).click();
  await expect(page.getByRole("slider")).toHaveValue("50", { timeout: 4000 });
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
