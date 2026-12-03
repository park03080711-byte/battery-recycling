"use client";
/* 1절 실험 과정 — 데스크톱은 일곱 단계를 모두 펼치고, 좁은 화면(≤720px)에선 위 진행 막대로 한 단계씩 본다.
   '모두 펼치기'를 누르면 좁은 화면에서도 전부 보인다. */
import { useState, type ReactNode } from "react";

export type Step = { tag: string; title: string; did: ReactNode; issue: ReactNode; fix: ReactNode; result: string };

export function ProcessSteps({ steps }: { steps: Step[] }) {
  const [cur, setCur] = useState(0);
  const [all, setAll] = useState(false);
  const go = (i: number) => setCur(Math.max(0, Math.min(steps.length - 1, i)));
  return (
    <div className={all ? "lab-proc" : "lab-proc tabbed"}>
      <div className="lab-proc-nav">
        <ol aria-label="실험 단계 고르기">
          {steps.map((st, i) => (
            <li key={st.title}>
              <button type="button" aria-current={!all && cur === i ? "step" : undefined} className={i < cur ? "past" : undefined} onClick={() => go(i)} aria-label={`${i + 1}단계 ${st.tag} — ${st.title}`}>
                <b>{i + 1}</b>
                <span>{st.tag}</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="lab-proc-all" aria-pressed={all} onClick={() => setAll((a) => !a)}>
          {all ? "한 단계씩" : "모두 펼치기"}
        </button>
      </div>
      <ol className="lab-steps">
        {steps.map((st, i) => (
          <li key={st.title} className={cur === i ? "on" : undefined}>
            <span className="no" aria-hidden="true">
              {i + 1}
            </span>
            <div className="body">
              <p className="head">
                <span className="tag">{st.tag}</span>
                <b>{st.title}</b>
                <span className="res">{st.result}</span>
              </p>
              <p className="did">{st.did}</p>
              <div className="pf">
                <div className="pb">
                  <span className="k">막힌 곳</span>
                  {st.issue}
                </div>
                <span className="arr" aria-hidden="true">
                  →
                </span>
                <div className="fx">
                  <span className="k">푼 방법</span>
                  {st.fix}
                </div>
              </div>
              <p className="lab-proc-pager">
                <button type="button" className="lab-btn sm" onClick={() => go(i - 1)} disabled={i === 0}>
                  ← 이전
                </button>
                <span className="lab-mono">
                  {i + 1} / {steps.length}
                </span>
                <button type="button" className="lab-btn sm primary" onClick={() => go(i + 1)} disabled={i === steps.length - 1}>
                  다음 단계 →
                </button>
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
