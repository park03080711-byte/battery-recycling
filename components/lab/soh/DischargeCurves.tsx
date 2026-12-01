"use client";

/* 같은 2 A로 내렸을 때 — 첫 회 · 가운데 · 마지막 방전 곡선. 끝 전압까지 걸린 시간이 줄어든 만큼이 잃은 용량 */
import { useState } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "../useWidth";
import { CellPicker } from "./CellPicker";
import { CELL_COLOR, cellById, curveSec, type CellId } from "./data";

export function DischargeCurves() {
  const [id, setId] = useState<CellId>("B0005");
  const [ref, w] = useWidth<HTMLDivElement>();
  const c = cellById(id);
  const col = CELL_COLOR[id];
  const H = 260,
    L = 40,
    R = 74,
    T = 14,
    B = 52;
  const tMax = 60 * 60;
  const X = (s: number) => L + (s / tMax) * (w - L - R);
  const Y = (v: number) => T + ((4.3 - v) / (4.3 - 2.0)) * (H - T - B);
  const op = [0.38, 0.65, 1];
  const t0 = curveSec(c, 0),
    t2 = curveSec(c, 2);
  const yd = H - B + 24;
  return (
    <div className="soh-dis" ref={ref}>
      <div className="soh-fig-bar">
        <CellPicker value={id} onChange={setId} label="방전 곡선을 볼 셀" />
        <Mark kind="public" chip />
      </div>
      <svg width={w} height={H} role="img" aria-label={`${id} 첫 회 · 가운데 · 마지막 방전에서 전압이 끝 전압 ${c.cutoffV} V까지 내려가는 곡선. 걸린 시간 ${Math.round(t0 / 60)}분에서 ${Math.round(t2 / 60)}분으로 줄어듦`}>
        {[4.2, 3.6, 3.0, 2.4].map((v) => (
          <g key={v}>
            <line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#e6e9f0" />
            <text x={L - 6} y={Y(v) + 4} textAnchor="end" className="soh-ax">
              {v.toFixed(1)}
            </text>
          </g>
        ))}
        <text x={L} y={T - 3} className="soh-ax">
          전압 V
        </text>
        <line x1={L} x2={w - R} y1={Y(c.cutoffV)} y2={Y(c.cutoffV)} stroke="#172033" strokeDasharray="4 3" />
        <text x={L + 6} y={Y(c.cutoffV) + 14} className="soh-ax strong">
          끝 전압 {c.cutoffV} V
        </text>
        {c.curves.map((cv, i) => (
          <g key={cv.cycle}>
            <path d={cv.pts.map(([t, v], j) => `${j ? "L" : "M"}${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join("")} fill="none" stroke={col} strokeOpacity={op[i]} strokeWidth={i === 2 ? 2.2 : 1.6} strokeDasharray={i === 1 ? "6 3" : undefined} />
          </g>
        ))}
        {c.curves.map((cv, i) => {
          const [t, v] = cv.pts[cv.pts.length - 1];
          return (
            <text key={cv.cycle} x={X(t) + 4} y={Y(v) - 10 - (2 - i) * 15} className="soh-ax strong" style={{ fill: col }}>
              {cv.cycle}회째
            </text>
          );
        })}
        {/* 치수선: 마지막 회와 첫 회의 방전 시간 차 */}
        <g stroke="#172033" strokeWidth="1">
          <line x1={X(t2)} x2={X(t0)} y1={yd} y2={yd} />
          <line x1={X(t2)} x2={X(t2)} y1={yd - 6} y2={yd + 6} />
          <line x1={X(t0)} x2={X(t0)} y1={yd - 6} y2={yd + 6} />
          <line x1={X(t2)} x2={X(t2)} y1={Y(c.cutoffV) + 4} y2={yd - 6} strokeDasharray="2 3" strokeOpacity="0.5" />
          <line x1={X(t0)} x2={X(t0)} y1={Y(c.cutoffV) + 4} y2={yd - 6} strokeDasharray="2 3" strokeOpacity="0.5" />
        </g>
        <text x={(X(t2) + X(t0)) / 2} y={yd + 18} textAnchor="middle" className="soh-dimt">
          −{Math.round((t0 - t2) / 60)}분 ({Math.round(((t0 - t2) / t0) * 100)} % 짧게)
        </text>
        {[0, 15, 30, 45, 60].map((m) => (
          <text key={m} x={X(m * 60)} y={H - B + 8 + 4} textAnchor="middle" className="soh-ax" dy="-2">
            {m === 0 ? "" : `${m}분`}
          </text>
        ))}
      </svg>
      <p className="soh-cap">
        그림 1. 2 A로 끝 전압까지 내린 시간. 전류가 같으니 시간이 짧아진 만큼 용량이 줄어든 거예요. 30초 간격으로 줄여 그렸어요.
      </p>
    </div>
  );
}
