"use client";

/* 온도 · 전류에 따른 방전 곡선 — 제조사 사양서의 곡선 좌표를 옮겨 다시 그렸다
   지금은 쓰는 페이지가 없다. 2주차 페이지에 넣으려고 남겨 둔 그림이라, 그림 번호는 그때 새로 붙인다. */
import { useState, type PointerEvent } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "@/components/lab/useWidth";
import { SETS, vAt, type CurveSet } from "./load";
import { Range } from "./Range";

const QMAX = 2900;
const V1 = 4.2,
  V0 = 2.4;
const SAY: Record<CurveSet, string> = {
  temp: "추울수록 내부 저항이 커져 전압이 낮게 나와요. 그래서 2.5 V에 더 일찍 닿아, 전기가 남아 있는데도 멈춰요.",
  amp: "전류가 클수록 전압이 통째로 내려앉아요. 멈추기까지 꺼낸 양은 비슷해도, 전압이 낮은 만큼 쓸 수 있는 에너지(Wh)는 줄어요.",
};

export function ColdCurves() {
  const [ref, W] = useWidth<HTMLDivElement>(760);
  const [k, setK] = useState<CurveSet>("temp");
  const [q, setQ] = useState(1500);
  const set = SETS[k];
  const nar = W < 520;
  const H = nar ? 270 : 330,
    L = 34,
    R = 8,
    T = 12,
    B = 38;
  const X = (a: number) => L + (a / QMAX) * (W - L - R);
  const Y = (v: number) => T + ((V1 - v) / (V1 - V0)) * (H - T - B);
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === "pointermove" && e.pointerType !== "mouse" && !e.buttons) return;
    const b = e.currentTarget.getBoundingClientRect();
    setQ(Math.round(Math.min(QMAX, Math.max(50, ((e.clientX - b.left - L) / (W - L - R)) * QMAX)) / 50) * 50);
  };
  const base = set[0].c.end;
  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-seg" role="group" aria-label="무엇을 바꿔 볼까">
          <button type="button" aria-pressed={k === "temp"} onClick={() => setK("temp")}>
            온도를 바꾸면 <small>2.8 A로</small>
          </button>
          <button type="button" aria-pressed={k === "amp"} onClick={() => setK("amp")}>
            전류를 바꾸면 <small>23 °C에서</small>
          </button>
        </div>
        <Mark kind="datasheet" chip>
          제조사 Molicel P28A
        </Mark>
      </div>
      <div className="bs-volt bs-cold">
        <div>
          <div ref={ref} className="bs-stage bs-cyc">
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`꺼낸 용량에 따른 전압 곡선 넷. ${set.map((s) => `${s.t}는 ${s.c.end} mAh에서 끝남`).join(", ")}`} onPointerDown={pick} onPointerMove={pick}>
              {[4.0, 3.5, 3.0, 2.5].map((g) => (
                <g key={g} className="grid">
                  <line x1={L} x2={W - R} y1={Y(g)} y2={Y(g)} />
                  <text x={L - 6} y={Y(g) + 4} textAnchor="end" fontSize="12">
                    {g.toFixed(1)}
                  </text>
                </g>
              ))}
              {(nar ? [0, 1000, 2000] : [0, 500, 1000, 1500, 2000, 2500]).map((g) => (
                <text key={g} className="sub" x={X(g)} y={H - B + 18} textAnchor={g ? "middle" : "start"} fontSize="12">
                  {g.toLocaleString()}
                </text>
              ))}
              <text className="sub" x={(L + W - R) / 2} y={H - 3} textAnchor="middle" fontSize="12">
                꺼낸 용량 (mAh)
              </text>
              <text className="sub" x={L + 4} y={Y(2.5) - 6} fontSize="12">
                2.5 V에서 멈춤
              </text>
              <line className="cur" x1={X(q)} x2={X(q)} y1={T} y2={H - B} />
              {set.map((s, i) => (
                <path key={s.id} className={`c${i}`} d={s.c.pts.map((p, j) => `${j ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("")} />
              ))}
              {set.map((s, i) => {
                const at = 420 + i * (nar ? 270 : 210);
                return (
                  <text key={s.id} className="lab" x={X(at)} y={Y(vAt(s.c, at)!) + 4} textAnchor="middle" fontSize="12">
                    {s.t}
                  </text>
                );
              })}
              {set.map((s, i) => {
                const v = vAt(s.c, q);
                return v === null ? null : <circle key={s.id} className={`d${i}`} cx={X(q)} cy={Y(v)} r="5" />;
              })}
            </svg>
          </div>
          <Range className="bs-scrub" min={0} max={QMAX} step={50} value={q} onChange={(e) => setQ(Math.max(50, Number(e.target.value)))} aria-label="꺼낸 용량" aria-valuetext={`${q} mAh`} />
        </div>
        <div className="bs-volt-r">
          <table className="bs-ct">
            <thead>
              <tr>
                <th scope="col">{k === "temp" ? "온도" : "전류"}</th>
                <th scope="col">{q.toLocaleString()} mAh일 때</th>
                <th scope="col">끝까지 꺼낸 양</th>
              </tr>
            </thead>
            <tbody>
              {set.map((s, i) => {
                const v = vAt(s.c, q);
                return (
                  <tr key={s.id}>
                    <th scope="row">
                      <i className={`k${i}`} />
                      {s.t}
                    </th>
                    <td>{v === null ? "이미 멈춤" : `${v.toFixed(2)} V`}</td>
                    <td>
                      {s.c.end.toLocaleString()} <small>{i ? `${Math.round((s.c.end / base) * 100)} %` : "mAh"}</small>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="d" aria-live="polite">
            {SAY[k]}
          </p>
        </div>
      </div>
      <figcaption>그림 2-5. 제조사 사양서에 실린 곡선의 좌표를 옮겨 다시 그렸어요. 직접 잰 값이 아니에요. 모두 23&nbsp;°C에서 가득 채운 뒤 꺼냈어요. −40&nbsp;°C까지 쓰도록 만든 셀을 1C로 쓴 결과라, 다른 셀에서는 추위의 영향이 더 클 수 있어요.</figcaption>
    </figure>
  );
}
