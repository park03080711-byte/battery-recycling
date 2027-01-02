import { expect, test } from "@playwright/test";
import { CATHODES, N_ION, arrived, progress } from "../components/basics/ion";
import { CD, CV_FILL, EFF, T_ALL, T_CHG, T_USE, at, hms } from "../components/basics/charge";
import { STEPS, TESTS, T_AXIS, pace } from "../components/basics/heat";
import { CORE, PACK, SWELL, mm, pct } from "../components/basics/why";
import { HEAVIER, LFP_METAL, NMC_METAL, NMC_METAL_USD, NMC_RANGE, PACK_USD, SAVE, SAVE_PCT } from "../components/basics/cost";
import CELLS from "../data/basics/cells.json";
import { CELL_AH, CELL_V, pack, place } from "../components/basics/pack";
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
  // 에너지 = 전압 × 전류를 시간으로 더한 값. 60초로 줄인 점으로 다시 더해도 원본 적분과 1 % 안
  for (const run of [CD.charge, CD.discharge]) {
    const sum = run.pts.slice(1).reduce((a, p, k) => a + (((p[1] * p[2] + run.pts[k][1] * run.pts[k][2]) / 2) * (p[0] - run.pts[k][0])) / 3600, 0);
    expect(Math.abs(sum / run.wh - 1)).toBeLessThan(0.01);
    expect(run.pts.at(-1)![5]).toBeCloseTo(run.wh, 2);
  }
  expect(at(T_CHG).wh).toBeCloseTo(7.63, 2);
  // 셀 온도: 쓰는 동안 24.7 → 38.9 °C
  expect(T_USE[0]).toBeCloseTo(24.7, 1);
  expect(T_USE[1]).toBeCloseTo(38.9, 1);
});

test("충전 곡선 조작", async ({ page }) => {
  await page.goto("/basics/battery");
  const read = page.locator(".bs-read");
  await page.getByRole("button", { name: "방전", exact: true }).click();
  await expect(read.locator("h4")).toContainText("방전");
  await expect(read.locator(".k-i dd")).toHaveText("2.01 A");
  await expect(read.locator(".k-e dt")).toHaveText("꺼낸 에너지");
  await page.getByRole("button", { name: "거의 빔" }).click();
  await expect(read.locator(".k-c dd")).toHaveText(/3\d\.\d\s°C/);
  await page.getByRole("button", { name: "정전압", exact: true }).click();
  await expect(read.locator(".k-e dt")).toHaveText("넣은 에너지");
  // 무엇을 어디서 잰 기록인지
  await expect(page.locator(".bs-test dt")).toHaveText(["충전한 것", "실험한 곳", "한 번의 순서", "되풀이"]);
  await expect(page.locator(".bs-test")).toContainText("NASA 에임스 연구센터");
  await expect(page.locator(".bs-find > li")).toHaveCount(4);
});

test("열폭주: 온도를 고르면 셀 속 그림 · 이름표 · 설명이 함께 바뀐다", async ({ page }) => {
  await page.goto("/basics/battery");
  const fig = page.locator(".bs-tr");
  await fig.scrollIntoViewIfNeeded();
  await expect(fig.locator(".bs-seg button")).toHaveText(STEPS.map((x) => `${x.b} ${x.s}`));
  for (const [k, x] of STEPS.entries()) {
    await fig.getByRole("button", { name: x.s }).click();
    await expect(fig.locator('.bs-seg [aria-pressed="true"]')).toContainText(x.s);
    await expect(fig.locator(".say")).toContainText(x.h);
    await expect(fig.locator(".tag")).toHaveText(x.tag);
    // 보이는 그림은 하나이고, 그 단계의 것이며, 실제로 받아졌다
    await expect(fig.locator("picture.on")).toHaveCount(1);
    await expect(fig.locator("picture").nth(k)).toHaveCSS("opacity", "1");
    await expect.poll(() => fig.locator("picture.on img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth && i.currentSrc.match(/heat-(\d)/)?.[1])).toBe(String(k));
    // 이름표와 가리키는 선이 그림 밖으로 나가지 않는다
    const [pic, tag, tip] = await fig.locator(".pic").evaluate((el) => {
      const t = el.querySelector(".tag")!;
      const r = (e: Element) => (({ left, right, top, bottom }) => ({ left, right, top, bottom }))(e.getBoundingClientRect());
      return [r(el), r(t), r(t).bottom + parseFloat(getComputedStyle(t, "::after").height)] as const;
    });
    expect(tag.left).toBeGreaterThan(pic.left);
    expect(tag.right).toBeLessThan(pic.right);
    expect(tip).toBeLessThan(pic.bottom);
  }
});

test("가열 실험: 막대가 눈금의 온도와 맞고, 값이 막대 옆에 있다", async ({ page }) => {
  expect(TESTS.map((x) => [x.id, x.on, x.max, pace(x.rate)])).toEqual([
    ["NMC", 91, 731, "1초에 126\u00a0°C"],
    ["LMO", 91, 581, "1초에 21\u00a0°C"],
    ["LFP", 90, 259, "1분에 3\u00a0°C"],
  ]);
  await page.goto("/basics/battery");
  const rows = page.locator(".bs-arc .r");
  await expect(rows).toHaveCount(TESTS.length);
  const got = await rows.evaluateAll((rs) =>
    rs.map((r) => {
      const t = r.querySelector(".trk")!,
        b = t.querySelector("i")!.getBoundingClientRect(),
        s = t.querySelector("strong")!.getBoundingClientRect(),
        a = t.getBoundingClientRect(),
        x0 = a.left + (t as HTMLElement).clientLeft,
        w = t.clientWidth;
      return { on: (b.left - x0) / w, max: (b.right - x0) / w, gap: s.left - b.right, over: s.right - a.right };
    }),
  );
  got.forEach((g, i) => {
    expect(Math.abs(g.on * T_AXIS - TESTS[i].on)).toBeLessThan(3);
    expect(Math.abs(g.max * T_AXIS - TESTS[i].max)).toBeLessThan(3);
    expect(g.gap).toBeGreaterThan(0);
    expect(g.over).toBeLessThanOrEqual(0);
  });
});

test("각형은 왜 그럴까: 원통형과 나란히 놓은 그림 셋과 논문의 값", async ({ page }) => {
  // 표시하는 값: 반올림은 화면에서만
  expect([pct(PACK.flat), pct(PACK.cyl), mm(SWELL.fresh), mm(SWELL.used)]).toEqual(["73\u00a0%", "36\u00a0%", "21.4\u00a0mm", "28.7\u00a0mm"]);
  await page.goto("/basics/battery");
  const items = page.locator(".bs-why > ul > li");
  await expect(items.locator("h4")).toHaveText(["좋은 점 꽉 들어차요", "약한 점 옆면이 부풀어요", "약한 점 가운데가 늦게 식어요"]);
  for (let k = 0; k < 3; k++) {
    const x = items.nth(k);
    await x.scrollIntoViewIfNeeded();
    await expect(x.locator(".two b")).toHaveText(["원통형", "각형"]);
    await expect(x.locator("dt")).toHaveText(["그래서", "실제로"]);
    await expect.poll(() => x.locator("img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBe(1000);
  }
  await expect(items.nth(0)).toContainText(`평균 ${pct(PACK.flat)}, 원통형이 ${pct(PACK.cyl)}`);
  await expect(items.nth(1)).toContainText(`새 셀은 ${mm(SWELL.fresh)}, 1,900번 쓴 셀은 ${mm(SWELL.used)}`);
  await expect(items.nth(2)).toContainText(`${CORE.diff}\u00a0°C까지 높았고, 과충전 실험에서는 속에 넣은 센서가 겉보다 ${CORE.lead}초 먼저`);
  // 넓은 화면에서는 세 칸의 제목 · 이유 · 그래서가 같은 높이에서 시작한다
  if (page.viewportSize()!.width > 1000)
    for (const q of ["h4", ".why", "dl"]) {
      const tops = await items.locator(q).evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
      expect(new Set(tops).size, q).toBe(1);
    }
});

test("좁은 폭에서도 팩 가격 · 시험 카드 · 열폭주 그림의 글자가 넘치지 않는다", async ({ page }) => {
  await page.goto("/basics/battery");
  for (const width of [320, 360, 760, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const bad = await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect();
      const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
      const out: string[] = [];
      if (document.documentElement.scrollWidth > innerWidth) out.push("가로 넘침");
      for (const b of all(".bs-tr .bs-seg button")) if (b.scrollWidth > b.clientWidth + 1 || box(b).height > 60) out.push(`버튼 ${b.textContent}`);
      for (const r of all(".bs-arc .r")) if (box(r.querySelector("strong")!).right > box(r.querySelector(".trk")!).right) out.push(`값 ${r.textContent}`);
      // 그림 1-3: 금속 이름끼리 겹치지 않고, 막대 속 글자가 막대 안에 든다
      const [ni, co] = all("#g-lfp .nmc .pic li").map(box);
      if (ni.right + 3 > co.left) out.push("니켈 · 코발트 이름이 겹침");
      for (const t of all("#g-lfp .bar, #g-lfp .gap")) if (t.scrollWidth > t.clientWidth + 1) out.push(`막대 ${t.textContent}`);
      const card = box(document.querySelector(".bs-test svg")!);
      for (const t of document.querySelectorAll(".bs-test svg text")) if (box(t).right > card.right + 0.5 || box(t).top < card.top - 0.5 || box(t).bottom > card.bottom + 0.5) out.push(`치수 ${t.textContent}`);
      return out;
    });
    expect(bad, `${width}px`).toEqual([]);
  }
});

for (const theme of ["light", "dark"])
  test(`열폭주 다섯 단계 모두 대비를 지킨다 (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("rc-theme", t), theme);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/basics/battery");
    await wake(page);
    for (const x of STEPS) {
      await page.locator(".bs-tr").getByRole("button", { name: x.s }).click();
      expect((await lowContrast(page)).map((l) => `${x.b}: ${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
    }
  });

test("직렬 · 병렬 계산: 약한 묶음이 용량을 정하고, 묶음이 통째로 끊기면 멈춘다", () => {
  expect(CELL_V).toBeCloseTo(3.56, 2);
  expect(pack(4, 1).wh).toBeCloseTo(pack(1, 4).wh, 9);
  expect(pack(96, 2).v).toBeCloseTo(96 * CELL_V, 9);
  expect(pack(4, 2, new Set([4])).ah).toBeCloseTo(CELL_AH, 9);
  expect(pack(4, 2, new Set([4])).v).toBeCloseTo(4 * CELL_V, 9);
  expect(pack(4, 1, new Set([2])).dead).toBe(true);
});

test("그림 3-2의 자리: 셀이 겹치거나 밖으로 나가지 않고, 막대가 앞 묶음의 +와 다음 묶음의 −를 잇는다", () => {
  const wrong: string[] = [];
  for (const W of [330, 700, 1236])
    for (const s of [1, 2, 4, 5, 12, 13, 24, 30, 96])
      for (const p of [1, 2, 6]) {
        const bad = (what: string) => wrong.push(`W=${W} ${s}S${p}P: ${what}`);
        const { cells, bars, ends, H, w, h, per, lines } = place(s, p, W);
        if (cells.length !== s * p || bars.length !== s + 1 || lines !== Math.ceil(s / per)) bad("개수");
        if (cells.some((c) => c.x < 0 || c.x + w > W || c.y < 0 || c.y + h > H)) bad("셀이 밖으로");
        if (cells.some((a, i) => cells.some((b, j) => j > i && Math.abs(a.x - b.x) < w && Math.abs(a.y - b.y) < h))) bad("셀이 겹침");
        // k번째 막대는 k−1번째 묶음의 + 쪽 끝과 k번째 묶음의 − 쪽 끝에 닿아 있다
        bars.forEach((b, k) => {
          const near = (x: number, y: number) => Math.abs(b.x + b.w / 2 - x) <= w * 0.18 + 1 && y > b.y && y < b.y + b.h;
          const prev = cells[(k - 1) * p],
            next = cells[k * p + p - 1];
          if (k > 0 && !near(prev.flip ? prev.x : prev.x + w, prev.y + h / 2)) bad(`막대 ${k}가 앞 묶음과 떨어짐`);
          if (k < s && !near(next.flip ? next.x + w : next.x, next.y + h / 2)) bad(`막대 ${k}가 다음 묶음과 떨어짐`);
        });
        // 두 단자(전선 + 원)도 그림 안에 들어온다
        const far = ends.map((e) => e.x + e.to * (W < 620 ? 18 + 22 : 84 + 36));
        if (far.some((x) => x < 0 || x > W)) bad("단자가 밖으로");
      }
  expect(wrong).toEqual([]);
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

test("충전 곡선은 지금 구간을 표시", async ({ page }) => {
  await page.goto("/basics/battery");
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
  await expect(t.getByRole("rowheader")).toHaveText(["속의 층", "좋은 점", "약한 점", "쓰이는 곳"]);
  await expect(t.locator(".lay li")).toHaveCount(5);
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

test("전류를 바꾸면 전압과 발열이 따라온다", async ({ page }) => {
  await page.goto("/basics/battery");
  await page.getByRole("group", { name: "꺼내는 전류" }).getByRole("button", { name: "4 A" }).click();
  await expect(page.locator(".bs-load")).toContainText("1 A의 16배");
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
  await expect(page.locator(".bs-sum tbody tr")).toHaveCount(3);
  // 그림 번호가 빠지거나 겹치지 않는다
  const nums = await page.locator(".bs figcaption").evaluateAll((els) => els.map((e) => e.textContent!.match(/그림 (\d-\d)/)?.[1]).filter(Boolean));
  expect(nums).toEqual(["1-1", "1-2", "1-3", "2-1", "2-2", "2-3", "3-1", "3-2", "4-1", "4-2"]);
});

test("그림 1-2: 수면이 전위 눈금과 맞고, 양극을 바꾸면 따라 움직인다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/basics/battery");
  const fig = page.locator(".bs-wt");
  // 눈금선(0~4 V)의 자리로 화면 높이를 전압으로 바꾼 뒤, 점선(높은 수면)의 자리를 읽는다
  const level = () =>
    fig.locator("svg").evaluate((svg) => {
      const g = [...svg.querySelectorAll(".grid line")].map((l) => +l.getAttribute("y1")!);
      const y = +svg.querySelector(".lvl")!.getAttribute("d")!.split(" ")[1];
      return ((g[0] - y) / (g[0] - g[4])) * 4;
    });
  await expect.poll(level).toBeCloseTo(CATHODES.lco.v, 2);
  await page.getByRole("button", { name: /LiFePO₄/ }).click();
  await expect.poll(level).toBeCloseTo(CATHODES.lfp.v, 2);
  await expect(fig).toContainText("3.4 V");
  // 물탱크 그림의 수면도 같은 자리에 있다
  const off = await fig.locator("svg").evaluate((svg) => {
    const im = svg.querySelectorAll("image")[1];
    return +im.getAttribute("y")! + +im.getAttribute("height")! * 0.3426 - +svg.querySelector(".lvl")!.getAttribute("d")!.split(" ")[1];
  });
  expect(Math.abs(off)).toBeLessThan(1);
});

test("그림 1-3의 계산: 절감액과 금속값이 출처에서 다시 나온다", () => {
  // BNEF 2025년 조사의 두 평균에서
  expect(SAVE).toBe(128 - 81);
  expect(SAVE_PCT).toBe(Math.round((47 / 128) * 100));
  // 니켈 15,000달러/t · 코발트 15달러/lb(USGS 2025) × NMC622 팩 1 kWh에 든 무게
  const [ni, co] = NMC_METAL,
    [fe] = LFP_METAL;
  expect(ni.usd).toBeCloseTo((ni.g / 1000) * 15, 6);
  expect(co.usd).toBeCloseTo((co.g / 453.59237) * 15, 6);
  expect(NMC_METAL_USD).toBeGreaterThan(NMC_RANGE[0]);
  expect(NMC_METAL_USD).toBeLessThan(NMC_RANGE[1]);
  expect(NMC_METAL_USD).toBeLessThan(SAVE); // 차이의 일부일 뿐이라는 설명과 맞는다
  expect(HEAVIER).toBeCloseTo(1.3, 1);
  // 금속 덩어리는 그 무게로 그렸다: 부피 = 무게 ÷ 밀도
  for (const [m, rho] of [[ni, 8.908], [co, 8.9], [fe, 7.874]] as const) {
    expect(CELLS.metal[m.id].g).toBeCloseTo(m.g, 0);
    expect(CELLS.metal[m.id].cm ** 3 * rho).toBeCloseTo(CELLS.metal[m.id].g, 0);
  }
});

test("그림 1-3: 막대의 길이가 값에 비례하고, [LiFePO₄] 설명에서 이어진다", async ({ page }) => {
  await page.goto("/basics/battery");
  const fig = page.locator("#g-lfp");
  const w = (s: string) => fig.locator(s).evaluate((e) => e.getBoundingClientRect().width);
  for (const [s, usd] of [[".nmc .bar", PACK_USD.nmc], [".nmc .mt", NMC_METAL_USD], [".lfp .bar", PACK_USD.lfp], [".lfp .gap", SAVE]] as const) expect((await w(s)) / (await w(".nmc .trk")), s).toBeCloseTo(usd / PACK_USD.nmc, 2);
  const say = page.locator(".bs-volt-r .d").first();
  await expect(say).not.toContainText("싸요");
  await page.getByRole("button", { name: /LiFePO₄/ }).click();
  await expect(say).toContainText(new RegExp(`약 ${SAVE_PCT}\\s% 싸요`));
  await say.getByRole("link", { name: "그림 1-3" }).click();
  await expect(fig.locator("h4").first()).toBeInViewport();
  await expect(fig).toContainText(new RegExp(`약 ${SAVE_PCT}\\s% 싸요`));
  // 4절의 실험 값과 같은 숫자를 쓴다
  const top = (id: string) => TESTS.find((t) => t.id === id)!.max;
  await expect(fig.locator(".pts")).toContainText(new RegExp(`${top("NMC")}\\s°C까지 치솟고 LFP는 ${top("LFP")}\\s°C`));
  await fig.getByRole("link", { name: "그림 4-2" }).click();
  await expect(page.locator("#g-heat h4").first()).toBeInViewport();
});

test("그림 파일이 모두 열린다", async ({ page }) => {
  await page.goto("/basics/battery");
  const bad = await page.evaluate(async () => {
    const src = [...document.querySelectorAll<HTMLImageElement>(".bs img")].map((i) => i.currentSrc || i.src).concat([...document.querySelectorAll(".bs svg image")].map((i) => i.getAttribute("href")!));
    const out: string[] = [];
    for (const s of new Set(src)) {
      const i = new Image();
      i.src = s;
      await i.decode().catch(() => out.push(s));
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test("숫자와 단위가 두 줄로 갈라지지 않는다", async ({ page }) => {
  await page.goto("/basics/battery");
  await page.locator(".bs-qa details").evaluateAll((ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
  for (const width of [1536, 1366, 1100, 820, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    const split = await page.evaluate(() => {
      const out: string[] = [];
      const w = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
        const re = /\d[ \u00a0](?:kWh|Wh|Ah|mΩ|Ω|mA|kJ|°C|V|A|W|%)(?![A-Za-z])/g;
        for (let m = re.exec(n.data); m; m = re.exec(n.data)) {
          const top = (i: number) => {
            const r = document.createRange();
            r.setStart(n!, i);
            r.setEnd(n!, i + 1);
            return r.getClientRects()[0]?.top;
          };
          const [a, b] = [top(m.index), top(m.index + 2)];
          if (a !== undefined && b !== undefined && Math.abs(a - b) > 6) out.push(n.data.slice(Math.max(0, m.index - 12), m.index + 5));
        }
      }
      return out;
    });
    expect(split, `폭 ${width}`).toEqual([]);
  }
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

test("근거는 접혀 있고, 인용을 누르면 펼쳐져 그 항목으로 간다", async ({ page }) => {
  await page.goto("/basics/battery");
  const fold = page.locator(".rc-refs-fold");
  const item = page.locator("#ref-111");
  await expect(fold).not.toHaveAttribute("open");
  await expect(item).toBeHidden();
  await page.locator('.bs-tr a[href="#ref-111"]').click();
  await expect(fold).toHaveAttribute("open");
  await expect(item).toBeInViewport();
  // 접은 뒤 같은 번호를 다시 눌러도 열린다
  await fold.locator("summary").click();
  await expect(item).toBeHidden();
  await page.locator('.bs-tr a[href="#ref-111"]').click();
  await expect(item).toBeInViewport();
  // 주소로 바로 들어와도 열린다
  await page.goto("/basics/battery#ref-S1");
  await expect(page.locator("#ref-S1")).toBeInViewport();
});

test("본문의 인용과 근거 목록이 서로 맞는다", async ({ page }) => {
  await page.goto("/basics/battery");
  const used = new Set<string>();
  const collect = async () => (await page.locator('main .rc-cite a[href^="#ref-"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")!.slice(1)))).forEach((x) => used.add(x));
  // 멀티미터의 설명은 한계 위 · 범위 안(눈금이 없는 값) · 한계 아래마다 인용이 다르다
  for (const v of ["4.35", "3.3", "2.2"]) {
    await page.getByRole("slider", { name: "셀 전압" }).fill(v);
    await collect();
  }
  const listed = await page.locator('.rc-reflist li[id^="ref-"]').evaluateAll((ls) => ls.map((l) => l.id));
  expect(listed.filter((x) => !used.has(x)), "목록에만 있는 근거").toEqual([]);
  expect([...used].filter((x) => !listed.includes(x)), "목록에 없는 인용").toEqual([]);
});

test("남은 전압 실험은 06 안전 관리에 있고, 기초 페이지에서 이어진다", async ({ page }) => {
  await page.goto("/basics/battery");
  await expect(page.locator("#h-safe").locator("xpath=..").getByRole("link", { name: "06 안전 관리" })).toHaveAttribute("href", "/topics/safety");
  await page.goto("/topics/safety");
  await expect(page.locator(".sf-cards")).toContainText("3.94 V 이상");
  await expect(page.locator("#ref-S6")).toContainText("국립소방연구원");
});

/* 2주차 페이지에 넣을 그림(CRate · ColdCurves · Gauges · PackBuilder)의 조작 검사. 그 페이지가 생기면 주소를 바꾸고 skip을 푼다 */
test.describe.skip("2주차에 쓸 그림", () => {
  test("C-rate 조작", async ({ page }) => {
    await page.goto("/basics/battery");
    await page.getByRole("button", { name: /^100 Ah/ }).click();
    await page.locator(".bs-rate .rows button", { hasText: "0.5C" }).click();
    await expect(page.locator(".bs-rate .out")).toContainText("2시간");
    await expect(page.locator(".bs-rate .out .big")).toHaveText("50 A");
  });

  test("온도 곡선 · 용량 지표 조작", async ({ page }) => {
    await page.goto("/basics/battery");
    await page.getByRole("slider", { name: "꺼낸 용량" }).fill("2600");
    await expect(page.locator(".bs-ct tbody tr").nth(3)).toContainText("이미 멈춤");
    await page.getByRole("button", { name: /^전류를 바꾸면/ }).click();
    await expect(page.locator(".bs-ct tbody th").nth(3)).toHaveText("30 A");
    await page.getByRole("slider", { name: /꺼내 쓴 양/ }).fill("0");
    await expect(page.locator(".bs-g3 dd").first()).toHaveText("100 %");
    await expect(page.locator(".bs-g3 .soh dd")).toHaveText("66 %");
  });

  test("직렬 · 병렬 단추로 하나씩", async ({ page }) => {
    await page.goto("/basics/battery");
    await page.getByRole("button", { name: "직렬 하나 줄이기" }).click();
    await expect(page.locator(".bs-pk .pc")).toHaveCount(6);
    await page.getByRole("button", { name: "병렬 하나 늘리기" }).click();
    await expect(page.locator(".bs-pk .pc")).toHaveCount(9);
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

  for (const theme of ["light", "dark"])
    test(`셀 묶음의 글자도 대비를 지킨다: 끊긴 셀, 모듈 이름 (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("rc-theme", t), theme);
      await page.goto("/basics/battery");
      for (const pick of [/^셀 하나 1S1P/, /^해부도 팩/]) {
        await page.getByRole("button", { name: pick }).click();
        await page.getByRole("button", { name: "셀 하나 끊어 보기" }).click();
        await expect(page.locator(".bs-pk .is-cut")).toHaveCount(1);
        await wake(page);
        expect((await lowContrast(page)).map((l) => `${l.sig} "${l.text}" ${l.ratio}`)).toEqual([]);
      }
    });
});
