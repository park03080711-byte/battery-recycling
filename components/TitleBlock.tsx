/* 표제란 — 도면 오른쪽 아래의 표제란처럼, 모든 페이지 머리에 같은 칸으로 '무슨 도면인지 · 무엇을 근거로 · 언제 기준'을 적는다.
   첫 칸은 도면 번호(주제 05 · LAB 01 · REF …). 좁으면 칸이 다음 줄로 넘어간다. */
import type { ReactNode } from "react";

export type TbRow = { k: string; v: ReactNode };

export default function TitleBlock({ no, rows, label = "도면 정보" }: { no: string; rows: TbRow[]; label?: string }) {
  return (
    <dl className="tblock" aria-label={label}>
      <div className="tb-no">
        <dt>도면</dt>
        <dd>{no}</dd>
      </div>
      {rows.map((r) => (
        <div key={r.k}>
          <dt>{r.k}</dt>
          <dd>{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}
