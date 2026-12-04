"use client";
/* 5. 얼마짜리인가 — 4절에서 되찾은 금속 무게 × USGS 연평균 시세 = 들어 있는 금속 값(재계산).
   위: 고른 해의 팩 1 kg · 1 kWh당 값과 원소별 몫. 아래: 다섯 종류 × 다섯 해 꺾은선(지금 고른 공정 기준).
   해를 바꾸거나 시료 · 공정을 바꾸면 숫자와 선이 이전 값에서 굴러간다. */
import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import { ELS, EL_INFO, chemById, procById, recoveredG, type El } from "./data";
import { EST_YEAR, PRICE, YEARS, fmtUsd, grid, perKg, valueBy, type Year } from "./price";
import { radioKeys, useTweenVec } from "./motion";
import { EL_COLOR, useValue } from "./state";

const YEAR_IDS = YEARS.map(String);

function Lines({ rows, chem, year, setYear }: { rows: { chem: string; v: number[] }[]; chem: string; year: Year; setYear: (y: Year) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(760);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([x]) => setW(Math.max(300, Math.round(x.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = W < 560;
  const H = narrow ? 260 : 300,
    padL = 40,
    padR = narrow ? 70 : 96,
    padT = 14,
    padB = 30;
  const maxV = Math.max(...rows.flatMap((r) => r.v), 1);
  const top = Math.ceil(maxV / 20) * 20;
  const step = top > 60 ? 20 : 10;
  const x = (i: number) => padL + ((W - padL - padR) * i) / (YEARS.length - 1);
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / top);
  const colW = (W - padL - padR) / (YEARS.length - 1);
  const yi = YEARS.indexOf(year);
  // 오른쪽 끝 이름표: 겹치지 않게 아래로 민다
  const ends = rows.map((r) => ({ chem: r.chem, y: y(r.v[r.v.length - 1]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
  const endY = Object.fromEntries(ends.map((e) => [e.chem, e.y]));
  const order = [...rows].sort((a, b) => (a.chem === chem ? 1 : b.chem === chem ? -1 : 0));
  const sel = rows.find((r) => r.chem === chem)!;
  return (
    <div className="rv-lines" ref={wrap} onMouseLeave={() => setHover(null)}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`다섯 종류의 1 kWh당 금속 값, ${YEARS[0]}–${YEARS[YEARS.length - 1]}. ${chem}: ${sel.v.map((v, i) => `${YEARS[i]}년 ${fmtUsd(v)}`).join(", ")}`}
      >
        {Array.from({ length: top / step + 1 }, (_, i) => i * step).map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR + 8} y1={y(t)} y2={y(t)} className={t === 0 ? "rv-ln-base" : "rv-ln-grid"} />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="rv-ln-ax">
              {t === 0 ? "$0" : `$${t}`}
            </text>
          </g>
        ))}
        <rect x={x(yi) - Math.min(28, colW / 2 - 2)} y={padT - 6} width={Math.min(56, colW - 4)} height={H - padT - padB + 6} rx={4} className="rv-ln-band" />
        {YEARS.map((yr, i) => (
          <text key={yr} x={x(i)} y={H - 8} textAnchor="middle" className={i === yi ? "rv-ln-ax on" : "rv-ln-ax"}>
            {yr === EST_YEAR ? `${yr}추정` : yr}
          </text>
        ))}
        {order.map((r) => {
          const on = r.chem === chem;
          return (
            <g key={r.chem} className={on ? "rv-ln on" : "rv-ln"}>
              <polyline points={r.v.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
              {on && r.v.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === yi ? 5.5 : 3.5} className={i === yi ? "pin" : undefined} />)}
              <text x={W - padR + 12} y={endY[r.chem] + 4} className="rv-ln-name">
                {r.chem}
              </text>
            </g>
          );
        })}
        <text x={x(yi)} y={y(sel.v[yi]) - 12} textAnchor="middle" className="rv-ln-val">
          {fmtUsd(sel.v[yi], 1)}
        </text>
        {/* 해마다 누르는 칸(점보다 크게) */}
        {YEARS.map((yr, i) => (
          <rect key={`hit-${yr}`} x={x(i) - colW / 2} y={0} width={colW} height={H} fill="transparent" style={{ cursor: "pointer" }} onMouseEnter={() => setHover(i)} onClick={() => setYear(yr)} aria-hidden="true" />
        ))}
      </svg>
      {hover !== null && (
        <div className="rv-tip" style={{ left: Math.min(Math.max(x(hover), 90), W - 90) }} aria-hidden="true">
          <b>{YEARS[hover] === EST_YEAR ? `${YEARS[hover]} (추정)` : YEARS[hover]}</b>
          {[...rows]
            .sort((a, b) => b.v[hover] - a.v[hover])
            .map((r) => (
              <span key={r.chem} className={r.chem === chem ? "on" : undefined}>
                {r.chem}
                <em>{fmtUsd(r.v[hover], 1)}</em>
              </span>
            ))}
        </div>
      )}
    </div>
  );
}

export function PriceSection() {
  const { chem, proc } = useValue();
  const [year, setYearS] = useState<Year>(2024);
  const [flash, setFlash] = useState(0);
  const setYear = (y: Year) => {
    if (y === year) return;
    setYearS(y);
    setFlash((f) => f + 1);
  };
  const c = chemById(chem);
  const p = procById(proc);
  const vb = valueBy(chem, proc, year);
  const rec = recoveredG(chem, proc);
  const rows0 = grid(proc);
  // 원소별 값 6개 + 꺾은선 25개를 함께 굴린다
  const tw = useTweenVec([...ELS.map((k) => vb[k]), ...rows0.flatMap((r) => r.v)]);
  const v = Object.fromEntries(ELS.map((k, i) => [k, tw[i]])) as Record<El, number>;
  const rows = rows0.map((r, ri) => ({ chem: r.chem, v: tw.slice(ELS.length + ri * YEARS.length, ELS.length + (ri + 1) * YEARS.length) }));
  const kg = ELS.reduce((a, k) => a + v[k], 0);
  const kwh = kg / (c.whkg / 1000);
  const lead = [...ELS].sort((a, b) => vb[b] - vb[a])[0];
  const leadShare = kg > 0 ? (v[lead] / kg) * 100 : 0;
  return (
    <div className="rv-price">
      <div className="rv-fig-bar">
        <div className="rv-procs rv-years" role="radiogroup" aria-label="시세 연도" onKeyDown={(e) => radioKeys(e, YEAR_IDS, String(year), (s) => setYear(Number(s) as Year))}>
          {YEARS.map((y) => (
            <button key={y} type="button" role="radio" aria-checked={year === y} tabIndex={year === y ? 0 : -1} className={year === y ? "on" : undefined} onClick={() => setYear(y)}>
              {y}
              {y === EST_YEAR && <small>추정</small>}
            </button>
          ))}
        </div>
        <span className="rv-marks">
          <Mark kind="public">공개 데이터 · USGS 연평균 시세</Mark>
          <Cite src={["D3"]} />
          <Mark kind="recalc">재계산</Mark>
        </span>
      </div>
      <p className="rv-how">
        <b>{chem}</b> 팩 · <b>{p.ko}</b> 기준으로 되찾은 금속을 <b>{year}년</b> 시세로 셈했어요.{year === EST_YEAR && " 2025년 값은 USGS가 연말 전에 낸 추정이에요."}
      </p>

      <div className="rv-worth" aria-live="polite">
        <div className={flash ? "rv-worth-cell is-flash" : "rv-worth-cell"} key={`a-${flash}`}>
          <span>팩 1 kg에서 되찾은 금속</span>
          <b>{fmtUsd(kg, 2)}</b>
        </div>
        <div className={flash ? "rv-worth-cell main is-flash" : "rv-worth-cell main"} key={`b-${flash}`}>
          <span>배터리 1 kWh당</span>
          <b>{fmtUsd(kwh, 1)}</b>
          <small>÷ {(c.whkg / 1000).toFixed(3)} kWh/kg</small>
        </div>
        <div className="rv-worth-cell">
          <span>가장 값나가는 원소</span>
          <b style={{ color: `color-mix(in oklab, ${EL_COLOR[lead]} var(--tx-k, 82%), black)` }}>
            {EL_INFO[lead].ko} {Math.round(leadShare)} %
          </b>
        </div>
      </div>

      <div
        className="rv-vbar"
        role="img"
        aria-label={`원소별 몫: ${ELS.filter((k) => vb[k] > 0.005)
          .map((k) => `${EL_INFO[k].ko} ${fmtUsd(vb[k], 2)}`)
          .join(", ")}`}
      >
        {ELS.map((k) => {
          const share = kg > 0 ? (v[k] / kg) * 100 : 0;
          return (
            <span key={k} style={{ flexGrow: Math.max(v[k], 0.0001), ["--c" as string]: EL_COLOR[k] }} className={share < 0.5 ? "zero" : undefined}>
              {share >= 11 && (
                <em>
                  {k} {fmtUsd(v[k], 2)}
                </em>
              )}
            </span>
          );
        })}
      </div>
      <ul className="rv-vkey">
        {ELS.filter((k) => rec[k] >= 0.05).map((k) => (
          <li key={k} style={{ ["--c" as string]: EL_COLOR[k] }}>
            <i />
            <b>{k}</b> {rec[k] >= 10 ? Math.round(rec[k]) : rec[k].toFixed(1)} g × {fmtUsd(perKg(k, year), 2)}/kg = <em>{fmtUsd(v[k], 2)}</em>
          </li>
        ))}
      </ul>

      <h3 className="rv-h3">다섯 종류 · 다섯 해 — 1 kWh당 금속 값</h3>
      <p className="rv-sub3">
        {p.ko} 기준. 해를 누르면 위 숫자가 그해로 바뀌어요. 진한 선이 지금 고른 {chem}.
      </p>
      <Lines rows={rows} chem={chem} year={year} setYear={setYear} />

      <details className="rv-ptable">
        <summary>USGS 시세표와 원소 1 kg당 환산</summary>
        <div className="rv-ptable-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">원소 · USGS 가격 줄</th>
                <th scope="col">단위</th>
                {YEARS.map((y) => (
                  <th key={y} scope="col" className={y === year ? "on" : undefined}>
                    {y}
                    {y === EST_YEAR ? "e" : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ELS.map((k) => (
                <Fragment key={k}>
                  <tr className="raw">
                    <th scope="row" rowSpan={2}>
                      <b style={{ color: `color-mix(in oklab, ${EL_COLOR[k]} var(--tx-k, 82%), black)` }}>{k}</b> {PRICE[k].label}
                    </th>
                    <td>{PRICE[k].unit}</td>
                    {PRICE[k].v.map((x, i) => (
                      <td key={i} className={YEARS[i] === year ? "on" : undefined}>
                        {x.toLocaleString("en-US")}
                      </td>
                    ))}
                  </tr>
                  <tr className="kg">
                    <td>
                      $/kg {k}
                      <small>{PRICE[k].how}</small>
                    </td>
                    {YEARS.map((y) => (
                      <td key={y} className={y === year ? "on" : undefined}>
                        {perKg(k, y).toFixed(2)}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p>e = USGS 추정. 망간은 금속이 아니라 광석 값이라 낮게 잡혀요. 모두 해마다의 명목 달러예요(물가 보정 안 함).</p>
      </details>

      <aside className="rv-note">
        <b>들어 있는 값 ≠ 재활용 업체가 버는 돈</b>
        <span>
          업체는 되찾은 금속을 시세 전부가 아니라 일부만 받고 팔며, 수거 · 운송 · 해체 · 정제에 드는 돈을 빼야 남아요. 그 셈은 <Link href="/topics/techno-economic">12 기술경제성 분석</Link>에서 다뤄요. 이 표의 값은 그
          계산의 맨 위 한 줄, 곧 매출의 위쪽 끝이에요.
        </span>
      </aside>
    </div>
  );
}
