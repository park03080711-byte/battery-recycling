"use client";

/* 전류를 많이 쓰면 — 가로 = 전류, 세로 = 전압. 떨어진 전압(세로) × 전류(가로) = 셀 안에서 열이 되는 전력이라 넓이가 곧 발열이다 */
import { useState } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "@/components/lab/useWidth";
import { CD } from "./charge";
import { OCV, R_IN, drop, heat } from "./load";
import { Range } from "./Range";

const MAX = 4;
const V0 = 3.6,
  V1 = 4.24;
const PRE = [1, 2, 4];
const times = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(2).replace(/0$/, "")}배`;

export function LoadDrop() {
  const [ref, W] = useWidth<HTMLDivElement>(700);
  const [i, setI] = useState(2);
  const nar = W < 520;
  const H = nar ? 260 : 300,
    L = 44,
    R = 14,
    T = 20,
    B = 38;
  const X = (a: number) => L + (a / MAX) * (W - L - R);
  const Y = (v: number) => T + ((V1 - v) / (V1 - V0)) * (H - T - B);
  const v = OCV - drop(i);
  const big = Y(v) - Y(OCV) > 34 && X(i) - L > 120;
  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-seg" role="group" aria-label="꺼내는 전류">
          {PRE.map((a) => (
            <button key={a} type="button" aria-pressed={i === a} onClick={() => setI(a)}>
              {a} A
            </button>
          ))}
        </div>
        <Mark kind="recalc">공개 데이터로 계산</Mark>
      </div>
      <div className="bs-volt bs-load">
        <div>
          <div ref={ref} className="bs-stage">
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`전류 ${i} A일 때 단자 전압 ${v.toFixed(2)} V. 전류가 없을 때 ${OCV.toFixed(2)} V보다 ${drop(i).toFixed(2)} V 낮다. 셀 안에서 열이 되는 전력 ${heat(i).toFixed(2)} W.`}>
              {[3.6, 3.8, 4.0, 4.2].map((g) => (
                <g key={g} className="grid">
                  <line x1={L} x2={W - R} y1={Y(g)} y2={Y(g)} />
                  <text x={L - 7} y={Y(g) + 4} textAnchor="end" fontSize="12">
                    {g.toFixed(1)}
                  </text>
                </g>
              ))}
              {[0, 1, 2, 3, 4].map((a) => (
                <text key={a} className="sub" x={X(a)} y={H - B + 18} textAnchor={a === 4 ? "end" : "middle"} fontSize="12">
                  {a}
                  {a === 4 ? " A" : ""}
                </text>
              ))}
              <rect className="use" x={L} y={Y(v)} width={X(i) - L} height={Y(V0) - Y(v)} />
              <rect className="lost" x={L} y={Y(OCV)} width={X(i) - L} height={Y(v) - Y(OCV)} />
              <line className="vline" x1={X(0)} y1={Y(OCV)} x2={X(MAX)} y2={Y(OCV - drop(MAX))} />
              <line className="ocv" x1={L} x2={W - R} y1={Y(OCV)} y2={Y(OCV)} />
              {big && (
                <text x={L + 10} y={Y(v) - 9} fontSize="13" className="t-lost">
                  열 {heat(i).toFixed(2)} W
                </text>
              )}
              <text x={W - R} y={Y(OCV) - 8} textAnchor="end" fontSize="13">
                전류가 없을 때 {OCV.toFixed(2)} V
              </text>
              {X(i) - L > 90 && (
                <text x={(L + X(i)) / 2} y={Y(3.7) + 5} textAnchor="middle" fontSize="13">
                  기기로 가는 몫
                </text>
              )}
              <circle className="real" cx={X(CD.load.i)} cy={Y(CD.load.v1)} r="6" />
              <circle className="now" cx={X(i)} cy={Y(v)} r="5" />
              <text className="sub" x={(L + W - R) / 2} y={H - 3} textAnchor="middle" fontSize="12">
                꺼내는 전류
              </text>
            </svg>
          </div>
          <Range className="bs-scrub bs-amp" min={0} max={MAX} step={0.25} value={i} onChange={(e) => setI(Number(e.target.value))} aria-label="꺼내는 전류" aria-valuetext={`${i} A, 단자 전압 ${v.toFixed(2)} V, 발열 ${heat(i).toFixed(2)} W`} />
        </div>
        <div className="bs-volt-r">
          <p className="big">
            <b>{v.toFixed(2)}</b> V
          </p>
          <p>
            {OCV.toFixed(2)} − {i}&nbsp;A × {R_IN.toFixed(3)}&nbsp;Ω
          </p>
          <dl className="bs-x">
            <div>
              <dt>떨어진 전압</dt>
              <dd>{drop(i).toFixed(2)}&nbsp;V</dd>
              <small>{i === 1 ? "기준" : `1 A의 ${times(i)}`}</small>
            </div>
            <div>
              <dt>셀 안 발열</dt>
              <dd>{heat(i).toFixed(2)}&nbsp;W</dd>
              <small>{i === 1 ? "기준" : `1 A의 ${times(i * i)}`}</small>
            </div>
          </dl>
          <p className="d">
            떨어지는 전압은 전류만큼, 발열은 <b>전류의 제곱</b>만큼 커져요. 모터를 켜는 순간 전압이 내려가고 배터리가 따뜻해지는 까닭이에요.
          </p>
        </div>
      </div>
      <figcaption>
        그림 2-4. 테두리 점은 실제 기록이에요({CD.cell}, {CD.load.i.toFixed(0)}&nbsp;A를 걸자 {CD.load.s}초 안에 {CD.load.v0.toFixed(2)} → {CD.load.v1.toFixed(2)}&nbsp;V). 나머지는 저항이 일정하다고 보고 이은 계산값이라, 실제로는 온도 · 남은 양 · 시간에 따라 달라져요. 세로축은 {V0}&nbsp;V부터예요.
      </figcaption>
    </figure>
  );
}
