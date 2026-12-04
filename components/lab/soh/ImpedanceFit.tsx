"use client";

/* 3. 빠른 진단 — 내부 저항(Re + Rct)만 보고 SOH를 추정하면 얼마나 맞나.
   세 셀로 맞춘 직선을 처음 보는 나머지 한 셀에 대어 본다(셀 하나씩 빼고 검증). 브라우저에서 다시 계산 */
import { useMemo, useState } from "react";
import Mark from "@/components/Mark";
import Term from "@/components/Term";
import { useWidth } from "../useWidth";
import { CellPicker } from "./CellPicker";
import { ALL_IMP, CELL_COLOR, GRADES, gradeName, gradeOf, holdOut, type CellId } from "./data";

const RMIN = Math.floor(Math.min(...ALL_IMP.map((p) => p.r)) / 10) * 10;
const RMAX = Math.ceil(Math.max(...ALL_IMP.map((p) => p.r)) / 10) * 10;

export function ImpedanceFit() {
  const [held, setHeld] = useState<CellId>("B0005");
  const h = useMemo(() => holdOut(held), [held]);
  const pct = Math.round((h.flips / h.n) * 100);
  // 등급이 바뀐 측정 하나를 예로
  const ex = h.test.find((p) => gradeOf(h.est(p.r)) !== gradeOf(p.soh) && Math.abs(h.est(p.r) - p.soh) > 4) ?? null;
  return (
    <div className="soh-imp">
      <div className="soh-imp-fig">
        <div className="soh-fig-bar">
          <CellPicker value={held} onChange={setHeld} label="처음 보는 셀로 둘 셀" note={(id) => (id === held ? "시험" : null)} />
          <Mark kind="recalc" chip />
        </div>
        <Scatter held={held} h={h} />
        <p className="soh-cap">
          그림 4. <Term id="eis">EIS</Term>로 잰 전해액 저항 Re와 전하 이동 저항 Rct의 합(가로)과, 바로 앞 방전의 SOH(세로). 흐린 점은 직선을 맞추는 데 쓴 세 셀, 진한 점은 처음 보는 셀이에요.
        </p>
      </div>
      <div className="soh-imp-side">
        <dl className="soh-kpis">
          <div>
            <dt>같은 셀 안에서</dt>
            <dd>
              r = {h.within.toFixed(2).replace("-", "−")}
              <small>저항이 커질수록 SOH가 낮아지는 정도(−1에 가까울수록 뚜렷)</small>
            </dd>
          </div>
          <div className="hot">
            <dt>처음 보는 셀에 대면</dt>
            <dd>
              ± {h.rmse.toFixed(1)} %p
              <small>평균 오차(제곱평균) · 10번 중 9번은 {h.p90.toFixed(1)} %p 안</small>
            </dd>
          </div>
          <div>
            <dt>등급이 바뀐 측정</dt>
            <dd>
              {h.flips} / {h.n}번 ({pct} %)
              <small>저항으로 추정한 등급 ≠ 용량으로 잰 등급</small>
            </dd>
          </div>
        </dl>
        <p className="soh-imp-read">
          {held}는 저항으로 보면 평균 {Math.abs(h.bias).toFixed(1)} %p {h.bias > 0 ? "더 건강하게" : "더 낡게"} 나와요. 같은 셀 안에서는 저항과 SOH가 잘 따라가지만, <b>셀마다 저항의 출발점이 달라서</b> 다른 셀로 맞춘 직선은 통째로 어긋나요.
          {ex && (
            <>
              {" "}
              예를 들어 {ex.k}회째 측정은 실제 {ex.soh.toFixed(1)} %({gradeName(gradeOf(ex.soh))})인데 저항으로는 {h.est(ex.r).toFixed(1)} %({gradeName(gradeOf(h.est(ex.r)))})로 나와요.
            </>
          )}
        </p>
        <div className="soh-time">
          <div>
            <b>임피던스</b>
            <span>약 5분</span>
          </div>
          <div>
            <b>완전 용량 시험</b>
            <span>약 3시간</span>
          </div>
          <Mark kind="assumed">걸리는 시간은 가정</Mark>
        </div>
        <p className="soh-imp-read">
          그래서 실제 분류는 빠른 진단으로 먼저 거르고, <b>등급 경계(80 · 60 %) 근처</b>로 나온 셀만 몇 시간짜리 완전 용량 시험으로 다시 재는 두 단계로 가요.
        </p>
      </div>
    </div>
  );
}

function Scatter({ held, h }: { held: CellId; h: ReturnType<typeof holdOut> }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const H = w < 520 ? 280 : 330,
    L = 40,
    R = 62,
    T = 16,
    B = 40;
  const X = (r: number) => L + ((r - RMIN) / (RMAX - RMIN)) * (w - L - R);
  const Y = (v: number) => T + ((104 - v) / (104 - 52)) * (H - T - B);
  const ln = (r: number) => h.est(r);
  const band = `M${X(RMIN)},${Y(ln(RMIN) + h.rmse)} L${X(RMAX)},${Y(ln(RMAX) + h.rmse)} L${X(RMAX)},${Y(ln(RMAX) - h.rmse)} L${X(RMIN)},${Y(ln(RMIN) - h.rmse)} Z`;
  // 오른쪽 끝의 ± 치수선
  const xr = w - R + 14;
  const yc = Y(ln(RMAX));
  const ticksX: number[] = [];
  for (let v = RMIN; v <= RMAX; v += 20) ticksX.push(v);
  return (
    <div ref={ref} className="soh-chart">
      <svg width={w} height={H} role="img" aria-label={`세 셀로 맞춘 직선을 ${held}에 대었을 때 평균 오차 ±${h.rmse} %p`}>
        <defs>
          <clipPath id="soh-imp-clip">
            <rect x={L} y={T} width={w - L - R} height={H - T - B} />
          </clipPath>
        </defs>
        {GRADES.map((g) => {
          const top = Y(Math.min(104, g.max));
          const bot = Y(Math.max(52, g.min));
          return <rect key={g.id} x={L} y={top} width={w - L - R} height={bot - top} fill={g.c} opacity={g.id === "recycle" ? 0.1 : 0.06} />;
        })}
        {[100, 80, 60].map((v) => (
          <g key={v}>
            <line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#c6d1e1" />
            <text x={L - 6} y={Y(v) + 4} textAnchor="end" className="soh-ax">
              {v}%
            </text>
          </g>
        ))}
        <g clipPath="url(#soh-imp-clip)">
          <path d={band} fill="#2e6a99" opacity="0.1" />
          {h.train.map((p) => (
            <circle key={`${p.id}${p.k}`} cx={X(p.r)} cy={Y(p.soh)} r="2.4" fill={CELL_COLOR[p.id]} opacity="0.28" />
          ))}
          <line x1={X(RMIN)} y1={Y(ln(RMIN))} x2={X(RMAX)} y2={Y(ln(RMAX))} stroke="#172033" strokeWidth="1.6" />
          {h.test.map((p) => (
            <circle key={`t${p.k}`} cx={X(p.r)} cy={Y(p.soh)} r="3.6" fill={CELL_COLOR[held]} stroke="var(--rc-panel)" strokeWidth="0.8" />
          ))}
        </g>
        {/* ± 치수선 */}
        <g stroke="#2e6a99" strokeWidth="1.3">
          <line x1={xr} x2={xr} y1={Y(ln(RMAX) + h.rmse)} y2={Y(ln(RMAX) - h.rmse)} />
          <line x1={xr - 5} x2={xr + 5} y1={Y(ln(RMAX) + h.rmse)} y2={Y(ln(RMAX) + h.rmse)} />
          <line x1={xr - 5} x2={xr + 5} y1={Y(ln(RMAX) - h.rmse)} y2={Y(ln(RMAX) - h.rmse)} />
        </g>
        <text x={xr + 8} y={yc + 4} className="soh-dimt" style={{ fill: "var(--soh-dim, #24547a)" }}>
          ±{h.rmse.toFixed(1)}
        </text>
        {ticksX.map((v) => (
          <text key={v} x={X(v)} y={H - B + 16} textAnchor="middle" className="soh-ax">
            {v}
          </text>
        ))}
        <text x={(L + w - R) / 2} y={H - 6} textAnchor="middle" className="soh-ax">
          내부 저항 Re + Rct (mΩ)
        </text>
        <text x={L} y={11} className="soh-ax">
          SOH
        </text>
      </svg>
    </div>
  );
}
