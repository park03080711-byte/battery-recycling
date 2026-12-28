"use client";

/* 차례 띠 — 머리 아래에 붙어 따라오며 지금 읽는 절을 알려 준다 */
import { useEffect, useState } from "react";

export type SectionItem = { id: string; t: string; s: string };

export function SectionBar({ items }: { items: readonly SectionItem[] }) {
  const [on, setOn] = useState("");
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let cur = "";
      for (const { id } of items) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) cur = id;
      }
      setOn(cur);
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [items]);
  return (
    <nav className="bs-bar" aria-label="이 페이지 차례">
      <ol className="rc-wrap">
        {items.map((x, i) => (
          <li key={x.id}>
            <a href={`#${x.id}`} aria-label={`${i + 1} ${x.t}`} aria-current={on === x.id ? "location" : undefined}>
              <i>{i + 1}</i>
              <span className="lg">{x.t}</span>
              <span className="sm">{x.s}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
