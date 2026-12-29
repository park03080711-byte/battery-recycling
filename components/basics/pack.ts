/* 직렬 · 병렬 — 2절에서 기록한 셀(NASA B0005)을 이어 붙였다고 본 계산. 셀이 모두 똑같고 저항은 없다고 둔다. */
import { CD } from "./charge";
import SIZE from "@/data/basics/cells.json";

/** 방전 평균 전압(V) = 꺼낸 에너지 ÷ 꺼낸 전하량 */
export const CELL_V = CD.discharge.wh / CD.discharge.ah;
export const CELL_AH = CD.discharge.capacity;

export type Pack = { cells: number; v: number; ah: number; wh: number; dead: boolean };

/** cut = 끊어진 셀의 번호(직렬 자리 × p + 병렬 자리). 가장 약한 묶음이 전체 용량을 정하고, 한 묶음이 통째로 끊기면 전기가 흐르지 않는다 */
export function pack(s: number, p: number, cut: ReadonlySet<number> = new Set()): Pack {
  let weakest = p;
  for (let g = 0; g < s; g++) {
    let ok = p;
    for (let k = 0; k < p; k++) if (cut.has(g * p + k)) ok--;
    weakest = Math.min(weakest, ok);
  }
  const dead = weakest === 0;
  const v = dead ? 0 : s * CELL_V;
  const ah = weakest * CELL_AH;
  return { cells: s * p, v, ah, wh: v * ah, dead };
}

export const PRESETS = [
  { t: "셀 하나", s: 1, p: 1 },
  { t: "직렬 4", s: 4, p: 1 },
  { t: "병렬 4", s: 1, p: 4 },
  { t: "해부도 모듈", s: 12, p: 2 },
  { t: "해부도 팩", s: 96, p: 2 },
] as const;

/* ── 그림 3-2의 자리 ── 직렬은 가로, 병렬은 세로. 한 줄을 넘으면 줄 끝에서 꺾어 거꾸로 돌아온다(팩 안의 모듈처럼) */
const ASPECT = SIZE.side[0] / SIZE.side[1];
/** 셀 크기에 대한 비 — 묶음 사이, 셀 줄 간격, 꺾인 줄 사이 */
const GAP = 0.173,
  ROW = 1.36,
  FOLD = 0.8;

export type Bar = { x: number; y: number; w: number; h: number; end: boolean };
export type Layout = {
  H: number;
  w: number;
  h: number;
  per: number;
  lines: number;
  cells: { x: number; y: number; flip: boolean }[];
  bars: Bar[];
  /** 두 단자: 팩에 닿는 점과 뻗어 나가는 쪽(−1 왼쪽, 1 오른쪽) */
  ends: { x: number; y: number; to: -1 | 1 }[];
};

/** s직렬 p병렬을 너비 W 안에 놓는다. 셀 번호는 pack()과 같다(직렬 자리 × p + 병렬 자리) */
export function place(s: number, p: number, W: number): Layout {
  const nar = W < 620;
  const per = nar ? (s > 12 ? 8 : Math.min(s, 4)) : Math.min(s, 12);
  const lines = Math.ceil(s / per);
  const lead = nar ? 46 : 132; // 전선과 단자 자리
  const right = lines % 2 ? lead : nar ? 8 : 96; // 짝수 줄이면 두 단자가 모두 왼쪽
  const rows = lines * p * ROW + (lines - 1) * FOLD; // 전체 높이 ÷ 셀 높이
  const Hmax = lines > 1 ? (nar ? 330 : 420) : nar ? 230 : 300;
  const w = Math.min(nar ? 140 : 196, (W - lead - right) / (per * (1 + GAP) + GAP), ((Hmax - 36) / rows) * ASPECT);
  const h = w / ASPECT,
    g = w * GAP,
    pitch = w + g;
  const H = Math.round(Math.max(nar ? 112 : 200, rows * h + 36));
  const Bw = per * pitch + g;
  const x0 = Math.max(lines % 2 ? 0 : lead, (W - Bw) / 2);
  const y0 = (H - rows * h) / 2;
  const top = (l: number) => y0 + l * (p * ROW + FOLD) * h;
  /** l번째 줄의 c번째 묶음 앞쪽 막대의 가운데 */
  const barX = (l: number, c: number) => (l % 2 ? x0 + Bw - g / 2 - c * pitch : x0 + g / 2 + c * pitch);

  const cells: Layout["cells"] = [];
  const bars: Bar[] = [];
  const over = 0.14 * h; // 막대가 셀 밖으로 나오는 길이
  const span = (l0: number, l1: number) => {
    const y = top(l0) + ((ROW - 1) / 2) * h - over;
    return { y, h: top(l1) + (p * ROW - (ROW - 1) / 2) * h + over - y };
  };
  const thin = Math.max(1.6, w * 0.1),
    wide = g + Math.min(4, w * 0.03);
  const bar = (x: number, l0: number, l1: number, end: boolean) => {
    const bw = end ? thin : wide;
    bars.push({ x: x - bw / 2, w: bw, end, ...span(l0, l1) });
  };
  for (let k = 0; k < s; k++) {
    const l = Math.floor(k / per),
      c = k % per,
      flip = l % 2 === 1;
    if (c > 0) bar(barX(l, c), l, l, false);
    else if (l === 0) bar(barX(0, 0), 0, 0, true);
    // 꺾이는 자리: 앞줄 끝의 + 와 다음 줄 처음의 − 를 막대 하나가 잇는다
    else bar(barX(l, 0), l - 1, l, true);
    const x = flip ? barX(l, c) - g / 2 - w : barX(l, c) + g / 2;
    for (let j = 0; j < p; j++) cells.push({ x, y: top(l) + (j * ROW + (ROW - 1) / 2) * h, flip });
  }
  const last = lines - 1,
    n = s - last * per;
  bar(barX(last, n), last, last, true);
  const mid = (l: number) => top(l) + (p * ROW * h) / 2;
  return {
    H,
    w,
    h,
    per,
    lines,
    cells,
    bars,
    ends: [
      { x: barX(0, 0) - thin / 2, y: mid(0), to: -1 },
      last % 2 ? { x: barX(last, n) - thin / 2, y: mid(last), to: -1 } : { x: barX(last, n) + thin / 2, y: mid(last), to: 1 },
    ],
  };
}
