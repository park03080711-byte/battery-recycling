"use client";

/* 쓸 수 있는 전압의 범위 — 이 페이지에 나오는 전압 숫자를 한 자에 모은다. 값은 다른 그림과 같은 데이터에서 읽는다 */
import { useWidth } from "@/components/lab/useWidth";
import { Cite } from "@/components/rc/Cite";
import { CATHODES, V_GRAPHITE } from "./ion";
import { CELL_V } from "./pack";

const TOP = 4.6,
  BOT = 2.1;
export const MARKS = [
  { v: 4.2, t: "4.2 V", d: "충전을 멈추는 전압", end: true },
  { v: CATHODES.lco.v - V_GRAPHITE, t: `${(CATHODES.lco.v - V_GRAPHITE).toFixed(2)} V`, d: "재료로 계산한 평균" },
  { v: 3.6, t: "3.6 V", d: "제품에 적는 공칭 전압" },
  { v: CELL_V, t: `${CELL_V.toFixed(2)} V`, d: "그림 2-1 방전의 평균" },
  { v: 2.7, t: "2.7 V", d: "그림 2-1의 방전 끝" },
  { v: 2.5, t: "2.5 V", d: "그림 2-5 셀의 방전 한계", end: true },
];

export function VoltageWindow() {
  const [ref, W] = useWidth<HTMLDivElement>(440);
  const H = 380;
  const y = (v: number) => 8 + ((TOP - v) / (TOP - BOT)) * (H - 16);
  const x = 8,
    bw = W < 380 ? 48 : 72,
    tx = bw + 50;
  // 글자가 겹치지 않게 위에서부터 26px 넘게 벌린다
  const ty: number[] = [];
  MARKS.forEach((m, i) => ty.push(i ? Math.max(y(m.v), ty[i - 1] + 27) : y(m.v)));
  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-win">
        <div ref={ref} className="bs-stage">
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`리튬이온 셀의 전압 눈금. ${MARKS.map((m) => `${m.t} ${m.d}`).join(", ")}`}>
            <rect className="bad" x={x} y={y(TOP)} width={bw} height={y(4.2) - y(TOP)} />
            <rect className="ok" x={x} y={y(4.2)} width={bw} height={y(2.5) - y(4.2)} />
            <rect className="bad" x={x} y={y(2.5)} width={bw} height={y(BOT) - y(2.5)} />
            <rect className="edge" x={x} y={y(TOP)} width={bw} height={y(BOT) - y(TOP)} rx="4" />
            {MARKS.map((m, i) => (
              <g key={m.d}>
                <path className={m.end ? "ld end" : "ld"} d={`M${m.end ? x : x + bw - 14} ${y(m.v)} H${x + bw + 8} L${tx - 14} ${ty[i]} H${tx - 6}`} />
                <text x={tx} y={ty[i] + 5} fontSize="15" className="v">
                  {m.t}
                </text>
                <text x={tx + 58} y={ty[i] + 5} fontSize="13" className="sub">
                  {m.d}
                </text>
              </g>
            ))}
          </svg>
        </div>
        <ul>
          <li className="over">
            <b>4.2 V보다 높으면</b>
            <span>
              음극이 더 받지 못한 리튬이 표면에 금속으로 쌓이고, 양극이 불안정해져 가스가 나와요. 안쪽 압력과 열이 함께 올라요. <Cite src={["D6", 111]} />
            </span>
          </li>
          <li className="in">
            <b>그 사이</b>
            <span>
              제조사가 정한 쓸 수 있는 범위예요. 재료마다 달라서 인산철리튬(LiFePO₄) 셀은 3.65 V에서 충전을 멈춰요. <Cite src={["D9", 111]} />
            </span>
          </li>
          <li className="under">
            <b>2.5 V보다 낮으면</b>
            <span>
              훨씬 더 억지로 빼면 음극의 구리박이 녹았다가 다시 달라붙어 안에서 단락돼요. 2.5 V 바로 아래에서 곧장 생기는 일은 아니고, 실험에서는 셀의 +와 −가 뒤집힐 만큼 뺀 뒤였어요. 직렬에서는 먼저 빈 셀이 이렇게 끌려갈 수 있어서, 여유를 두고
              멈춰요. <Cite src={[110]} />
            </span>
          </li>
        </ul>
      </div>
      <figcaption>
        그림 2-2. 흑연 음극에 코발트 계열 양극을 쓴 셀 기준이에요. 가운데 세 값이 다른 것은 재는 조건이 달라서예요. 계산값은 저항이 없을 때, 공칭 전압은 제조사가 정한 대표값, 기록의 평균은 2 A를 쓰며 떨어진 전압이 들어간 값이에요. 구리 실험은 NCM 양극의 25 Ah
        셀로 했어요.
      </figcaption>
    </figure>
  );
}
