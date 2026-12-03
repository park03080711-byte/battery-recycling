import { readFileSync, statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { partOf } from "../components/anatomy/pack3d/scene";
import { COUNT, CUT_COLOR, CUT_LEGEND, STEPS, TOTAL_SEC, fmtMin, secOf } from "../components/anatomy/pack3d/tour";
import FAST from "../data/anatomy-fasteners.json";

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

  test("볼트 · 용접은 하나씩 남아 있고, 같은 자리 조각을 하나로 센 수가 개수 파일과 같다", () => {
    const b = readFileSync("public/anatomy/pack.glb");
    const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8"));
    type N = { name: string; children?: number[]; translation?: number[]; mesh?: number };
    const nodes: N[] = j.nodes;
    const got = { lid: 0, bms: 0, module: 0, weld: 0 };
    const meshes = new Set<number>();
    for (const g of nodes.filter((n) => /^(lid|bms|mod_\d\d)_(bolt|weld)$/.test(n.name))) {
      expect(g.translation ?? [0, 0, 0], g.name).toEqual([0, 0, 0]);
      const pts: number[][] = [];
      for (const c of g.children ?? []) {
        const t = nodes[c].translation ?? [0, 0, 0];
        if (nodes[c].mesh !== undefined) meshes.add(nodes[c].mesh!);
        if (!pts.some((q) => Math.abs(q[0] - t[0]) < 0.003 && Math.abs(q[2] - t[2]) < 0.003)) pts.push(t);
      }
      const k = g.name.endsWith("_weld") ? "weld" : (partOf(g.name) as "lid" | "bms" | "module");
      got[k] += pts.length;
    }
    expect(got).toEqual({ lid: FAST.lid, bms: FAST.bms, module: FAST.module, weld: FAST.weld });
    expect(meshes.size, "같은 모양은 메시 하나를 나눠 쓴다").toBeLessThan(16);
  });

  test("해체 시간: 개수 × 단위 시간(나사 14초 · 용접 40초)", () => {
    expect(COUNT).toEqual({ lid: 50, bms: 8, module: 42, weld: 336 });
    expect(secOf("lid")).toBe(700);
    expect(secOf("weld")).toBe(13_440);
    expect(TOTAL_SEC).toBe(14_840);
    expect(fmtMin(TOTAL_SEC)).toBe("약 4시간 7분");
    expect(Math.round((secOf("weld") / TOTAL_SEC) * 100)).toBe(91);
    expect(STEPS).toHaveLength(6);
    expect(STEPS.filter((s) => s.kind).map((s) => s.kind)).toEqual(["lid", "bms", "module", "weld"]);
  });

  test("단면 범례 색은 3D가 칠하는 색과 같은 표에서 온다", () => {
    const b = readFileSync("public/anatomy/pack.glb");
    const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8"));
    const mats = new Set<string>(j.materials.map((m: { name: string }) => m.name));
    for (const k of Object.keys(CUT_COLOR)) expect(mats, `재질 ${k}`).toContain(k);
    for (const k of ["pouch", "foam", "al_tab", "gap_filler", "alu_brushed", "copper"]) expect(CUT_LEGEND.map((l) => l.c)).toContain(CUT_COLOR[k]);
  });
});

test.describe("해부도 화면", () => {
  test("3D로 돌고, 부품을 고르면 설명, 분해 막대로 층층이, 그림으로도 볼 수 있다", async ({ page }) => {
    test.setTimeout(120_000); // 소프트웨어 렌더링(CI)에서는 3D 준비가 느리다
    // 카메라가 움직이는 동안은 매 프레임을 그려 소프트웨어 렌더링에서 화면이 멈춘 듯 느려진다 — 움직임 없이 바로 그 자리로
    await page.emulateMedia({ reducedMotion: "reduce" });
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

  test("해체 순서 · 접합 보기: 단계를 넘기면 시간이 쌓이고, 체결부만 드러난다", async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: "reduce" }); // 움직임 없이 바로 그 상태로
    await page.goto("/anatomy", { waitUntil: "load" });
    const gl = await page.evaluate(() => !!document.createElement("canvas").getContext("webgl"));
    test.skip(!gl, "WebGL 없음");
    await expect(page.locator(".p3-stage.is-ready")).toBeVisible({ timeout: 60_000 });
    const tap = (sel: string, text: string) => page.locator(sel, { hasText: text }).first().evaluate((e) => (e as HTMLButtonElement).click());
    await tap(".p3-modes button", "해체 순서");
    await expect(page.locator(".p3t h2")).toContainText("방전");
    await expect(page.locator(".p3-mark")).toHaveCount(0);
    await tap(".anat-pager button", "다음");
    await expect(page.locator(".p3t h2")).toHaveText("덮개 볼트 50개 풀기");
    await expect(page.locator(".p3t-tick")).toHaveText("약 12분", { timeout: 20_000 });
    await tap(".p3-rail button", "용접");
    await expect(page.locator(".p3-tb dd").last()).toHaveText("해체 · 6/6");
    await expect(page.locator(".p3t-sum")).toContainText("합계 약 4시간 7분", { timeout: 30_000 });
    await expect(page.locator("#ref-102")).toContainText("Breaking it down");
    await tap(".p3-modes button", "접합 보기");
    await tap(".p3-modes.is-sub button", "용접");
    await expect(page.locator(".p3-tb dd").last()).toHaveText("접합 · 용접");
    await expect(page.locator(".p3t-joints")).toContainText("336곳");
    await tap(".p3-modes button", "둘러보기");
    await expect(page.locator(".p3-mark")).toHaveCount(5);
    await expect(page.locator(".p3-tb dd").last()).toHaveText("조립");
  });

  test("단면 보기: 미리 고른 네 곳만 보고, 나오면 조립 상태", async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/anatomy", { waitUntil: "load" });
    const gl = await page.evaluate(() => !!document.createElement("canvas").getContext("webgl"));
    test.skip(!gl, "WebGL 없음");
    await expect(page.locator(".p3-stage.is-ready")).toBeVisible({ timeout: 60_000 });
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    const tap = (sel: string, text: string) => page.locator(sel, { hasText: text }).first().evaluate((e) => (e as HTMLButtonElement).click());
    await tap(".p3-modes button", "단면 보기");
    await expect(page.locator(".p3-tb dd").last()).toHaveText("단면 · 셀 적층");
    await expect(page.locator(".p3-rail.is-pick button")).toHaveCount(4);
    await expect(page.locator('.p3-bar input[type="range"]')).toHaveCount(0); // 자르는 위치를 마음대로 옮기는 막대는 없다
    await expect(page.locator(".p3c-legend li")).toHaveCount(7);
    await tap(".p3-rail.is-pick button", "탭 · 용접");
    await expect(page.locator(".p3t h2")).toHaveText("탭이 버스바에 붙는 곳");
    await expect(page.locator(".p3t .anat-lead")).toContainText("용접 336곳");
    await tap(".anat-pager button", "다음 단면");
    await expect(page.locator(".p3-tb dd").last()).toHaveText("단면 · 열 통로");
    await tap(".p3-modes button", "둘러보기");
    await expect(page.locator(".p3-tb dd").last()).toHaveText("조립");
    await expect(page.locator(".p3-mark")).toHaveCount(5);
    expect(errs).toEqual([]);
  });

  test("전체 메뉴에 LAB 04", async ({ page, isMobile }) => {
    test.skip(!isMobile, "전체 메뉴는 좁은 화면에서");
    await page.goto("/lab", { waitUntil: "load" });
    await page.locator("header button[aria-expanded]").last().click();
    await expect(page.locator('.mobile-nav a[href="/lab/remaining-life"]')).toBeVisible();
    // 데스크톱용 메가 메뉴가 전체 메뉴 위에 겹쳐 뜨면 안 된다(가로로 잘리고 목록을 가린다)
    await expect(page.locator(".mega")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  });
});
