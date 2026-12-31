"use client";

/* 한 번 채우고 비우기 — 실제 셀 기록 위를 막대로 훑으면 그 순간의 전압 · 전류 · 온도 · 에너지와 무슨 일이 일어나는지 보인다 */
import { useState, type PointerEvent } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "@/components/lab/useWidth";
import { CD, GAP, T_ALL, T_CHG, T_USE, at, type Phase } from "./charge";
import { Range } from "./Range";

const PH: Record<Phase, { t: string; d: string }> = {
  cc: { t: "정전류 (CC)", d: "전류를 1.5\u00a0A로 붙잡아 두고 넣어요. 채워질수록 전압이 올라가요." },
  cv: { t: "정전압 (CV)", d: "4.2\u00a0V에 닿으면 전압을 더 올리지 않고 붙잡아요. 셀 속 전압이 차올라 충전기와의 차이가 줄수록 전류도 줄어요." },
  rest: { t: "충전 끝", d: "전류가 20\u00a0mA까지 줄면 다 찬 것으로 보고 멈춰요. 이제 2\u00a0A로 꺼내 써요." },
  dis: { t: "방전", d: "2\u00a0A로 꺼내요. 처음에 살짝 떨어진 뒤 한동안 완만하다가, 거의 비면 전압이 뚝 떨어져요. 2.7\u00a0V 아래로 내려가면 멈춰요." },
};
/* 전압이 뚝 떨어지기 시작하는 마지막 5분 */
const LOW = T_ALL - 300;
const JUMP: { t: string; s: number }[] = [
  { t: "정전류", s: 1200 },
  { t: "정전압", s: 5400 },
  { t: "방전", s: T_CHG + GAP + 1600 },
  { t: "거의 빔", s: T_ALL - 60 },
];

export function ChargeCycle() {
  const [ref, W] = useWidth<HTMLDivElement>(1236);
  const [t, setT] = useState(CD.cvAt + 60);
  const n = at(t);
  const nar = W < 620;
  const L = 38,
    R = 8,
    HV = nar ? 160 : 176,
    HI = nar ? 80 : 84,
    HT = nar ? 64 : 68,
    T = 26,
    MID = 28,
    H = T + HV + MID + HI + MID + HT + 26;
  const X = (s: number) => L + (s / T_ALL) * (W - L - R);
  const Y = (v: number) => T + ((4.4 - v) / 1.9) * HV;
  const y0 = T + HV + MID;
  const Z = (i: number) => y0 + (1 - i / 2.2) * HI;
  const y1 = y0 + HI + MID;
  const U = (c: number) => y1 + ((42 - c) / 20) * HT; // 22~42 °C
  const off = T_CHG + GAP;
  const SC = { 1: Y, 2: Z, 4: U } as const;
  const path = (k: 1 | 2 | 4, run: "charge" | "discharge", o: number) => CD[run].pts.map((p, j) => `${j ? "L" : "M"}${X(p[0] + o).toFixed(1)} ${SC[k](p[k]).toFixed(1)}`).join("");
  const area = (run: "charge" | "discharge", o: number) => {
    const p = CD[run].pts;
    return `${path(2, run, o)}L${X(p[p.length - 1][0] + o).toFixed(1)} ${Z(0)}L${X(o).toFixed(1)} ${Z(0)}Z`;
  };
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === "pointermove" && e.pointerType !== "mouse" && !e.buttons) return;
    const b = e.currentTarget.getBoundingClientRect();
    setT(Math.round(Math.min(T_ALL, Math.max(0, ((e.clientX - b.left - L) / (W - L - R)) * T_ALL))));
  };
  const say = PH[n.phase];
  const here = n.phase === "cc" ? "정전류" : n.phase === "cv" ? "정전압" : n.phase === "dis" ? (t >= LOW ? "거의 빔" : "방전") : "";
  const zones = [
    { a: 0, b: CD.cvAt, k: "cc", t: nar ? "CC" : "정전류 CC" },
    { a: CD.cvAt, b: T_CHG, k: "cv", t: "정전압 CV" },
    { a: off, b: T_ALL, k: "dis", t: "방전" },
  ];
  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-seg" role="group" aria-label="구간으로 이동">
          {JUMP.map((j) => (
            <button key={j.t} type="button" aria-pressed={here === j.t} onClick={() => setT(j.s)}>
              {j.t}
            </button>
          ))}
        </div>
        <Mark kind="public" chip>
          공개 데이터 NASA {CD.cell}
        </Mark>
      </div>
      <div ref={ref} className="bs-stage bs-cyc">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="bs-c-t" onPointerDown={pick} onPointerMove={pick}>
          <title id="bs-c-t">{`18650 셀을 한 번 충전하고 방전한 기록. 충전은 1.5 A로 시작해 약 54분 뒤 4.2 V에 닿고, 그 뒤 약 1시간 55분 동안 전류가 줄며 마저 찬다. 방전은 2 A로 약 55분이고, 그동안 셀 온도가 ${T_USE[0].toFixed(0)} °C에서 ${T_USE[1].toFixed(0)} °C로 오른다.`}</title>
          {zones.map((z) => (
            <g key={z.k}>
              <rect className={`zn z-${z.k}${n.phase === z.k ? " on" : ""}`} x={X(z.a)} y={T} width={X(z.b) - X(z.a)} height={H - T - 26} />
              <text x={(X(z.a) + X(z.b)) / 2} y={T - 9} textAnchor="middle" fontSize="13">
                {z.t}
              </text>
            </g>
          ))}
          {[4.2, 3.6, 3.0].map((v) => (
            <g key={v} className="grid">
              <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} />
              <text x={L - 6} y={Y(v) + 4} textAnchor="end" fontSize="12">
                {v.toFixed(1)}
              </text>
            </g>
          ))}
          {[0, 1, 2].map((v) => (
            <g key={v} className="grid">
              <line x1={L} x2={W - R} y1={Z(v)} y2={Z(v)} />
              <text x={L - 6} y={Z(v) + 4} textAnchor="end" fontSize="12">
                {v}
              </text>
            </g>
          ))}
          {[25, 35].map((v) => (
            <g key={v} className="grid">
              <line x1={L} x2={W - R} y1={U(v)} y2={U(v)} />
              <text x={L - 6} y={U(v) + 4} textAnchor="end" fontSize="12">
                {v}
              </text>
            </g>
          ))}
          <text x={L} y={T + 14} fontSize="12.5" className="ax-v" dx="6">
            전압 V
          </text>
          <text x={L} y={y0 - 6} fontSize="12.5" className="ax-i" dx="6">
            전류 A
          </text>
          <text x={L} y={y1 - 6} fontSize="12.5" className="ax-c" dx="6">
            셀 온도 °C
          </text>
          <path className="i-area" d={area("charge", 0)} />
          <path className="i-area" d={area("discharge", off)} />
          <path className="v-line" d={path(1, "charge", 0)} />
          <path className="v-line" d={path(1, "discharge", off)} />
          <path className="i-line" d={path(2, "charge", 0)} />
          <path className="i-line" d={path(2, "discharge", off)} />
          <path className="c-line" d={path(4, "charge", 0)} />
          <path className="c-line" d={path(4, "discharge", off)} />
          {(nar ? [0, 1, 2] : [0, 0.5, 1, 1.5, 2, 2.5]).map((h) => (
            <text key={h} className="sub" x={X(h * 3600)} y={H - 6} textAnchor={h ? "middle" : "start"} fontSize="12">
              {h ? hLabel(h) : "0"}
            </text>
          ))}
          <text className="sub" x={X(T_ALL)} y={H - 6} textAnchor="end" fontSize="12">
            {nar ? "55분" : "방전 55분"}
          </text>
          <line className="cur" x1={X(t)} x2={X(t)} y1={T} y2={H - 26} />
          {n.v !== null && <circle className="dot-v" cx={X(t)} cy={Y(n.v)} r="6" />}
          {n.v !== null && <circle className="dot-i" cx={X(t)} cy={Z(n.i)} r="6" />}
          {n.c !== null && <circle className="dot-c" cx={X(t)} cy={U(n.c)} r="6" />}
        </svg>
        <Range className="bs-scrub" min={0} max={T_ALL} step={60} value={t} onChange={(e) => setT(Number(e.target.value))} aria-label="기록의 시각" aria-valuetext={`${say.t}, ${Math.round(n.min)}분, 전압 ${n.v?.toFixed(2) ?? "—"} V, 전류 ${n.i.toFixed(2)} A, 온도 ${n.c?.toFixed(1) ?? "—"} °C, 채운 정도 ${Math.round(n.fill * 100)}퍼센트`} />
      </div>
      <div className="bs-read">
        <div className="bs-cell" aria-hidden="true">
          <i style={{ height: `${n.fill * 100}%` }} />
          <b>{Math.round(n.fill * 100)}%</b>
        </div>
        <div className="say">
          <h4>
            {say.t} <small>{n.phase === "rest" ? "" : `${n.phase === "dis" ? "꺼내 쓴 지" : "충전"} ${Math.round(n.min)}분째`}</small>
          </h4>
          <p>{say.d}</p>
        </div>
        <dl>
          <div className="k-v">
            <dt>전압</dt>
            <dd>{n.v === null ? "—" : `${n.v.toFixed(2)}\u00a0V`}</dd>
          </div>
          <div className="k-i">
            <dt>전류</dt>
            <dd>{n.i.toFixed(2)}&nbsp;A</dd>
          </div>
          <div className="k-c">
            <dt>셀 온도</dt>
            <dd>{n.c === null ? "—" : `${n.c.toFixed(1)}\u00a0°C`}</dd>
          </div>
          <div className="k-e">
            <dt>{n.phase === "dis" ? "꺼낸 에너지" : "넣은 에너지"}</dt>
            <dd>{n.wh.toFixed(2)}&nbsp;Wh</dd>
          </div>
        </dl>
      </div>
      <figcaption>그림 2-1. 전압 · 전류 · 온도는 NASA가 잰 값을 60초 간격으로 줄여 그렸고, 채운 정도와 에너지는 그 값으로 다시 계산했어요. 충전과 방전 사이 빈칸은 실제로 쉰 시간이 아니에요. 충전을 시작할 때 온도가 높은 것은 앞선 방전의 열이 남아서로 보여요.</figcaption>
    </figure>
  );
}
function hLabel(h: number) {
  return h % 1 ? `${Math.floor(h) ? `${Math.floor(h)}시간 ` : ""}30분` : `${h}시간`;
}
