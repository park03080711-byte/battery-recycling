/* 6. 분류소 — 이력을 모르는 셀을 빠른 진단(임피던스)으로 볼지, 완전 용량 시험까지 할지 정해 등급을 매긴다.
   - 빠른 진단 추정값: 그 셀을 빼고 나머지 세 셀로 맞춘 직선(4절과 같은 셀 하나씩 빼고 검증) → 처음 보는 셀과 같은 조건
   - 오차 폭: 474개 추정 전체의 제곱평균 오차
   - 측정 시간: 빠른 진단 약 5분, 완전 용량 시험 약 3시간 — 가정 */
import { ALL_IMP, gradeOf, holdOut, type CellId, type GradeId, type ImpPt } from "./data";

export const QUICK_MIN = 5;
export const FULL_H = 3;

const HOLD = Object.fromEntries((["B0005", "B0006", "B0007", "B0018"] as CellId[]).map((id) => [id, holdOut(id)])) as Record<CellId, ReturnType<typeof holdOut>>;

export type Item = ImpPt & { est: number };
export const ITEMS: Item[] = ALL_IMP.map((p) => ({ ...p, est: HOLD[p.id].est(p.r) }));

/** 처음 보는 셀에 대었을 때의 평균 오차(제곱평균, %p) */
export const EST_ERR = Math.round(Math.sqrt(ITEMS.reduce((a, p) => a + (p.est - p.soh) ** 2, 0) / ITEMS.length) * 10) / 10;

/** 추정 ± 오차 범위가 등급 경계(80 · 60 %)를 가로지르나 */
export const straddles = (est: number, band = EST_ERR) => Math.abs(est - 80) < band || Math.abs(est - 60) < band;

/** 두 단계 분류: 추정이 경계에서 band %p 안이면 용량 시험, 아니면 빠른 진단 등급 그대로 */
export function strategy(band: number) {
  let full = 0,
    wrong = 0;
  for (const p of ITEMS) {
    if (band > 0 && straddles(p.est, band)) full++;
    else if (gradeOf(p.est) !== gradeOf(p.soh)) wrong++;
  }
  const n = ITEMS.length;
  const hours = (n * QUICK_MIN) / 60 + full * FULL_H;
  return { band, n, full, wrong, hours, wrongPct: (wrong / n) * 100 };
}
export const ALL_FULL_H = ITEMS.length * FULL_H;
export const ALL_QUICK = strategy(0);

/** 같은 묶음이 다시 나오도록 고정 난수 */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 묶음 하나: 재제조 5 · 재사용 5 · 재활용 2 (재활용은 데이터에 드물어 실제 비율보다 많이 넣는다), 경계 근처 셀을 일부러 섞는다 */
export const BATCH_MIX: Record<GradeId, number> = { reman: 5, reuse: 5, recycle: 2 };
export function makeBatch(no: number): Item[] {
  const r = rng(no * 7919 + 13);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const out: Item[] = [];
  const used = new Set<string>();
  for (const g of ["reman", "reuse", "recycle"] as GradeId[]) {
    const pool = ITEMS.filter((p) => gradeOf(p.soh) === g);
    const hard = pool.filter((p) => straddles(p.est));
    for (let i = 0; i < BATCH_MIX[g]; i++) {
      // 절반쯤은 경계에 걸리는 셀
      let p = pick(i % 2 === 0 && hard.length ? hard : pool);
      for (let tries = 0; used.has(`${p.id}${p.k}`) && tries < 20; tries++) p = pick(pool);
      used.add(`${p.id}${p.k}`);
      out.push(p);
    }
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type Judged = { full: boolean; grade: GradeId };

/** 내 판정을 474개 규모로 환산: 같은 비율로 용량 시험을 했고 같은 비율로 틀렸다면 */
export function myPoint(items: Item[], judged: (Judged | undefined)[]) {
  const done = items.map((p, i) => ({ p, j: judged[i] })).filter((x) => x.j) as { p: Item; j: Judged }[];
  if (!done.length) return null;
  const full = done.filter((x) => x.j.full).length;
  const wrong = done.filter((x) => x.j.grade !== gradeOf(x.p.soh)).length;
  const n = ITEMS.length;
  const hours = (n * QUICK_MIN) / 60 + (full / done.length) * n * FULL_H;
  return { done: done.length, full, wrong, hours, wrongPct: (wrong / done.length) * 100 };
}

export const fmtDur = (min: number) => {
  const h = Math.floor(min / 60),
    m = Math.round(min % 60);
  return h ? (m ? `${h}시간 ${m}분` : `${h}시간`) : `${m}분`;
};
