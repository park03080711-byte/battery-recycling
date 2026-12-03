"use client";
/* 4. 얼마나 되찾나 — 공정 · 기준을 고르면 원소마다 되찾는 몫(칠한 칸)과 잃는 몫(빗금)이 바뀐다 */
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import { ELS, EL_INFO, PROCS, elementsG, fmtG, procById, recoveredG, sumG } from "./data";
import { EL_COLOR, useValue } from "./state";

const KIND = { recalc: "recalc", assumed: "assumed", policy: "policy" } as const;
const KIND_T = { recalc: "재계산", assumed: "가정", policy: "정책 · 규정" } as const;

export function RecoveryFlow() {
  const { chem, proc, setProc } = useValue();
  const e = elementsG(chem);
  const r = recoveredG(chem, proc);
  const p = procById(proc);
  const max = Math.max(...ELS.map((k) => e[k]));
  const tot = sumG(e),
    got = sumG(r);
  return (
    <div className="rv-flow">
      <div className="rv-fig-bar">
        <div className="rv-procs" role="radiogroup" aria-label="회수 공정 · 기준">
          {PROCS.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={proc === x.id} className={proc === x.id ? "on" : undefined} onClick={() => setProc(x.id)}>
              {x.ko}
            </button>
          ))}
        </div>
        <span className="rv-marks">
          <Mark kind={KIND[p.kind]}>{KIND_T[p.kind]}</Mark>
          {p.src.length > 0 && <Cite src={p.src} />}
        </span>
      </div>
      <p className="rv-how" aria-live="polite">
        {p.how}
      </p>

      <ul className="rv-rows">
        {ELS.map((k) => {
          const has = e[k] >= 0.05;
          const rate = p.rate[k];
          return (
            <li key={k} className={has ? undefined : "none"} style={{ ["--c" as string]: EL_COLOR[k] }}>
              <span className="rv-row-el">
                <b>{k}</b>
                {EL_INFO[k].ko}
              </span>
              <span className="rv-row-bar" aria-hidden="true">
                <span className="track" style={{ width: `${(e[k] / max) * 100}%` }}>
                  <i className="got" style={{ width: `${rate * 100}%` }} />
                </span>
              </span>
              <span className="rv-row-v">
                {has ? (
                  <>
                    <b>{fmtG(r[k])} g</b> / {fmtG(e[k])} g<em className={rate === 0 ? "zero" : undefined}>{Math.round(rate * 100)} %</em>
                  </>
                ) : (
                  <span className="dim">없음</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="rv-total">
        <span>
          되찾는 금속 <b>{fmtG(got)} g</b> / 들어 있던 {fmtG(tot)} g
        </span>
        <span className="rv-total-bar" aria-hidden="true">
          <i style={{ width: `${(got / tot) * 100}%` }} />
        </span>
        <em>{Math.round((got / tot) * 100)} %</em>
      </div>
      <p className="rv-key">
        <span>
          <i className="got" />
          되찾는 몫
        </span>
        <span>
          <i className="lost" />
          잃거나 셈하지 않는 몫
        </span>
        {proc === "pyro" && e.Li > 0 && <span className="rv-warn">리튬 0 % — 건식만으로는 EU 2027 리튬 목표(50 %)를 맞출 수 없어요.</span>}
      </p>
    </div>
  );
}
