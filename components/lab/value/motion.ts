"use client";
/* LAB 05 움직임 — 값이 바뀌면 이전 값에서 새 값으로 굴러간다(design-isms 효과 Number Ticker).
   처음 그릴 때는 최종값 그대로(캡처 · 인쇄에 0이 찍히지 않게). '동작 줄이기'면 바로 바뀐다. */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (k: number) => 1 - Math.pow(1 - k, 3);

/** 숫자 여러 개를 한꺼번에 굴린다 */
export function useTweenVec(target: number[], ms = 480): number[] {
  const [v, setV] = useState(target);
  const cur = useRef(target);
  const key = target.map((x) => x.toFixed(4)).join(",");
  useEffect(() => {
    const to = key.split(",").map(Number);
    const from = cur.current.length === to.length ? cur.current : to;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = reduced() ? 1 : Math.min(1, (now - t0) / ms);
      const x = to.map((b, i) => from[i] + (b - from[i]) * ease(k));
      cur.current = x;
      setV(x);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);
  return v;
}

/** 처음 나타날 때 0에서 굴러 올라간다(머리의 시료 꼬리표용). 서버 그림 · 동작 줄이기에서는 최종값 */
export function useRollIn(target: number[], ms = 900, delay = 200): number[] {
  const [v, setV] = useState(target);
  const key = target.join(",");
  useEffect(() => {
    if (reduced()) return;
    const to = key.split(",").map(Number);
    let raf = 0;
    const t0 = performance.now() + delay;
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / ms));
      setV(to.map((b) => b * ease(k)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, ms, delay]);
  return v;
}

/** 라디오 묶음의 화살표 키 이동 — 고르면 그 버튼으로 포커스도 옮긴다 */
export function radioKeys<T extends string>(e: KeyboardEvent<HTMLElement>, ids: T[], cur: T, set: (id: T) => void) {
  const i = ids.indexOf(cur);
  let j = -1;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % ids.length;
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + ids.length) % ids.length;
  else if (e.key === "Home") j = 0;
  else if (e.key === "End") j = ids.length - 1;
  if (j < 0) return;
  e.preventDefault();
  set(ids[j]);
  const btns = e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
  btns[j]?.focus();
}
