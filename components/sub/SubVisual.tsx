"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Chevron, HomeIcon } from "../Icons";

export interface Crumb {
  label: string;
  options: { href: string; label: string; current?: boolean }[];
}

function Drop({ crumb }: { crumb: Crumb }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <div className="bc-drop" ref={ref}>
      <button aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((v) => !v)}>
        <span>{crumb.label}</span>
        <Chevron />
      </button>
      {open && (
        <ul>
          {crumb.options.map((o) => (
            <li key={o.href}>
              <Link href={o.href} aria-current={o.current ? "page" : undefined} onClick={() => setOpen(false)}>
                {o.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 하위 페이지 머리 띠 — 남색 바탕 + 3D 띠 그림(투명 배경, 오른쪽 아래) + 제목 + 경로 탐색 */
export default function SubVisual({
  en,
  big,
  crumbs,
  art,
}: {
  en: string;
  big: string;
  crumbs: Crumb[];
  art: { src: string; w: number; h: number };
}) {
  return (
    <div className="sub-visual has-art">
      <div className="sub-visual-art">
        {/* 장식 그림 — 제목 · 경로 탐색이 뜻을 전한다 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="sv-3d" src={art.src} width={art.w} height={art.h} alt="" decoding="async" fetchPriority="high" />
      </div>
      <div className="sub-visual-copy">
        <div className="en">{en}</div>
        <div className="big">{big}</div>
      </div>
      <nav className="breadcrumb" aria-label="현재 위치">
        <div className="breadcrumb-inner">
          <Link href="/" className="bc-home" aria-label="홈">
            <HomeIcon />
          </Link>
          {crumbs.map((c, i) => (
            <Drop key={i} crumb={c} />
          ))}
        </div>
      </nav>
    </div>
  );
}
