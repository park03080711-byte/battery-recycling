"use client";
/* 머리 오른쪽 카드 — 실험대 규모와 도전 과제 진행(이 브라우저 기록) */
import { MISSIONS, useDone } from "./SimMissions";

export function SimHeroCard({ parts, envs, cards }: { parts: number; envs: number; cards: number }) {
  const done = useDone();
  return (
    <aside className="sim-herocard" aria-label="실험대 요약과 도전 과제">
      <dl className="sim-herocard-nums">
        <div>
          <dt>부품</dt>
          <dd>{parts}</dd>
        </div>
        <div>
          <dt>환경</dt>
          <dd>{envs}</dd>
        </div>
        <div>
          <dt>규칙 카드</dt>
          <dd>{cards}</dd>
        </div>
      </dl>
      <div className="sim-herocard-m">
        <p>
          <b>도전 과제</b>
          <span className="lab-mono">
            {done.length} / {MISSIONS.length}
          </span>
        </p>
        <ol>
          {MISSIONS.map((m) => (
            <li key={m.id} className={done.includes(m.id) ? "on" : undefined}>
              <i aria-hidden="true">{done.includes(m.id) ? "✓" : ""}</i>
              {m.title}
            </li>
          ))}
        </ol>
        <a className="lab-btn sm primary" href="#sim-missions">
          과제 보러 가기 ↓
        </a>
      </div>
    </aside>
  );
}
