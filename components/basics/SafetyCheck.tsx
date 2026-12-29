"use client";

/* 실습 전 확인표 — 눌러서 표시한다. 저장하지 않는다(새로 열면 처음부터). 항목의 근거는 줄마다 붙인다. */
import { useState } from "react";
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import type { Src } from "@/components/rc/sources";

const GROUPS: { t: string; items: { q: string; why: string; src?: Src[] }[] }[] = [
  {
    t: "몸",
    items: [
      { q: "반지 · 목걸이 같은 금속을 뺐다", why: "단자에 닿으면 바로 단락돼요.", src: ["S1"] },
      { q: "정해진 보호장비를 썼다", why: "무엇을 쓸지는 다루는 배터리에 따라 달라요. 지도교수 · 안전 담당에게 확인해요.", src: ["S1"] },
    ],
  },
  {
    t: "배터리",
    items: [
      { q: "부풀거나 새거나 찌그러진 곳이 없다", why: "하나라도 있으면 쓰지 않아요.", src: ["S2", "S4"] },
      { q: "셀 전압이 2.5\u00a0V보다 높다", why: "그 아래로 내려간 셀은 충전도 사용도 하지 않아요.", src: ["S1"] },
      { q: "뜯거나 자를 계획이 없다", why: "마음대로 열거나 고치면 안 돼요.", src: ["S1"] },
    ],
  },
  {
    t: "자리",
    items: [
      { q: "동전 · 열쇠 · 클립을 치웠다", why: "단자에 닿으면 불이 나거나 터질 수 있어요.", src: ["S1"] },
      { q: "그 배터리의 전용 충전기를 쓴다", why: "충전은 실온의 실내에서 해요.", src: ["S1"] },
      { q: "햇빛과 열에서 떨어져 있다", why: "60\u00a0°C가 넘는 곳에 두면 망가지거나 불이 날 수 있어요.", src: ["S1"] },
      { q: "나가는 길과 소화기 자리를 안다", why: "나가는 길을 배터리나 짐으로 막지 않아요.", src: ["S1", "S5"] },
    ],
  },
  {
    t: "끝난 뒤",
    items: [
      { q: "다 차면 충전기에서 뺀다", why: "다 찬 뒤에도 오래 꽂아 두지 않아요.", src: ["S2", "S4"] },
      { q: "버릴 셀은 단자에 테이프를 붙인다", why: "다른 배터리나 금속과 닿지 않게 해요. 일반 쓰레기로 버리지 않아요.", src: ["S1", "S3"] },
    ],
  },
];
const TOTAL = GROUPS.reduce((n, g) => n + g.items.length, 0);

export function SafetyCheck() {
  const [on, setOn] = useState<ReadonlySet<string>>(new Set());
  const flip = (k: string) =>
    setOn((s) => {
      const n = new Set(s);
      if (!n.delete(k)) n.add(k);
      return n;
    });
  return (
    <div className="rc-panel bs-panel bs-chk">
      <div className="bs-ctl">
        <p className="n" aria-live="polite">
          <b>{on.size}</b> / {TOTAL} 확인
        </p>
        <button type="button" className="bs-cut" onClick={() => setOn(new Set())} disabled={!on.size}>
          지우기
        </button>
      </div>
      <div className="gs">
        {GROUPS.map((g) => (
          <fieldset key={g.t}>
            <legend>{g.t}</legend>
            {g.items.map((it) => (
              <div key={it.q} className="it">
                <label>
                  <input type="checkbox" checked={on.has(it.q)} onChange={() => flip(it.q)} />
                  <span>{it.q}</span>
                </label>
                <p>
                  {it.why} {it.src && <Cite src={it.src} />}
                </p>
              </div>
            ))}
          </fieldset>
        ))}
      </div>
      <p className="ft">
        <Mark kind="judgement">공식 자료를 실습에 맞게 추린 것</Mark> 학교 · 기업의 안전 수칙과 다르면 그쪽을 따르세요.
      </p>
    </div>
  );
}
