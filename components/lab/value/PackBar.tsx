"use client";
/* 2. 팩 1 kg의 성분 — 1,000 g을 10 g짜리 100칸으로. 양극 활물질 칸만 금색으로 두드러지게.
   칸 수는 비율을 '큰 나머지' 순으로 나눠 합이 꼭 100칸. 아래 가는 막대 = 다섯 종류 비교 */
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import { CHEMS, CHEM_IDS, GROUPS, groupPct, type Chem } from "./data";
import { radioKeys, useTweenVec } from "./motion";
import { useValue } from "./state";

/** 비율(합 100) → 정수 칸 수(합 100) */
export function cells(chem: Chem): number[] {
  const p = GROUPS.map((g) => groupPct(chem, g));
  const base = p.map(Math.floor);
  let left = 100 - base.reduce((a, b) => a + b, 0);
  const order = p.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    base[i]++;
    left--;
  }
  return base;
}

export function PackBar() {
  const { chem, setChem, ver } = useValue();
  const n = cells(chem);
  const owner: number[] = n.flatMap((k, gi) => Array(k).fill(gi));
  const g = useTweenVec(GROUPS.map((x) => groupPct(chem, x) * 10));
  return (
    <div className="rv-pack">
      <div className="rv-fig-bar">
        <p className="rv-fig-t">
          <b>{chem}</b> 팩 1 kg = 1,000 g · 한 칸 10 g
        </p>
        <span className="rv-marks">
          <Mark kind="public">공개 데이터 · 아르곤 모델값</Mark>
          <Cite src={["D2"]} />
        </span>
      </div>

      <div className="rv-waffle-wrap">
        <div className="rv-waffle" role="img" aria-label={`${chem} 팩 1 kg을 100칸으로: ${GROUPS.map((x, i) => `${x.ko} ${n[i]}칸`).join(", ")}`}>
          {owner.map((gi, i) => (
            <i key={i} className={gi === 0 ? "is-cam" : undefined} style={{ background: GROUPS[gi].c, transitionDelay: `${(i % 10) * 12 + Math.floor(i / 10) * 18}ms` }} />
          ))}
        </div>
        <div className="rv-waffle-side">
          <p className={ver ? "rv-waffle-big is-flash" : "rv-waffle-big"} key={ver}>
            <b>{n[0]}</b>
            <span>
              칸 / 100칸
              <em>양극 활물질 {Math.round(g[0])} g</em>
            </span>
          </p>
          <p className="rv-waffle-say">값나가는 니켈 · 코발트 · 리튬은 거의 다 이 금색 칸 안에 있어요. 나머지는 강철 · 흑연 · 알루미늄 · 전해액처럼 무겁지만 값이 낮거나 되찾기 어려운 재료예요.</p>
          <ul className="rv-legend">
            {GROUPS.map((x, i) => (
              <li key={x.id} style={{ ["--c" as string]: x.c }}>
                <i />
                <b>{x.ko}</b>
                <span>{x.note}</span>
                <em>{Math.round(g[i])} g</em>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rv-compare" role="radiogroup" aria-label="다섯 종류 비교 — 눌러서 고르기" onKeyDown={(e) => radioKeys(e, CHEM_IDS, chem, setChem)}>
        {CHEMS.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={c.id === chem} tabIndex={c.id === chem ? 0 : -1} className={c.id === chem ? "on" : undefined} onClick={() => setChem(c.id)}>
            <span className="rv-compare-name">{c.name}</span>
            <span className="rv-bar thin" aria-hidden="true">
              {GROUPS.map((x) => (
                <span key={x.id} className="seg" style={{ flexGrow: groupPct(c.id, x), ["--c" as string]: x.c }} />
              ))}
            </span>
            <span className="rv-compare-v">{groupPct(c.id, GROUPS[0]).toFixed(1)} %</span>
          </button>
        ))}
        <p className="rv-compare-cap">오른쪽 숫자 = 양극 활물질 비율. LFP는 양극재가 가장 무겁지만(28.6 %) 그 안에 니켈 · 코발트가 없어요.</p>
      </div>
    </div>
  );
}
