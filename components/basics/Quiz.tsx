"use client";

/* 확인 문제 — 고르면 바로 맞고 틀림과 까닭을 보여 준다. 처음 고른 답만 점수에 넣는다. */
import { useState } from "react";
import { QUIZ } from "./quizData";

export function Quiz() {
  const [pick, setPick] = useState<Record<string, number>>({});
  const done = Object.keys(pick).length;
  const score = QUIZ.filter((q) => pick[q.id] === q.ok).length;
  return (
    <div className="bs-quiz">
      <ol>
        {QUIZ.map((q, i) => {
          const p = pick[q.id];
          const shown = p !== undefined;
          return (
            <li key={q.id}>
              <h3 id={`q-${q.id}`}>
                <span>{i + 1}</span>
                {q.q}
              </h3>
              <div role="group" aria-labelledby={`q-${q.id}`} className="as">
                {q.a.map((a, k) => (
                  <button key={a} type="button" disabled={shown} className={shown ? (k === q.ok ? "is-ok" : k === p ? "is-no" : "") : ""} onClick={() => setPick((s) => ({ ...s, [q.id]: k }))}>
                    {a}
                    {shown && k === q.ok && <em>정답</em>}
                    {shown && k === p && k !== q.ok && <em>고른 답</em>}
                  </button>
                ))}
              </div>
              <p className="why" aria-live="polite">
                {shown && (
                  <>
                    <b>{p === q.ok ? "맞았어요." : "아쉬워요."}</b> {q.why} <a href={q.to}>{q.toT} 다시 보기</a>
                  </>
                )}
              </p>
            </li>
          );
        })}
      </ol>
      <div className="res" aria-live="polite">
        <p>{done < QUIZ.length ? `${QUIZ.length}문제 가운데 ${done}문제를 풀었어요.` : score === QUIZ.length ? `${score}문제 모두 맞았어요.` : `${QUIZ.length}문제 가운데 ${score}문제를 맞았어요.`}</p>
        {done > 0 && (
          <button type="button" className="bs-cut" onClick={() => setPick({})}>
            처음부터 다시
          </button>
        )}
      </div>
    </div>
  );
}
