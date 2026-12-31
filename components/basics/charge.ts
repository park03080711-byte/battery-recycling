/* 충전 · 방전 한 바퀴 — NASA B0005의 2번째 충전과 이어진 방전(tools/nasa/charge.py). 점 = [초, 전압 V, 전류 A, 누적 Ah, 셀 온도 °C, 누적 Wh] */
import raw from "@/data/basics/charge.json";

type Pt = [number, number, number, number, number, number];
type Run = { pts: Pt[]; ah: number; wh: number };
export const CD = raw as unknown as { cell: string; ratedAh: number; test: { from: string; to: string; discharges: number; ambient: number }; cvAt: number; load: { v0: number; v1: number; i: number; s: number }; charge: Run; discharge: Run & { capacity: number } };

export const T_CHG = CD.charge.pts[CD.charge.pts.length - 1][0];
export const T_DIS = CD.discharge.pts[CD.discharge.pts.length - 1][0];
/** 그림에서 충전과 방전 사이에 두는 빈칸(초) — 실제 쉰 시간이 아니다 */
export const GAP = 600;
export const T_ALL = T_CHG + GAP + T_DIS;

export type Phase = "cc" | "cv" | "rest" | "dis";
/** c = 셀 온도(°C), wh = 이번에 넣은(꺼낸) 에너지 */
export type Now = { phase: Phase; v: number | null; i: number; fill: number; min: number; c: number | null; wh: number };

const lerp = (pts: Pt[], t: number): Pt => {
  const k = pts.findIndex((p) => p[0] >= t);
  if (k <= 0) return pts[k < 0 ? pts.length - 1 : 0];
  const a = pts[k - 1],
    b = pts[k],
    f = (t - a[0]) / (b[0] - a[0]);
  return a.map((x, j) => (j ? x + (b[j] - x) * f : t)) as Pt;
};

/** 그림의 시각(초) → 그때 값. 채운 정도 = 이번에 넣은(뺀) 전하량 기준 */
export function at(t: number): Now {
  if (t <= T_CHG) {
    const p = lerp(CD.charge.pts, Math.max(0, t));
    return { phase: t < CD.cvAt ? "cc" : "cv", v: p[1], i: p[2], fill: p[3] / CD.charge.ah, min: t / 60, c: p[4], wh: p[5] };
  }
  if (t < T_CHG + GAP) return { phase: "rest", v: null, i: 0, fill: 1, min: 0, c: null, wh: CD.charge.wh };
  const s = Math.min(T_DIS, t - T_CHG - GAP);
  const p = lerp(CD.discharge.pts, s);
  return { phase: "dis", v: p[1], i: p[2], fill: 1 - p[3] / CD.discharge.ah, min: s / 60, c: p[4], wh: p[5] };
}

/** 정전압으로 바뀔 때 채워진 비율 */
export const CV_FILL = at(CD.cvAt).fill;
/** 넣은 에너지 가운데 돌려받은 비율(이 한 번의 기록) */
export const EFF = CD.discharge.wh / CD.charge.wh;

/** 2 A로 쓰는 동안의 셀 온도: 처음과 가장 뜨거웠을 때 */
export const T_USE = [CD.discharge.pts[0][4], Math.max(...CD.discharge.pts.map((p) => p[4]))] as const;

/** 남은 비율 f일 때의 방전 전압 */
export const vAtFill = (f: number) => {
  const p = CD.discharge.pts.reduce((a, b) => (Math.abs(1 - b[3] / CD.discharge.ah - f) < Math.abs(1 - a[3] / CD.discharge.ah - f) ? b : a));
  return p[1];
};

/* ── C-rate ── */
export const RATES = [0.1, 0.2, 0.5, 0.75, 1, 2, 3] as const;
export const CAPS = [
  { ah: 2, t: "18650 셀", d: "위 실험의 셀" },
  { ah: 5, t: "휴대폰", d: "예시" },
  { ah: 100, t: "큰 셀", d: "예시" },
] as const;
export const hms = (h: number) => {
  const m = Math.round(h * 60);
  return m < 60 ? `${m}분` : m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m / 60}시간`;
};
