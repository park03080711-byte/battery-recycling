"use client";

/* 용어 풀이 말풍선 (design-isms 효과 28 Tooltip)
   - 본문 속 용어에 점선 밑줄. 마우스를 올리거나 · 키보드 초점을 주거나 · 손가락으로 누르면 한두 줄 풀이가 뜬다.
   - 풀이는 data/glossary 한곳에서 가져오고, '용어 모두 보기'는 참고문헌의 용어 절로 간다.
   - 버튼 + 펼침 영역(aria-expanded) 구조라 화면 낭독기에서도 열고 닫을 수 있다. Esc · 바깥 누르기 · 스크롤로 닫힌다.
   - 같은 용어는 절마다 처음 나올 때만 감싼다(쓰는 쪽에서 지킴). */
import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { TERM, termLabel, type TermId } from "@/data/glossary";

const GAP = 8;
const EDGE = 12;

export default function Term({ id, children }: { id: TermId; children?: ReactNode }) {
  const term = TERM[id];
  const tipId = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(null);
  const timer = useRef(0);
  // 누른 도구: 손가락으로 누르면 focus와 click이 연달아 와서, focus로 연 것을 click이 바로 닫지 않게 구분한다
  const via = useRef<string>("");

  const show = useCallback(() => {
    window.clearTimeout(timer.current);
    setOpen(true);
  }, []);
  const hideSoon = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(false), 140);
  }, []);
  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    setOpen(false);
    setPos(null);
  }, []);

  // 열릴 때 자리 잡기: 아래 우선, 모자라면 위. 좌우는 화면 안으로
  useLayoutEffect(() => {
    if (!open || !btn.current || !tip.current) return;
    const b = btn.current.getBoundingClientRect();
    const t = tip.current.getBoundingClientRect();
    const above = b.bottom + GAP + t.height > window.innerHeight - EDGE && b.top - GAP - t.height > EDGE;
    const left = Math.min(Math.max(EDGE, b.left + b.width / 2 - t.width / 2), window.innerWidth - t.width - EDGE);
    setPos({ left, top: above ? b.top - GAP - t.height : b.bottom + GAP, above });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        hide();
        btn.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!btn.current?.contains(n) && !tip.current?.contains(n)) hide();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", hide);
      window.removeEventListener("resize", hide);
    };
  }, [open, hide]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <span className="term">
      <button
        ref={btn}
        type="button"
        className="term-btn"
        aria-expanded={open}
        aria-controls={tipId}
        onPointerDown={(e) => {
          via.current = e.pointerType;
        }}
        onClick={() => {
          const v = via.current;
          via.current = "";
          // 마우스는 올리면 이미 열려 있으니 누르면 열린 채로, 손가락 · 키보드는 열고 닫기
          if (v === "mouse") show();
          else if (v) setOpen((o) => !o);
          else (open ? hide : show)();
        }}
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && hideSoon()}
        onFocus={() => {
          if (!via.current) show();
        }}
        onBlur={(e) => {
          if (!tip.current?.contains(e.relatedTarget as Node)) hideSoon();
        }}
      >
        {children ?? term.t}
      </button>
      <span
        ref={tip}
        id={tipId}
        className={`term-tip${pos?.above ? " above" : ""}`}
        hidden={!open}
        style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}
        onPointerEnter={show}
        onPointerLeave={(e) => e.pointerType === "mouse" && hideSoon()}
        onBlur={(e) => {
          if (!tip.current?.contains(e.relatedTarget as Node) && e.relatedTarget !== btn.current) hideSoon();
        }}
      >
        <b className="term-name">{termLabel(term)}</b>
        <span className="term-d">{term.d}</span>
        <Link className="term-all" href={`/references#term-${id}`} prefetch={false}>
          용어 모두 보기 →
        </Link>
      </span>
    </span>
  );
}
