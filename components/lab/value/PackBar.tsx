"use client";
/* 2. 팩 1 kg의 성분 — 아르곤 표 12를 묶음 여덟으로. 큰 막대 = 고른 종류, 아래 가는 막대 = 다섯 종류 비교 */
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import { CHEMS, GROUPS, groupPct } from "./data";
import { useValue } from "./state";

export function PackBar() {
  const { chem, setChem } = useValue();
  const cam = groupPct(chem, GROUPS[0]);
  return (
    <div className="rv-pack">
      <div className="rv-fig-bar">
        <p className="rv-fig-t">
          <b>{chem}</b> 팩 1 kg = 1,000 g
        </p>
        <span className="rv-marks">
          <Mark kind="public">공개 데이터 · 아르곤 모델값</Mark>
          <Cite src={["D2"]} />
        </span>
      </div>

      <div className="rv-bar big" role="img" aria-label={`${chem} 팩 1 kg의 재료: ${GROUPS.map((g) => `${g.ko} ${groupPct(chem, g).toFixed(1)}%`).join(", ")}`}>
        {GROUPS.map((g) => {
          const p = groupPct(chem, g);
          return (
            <span key={g.id} className={`seg${g.id === "cam" ? " is-cam" : ""}`} style={{ flexGrow: p, ["--c" as string]: g.c }}>
              {p >= 7 && (
                <em className={p >= 15 ? "w" : undefined}>
                  {g.ko}
                  <b>{p.toFixed(1)} %</b>
                </em>
              )}
            </span>
          );
        })}
      </div>
      <p className="rv-callout">
        <span className="rv-callout-line" style={{ width: `${cam}%` }} />
        <span>
          값나가는 니켈 · 코발트 · 리튬은 거의 다 <b>양극 활물질 {Math.round(cam * 10)} g</b> 안에 있어요 — 팩 무게의 {cam.toFixed(1)} %
        </span>
      </p>

      <ul className="rv-legend">
        {GROUPS.map((g) => (
          <li key={g.id} style={{ ["--c" as string]: g.c }}>
            <i />
            <b>{g.ko}</b>
            <span>{g.note}</span>
            <em>{Math.round(groupPct(chem, g) * 10)} g</em>
          </li>
        ))}
      </ul>

      <div className="rv-compare" aria-label="다섯 종류 비교">
        {CHEMS.map((c) => (
          <button key={c.id} type="button" className={c.id === chem ? "on" : undefined} onClick={() => setChem(c.id)} aria-pressed={c.id === chem}>
            <span className="rv-compare-name">{c.name}</span>
            <span className="rv-bar thin" aria-hidden="true">
              {GROUPS.map((g) => (
                <span key={g.id} className="seg" style={{ flexGrow: groupPct(c.id, g), ["--c" as string]: g.c }} />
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
