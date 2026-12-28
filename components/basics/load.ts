/* 내부 저항 · 용량 지표 계산 */
import { CD } from "./charge";
import raw from "@/data/basics/p28a.json";

/** NASA B0005 2번째 방전: 2 A를 걸기 직전 4.189 V → 걸고 난 첫 기록 3.979 V */
export const OCV = CD.load.v0;
/** 겉보기 내부 저항(Ω) — 기록 간격 19초 사이에 떨어진 전압 전체 ÷ 전류 */
export const R_IN = (CD.load.v0 - CD.load.v1) / CD.load.i;
export const drop = (i: number) => i * R_IN;
export const heat = (i: number) => i * i * R_IN;

/** full = 새것 기준 용량, now = 지금 완충 용량, used = 완충 뒤 꺼낸 비율(0~1) */
export const gauges = (full: number, now: number, used: number) => ({ soc: 1 - used, dod: used, soh: now / full, left: now * (1 - used), out: now * used, lost: Math.max(0, full - now) });

/* Molicel P28A 사양서 곡선(tools/molicel/curves.py) — 점 = [꺼낸 용량 mAh, 전압 V] */
export type Curve = { end: number; pts: [number, number][] };
const P = raw as unknown as Record<"amp" | "temp", Record<string, Curve>>;
export type CurveSet = "temp" | "amp";
export const SETS: Record<CurveSet, { id: string; t: string; c: Curve }[]> = {
  temp: [
    { id: "23", t: "23 °C", c: P.temp["23"] },
    { id: "0", t: "0 °C", c: P.temp["0"] },
    { id: "-20", t: "−20 °C", c: P.temp["-20"] },
    { id: "-40", t: "−40 °C", c: P.temp["-40"] },
  ],
  amp: [
    { id: "2.8", t: "2.8 A", c: P.amp["2.8"] },
    { id: "10", t: "10 A", c: P.amp["10"] },
    { id: "20", t: "20 A", c: P.amp["20"] },
    { id: "30", t: "30 A", c: P.amp["30"] },
  ],
};
/** 꺼낸 용량 q(mAh)일 때 전압. 이미 2.5 V에 닿아 끝났으면 null */
export function vAt(c: Curve, q: number): number | null {
  if (q > c.end) return null;
  const k = c.pts.findIndex((p) => p[0] >= q);
  if (k <= 0) return c.pts[0][1];
  const [a, b] = [c.pts[k - 1], c.pts[k]];
  return a[1] + ((b[1] - a[1]) * (q - a[0])) / (b[0] - a[0]);
}
