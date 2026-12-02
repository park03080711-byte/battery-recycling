import { readFileSync, statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { partOf } from "../components/anatomy/pack3d/scene";

/* 3D 해부: 모델 파일 · 부품 이름 · 화면 */

test.describe("모델 파일 (브라우저 없이)", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !!isMobile, "한 번만");

  test("GLB는 3 MB 아래이고 부품 묶음 이름이 살아 있다", () => {
    const f = "public/anatomy/pack.glb";
    expect(statSync(f).size).toBeLessThan(3 * 1024 * 1024);
    const b = readFileSync(f);
    const len = b.readUInt32LE(12);
    const j = JSON.parse(b.subarray(20, 20 + len).toString("utf8"));
    const names: string[] = j.nodes.map((n: { name: string }) => n.name);
    for (const n of ["lid", "bms", "cool", "tray", "link"]) expect(names, n).toContain(n);
    expect(names.filter((n) => /^cell_\d\d$/.test(n))).toHaveLength(7); // 모듈 8자리 중 7개
    expect(j.extensionsUsed).toContain("EXT_meshopt_compression");
    const parts = new Set(names.map(partOf));
    expect([...parts].sort()).toEqual(["bms", "case", "cell", "lid", "module"]);
  });
});

test.describe("해부도 화면", () => {
  test("3D로 돌고, 부품을 고르면 설명, 분해 막대로 층층이, 그림으로도 볼 수 있다", async ({ page }) => {
    test.setTimeout(120_000); // 소프트웨어 렌더링(CI)에서는 3D 준비가 느리다
    await page.goto("/anatomy", { waitUntil: "load" });
    const gl = await page.evaluate(() => !!document.createElement("canvas").getContext("webgl"));
    if (!gl) {
      await expect(page.locator(".anat-hot").first()).toBeVisible();
      return;
    }
    await expect(page.locator(".p3-stage.is-ready")).toBeVisible({ timeout: 60_000 });
    await expect(page.locator(".p3-dims text").first()).toContainText("mm");
    await page.locator(".anat-list button", { hasText: "모듈" }).click();
    await expect(page.locator(".anat-info h2")).toContainText("모듈");
    await expect(page.locator(".p3-mark.is-on")).toHaveCount(1);
    await page.locator(".anat-back").evaluate((e) => (e as HTMLButtonElement).click());
    await page.locator(".p3-ex input").fill("100");
    await expect(page.locator(".p3-tb dd").last()).toHaveText("분해 · 셀");
    await page.locator(".p3-stops button", { hasText: "BMS" }).evaluate((e) => (e as HTMLButtonElement).click());
    await expect(page.locator(".p3-ex input")).toHaveValue("50");
    await page.getByRole("button", { name: "그림으로 보기" }).click();
    await expect(page.locator(".anat-hot").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "3D로 돌려 보기" })).toBeVisible();
  });

  test("전체 메뉴에 LAB 04", async ({ page, isMobile }) => {
    test.skip(!isMobile, "전체 메뉴는 좁은 화면에서");
    await page.goto("/lab", { waitUntil: "load" });
    await page.locator("header button[aria-expanded]").last().click();
    await expect(page.locator('.mobile-nav a[href="/lab/remaining-life"]')).toBeVisible();
  });
});
