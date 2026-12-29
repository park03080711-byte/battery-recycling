"use client";

/* 작동원리 — 충전 · 방전을 누르면 리튬 이온은 셀 안으로, 전자는 바깥 길로 간다.
   움직임 줄이기 설정이면 미끄러지지 않고 한 칸씩 넘어간다. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IonStage } from "./IonStage";
import { N_ION, arrived } from "./ion";
import { Range } from "./Range";

type Mode = "discharge" | "charge";
const FULL_MS = 9000;

/* 화학식 — 아래첨자를 유니코드 글자(ₓ ₆)로 쓰면 글꼴에 없어 깨지므로 태그로 쓴다 */
const X = <i>x</i>;
const LIC = (
  <>
    Li<sub>{X}</sub>C<sub>6</sub>
  </>
);
const LCO = (
  <>
    LiCoO<sub>2</sub>
  </>
);
const LCO_X = (
  <>
    Li<sub>1−{X}</sub>CoO<sub>2</sub>
  </>
);
const MOVE = (
  <>
    {X}Li<sup>+</sup> + {X}e<sup>−</sup>
  </>
);

const SAY: Record<Mode, { ion: string; el: string; en: string; neg: [string, ReactNode]; pos: [string, ReactNode] }> = {
  discharge: {
    ion: "음극의 흑연 층에서 빠져나와 분리막을 지나 양극으로 들어가요.",
    el: "분리막을 지나지 못해 바깥 전선으로 돌아가요. 가는 길에 전구를 켜요.",
    en: "리튬이 더 단단히 붙는 양극으로 옮겨 가며 에너지가 나와요. 그래서 저절로 일어나요.",
    neg: ["전자를 내놓는다 (산화)", <>{LIC} → 6C + {MOVE}</>],
    pos: ["전자를 받는다 (환원)", <>{LCO_X} + {MOVE} → {LCO}</>],
  },
  charge: {
    ion: "양극에서 밀려 나와 분리막을 지나 음극의 흑연 층 사이로 들어가요.",
    el: "충전기가 양극에서 끌어내 바깥 전선으로 음극까지 밀어 올려요.",
    en: "단단히 붙어 있던 리튬을 떼어 내야 하니 바깥에서 에너지를 넣어 줘야 해요.",
    neg: ["전자를 받는다 (환원)", <>6C + {MOVE} → {LIC}</>],
    pos: ["전자를 내놓는다 (산화)", <>{LCO} → {LCO_X} + {MOVE}</>],
  },
};

export function IonCell() {
  const [mode, setMode] = useState<Mode>("discharge");
  const [p, setP] = useState(0.62);
  const [playing, setPlaying] = useState(false);
  const pRef = useRef(p);
  useEffect(() => {
    pRef.current = p;
  }, [p]);

  useEffect(() => {
    if (!playing) return;
    const dir = mode === "charge" ? 1 : -1;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const move = (d: number) => {
      const v = Math.min(1, Math.max(0, pRef.current + dir * d));
      pRef.current = v;
      setP(v);
      if (v === (dir > 0 ? 1 : 0)) setPlaying(false); // 도착점에서만 멈춘다(출발점은 아님)
    };
    if (still) {
      const step = () => move(1 / N_ION);
      const first = requestAnimationFrame(step); // 첫 칸은 기다리지 않고 바로
      const id = window.setInterval(step, 900);
      return () => {
        cancelAnimationFrame(first);
        window.clearInterval(id);
      };
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      move(Math.min(60, Math.max(0, now - last)) / FULL_MS); // 첫 프레임 시각은 last보다 이를 수 있다
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, mode]);

  const run = (m: Mode, clicks: number) => {
    if (clicks > 1) return; // 두 번 누름의 둘째 클릭이 곧바로 멈추지 않게
    if (playing && m === mode) return setPlaying(false);
    // 누를 때마다 처음부터 — 방전은 100 %에서, 충전은 0 %에서
    pRef.current = m === "discharge" ? 1 : 0;
    setP(pRef.current);
    setMode(m);
    setPlaying(true);
  };

  const dis = mode === "discharge";
  const say = SAY[mode];
  const inNeg = arrived(p);

  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-btns" role="group" aria-label="움직여 보기">
          <button type="button" className="is-dis" aria-pressed={dis} onClick={(e) => run("discharge", e.detail)}>
            {playing && dis ? "멈춤" : "방전"}
            <small>전기를 쓴다</small>
          </button>
          <button type="button" className="is-chg" aria-pressed={!dis} onClick={(e) => run("charge", e.detail)}>
            {playing && !dis ? "멈춤" : "충전"}
            <small>전기를 넣는다</small>
          </button>
        </div>
        <label className="bs-range">
          <span>
            충전 정도 <b>{Math.round(p * 100)}&nbsp;%</b>
          </span>
          <Range
            min={0}
            max={100}
            value={Math.round(p * 100)}
            aria-valuetext={`${Math.round(p * 100)}퍼센트, 음극에 도착한 리튬 ${inNeg}개`}
            onChange={(e) => {
              setPlaying(false);
              setP(Number(e.target.value) / 100);
            }}
          />
        </label>
      </div>

      <div className="bs-ion">
        <IonStage p={p} dis={dis} />

        <div className="bs-ion-r">
          <dl className="bs-say" aria-live="polite">
            <div className="k-li">
              <dt>리튬 이온</dt>
              <dd>{say.ion}</dd>
            </div>
            <div className="k-el">
              <dt>전자</dt>
              <dd>{say.el}</dd>
            </div>
            <div className="k-en">
              <dt>에너지</dt>
              <dd>{say.en}</dd>
            </div>
          </dl>
          <div className="bs-eq">
            <div>
              <span>음극</span>
              <b>{say.neg[1]}</b>
              <small>{say.neg[0]}</small>
            </div>
            <div>
              <span>양극</span>
              <b>{say.pos[1]}</b>
              <small>{say.pos[0]}</small>
            </div>
          </div>
        </div>
      </div>
      <figcaption>그림 1-1. 재료의 결정 구조를 본뜬 개념도예요. 음극의 회색 공은 탄소, 양극의 빨간 공은 산소, 팔면체 가운데는 코발트예요. 원자의 크기 · 층 간격 · 이온의 개수와 속도는 보기 쉽게 정한 것이고, 흐린 공은 충전해도 양극에 남는 리튬이에요.</figcaption>
    </figure>
  );
}
