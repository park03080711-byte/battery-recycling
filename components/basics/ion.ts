/* 작동원리 그림의 계산 — 충전 정도 p(0 = 방전 끝, 1 = 충전 끝) 하나로 이온 · 전자의 자리가 모두 정해진다.
   이온 하나가 분리막을 건너는 동안 전자 하나가 바깥 길을 간다(t를 함께 쓴다). 개념도이며 개수 · 속도는 실제 값이 아니다. */
export const N_ION = 8;
/** 한 번에 길 위에 있는 이온 수(가까운 값) */
const SPAN = 2.4;

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** i번째 이온이 양극(0) → 음극(1) 길에서 어디쯤인가 */
export function progress(i: number, p: number) {
  return clamp((clamp(p) * (N_ION - 1 + SPAN) - i) / SPAN);
}
/** 음극에 도착한 이온 수 */
export const arrived = (p: number) => Array.from({ length: N_ION }, (_, i) => progress(i, p)).filter((t) => t >= 1).length;

/* ── 전압 ── 문헌 108(Finkelstein 외 2024): 흑연에 리튬이 들어갈 때 −15 kJ/mol(식 2), LiCoO₂ 평균 4.0 V(식 8), 흑연 | LiFePO₄ 셀 3.28 V(식 37) */
const F_KC = 96.485; // 패러데이 상수, kC/mol
/** 흑연의 전위(리튬 금속 기준, V) — 15 kJ/mol ÷ F */
export const V_GRAPHITE = 15 / F_KC;
export const CATHODES = {
  lco: { name: "LiCoO₂", ko: "코발트산리튬", v: 4.0, cell: 4.0 - V_GRAPHITE, cellFrom: "recalc" },
  lfp: { name: "LiFePO₄", ko: "인산철리튬", v: 3.28 + V_GRAPHITE, cell: 3.28, cellFrom: "paper" },
} as const;
export type CathodeId = keyof typeof CATHODES;
