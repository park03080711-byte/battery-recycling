"use client";

/* 쓸 수 있는 전압의 범위 — 멀티미터로 셀을 재는 장면. 바탕은 미리 렌더한 그림(tools/meter), 화면 숫자만 SVG로 얹는다.
   눈금의 값은 다른 그림과 같은 데이터에서 읽는다 */
import { useState, type ReactNode } from "react";
import { Cite } from "@/components/rc/Cite";
import scene from "@/data/basics/meter.json";
import { CATHODES, V_GRAPHITE } from "./ion";
import { CELL_V } from "./pack";

const LO = 2.0,
  HI = 4.6;
const MAX = 4.2,
  MIN = 2.5;
const two = (v: number) => Math.round(v * 100) / 100;
const at = (v: number) => ((v - LO) / (HI - LO)) * 100;

type Mark = { v: number; t: string; s: string; d: string; left?: boolean };
/** 눈금 위의 값(낮은 쪽부터). left = 글자를 눈금 왼쪽에 둔다 */
export const MARKS: Mark[] = [
  { v: MIN, t: "2.5\u00a0V", s: "방전 한계", d: "제조사가 정한 방전의 끝이에요(Molicel P28A 셀). 여기까지가 써도 되는 범위예요.", left: true },
  { v: 2.7, t: "2.7\u00a0V", s: "그림 2-1의 방전 끝", d: "그림 2-1의 실험이 방전을 멈춘 전압이에요. 한계보다 조금 위에서 멈췄어요." },
  { v: two(CELL_V), t: `${CELL_V.toFixed(2)} V`, s: "그림 2-1의 평균", d: "2\u00a0A를 쓰는 동안 잰 값의 평균이에요. 저항 때문에 떨어진 전압이 들어 있어 낮게 나와요.", left: true },
  { v: 3.6, t: "3.6\u00a0V", s: "공칭 전압", d: "제조사가 제품에 적는 대표값이에요. 쓰는 동안 실제 전압은 이 값의 위아래로 움직여요." },
  { v: two(CATHODES.lco.v - V_GRAPHITE), t: `${(CATHODES.lco.v - V_GRAPHITE).toFixed(2)} V`, s: "재료로 계산한 평균", d: "그림 1-2에서 두 전극의 차이로 구한 값이에요. 저항이 없을 때라서 실제로 쓸 때보다 높아요." },
  { v: MAX, t: "4.2\u00a0V", s: "충전 끝", d: "충전기가 더 올리지 않고 붙잡는 전압이에요. 여기까지가 가득 찬 상태예요." },
];

type State = "over" | "in" | "under";
const PRE: { id: State; t: string; v: number }[] = [
  { id: "over", t: "과충전", v: 4.35 },
  { id: "in", t: "정상 범위", v: 3.6 },
  { id: "under", t: "과방전", v: 2.2 },
];
const SAY: Record<State, { t: string; d: ReactNode }> = {
  over: {
    t: "4.2\u00a0V보다 높으면",
    d: (
      <>
        음극이 더 받지 못한 리튬이 표면에 금속으로 쌓이고, 양극이 불안정해져 가스가 나와요. 안쪽 압력과 열이 함께 올라요. <Cite src={["D6", 111]} />
      </>
    ),
  },
  in: {
    t: "쓸 수 있는 범위",
    d: (
      <>
        제조사가 정한 범위예요. 재료마다 달라서 인산철리튬(LiFePO₄) 셀은 3.65&nbsp;V에서 충전을 멈춰요. <Cite src={["D9", 111]} />
      </>
    ),
  },
  under: {
    t: "2.5\u00a0V보다 낮으면",
    d: (
      <>
        훨씬 더 억지로 빼면 구리박이 녹았다가 다시 달라붙어 안에서 단락돼요. 바로 생기는 일은 아니고, 실험에서는 +와 −가 뒤집힐 만큼 뺀 뒤였어요. 직렬에서는 먼저 빈 셀이 이렇게 끌려갈 수 있어서, 여유를 두고 멈춰요. <Cite src={[110]} />
      </>
    ),
  },
};

/* ── 멀티미터 화면: 일곱 조각 숫자. 화면 좌표 236 × 112를 그림 속 네 귀퉁이에 맞춘다 ── */
const IW = 1200,
  IH = 660;
const [p0, p1, , p3] = scene.lcd.map(([x, y]) => [x * IW, y * IH]);
const FIT = [(p1[0] - p0[0]) / 236, (p1[1] - p0[1]) / 236, (p3[0] - p0[0]) / 112, (p3[1] - p0[1]) / 112, p0[0], p0[1]].map((n) => n.toFixed(4)).join(" ");
const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
const DW = 36,
  DH = 66,
  T = 8;
const bar = (x: number, y: number) => `M${x + 2} ${y}l${T / 2} ${-T / 2}h${DW - 4 - T}l${T / 2} ${T / 2}l${-T / 2} ${T / 2}h${-(DW - 4 - T)}z`;
const post = (x: number, y: number) => `M${x} ${y + 2}l${T / 2} ${T / 2}v${DH / 2 - 4 - T}l${-T / 2} ${T / 2}l${-T / 2} ${-T / 2}v${-(DH / 2 - 4 - T)}z`;
const PATH: Record<string, string> = { a: bar(0, 0), g: bar(0, DH / 2), d: bar(0, DH), f: post(0, 0), e: post(0, DH / 2), b: post(DW, 0), c: post(DW, DH / 2) };

function Lcd({ v }: { v: number }) {
  const [a, b, c] = v.toFixed(2).replace(".", "");
  return (
    <svg viewBox={`0 0 ${IW} ${IH}`} data-v={v.toFixed(2)} aria-hidden="true">
      <g transform={`matrix(${FIT})`}>
        <rect width="236" height="112" fill="#becbb9" />
        {[a, b, c].map((ch, i) => (
          <path key={i} transform={`translate(${26 + i * 53 + (i ? 6 : 0)} 23)`} d={[...SEG[ch]].map((k) => PATH[k]).join("")} />
        ))}
        <rect x="69" y="85" width="8" height="8" />
        <text x="196" y="93" fontSize="28">
          V
        </text>
        <text x="196" y="34" fontSize="15">
          DC
        </text>
      </g>
    </svg>
  );
}

/* ── 속을 확대한 그림(개념도) ── */
const ROWS = [18, 46, 74, 102];
const SLOT = ROWS.slice(0, 3).flatMap((y) => [62, 100, 138].map((x) => [x, y + 14]));
function Zoom({ st, v }: { st: State; v: number }) {
  const n = st === "over" ? 9 : st === "under" ? 0 : Math.round(((v - MIN) / (MAX - MIN)) * 9);
  const label = { over: "음극 표면에 금속 리튬이 쌓이고 양극에서 가스가 나온다", in: `음극의 흑연 층 사이에 리튬이 들어 있다. 전압이 높을수록 많다`, under: "더 억지로 빼면 음극의 구리박이 녹아 분리막을 지나 쌓인다" }[st];
  return (
    <div className="bs-zm">
      <svg viewBox="0 0 440 150" role="img" aria-label={`셀 속 확대 개념도: ${label}`}>
        <rect className="cu" x="8" y="8" width="16" height="106" />
        <rect className="neg" x="24" y="8" width="140" height="106" />
        <rect className="pos" x="282" y="8" width="134" height="106" />
        <rect className="al" x="416" y="8" width="16" height="106" />
        {ROWS.map((y) => (
          <g key={y}>
            <line className="ln" x1="30" x2="160" y1={y} y2={y} />
            <line className="pl" x1="288" x2="412" y1={y} y2={y} />
          </g>
        ))}
        <line className="sp" x1="222" x2="222" y1="8" y2="114" />
        {SLOT.slice(0, n).map(([x, y]) => (
          <circle key={`${x}-${y}`} className="li" cx={x} cy={y} r="7.5" />
        ))}
        {st === "over" && (
          <>
            <path className="met" d="M164 14c10-2 18 4 15 11 9 3 9 12 1 14 11 2 12 13 2 16 8 3 9 12-1 14 10 3 9 14 0 15 6 6 3 15-6 15l-11 3z" />
            {[
              [270, 32, 6],
              [258, 56, 8],
              [272, 82, 5],
              [250, 94, 4],
            ].map(([x, y, r]) => (
              <circle key={y} className="gas" cx={x} cy={y} r={r} />
            ))}
          </>
        )}
        {st === "under" && (
          <>
            <path className="pit" d="M24 20c-9 0-11 8-4 11zM24 48c-13-2-13 12-3 13zM24 84c-10-2-12 10-2 12z" />
            {[
              [176, 40, 3.5],
              [188, 70, 3],
              [198, 50, 4],
              [206, 62, 5],
              [214, 54, 6],
              [222, 62, 7],
              [232, 55, 6],
              [243, 61, 6],
              [254, 55, 6],
              [265, 60, 6],
              [275, 56, 6],
            ].map(([x, y, r]) => (
              <circle key={x} className="cu" cx={x} cy={y} r={r} />
            ))}
          </>
        )}
        <text x="94" y="136" textAnchor="middle" className={st === "over" ? "t-red" : undefined}>
          {st === "over" ? "음극 · 금속 리튬" : "음극"}
        </text>
        <text x="222" y="136" textAnchor="middle" className={st === "under" ? "t-red" : undefined}>
          {st === "under" ? "더 뺐을 때: 녹은 구리" : "분리막"}
        </text>
        <text x="349" y="136" textAnchor="middle" className={st === "over" ? "t-red" : undefined}>
          {st === "over" ? "양극 · 가스" : "양극"}
        </text>
      </svg>
    </div>
  );
}

export function VoltageWindow() {
  const [v, setV] = useState(3.6);
  const st: State = v > MAX ? "over" : v < MIN ? "under" : "in";
  const mark = MARKS.find((m) => Math.abs(m.v - v) < 0.005);
  const lim = `var(--b-red-bg)`;
  return (
    <figure className="rc-panel bs-panel">
      <div className={`bs-mt ${st}`}>
        <div className="pic">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/basics/meter-900.webp" srcSet="/basics/meter-900.webp 900w, /basics/meter-1800.webp 1800w" sizes="(max-width: 860px) 92vw, 740px" width={1800} height={990} alt="멀티미터의 빨간 탐침을 18650 셀의 + 단자에, 검은 탐침을 − 단자에 댄 그림. 셀 옆면을 열어 구리박 · 흑연 · 분리막 · 양극 · 알루미늄박이 감긴 속을 보인다" loading="lazy" />
          <Lcd v={v} />
        </div>
        <div>
          <div className="bs-seg" role="group" aria-label="셀의 상태">
            {PRE.map((x) => (
              <button key={x.id} type="button" aria-pressed={st === x.id} onClick={() => setV(x.v)}>
                {x.t}
              </button>
            ))}
          </div>
          <p className="big">
            {v.toFixed(2)} <small>V</small>
          </p>
          <div className="say" aria-live="polite">
            <b>{mark ? mark.s : SAY[st].t}</b>
            <p>{mark ? mark.d : SAY[st].d}</p>
          </div>
          <Zoom st={st} v={v} />
        </div>
      </div>
      <div className="bs-ru">
        <div className="track" style={{ background: `linear-gradient(90deg, ${lim} ${at(MIN)}%, var(--b-li) ${at(MIN)}% ${at(MAX)}%, ${lim} ${at(MAX)}%)`, boxShadow: "inset 0 0 0 1.5px var(--b-wire)" }} />
        <input type="range" min={LO} max={HI} step={0.01} value={v} onChange={(e) => setV(Number(e.target.value))} aria-label="셀 전압" aria-valuetext={`${v.toFixed(2)} V, ${mark?.s ?? SAY[st].t}`} />
        <ol>
          {MARKS.map((m) => (
            <li key={m.t} className={m.left ? "l" : undefined} style={{ left: `${at(m.v)}%` }}>
              <button type="button" aria-pressed={mark === m} onClick={() => setV(m.v)}>
                <b>{m.t}</b>
                {m.s}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <figcaption>
        그림 2-2. 흑연 음극에 코발트 계열 양극을 쓴 셀 기준이에요. 셀 단면과 확대 그림은 구조를 보이기 위한 것으로, 실제 셀은 자르거나 뜯으면 안 돼요. 확대 그림의 리튬 개수는 실제 비율이 아니에요. 구리가 녹는 실험은 NCM 양극의 25&nbsp;Ah 셀로 했어요.
      </figcaption>
    </figure>
  );
}
