/* LAB 04 잔존수명 진단실 — NASA 공개 데이터(B0005 · B0006 · B0007 · B0018)와 그 위에서 다시 계산하는 값들.
   원자료 처리는 tools/nasa/build.py. 여기서는 브라우저에서 바로 계산할 수 있는 가벼운 것만:
   SOH = 용량 / 정격 2 Ah, 등급 = 05 잔존수명 진단 기준(80 · 60 %), 수명 끝 = NASA 기준 70 %. */
import raw from "@/data/lab/nasa-soh.json";

export type CellId = "B0005" | "B0006" | "B0007" | "B0018";
export type Cell = {
  id: CellId;
  cutoffV: number;
  ambientC: number[];
  start: string;
  end: string;
  cap: number[];
  restH: number[];
  eol: number | null;
  /** [방전 회차, Re mΩ, Rct mΩ] */
  imp: [number, number, number][];
  curves: { cycle: number; pts: [number, number][] }[];
};
export const NASA = raw as unknown as {
  source: string;
  mirror: string;
  ratedAh: number;
  eolFrac: number;
  chargeA: number;
  dischargeA: number;
  cells: Cell[];
};
export const CELLS = NASA.cells;
export const cellById = (id: CellId) => CELLS.find((c) => c.id === id)!;

/* 셀 색 — 등급 색(초록 · 회색)과 겹치지 않게, 색약 검사 통과(dataviz validate_palette)
   CSS 변수 + 밝은 기본값: 다크 모드는 app/dark.css가 변수만 바꾼다 */
export const CELL_COLOR: Record<CellId, string> = { B0005: "var(--cell-b0005, #2f5bd3)", B0006: "var(--cell-b0006, #c96a00)", B0007: "var(--cell-b0007, #7b4fc9)", B0018: "var(--cell-b0018, #c2357a)" };

export const EOL = NASA.eolFrac * 100;
export type GradeId = "reman" | "reuse" | "recycle";
export const GRADES: { id: GradeId; name: string; min: number; max: number; c: string; band: string }[] = [
  { id: "reman", name: "재제조", min: 80, max: 200, c: "var(--grade-reman, #0b4f40)", band: "80 % 이상" },
  { id: "reuse", name: "재사용", min: 60, max: 80, c: "var(--grade-reuse, #1a8a70)", band: "60~80 %" },
  { id: "recycle", name: "재활용", min: -1, max: 60, c: "#8a95a8", band: "60 % 미만" },
];
export const gradeOf = (soh: number): GradeId => (soh >= 80 ? "reman" : soh >= 60 ? "reuse" : "recycle");
export const gradeName = (g: GradeId) => GRADES.find((x) => x.id === g)!.name;

export const sohOf = (c: Cell) => c.cap.map((a) => (a / NASA.ratedAh) * 100);
const r1 = (v: number) => Math.round(v * 10) / 10;

/** 처음으로 기준 아래에 내려간 회차(1부터) — 다시 올라와도 처음 내려간 때 */
export const firstBelow = (s: number[], lim: number) => {
  const i = s.findIndex((v) => v < lim);
  return i < 0 ? null : i + 1;
};

/** 등급별로 머문 회차 수 (회복으로 오르내린 것도 그대로 셈) */
export function gradeShare(c: Cell) {
  const s = sohOf(c);
  const n: Record<GradeId, number> = { reman: 0, reuse: 0, recycle: 0 };
  for (const v of s) n[gradeOf(v)]++;
  return { n, total: s.length };
}

/** 쉬고 난 뒤 용량이 다시 오른 회차: 직전 회차보다 jumpAh 이상 */
export function regenEvents(c: Cell, jumpAh = 0.03) {
  const out: { cycle: number; dAh: number; dSoh: number; restH: number }[] = [];
  for (let i = 1; i < c.cap.length; i++) {
    const d = c.cap[i] - c.cap[i - 1];
    if (d >= jumpAh) out.push({ cycle: i + 1, dAh: Math.round(d * 1000) / 1000, dSoh: r1((d / NASA.ratedAh) * 100), restH: c.restH[i] });
  }
  return out;
}
export const medianRestH = (c: Cell) => {
  const r = c.restH.slice(1).sort((a, b) => a - b);
  return r[Math.floor(r.length / 2)];
};

/* ---------- 3. 임피던스로 SOH 추정 ---------- */
export type ImpPt = { id: CellId; k: number; soh: number; re: number; rct: number; r: number };
export function impPoints(c: Cell): ImpPt[] {
  const s = sohOf(c);
  return c.imp.filter(([k]) => k >= 1 && k <= s.length).map(([k, re, rct]) => ({ id: c.id, k, soh: s[k - 1], re, rct, r: re + rct }));
}
export const ALL_IMP = CELLS.flatMap(impPoints);

export function fitLine(xs: number[], ys: number[]) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0,
    sxx = 0,
    syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  const m = sxy / sxx;
  return { m, c: my - m * mx, r: sxy / Math.sqrt(sxx * syy) };
}

/** 한 셀을 빼고 나머지 셀로 맞춘 선을, 처음 보는 그 셀에 대어 본다 */
export function holdOut(held: CellId) {
  const train = ALL_IMP.filter((p) => p.id !== held);
  const test = ALL_IMP.filter((p) => p.id === held);
  const f = fitLine(
    train.map((p) => p.r),
    train.map((p) => p.soh),
  );
  const est = (r: number) => f.m * r + f.c;
  const err = test.map((p) => est(p.r) - p.soh);
  const abs = err.map(Math.abs).sort((a, b) => a - b);
  const rmse = Math.sqrt(err.reduce((a, b) => a + b * b, 0) / err.length);
  const p90 = abs[Math.min(abs.length - 1, Math.floor(abs.length * 0.9))];
  const flips = test.filter((p) => gradeOf(est(p.r)) !== gradeOf(p.soh)).length;
  const within = fitLine(
    test.map((p) => p.r),
    test.map((p) => p.soh),
  ).r;
  const bias = err.reduce((a, b) => a + b, 0) / err.length;
  return { fit: f, est, test, train, rmse: r1(rmse), p90: r1(p90), flips, n: test.length, within: Math.round(within * 100) / 100, bias: r1(bias) };
}

/* ---------- 4. 남은 수명 예측 ---------- */
/** 처음 n회만 보고 직선을 맞춰 70 %에 닿을 회차를 예측. 범위는 맞춤선 ± 잔차 2σ가 70 %에 닿는 회차(통계적 신뢰구간이 아님) */
export function forecast(c: Cell, n: number) {
  const s = sohOf(c).slice(0, n);
  const ks = s.map((_, i) => i + 1);
  const f = fitLine(ks, s);
  const res = s.map((v, i) => v - (f.m * ks[i] + f.c));
  const sd = Math.sqrt(res.reduce((a, b) => a + b * b, 0) / Math.max(1, res.length - 2));
  if (!(f.m < 0)) return { n, m: f.m, c: f.c, sd, pred: null, lo: null, hi: null };
  const at = (off: number) => (EOL - f.c - off) / f.m;
  const a = at(2 * sd),
    b = at(-2 * sd);
  return { n, m: f.m, c: f.c, sd, pred: Math.round(at(0)), lo: Math.round(Math.min(a, b)), hi: Math.round(Math.max(a, b)) };
}

/** 본 회차 수에 따라 예측이 어떻게 바뀌었나 */
export function forecastPath(c: Cell, from = 20, step = 2) {
  const out: { n: number; pred: number | null }[] = [];
  for (let n = from; n <= c.cap.length; n += step) out.push({ n, pred: forecast(c, n).pred });
  return out;
}

/* ---------- 1. 방전 곡선 ---------- */
export const curveSec = (c: Cell, i: number) => c.curves[i].pts[c.curves[i].pts.length - 1][0];

export const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}.${m}.${d}`;
};
