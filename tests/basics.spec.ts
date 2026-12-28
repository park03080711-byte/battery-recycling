import { expect, test } from "@playwright/test";
import { CATHODES, N_ION, arrived, progress } from "../components/basics/ion";
import { CD, CV_FILL, EFF, T_ALL, at, hms } from "../components/basics/charge";
import { CELL_AH, CELL_V, pack } from "../components/basics/pack";
import { OCV, R_IN, SETS, drop, gauges, heat, vAt } from "../components/basics/load";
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
  await expect(page.locator(".bs-eq")).toContainText("→ LixC6");
  await expect(range).toHaveValue("100", { timeout: 15000 });
  await page.getByRole("button", { name: "방전 전기를 쓴다" }).click();
  await expect(page.locator(".bs-eq")).toContainText("→ LiCoO2");
  await expect(range).toHaveValue("0", { timeout: 15000 });
});

test("움직임 줄이기: 한 칸씩 넘어간다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/basics/battery");
  await page.getByRole("button", { name: "방전 전기를 쓴다" }).click();
  await expect(page.getByRole("slider").first()).toHaveValue("88", { timeout: 800 });
});

test("누르면 언제나 처음부터 바로 움직인다: 충전은 0, 방전은 100에서", async ({ page }) => {
  await page.goto("/basics/battery");
  const range = page.getByRole("slider").first();
  const val = async () => Number(await range.inputValue());
  for (const from of ["35", "99", "0", "100"]) {
    for (const [name, chg] of [["충전 전기를 넣는다", true], ["방전 전기를 쓴다", false]] as const) {
      await range.fill(from);
      await page.getByRole("button", { name }).dblclick(); // 두 번 눌러도 멈추지 않는다
      await expect.poll(async () => (chg ? await val() : 100 - (await val())), { intervals: [50] }).toBeGreaterThan(0);
      expect(chg ? await val() : 100 - (await val())).toBeLessThan(30);
      await expect(page.locator(".bs-stage .el").first()).toBeVisible();
    }
  }
});

for (const theme of ["light", "dark"])
  test(`양극을 바꿔도 대비 유지 (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("rc-theme", t), theme);
    await page.goto("/basics/battery");
    await page.getByRole("button", { name: /LiFePO₄/ }).click();
    await expect(page.locator(".bs-volt-r .big").first()).toHaveText("3.3 V");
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

test("차례 띠: 따라오면서 지금 절을 가리키고, 제목을 가리지 않는다", async ({ page }) => {
  await page.goto("/basics/battery");
  const bar = page.locator(".bs-bar");
  await expect(bar.locator("a")).toHaveCount(4);
  for (const id of ["h-pack", "h-safe", "h-charge"]) {
    await bar.locator(`a[href="#${id}"]`).click();
    await expect(bar.locator("[aria-current]")).toHaveAttribute("href", `#${id}`);
    await expect(async () => {
      const b = (await bar.boundingBox())!;
      const h = (await page.locator(`#${id}`).boundingBox())!;
      expect(h.y).toBeGreaterThanOrEqual(b.y + b.height);
      expect(h.y).toBeLessThan(b.y + b.height + 120);
    }).toPass();
  }
});

test("직렬 단추로 하나씩, 충전 곡선은 지금 구간을 표시", async ({ page }) => {
  await page.goto("/basics/battery");
  await page.getByRole("button", { name: "직렬 하나 줄이기" }).click();
  await expect(page.locator(".bs-pk .pc")).toHaveCount(6);
  await page.getByRole("button", { name: "병렬 하나 늘리기" }).click();
  await expect(page.locator(".bs-pk .pc")).toHaveCount(9);
  const seg = page.getByRole("group", { name: "구간으로 이동" });
  for (const t of ["정전류", "정전압", "방전", "거의 빔"]) {
    await seg.getByRole("button", { name: t, exact: true }).click();
    await expect(seg.locator('[aria-pressed="true"]')).toHaveText(t);
  }
});

test("셀 모양은 세 열 · 네 항목 표", async ({ page }) => {
  await page.goto("/basics/battery");
  const t = page.getByRole("table", { name: "셀 모양 세 가지 비교" });
  await expect(t.getByRole("columnheader")).toHaveCount(3);
  await expect(t.getByRole("rowheader")).toHaveCount(4);
});

test("실습 전 확인표", async ({ page }) => {
  await page.goto("/basics/battery");
  await page.getByLabel("반지 · 목걸이 같은 금속을 뺐다").check();
  await expect(page.locator(".bs-chk .n b")).toHaveText("1");
  await wake(page);
  expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
});

test("내부 저항 · 온도 곡선 · 용량 지표 계산", () => {
  expect(OCV - drop(CD.load.i)).toBeCloseTo(CD.load.v1, 6);
  expect(R_IN).toBeCloseTo(0.104, 3);
  expect(heat(4) / heat(2)).toBeCloseTo(4, 9);
  // 추울수록 같은 양을 꺼냈을 때 전압이 낮고 먼저 끝난다
  const t = SETS.temp;
  for (let i = 1; i < t.length; i++) {
    expect(vAt(t[i].c, 1500)!).toBeLessThan(vAt(t[i - 1].c, 1500)!);
    expect(t[i].c.end).toBeLessThan(t[i - 1].c.end);
  }
  expect(vAt(t[3].c, 2500)).toBeNull();
  const g = gauges(3, 2.4, 0.5);
  expect([g.soc, g.dod, g.soh].map((v) => Math.round(v * 100))).toEqual([50, 50, 80]);
  expect(g.left + g.out + g.lost).toBeCloseTo(3, 9);
});

test("새 그림 조작: 전류 · 온도 · 지표", async ({ page }) => {
  await page.goto("/basics/battery");
  await page.getByRole("group", { name: "꺼내는 전류" }).getByRole("button", { name: "4 A" }).click();
  await expect(page.locator(".bs-load")).toContainText("1 A의 16배");
  await page.getByRole("slider", { name: "꺼낸 용량" }).fill("2600");
  await expect(page.locator(".bs-ct tbody tr").nth(3)).toContainText("이미 멈춤");
  await page.getByRole("button", { name: /^전류를 바꾸면/ }).click();
  await expect(page.locator(".bs-ct tbody th").nth(3)).toHaveText("30 A");
  await page.getByRole("slider", { name: /꺼내 쓴 양/ }).fill("0");
  await expect(page.locator(".bs-g3 dd").first()).toHaveText("100 %");
  await expect(page.locator(".bs-g3 .soh dd")).toHaveText("66 %");
});

for (const theme of ["light", "dark"])
  test(`질문을 펼치면 답이 보이고 대비를 지킨다 (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("rc-theme", t), theme);
    await page.goto("/basics/battery");
    const all = page.locator(".bs-qa details");
    await expect(all.first().locator(".a")).toBeHidden();
    await all.first().locator("summary").click();
    await expect(all.first().locator(".a")).toBeVisible();
    await all.evaluateAll((ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
    await wake(page);
    expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

test("전압 눈금 · 한 줄 정리 · 마지막 표", async ({ page }) => {
  await page.goto("/basics/battery");
  await expect(page.locator(".bs-ru li b")).toHaveText(["2.5 V", "2.7 V", "3.56 V", "3.6 V", "3.84 V", "4.2 V"]);
  await expect(page.locator(".bs-key")).toHaveCount(4);
  await expect(page.locator(".bs-tr ol li")).toHaveCount(4);
  await expect(page.locator(".bs-sum tbody tr")).toHaveCount(3);
  // 그림 번호가 빠지거나 겹치지 않는다
  const nums = await page.locator(".bs figcaption").evaluateAll((els) => els.map((e) => e.textContent!.match(/그림 (\d-\d)/)?.[1]).filter(Boolean));
  expect(nums).toEqual(["1-1", "1-2", "2-1", "2-2", "2-3", "2-4", "2-5", "2-6", "3-1", "3-2", "4-1"]);
});

test("그림의 도형에 스타일이 빠지지 않는다", async ({ page }) => {
  // 색을 받지 못한 도형은 기본값(검은 칠 · 선 없음)으로 남아, 다크 테마에서는 아예 보이지 않는다
  await page.goto("/basics/battery");
  const bare = await page.locator(".bs svg").evaluateAll((svgs) =>
    svgs.flatMap((svg) =>
      [...svg.querySelectorAll("path,line,rect,circle,ellipse,polygon,polyline")]
        .filter((e) => !e.closest("defs,clipPath,mask,symbol"))
        .filter((e) => {
          const c = getComputedStyle(e);
          return c.stroke === "none" && (c.fill === "rgb(0, 0, 0)" || e.tagName === "line");
        })
        .map((e) => `${e.closest("figure")?.querySelector("figcaption")?.textContent?.trim().slice(0, 7) ?? "그림 밖"} ${e.tagName}.${e.getAttribute("class") ?? ""}`),
    ),
  );
  expect(bare).toEqual([]);
});

test("멀티미터: 눈금과 버튼을 따라 숫자 · 상태 · 확대 그림이 바뀐다", async ({ page }) => {
  await page.goto("/basics/battery");
  const mt = page.locator(".bs-mt");
  await expect(mt.locator(".pic svg")).toHaveAttribute("data-v", "3.60");
  await mt.getByRole("button", { name: "과충전" }).click();
  await expect(mt).toHaveClass(/over/);
  await expect(mt.locator(".bs-zm")).toContainText("금속 리튬");
  await mt.getByRole("button", { name: "과방전" }).click();
  await expect(mt).toHaveClass(/under/);
  await expect(mt.locator(".bs-zm")).toContainText("녹은 구리");
  await page.locator(".bs-ru").getByRole("button", { name: /^3\.84 V/ }).click();
  await expect(mt.locator(".pic svg")).toHaveAttribute("data-v", "3.84");
  await expect(mt.locator(".say b")).toHaveText("재료로 계산한 평균");
  // 한계값 자체는 아직 범위 안, 한 칸만 넘어도 바뀐다
  const r = page.getByRole("slider", { name: "셀 전압" });
  await r.fill("4.2");
  await expect(mt).toHaveClass(/in/);
  await r.fill("4.21");
  await expect(mt).toHaveClass(/over/);
  await r.fill("2.49");
  await expect(mt).toHaveClass(/under/);
  expect(await mt.locator("img").evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
});

for (const theme of ["light", "dark"])
  test(`멀티미터의 위험 상태도 대비를 지킨다 (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("rc-theme", t), theme);
    await page.goto("/basics/battery");
    for (const name of ["과충전", "과방전"]) {
      await page.locator(".bs-mt").getByRole("button", { name }).click();
      await wake(page);
      expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
    }
  });

test("그림 1-1: 방전 중에만 전구가 켜지고, 충전이면 충전기로 바뀐다", async ({ page }) => {
  await page.goto("/basics/battery");
  const lat = page.locator(".bs-lat");
  const range = page.getByRole("slider").first();
  const lamp = lat.locator(".lamp");
  await range.fill("50");
  await expect(lamp).toHaveCSS("opacity", "1");
  await range.fill("0"); // 다 쓰면 꺼진다
  await expect(lamp).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "충전 전기를 넣는다" }).click();
  await expect(lat).toContainText("충전기");
  await expect(lamp).toHaveCount(0);
  // 바탕 그림이 뜨고, 이온은 모두 그림 안에 있다
  expect(await lat.locator("img").evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
  const box = (await lat.boundingBox())!;
  for (const v of ["0", "35", "70", "100"]) {
    await range.fill(v);
    for (const b of await lat.locator(".li, .el").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))) {
      expect(b.left).toBeGreaterThanOrEqual(box.x);
      expect(b.right).toBeLessThanOrEqual(box.x + box.width);
    }
  }
  // 글꼴에 없는 아래첨자 글자를 쓰지 않는다
  expect(await page.locator(".bs-eq").textContent()).not.toMatch(/[ₓ₆₁₋]/);
});
