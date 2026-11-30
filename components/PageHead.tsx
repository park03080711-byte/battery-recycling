/* 밝은 페이지 머리 — 주제 · 실험실 머리(rc-head)와 같은 짜임으로 소개 · 주제 한눈에 · 참고문헌 · 404를 잇는다.
   경로 → 칩(영문 표지 + 페이지 이름) → 제목 한 번 → 부제 | 오른쪽에 아이소 그림 · 설명 · 표제란. */
import Link from "next/link";
import type { ReactNode } from "react";
import TitleBlock, { type TbRow } from "./TitleBlock";

type Crumb = { href?: string; label: string };

export default function PageHead({
  crumbs,
  en,
  name,
  title,
  tag,
  lead,
  art,
  no,
  rows,
}: {
  crumbs: Crumb[];
  en: string;
  name: string;
  title: ReactNode;
  tag?: ReactNode;
  lead?: ReactNode;
  art?: { src: string; w: number; h: number };
  no: string;
  rows: TbRow[];
}) {
  return (
    <div className="rc">
      <header className="rc-head ph">
        <div className="rc-wrap">
          <nav className="rc-crumb" aria-label="현재 위치">
            <ol>
              {crumbs.map((c) => (
                <li key={c.label} aria-current={c.href ? undefined : "page"}>
                  {c.href ? <Link href={c.href}>{c.label}</Link> : c.label}
                </li>
              ))}
            </ol>
          </nav>
          <div className="rc-hero">
            <div className="rc-title">
              <p className="rc-meta">
                <span className="rc-chip">
                  <b>{en}</b> {name}
                </span>
              </p>
              <h1>{title}</h1>
              {tag && <p className="rc-tag">{tag}</p>}
            </div>
            <div className="rc-hero-side">
              {art && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="ph-art" src={art.src} width={art.w} height={art.h} alt="" decoding="async" fetchPriority="high" />
              )}
              {lead && <p className="rc-lead">{lead}</p>}
              <TitleBlock no={no} rows={rows} />
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}
