"use client";

/* 전압은 왜 생기나 — 두 전극의 전위(리튬 금속 기준) 차이. 양극을 바꾸면 틈이 달라진다. 값의 출처는 ion.ts */
import { useState } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "@/components/lab/useWidth";
import { CATHODES, V_GRAPHITE, type CathodeId } from "./ion";

export function VoltageGap() {
  const [id, setId] = useState<CathodeId>("lco");
  const [ref, W] = useWidth<HTMLDivElement>(560);
  const c = CATHODES[id];
  const H = 300,
    x0 = 44,
    x1 = W - 6;
  const y = (v: number) => H - 28 - (v / 4.4) * (H - 48);
  const bw = Math.min(150, (x1 - x0) * 0.32);
  const xa = x0 + 14,
    xc = x1 - bw - 4,
    xm = (xa + bw + xc) / 2;
  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-seg" role="group" aria-label="양극 재료 고르기">
          {(Object.keys(CATHODES) as CathodeId[]).map((k) => (
            <button key={k} type="button" aria-pressed={k === id} onClick={() => setId(k)}>
              {CATHODES[k].name} <small>{CATHODES[k].ko}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="bs-volt">
        <div ref={ref} className="bs-stage">
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="bs-v-t">
            <title id="bs-v-t">{`리튬 금속 기준 전위. 흑연 음극 ${V_GRAPHITE.toFixed(2)} V, ${c.name} 양극 ${c.v.toFixed(2)} V, 차이 ${c.cell.toFixed(2)} V`}</title>
            {[0, 1, 2, 3, 4].map((v) => (
              <g key={v} className="grid">
                <line x1={x0} x2={x1} y1={y(v)} y2={y(v)} />
                <text x={x0 - 8} y={y(v) + 4} textAnchor="end" fontSize="12">
                  {v} V
                </text>
              </g>
            ))}
            <rect className="v-neg" x={xa} width={bw} y={y(V_GRAPHITE) - 3} height="6" rx="2" />
            <text className="v-t" x={xa} y={y(V_GRAPHITE) - 12} fontSize="13.5">
              흑연 {V_GRAPHITE.toFixed(2)} V
            </text>
            <g className="v-move" style={{ transform: `translateY(${y(c.v)}px)` }}>
              <rect className="v-pos" x={xc} width={bw} y="-3" height="6" rx="2" />
              <text className="v-t" x={xc + bw} y="22" fontSize="13.5" textAnchor="end">
                {c.name} {c.v.toFixed(1)} V
              </text>
            </g>
            <path className="v-gap" d={`M${xa + bw + 6} ${y(V_GRAPHITE)} H${xm + 10} M${xm - 10} ${y(c.v)} H${xc - 6} M${xm} ${y(V_GRAPHITE) - 2} V${y(c.v) + 2} M${xm - 5} ${y(c.v) + 10} L${xm} ${y(c.v) + 2} L${xm + 5} ${y(c.v) + 10} M${xm - 5} ${y(V_GRAPHITE) - 10} L${xm} ${y(V_GRAPHITE) - 2} L${xm + 5} ${y(V_GRAPHITE) - 10}`} />
          </svg>
        </div>
        <div className="bs-volt-r" aria-live="polite">
          <p className="big">
            <b>{c.cell.toFixed(1)}</b> V
          </p>
          <p>
            {c.v.toFixed(2)} − {V_GRAPHITE.toFixed(2)} = <b>{c.cell.toFixed(2)} V</b>
          </p>
          <Mark kind={c.cellFrom}>{c.cellFrom === "paper" ? "셀 전압: 학술 문헌" : "셀 전압: 문헌 값으로 재계산"}</Mark>
          <p className="d">{id === "lco" ? "휴대폰 · 노트북 배터리에 쓰여 온 조합이에요. 리튬이 양극에 더 단단히 붙어 전압이 높아요." : "ESS에 많이 쓰는 조합이에요. 전압은 낮지만 니켈 · 코발트가 들어가지 않아요."}</p>
        </div>
      </div>
      <figcaption>그림 1-2. 두 전극의 전위 차이가 셀 전압이에요. 세로축은 리튬 금속을 0 V로 둔 값이고, 재료의 열역학 값에서 구한 평균이라 실제 셀은 충전 정도와 전류에 따라 오르내려요.</figcaption>
    </figure>
  );
}
