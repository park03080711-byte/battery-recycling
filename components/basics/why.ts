/* 그림 3-2의 숫자 — 모두 논문의 값이고, 화면에는 반올림해 적는다 */

/** 전기차 모듈의 부피에서 셀이 차지한 몫의 평균(109, 표 2). flat = 각형 · 파우치형, cyl = 원통형 */
export const PACK = { cyl: 0.362, flat: 0.732 };

/** 70 Ah 각형 셀의 가운데 두께 mm(113, 표 5). 새 셀과 1,900번 충전 · 방전한 셀 */
export const SWELL = { fresh: 21.37, used: 28.69, cycles: 1900 };

/** 95 Ah 각형 셀(114): 천천히 충전 · 방전할 때 속과 겉의 최대 온도 차 °C, 과충전 실험에서 속의 센서가 먼저 알아챈 시간 초 */
export const CORE = { diff: 1.8, lead: 21 };

export const pct = (x: number) => `${Math.round(x * 100)}\u00a0%`;
export const mm = (x: number) => `${x.toFixed(1)}\u00a0mm`;
