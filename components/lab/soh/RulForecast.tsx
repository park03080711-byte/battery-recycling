"use client";

/* 4. 남은 수명 예측 — 처음 n회만 보고 직선을 맞춰 70 %에 닿을 회차를 맞혀 본다.
   본 구간의 끝(손잡이)을 끌면 다시 계산. 가장 단순한 직선이라는 점과, 범위가 통계적 신뢰구간이 아니라는 점을 밝힌다 */
import { useMemo, useRef, useState } from "react";
import Mark from "@/components/Mark";
import Term from "@/components/Term";
import { useWidth } from "../useWidth";
import { CellPicker } from "./CellPicker";
import { CELL_COLOR, EOL, cellById, forecast, forecastPath, sohOf, type CellId } from "./data";

const XMAX = 260;
const NMIN = 20;

export function RulForecast() {
  const [id, setId] = useState<CellId>("B0005");
  const c = cellById(id);
  const [nRaw, setN] = useState(60);
  const n = Math.min(nRaw, c.cap.length);
  const f = useMemo(() => forecast(c, n), [c, n]);
  const path = useMemo(() => forecastPath(c), [c]);
  const err = f.pred !== null && c.eol ? f.pred - c.eol : null;
  return (
    <div className="soh-rul">
      <div className="soh-fig-bar">
        <CellPicker value={id} onChange={setId} label="예측할 셀" />
        <Mark kind="recalc" chip />
      </div>
      <RulChart id={id} n={n} f={f} onN={setN} />
      <label className="soh-range">
        <span>
          지금까지 본 방전 <b>{n}회</b>
        </span>
        <input type="range" min={NMIN} max={c.cap.length} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} aria-valuetext={`${n}회까지 봄`} />
      </label>
      <div className="soh-rul-row">
        <dl className="soh-kpis four">
          <div>
            <dt>본 회차</dt>
            <dd>{n}회</dd>
          </div>
          <div className="hot">
            <dt>예측 수명 끝</dt>
            <dd>
              {f.pred === null ? "줄지 않음" : `${f.pred}회`}
              {f.lo !== null && f.hi !== null && (
                <small>
                  흩어짐 범위 {f.lo}–{f.hi}회
                </small>
              )}
            </dd>
          </div>
          <div>
            <dt>실제</dt>
            <dd>
              {c.eol ? `${c.eol}회` : "안 닿음"}
              {!c.eol && <small>{c.cap.length}회 안에 70 % 위</small>}
            </dd>
          </div>
          <div>
            <dt>
              <Term id="rul">남은 수명</Term> 오차
            </dt>
            <dd>
              {err === null ? "—" : Math.abs(err) <= 3 ? "거의 맞음" : `${Math.abs(err)}회 ${err > 0 ? "늦게" : "일찍"}`}
              {err !== null && c.eol && n < c.eol && <small>실제 남은 {c.eol - n}회 중</small>}
            </dd>
          </div>
        </dl>
        <PathChart id={id} n={n} path={path} eol={c.eol} />
      </div>
    </div>
  );
}

function RulChart({ id, n, f, onN }: { id: CellId; n: number; f: ReturnType<typeof forecast>; onN: (n: number) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const c = cellById(id);
  const s = sohOf(c);
  const H = w < 520 ? 270 : 320,
    L = 40,
    R = 14,
    T = 34,
    B = 54;
  const X = (k: number) => L + (Math.min(k, XMAX) / XMAX) * (w - L - R);
  const Y = (v: number) => T + ((104 - v) / (104 - 52)) * (H - T - B);
  const col = CELL_COLOR[id];
  const line = (k: number) => f.m * k + f.c;
  const kEnd = f.pred !== null ? Math.min(XMAX, Math.max(f.pred, n)) : XMAX;
  const p = (a: number[], from = 0) => a.map((v, i) => `${i ? "L" : "M"}${X(i + 1 + from).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  const band = `M${X(n)},${Y(line(n) + 2 * f.sd)} L${X(kEnd)},${Y(line(kEnd) + 2 * f.sd)} L${X(kEnd)},${Y(line(kEnd) - 2 * f.sd)} L${X(n)},${Y(line(n) - 2 * f.sd)} Z`;
  const toN = (clientX: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const k = Math.round(((clientX - r.left - L) / (w - L - R)) * XMAX);
    onN(Math.max(NMIN, Math.min(c.cap.length, k)));
  };
  const y70 = Y(EOL);
  const yRange = y70 + 22;
  return (
    <div ref={ref} className="soh-chart">
      <svg
        ref={svgRef}
        width={w}
        height={H}
        className="soh-rul-svg"
        role="img"
        aria-label={`${id}의 처음 ${n}회로 맞춘 직선이 70 %에 닿는 회차 예측 ${f.pred ?? "없음"}, 실제 ${c.eol ?? "닿지 않음"}`}
        onPointerDown={(e) => {
          drag.current = true;
          (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
          toN(e.clientX);
        }}
        onPointerMove={(e) => drag.current && toN(e.clientX)}
        onPointerUp={() => (drag.current = false)}
        onPointerCancel={() => (drag.current = false)}
      >
        <defs>
          <clipPath id="soh-rul-clip">
            <rect x={L} y={T - 4} width={w - L - R} height={H - T - B + 8} />
          </clipPath>
        </defs>
        <rect x={X(0)} y={T} width={X(n) - X(0)} height={H - T - B} fill="#eef2ff" />
        {[100, 80, 60].map((v) => (
          <g key={v}>
            <line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#e3e7f0" />
            <text x={L - 6} y={Y(v) + 4} textAnchor="end" className="soh-ax">
              {v}%
            </text>
          </g>
        ))}
        <line x1={L} x2={w - R} y1={y70} y2={y70} stroke="#172033" strokeDasharray="5 4" />
        <text x={L - 6} y={y70 + 4} textAnchor="end" className="soh-ax strong">
          70
        </text>
        <g clipPath="url(#soh-rul-clip)">
          <path d={p(s.slice(n), n)} fill="none" stroke={col} strokeWidth="1.3" opacity="0.3" />
          <path d={p(s.slice(0, n))} fill="none" stroke={col} strokeWidth="2.2" strokeLinejoin="round" />
          {f.pred !== null && <path d={band} fill="var(--soh-now, #2f5bd3)" opacity="0.1" />}
          <line x1={X(1)} y1={Y(line(1))} x2={X(n)} y2={Y(line(n))} stroke="#172033" strokeWidth="1.4" />
          <line x1={X(n)} y1={Y(line(n))} x2={X(kEnd)} y2={Y(line(kEnd))} stroke="#172033" strokeWidth="1.4" strokeDasharray="6 4" />
        </g>
        {/* 예측 · 실제 */}
        {f.pred !== null && f.pred <= XMAX && <circle cx={X(f.pred)} cy={y70} r="5" fill="#172033" />}
        {f.pred !== null && f.pred > XMAX && (
          <text x={w - R} y={y70 - 8} textAnchor="end" className="soh-ax strong">
            예측 {f.pred}회 →
          </text>
        )}
        {c.eol && <circle cx={X(c.eol)} cy={y70} r="5.5" fill="var(--rc-panel)" stroke={col} strokeWidth="2.5" />}
        {c.eol && (
          <text x={X(c.eol)} y={y70 - 10} textAnchor="middle" className="soh-ax strong" style={{ fill: col }}>
            실제 {c.eol}
          </text>
        )}
        {f.lo !== null && f.hi !== null && f.lo < XMAX && (
          <g stroke="var(--soh-now, #2f5bd3)" strokeWidth="1.3">
            <line x1={X(Math.max(f.lo, 0))} x2={X(Math.min(f.hi, XMAX))} y1={yRange} y2={yRange} />
            <line x1={X(f.lo)} x2={X(f.lo)} y1={yRange - 5} y2={yRange + 5} />
            {f.hi <= XMAX && <line x1={X(f.hi)} x2={X(f.hi)} y1={yRange - 5} y2={yRange + 5} />}
          </g>
        )}
        {f.pred !== null && f.pred <= XMAX && (
          <text x={Math.min(w - R - 40, X(f.pred))} y={yRange + 16} textAnchor="middle" className="soh-dimt" style={{ fill: "var(--soh-dim, #24547a)" }}>
            예측 {f.pred}회
          </text>
        )}
        {/* 손잡이 */}
        <g className="soh-handle">
          <line x1={X(n)} x2={X(n)} y1={T - 8} y2={H - B} stroke="var(--soh-now, #2f5bd3)" strokeWidth="2" />
          <rect x={X(n) - 7} y={T - 26} width="14" height="22" rx="4" fill="var(--soh-now, #2f5bd3)" />
          <line x1={X(n) - 2} x2={X(n) - 2} y1={T - 21} y2={T - 9} stroke="#fff" />
          <line x1={X(n) + 2} x2={X(n) + 2} y1={T - 21} y2={T - 9} stroke="#fff" />
          <text x={X(n) - 12} y={T - 11} textAnchor="end" className="soh-ax strong" style={{ fill: "var(--soh-now, #2f5bd3)" }}>
            여기까지 봄
          </text>
        </g>
        {[0, 50, 100, 150, 200, 250].map((k) => (
          <text key={k} x={X(k)} y={H - 10} textAnchor="middle" className="soh-ax">
            {k}
          </text>
        ))}
        <text x={w - R} y={H - 24} textAnchor="end" className="soh-ax">
          방전 회차
        </text>
      </svg>
    </div>
  );
}

function PathChart({ id, n, path, eol }: { id: CellId; n: number; path: { n: number; pred: number | null }[]; eol: number | null }) {
  const [ref, w] = useWidth<HTMLDivElement>(320);
  const H = 150,
    L = 34,
    R = 10,
    T = 22,
    B = 24;
  const len = path[path.length - 1].n;
  const YMAX = 300;
  const X = (k: number) => L + ((k - NMIN) / (len - NMIN)) * (w - L - R);
  const Y = (v: number) => T + (1 - Math.min(v, YMAX) / YMAX) * (H - T - B);
  const d = path
    .filter((p) => p.pred !== null)
    .map((p, i) => `${i ? "L" : "M"}${X(p.n).toFixed(1)},${Y(p.pred!).toFixed(1)}`)
    .join("");
  const cur = forecast(cellById(id), n).pred;
  return (
    <figure ref={ref} className="soh-pathfig">
      <figcaption>본 만큼 예측이 바뀐 길</figcaption>
      <svg width={w} height={H} role="img" aria-label="본 회차가 늘수록 예측 수명 끝이 실제 값으로 다가가는 그래프">
        {[0, 100, 200, 300].map((v) => (
          <g key={v}>
            <line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#eef0f5" />
            <text x={L - 5} y={Y(v) + 4} textAnchor="end" className="soh-ax">
              {v}
            </text>
          </g>
        ))}
        {eol && <line x1={L} x2={w - R} y1={Y(eol)} y2={Y(eol)} stroke={CELL_COLOR[id]} strokeDasharray="4 3" />}
        {eol && (
          <text x={w - R} y={Y(eol) - 5} textAnchor="end" className="soh-ax strong" style={{ fill: CELL_COLOR[id] }}>
            실제 {eol}
          </text>
        )}
        <path d={d} fill="none" stroke="#172033" strokeWidth="1.5" />
        {cur !== null && <circle cx={X(n)} cy={Y(cur)} r="4" fill="var(--soh-now, #2f5bd3)" stroke="var(--rc-panel)" strokeWidth="1.5" />}
        <text x={L} y={H - 6} className="soh-ax">
          {NMIN}회
        </text>
        <text x={w - R} y={H - 6} textAnchor="end" className="soh-ax">
          본 회차 {len}회
        </text>
        <text x={L} y={11} className="soh-ax">
          예측 (300 넘으면 위에 붙임)
        </text>
      </svg>
    </figure>
  );
}
