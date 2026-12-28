/* 직렬 · 병렬 — 2절에서 기록한 셀(NASA B0005)을 이어 붙였다고 본 계산. 셀이 모두 똑같고 저항은 없다고 둔다. */
import { CD } from "./charge";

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
