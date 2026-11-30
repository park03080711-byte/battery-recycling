"use client";

/* 숫자 굴러 올라가기 (design-isms 효과 52 Number Ticker)
   - 처음 그릴 때부터 최종값이 들어 있고, 굴리기 전까지 최종값을 그대로 둔다
     (전체 화면 캡처 · 인쇄처럼 스크롤 없이 찍어도 0이 찍히지 않게).
   - 처음부터 화면에 보이는 숫자는 움직이지 않는다. 화면 밖에 있던 숫자만, 가장자리가 들어오는 순간 0 → 최종값 (0.7초).
   - "60~80", "−21~+22", "616/616"처럼 숫자 부분만 굴리고 단위 · 기호는 그대로.
   - 화면 낭독기는 처음부터 최종값만 읽는다. '동작 줄이기'면 움직이지 않는다. */
import { useEffect, useRef } from "react";

type Part = { t: string } | { n: number; dec: number; comma: boolean };

function split(s: string): Part[] {
  const out: Part[] = [];
  let last = 0;
  for (const m of s.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    if (m.index! > last) out.push({ t: s.slice(last, m.index) });
    const raw = m[0];
    const dot = raw.indexOf(".");
    out.push({ n: Number(raw.replace(/,/g, "")), dec: dot < 0 ? 0 : raw.length - dot - 1, comma: raw.includes(",") });
    last = m.index! + raw.length;
  }
  if (last < s.length) out.push({ t: s.slice(last) });
  return out;
}

function render(parts: Part[], k: number) {
  return parts
    .map((p) => {
      if ("t" in p) return p.t;
      const v = p.n * k;
      const s = p.dec ? v.toFixed(p.dec) : String(Math.round(v));
      return p.comma ? Number(s).toLocaleString("en-US", { minimumFractionDigits: p.dec, maximumFractionDigits: p.dec }) : s;
    })
    .join("");
}

export default function Ticker({ value, ms = 700 }: { value: string; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const parts = split(value);
    if (!parts.some((p) => "n" in p)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let first = true;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (first) {
        first = false;
        // 처음부터 보이는 숫자는 그대로 둔다
        if (e.isIntersecting) io.disconnect();
        return;
      }
      if (!e.isIntersecting) return;
      io.disconnect();
      el.textContent = render(parts, 0);
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / ms);
        el.textContent = render(parts, 1 - Math.pow(1 - p, 3));
        if (p < 1) raf = requestAnimationFrame(step);
        else el.textContent = value;
      };
      raf = requestAnimationFrame(step);
    });
    // 인쇄할 때는 언제나 최종값
    const done = () => {
      cancelAnimationFrame(raf);
      el.textContent = value;
    };
    window.addEventListener("beforeprint", done);
    io.observe(el);
    return () => {
      io.disconnect();
      window.removeEventListener("beforeprint", done);
      done();
    };
  }, [value, ms]);
  return (
    <>
      <span ref={ref} className="tick" aria-hidden="true">
        {value}
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}
