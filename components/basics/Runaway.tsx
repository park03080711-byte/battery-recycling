"use client";

/* 열폭주 — 4-1: 온도를 고르면 셀 속(미리 렌더한 그림, tools/heat)이 그 단계로 바뀐다. 4-2: 실제로 데워 본 셀을 같은 온도 눈금에 놓는다 */
import { useState, type CSSProperties } from "react";
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import scene from "@/data/basics/heat-scene.json";
import { STEPS, TESTS, T_AXIS, pace } from "./heat";

/* 단계 이름표가 가리키는 자리 */
const SPOT = ["sei", "sei", "hole", "o2", "hole"] as const;
/* 이름표(위에서 10 px, 높이 약 27 px)에서 가리킬 곳까지 내려오는 선 */
const lead = (g: keyof typeof scene, k: "sei" | "hole" | "o2") => `max(0px, calc(${scene[g][k][1]} * 1cqh - 45px))`;
const pos = (g: keyof typeof scene, k: "sei" | "hole" | "o2" | "neg" | "sep" | "pos") => scene[g][k][0];
const vars = (k: "sei" | "hole" | "o2" | "neg" | "sep" | "pos") => ({ "--x": `${pos("wide", k)}%`, "--xs": `${pos("nar", k)}%` }) as CSSProperties;
const pct = (t: number) => `${(t / T_AXIS) * 100}%`;

export function Runaway() {
  const [k, setK] = useState(0);
  const s = STEPS[k];
  return (
    <>
      <figure className="rc-panel bs-panel bs-tr" data-k={k}>
        <div className="top">
          <div className="loop" role="img" aria-label="열이 난다, 안쪽 반응이 빨라진다, 열이 더 난다. 다시 처음으로 돌아가 되풀이된다">
            <span>열이 난다</span>
            <i>→</i>
            <span>안쪽 반응이 빨라진다</span>
            <i>→</i>
            <span>열이 더 난다</span>
            <i>↺</i>
          </div>
          <p>
            <b>생기는 열이 빠져나가는 열보다 많아지는 순간</b>부터 이 고리가 멈추지 않아요. 이것이 열폭주예요. <Cite src={[111]} />
          </p>
        </div>
        <div className="bs-seg" role="group" aria-label="셀의 온도">
          {STEPS.map((x, i) => (
            <button key={x.b} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
              {x.b} <small>{x.s}</small>
            </button>
          ))}
        </div>
        <div className="body">
          <div className="pic" role="img" aria-label={`${s.t}의 셀 속 그림. 왼쪽 음극, 가운데 분리막, 오른쪽 양극. ${s.h}. ${s.d}`}>
            {STEPS.map((x, i) => (
              <picture key={x.b} className={i === k ? "on" : undefined}>
                <source media="(max-width: 700px)" srcSet={`/basics/heat-${i}-s.webp`} width={900} height={734} />
                <img src={`/basics/heat-${i}.webp`} alt="" width={1500} height={677} loading="lazy" />
              </picture>
            ))}
            <span className="nm" style={vars("neg")}>
              음극
            </span>
            <span className="nm" style={vars("sep")}>
              분리막
            </span>
            <span className="nm" style={vars("pos")}>
              양극
            </span>
            <span key={k} className="tag" style={{ ...vars(SPOT[k]), "--lead": lead("wide", SPOT[k]), "--leads": lead("nar", SPOT[k]) } as CSSProperties}>
              {s.tag}
            </span>
          </div>
          <div className="say" aria-live="polite">
            <p className="t">{s.t}</p>
            <h4>{s.h}</h4>
            <p>
              {s.d} <Cite src={[...s.src]} />
            </p>
          </div>
        </div>
        <figcaption>그림 4-1. 그림 1-1의 셀 속이 뜨거워지는 모습을 그린 개념도예요. 시작 온도는 재료 · 충전 정도 · 데우는 속도에 따라 달라요. 안에서 단락되면 앞 단계를 건너뛰고 갑자기 뜨거워지기도 해요.</figcaption>
      </figure>

      <figure id="g-heat" className="rc-panel bs-panel bs-arc">
        <div className="hd">
          <h4>실제로 데워 본 18650 셀 세 가지</h4>
          <Mark kind="paper" chip>
            학술 문헌 KIT 2017
          </Mark>
        </div>
        <div className="rows" role="table" aria-label="다 충전한 18650 셀을 데운 실험의 온도" style={{ "--t0": pct(80), "--t1": pct(150) } as CSSProperties}>
          <div className="hr" role="row">
            <span role="columnheader">양극 재료</span>
            <span role="columnheader" className="ax">
              <span className="sr-only">셀 온도</span>
              <em style={{ left: pct(80) }} aria-hidden="true">
                그림 4-1의 네 단계
              </em>
            </span>
            <span role="columnheader">가장 빠르게 오를 때</span>
          </div>
          {TESTS.map((x) => (
            <div key={x.id} className="r" role="row">
              <span role="cell" className="n">
                <b>{x.id}</b>
                <small>{x.ko}</small>
              </span>
              <span role="cell" className="trk">
                <i style={{ left: pct(x.on), width: pct(x.max - x.on), backgroundSize: `${((T_AXIS - x.on) / (x.max - x.on)) * 100}% 100%` }} aria-hidden="true" />
                <strong style={{ left: pct(x.max) }}>
                  <span className="sr-only">{x.on}&nbsp;°C에서 스스로 뜨거워지기 시작해 최고 </span>
                  {x.max}&nbsp;°C
                </strong>
              </span>
              <span role="cell" className="p">
                {pace(x.rate)}
              </span>
            </div>
          ))}
          <div className="sc" aria-hidden="true">
            <span />
            <span className="ax">
              {[0, 200, 400, 600, 800].map((t) => (
                <em key={t} style={{ left: pct(t) }}>
                  {t}
                  {t === 800 ? "\u00a0°C" : ""}
                </em>
              ))}
            </span>
            <span />
          </div>
        </div>
        <p className="why">
          셋 다 <b>90&nbsp;°C쯤</b>부터 스스로 뜨거워지기 시작했어요. LMO 셀은 90~130&nbsp;°C에서 1분에 0.1&nbsp;°C도 오르지 않다가, 225&nbsp;°C를 넘자 1분에 100&nbsp;°C 넘게 치솟았어요. <Cite src={[112]} /> 느리게 오르는 앞쪽에서 알아차려야 막을 시간이 있어요.
        </p>
        <figcaption>그림 4-2. 막대의 왼쪽 끝은 스스로 뜨거워지기 시작한 온도, 오른쪽 끝은 가장 뜨거웠을 때예요. 다 충전한 셀을 5&nbsp;°C씩 데우고 기다리면서 스스로 뜨거워지는지 본 실험이에요. 다른 셀이나 조건에서는 끝 온도가 900&nbsp;°C 가까이 오를 수도 있어요. <Cite src={[111]} /></figcaption>
      </figure>
    </>
  );
}
