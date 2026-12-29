"use client";

/* 접어 둔 근거 목록 — 본문의 인용을 누르면 먼저 펼친 뒤 그 항목으로 간다 */
import { useEffect, useRef, type ReactNode } from "react";

export function RefsFold({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const open = () => {
      const li = location.hash.startsWith("#ref-") ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
      if (!li || !ref.current?.contains(li)) return;
      ref.current.open = true;
      li.scrollIntoView();
    };
    // 접은 뒤 같은 번호를 다시 누르면 주소가 그대로라 hashchange가 오지 않는다
    const again = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#ref-"]');
      if (a && a.getAttribute("href") === location.hash) open();
    };
    open();
    addEventListener("hashchange", open);
    document.addEventListener("click", again);
    return () => {
      removeEventListener("hashchange", open);
      document.removeEventListener("click", again);
    };
  }, []);
  return (
    <details ref={ref} className="rc-refs-fold">
      <summary>{label}</summary>
      {children}
    </details>
  );
}
