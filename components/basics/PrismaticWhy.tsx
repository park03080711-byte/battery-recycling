/* 그림 3-2 — 각형의 좋은 점과 약한 점이 왜 생기는지 원통형(왼쪽)과 나란히 놓고 본다.
   말로만 들어도 떠오르도록 각형 = 우유팩, 원통형 = 음료 캔 하나로 비유한다. 그림은 tools/cells의 fit · push · cool */
import Link from "next/link";
import type { ReactNode } from "react";
import { Cite } from "@/components/rc/Cite";
import SIZE from "@/data/basics/cells.json";
import { CORE, PACK, SWELL, mm, pct } from "./why";

type Item = { id: "fit" | "push" | "cool"; good: boolean; t: string; alt: string; cyl: string; pri: string; key: [string, string][]; why: ReactNode; so: ReactNode; real: ReactNode };

const ITEMS: Item[] = [
  {
    id: "fit",
    good: true,
    t: "꽉 들어차요",
    alt: "같은 크기의 상자 두 개. 원통형 셀을 담은 상자는 셀 사이가 비어 있고, 각형 셀을 담은 상자는 빈틈이 거의 없다",
    cyl: "사이가 빈다",
    pri: "꽉 찬다",
    key: [["gap", "빈틈"]],
    why: <>우유팩은 상자에 꽉 차지만, 캔은 둥글어서 사이가 비어요. 각형 셀도 면끼리 맞닿아 빈자리가 거의 없어요. <Cite src={["D7"]} /></>,
    so: "같은 크기의 상자에 셀을 더 빽빽이 넣어요.",
    real: <>전기차 모듈의 부피에서 셀이 차지한 몫은 각형 · 파우치형이 평균 {pct(PACK.flat)}, 원통형이 {pct(PACK.cyl)}였어요. <Cite src={[109]} /></>,
  },
  {
    id: "push",
    good: false,
    t: "옆면이 부풀어요",
    alt: "가운데 높이에서 자른 두 셀. 원통형은 미는 힘을 고르게 받아 둥근 모양 그대로이고, 각형은 넓은 옆면의 가운데가 밀려 나와 그 자리에 가스가 차 있다",
    cyl: "모양 그대로",
    pri: "옆면이 불룩",
    key: [["gas", "가스"], ["was", "새것일 때의 옆면"]],
    why: <>상한 우유팩은 옆면이 빵빵해져요. 각형 셀도 오래 쓰면 속에 가스가 조금씩 차서 넓은 옆면이 밀려 나와요. 둥근 캔은 사방으로 고르게 버텨서 모양이 그대로예요. <Cite src={["D7", 113]} /></>,
    so: <>셀을 나란히 세우고 양 끝에서 판으로 눌러 묶어요. <Link href="/anatomy?part=module">해부도의 모듈</Link>에서 그 판을 볼 수 있어요.</>,
    real: <>70&nbsp;Ah 각형 셀의 가운데 두께가 새 셀은 {mm(SWELL.fresh)}, {SWELL.cycles.toLocaleString("en-US")}번 쓴 셀은 {mm(SWELL.used)}였어요. <Cite src={[113]} /></>,
  },
  {
    id: "cool",
    good: false,
    t: "가운데가 늦게 식어요",
    alt: "가운데 높이에서 잘라 온도를 색으로 나타낸 두 묶음. 원통형은 셀 사이로 바람이 지나가고, 붙여 쌓은 각형은 가운데가 가장 뜨겁다",
    cyl: "틈으로 식는다",
    pri: "가운데가 뜨겁다",
    key: [["air", "바람 · 냉각수"], ["hot", "뜨거움"]],
    why: <>우유팩을 붙여 쌓으면 가운데 것이 가장 늦게 시원해져요. 각형 셀도 두껍고 서로 붙어 있어 가운데 열이 나올 길이 멀어요. 캔은 사이로 바람이 지나가요. <Cite src={["D7", 114]} /></>,
    so: <>평평한 면에 냉각판을 대서 식혀요. <Cite src={[115]} /></>,
    real: <>95&nbsp;Ah 각형 셀은 천천히 쓸 때도 속이 겉보다 {CORE.diff}&nbsp;°C까지 높았고, 과충전 실험에서는 속에 넣은 센서가 겉보다 {CORE.lead}초 먼저 위험을 알아챘어요. <Cite src={[114]} /></>,
  },
];

export function PrismaticWhy() {
  return (
    <figure className="bs-why">
      <ul>
        {ITEMS.map((x) => (
          <li key={x.id}>
            <div className="pic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/basics/why-${x.id}.webp`} alt={x.alt} width={SIZE[x.id][0]} height={SIZE[x.id][1]} loading="lazy" />
              <p className="two">
                <span>
                  <b>원통형</b> {x.cyl}
                </span>
                <span>
                  <b>각형</b> {x.pri}
                </span>
              </p>
              <ul className="key">
                {x.key.map(([k, t]) => (
                  <li key={k} className={`k-${k}`}>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <h4>
              <small className={x.good ? "ok" : "no"}>{x.good ? "좋은 점" : "약한 점"}</small> {x.t}
            </h4>
            <p className="why">{x.why}</p>
            <dl>
              <div>
                <dt>그래서</dt>
                <dd>{x.so}</dd>
              </div>
              <div>
                <dt>실제로</dt>
                <dd>{x.real}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <figcaption>
        그림 3-2. 위에서 내려다본 개념도예요. 부푼 정도는 실제로 잰 비율로 그렸고, 온도의 색은 어디가 더 뜨거운지만 나타내요. 모듈에서 셀이 차지한 몫은 2010~2019년에 나온 전기차 25종을 조사한 값이에요.
      </figcaption>
    </figure>
  );
}
