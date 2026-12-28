/* 헷갈리기 쉬운 것 — 질문만 보이고 누르면 답이 펼쳐진다. 브라우저 기본 details라 키보드 · 페이지 안 찾기가 그대로 된다 */
import type { ReactNode } from "react";

export function Faq({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className="bs-qa">
      {items.map((x) => (
        <details key={x.q}>
          <summary>{x.q}</summary>
          <div className="a">{x.a}</div>
        </details>
      ))}
    </div>
  );
}
