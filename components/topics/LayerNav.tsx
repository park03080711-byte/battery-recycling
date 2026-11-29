"use client";

/* '주제 한눈에' — 배너 아래에 붙어 따라오는 층위 바로가기. 지금 보고 있는 층위를 표시한다(스크롤 위치 기준).
   머리 메뉴에서 /topics#support처럼 들어오면 그 층위가 켜진 채로 도착한다. */
import { useEffect, useRef, useState } from "react";

export default function LayerNav({ items }: { items: { id: string; no: string; label: string; range: string; color: string }[] }) {
  const [cur, setCur] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  /* 폰에서 막대가 가로로 넘칠 때 켜진 층위가 보이도록 막대만 옆으로 민다 */
  useEffect(() => {
    const ul = list.current;
    const a = ul?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!ul || !a) return;
    const left = a.offsetLeft - ul.offsetLeft;
    if (left < ul.scrollLeft || left + a.offsetWidth > ul.scrollLeft + ul.clientWidth) ul.scrollTo({ left: left - 16, behavior: "smooth" });
  }, [cur]);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    const pick = () => {
      // 머리 메뉴 + 이 막대 아래 기준선을 지난 마지막 층위
      const line = 84 + 56 + 24;
      let on: string | null = null;
      for (const el of els) if (el.getBoundingClientRect().top <= line) on = el.id;
      setCur(on);
    };
    const first = requestAnimationFrame(pick);
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
    };
  }, [items]);

  return (
    <nav className="layer-nav" aria-label="층위 바로가기">
      <ul ref={list}>
        {items.map((i) => (
          <li key={i.id} style={{ ["--layer" as string]: i.color }}>
            <a href={`#${i.id}`} aria-current={cur === i.id ? "location" : undefined}>
              <b>{i.no}</b>
              <span className="t">{i.label}</span>
              <span className="r">{i.range}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
