/* 그림 1-3 — 니켈 · 코발트가 없으면 무엇이 좋고 얼마나 싼가. 값은 cost.ts, 금속 덩어리 그림은 tools/cells의 nmc · lfp */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import SIZE from "@/data/basics/cells.json";
import { HEAVIER, LFP_METAL, NMC_METAL, NMC_METAL_USD, NMC_RANGE, PACK_USD, SAVE, SAVE_PCT, type Metal } from "./cost";
import { TESTS } from "./heat";

const pct = (usd: number) => `${((usd / PACK_USD.nmc) * 100).toFixed(2)}%`;
const top = (id: string) => TESTS.find((t) => t.id === id)!.max;

function Row({ id, name, what, alt, metal, usd, children }: { id: "nmc" | "lfp"; name: string; what: string; alt: string; metal: Metal[]; usd: number; children: ReactNode }) {
  return (
    <div className={`row ${id}`}>
      <div className="pic">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/basics/metal-${id}.webp`} alt={alt} width={SIZE[id][0]} height={SIZE[id][1]} loading="lazy" />
        <ul>
          {metal.map((m) => (
            <li key={m.id} style={{ "--x": `${SIZE.metal[m.id].x * 100}%` } as CSSProperties}>
              {m.ko} {Math.round(m.g)}&nbsp;g<b>{m.usd.toFixed(1)}달러</b>
            </li>
          ))}
        </ul>
      </div>
      <div className="val">
        <p className="n">
          <b>{name}</b> {what}
        </p>
        <div className="trk">
          <p className="bar" style={{ width: pct(usd) }}>
            {usd}달러
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}

const POINTS: { good: boolean; t: string; d: ReactNode }[] = [
  {
    good: true,
    t: "코발트 값이 뛰어도 괜찮아요",
    d: (
      <>
        코발트는 73&nbsp;%가 콩고민주공화국에서 나와요. <Cite src={["D3"]} /> 2025년에 수출을 막자 1년 사이 값이 두 배가 됐어요. 다만 LFP는 생산이 중국에 몰려 있어요. <Cite src={["D15"]} />
      </>
    ),
  },
  {
    good: true,
    t: "덜 타고 오래가요",
    d: (
      <>
        다 충전한 셀을 데우자 NMC는 {top("NMC")}&nbsp;°C까지 치솟고 LFP는 {top("LFP")}&nbsp;°C에 그쳤어요(<a className="bs-nw" href="#g-heat">그림 4-2</a>). <Cite src={[112]} /> 수명도 LFP가 더 길어요. <Cite src={["D16"]} />
      </>
    ),
  },
  {
    good: false,
    t: "무겁고, 재활용 값이 낮아요",
    d: (
      <>
        같은 양의 전기를 담는 팩이 약 {HEAVIER.toFixed(1)}배 무거워요. <Cite src={["D2"]} /> 한자리에 두는 ESS는 괜찮아요. <Cite src={["D16"]} /> 재활용으로 되찾을 금속값도 적어요(<Link className="bs-nw" href="/lab/recovery-value">LAB 05</Link>).
      </>
    ),
  },
];

export function LfpWhy() {
  return (
    <figure id="g-lfp" className="rc-panel bs-panel bs-lfp">
      <div className="hd">
        <h4>배터리 팩 1&nbsp;kWh의 재료와 가격</h4>
        <p>1&nbsp;kWh는 1,000&nbsp;W 전기난로를 한 시간 켜 두는 전기예요</p>
      </div>
      <div className="bs-volt">
        <div className="rows">
          <Row id="nmc" name="NMC" what="니켈 · 망가니즈 · 코발트를 쓰는 배터리" alt="니켈 덩어리와 그보다 작은 코발트 덩어리" metal={NMC_METAL} usd={PACK_USD.nmc}>
            <i className="mt" style={{ width: pct(NMC_METAL_USD) }} aria-hidden="true" />
            <p className="mt-t">이 가운데 니켈 · 코발트 값 약 {Math.round(NMC_METAL_USD)}달러</p>
          </Row>
          <Row id="lfp" name="LFP" what="그 자리에 철과 인을 쓰는 배터리" alt="니켈 덩어리보다 조금 큰 철 덩어리" metal={LFP_METAL} usd={PACK_USD.lfp}>
            <p className="gap" style={{ width: pct(SAVE) }}>
              {SAVE}달러 싸요
            </p>
          </Row>
        </div>
        <div className="bs-volt-r">
          <p className="big">
            약 <b>{SAVE_PCT}</b>&nbsp;% 싸요
          </p>
          <p>
            {PACK_USD.nmc} − {PACK_USD.lfp} = <b>{SAVE}달러</b>
          </p>
          <p className="mks">
            <Mark kind="public">팩 가격: 공개 데이터 BNEF 2025</Mark>
            <Mark kind="recalc">금속값: 재계산</Mark>
          </p>
          <p className="d">
            모두 니켈 · 코발트가 빠진 덕은 아니에요. 금속값만 따지면 약 {Math.round(NMC_METAL_USD)}달러예요. 나머지에는 중국의 대량생산과 경쟁, 무게를 덜 따지는 ESS용 팩이 많다는 점이 섞여 있어요. <Cite src={["D14", "D15"]} />
          </p>
        </div>
      </div>
      <ul className="pts">
        {POINTS.map((x) => (
          <li key={x.t}>
            <h4>
              <small className={x.good ? "ok" : "no"}>{x.good ? "좋은 점" : "약한 점"}</small> {x.t}
            </h4>
            <p>{x.d}</p>
          </li>
        ))}
      </ul>
      <figcaption>
        그림 1-3. 금속 덩어리는 팩 1&nbsp;kWh의 양극에 든 무게를 같은 눈금으로 그린 것이에요(리튬 · 망가니즈 · 인은 뺐어요). 값은 2025년 평균 시세로 다시 계산했고, NMC 종류에 따라 니켈 · 코발트 값은 {NMC_RANGE.map((x) => Math.round(x)).join("~")}달러예요. <Cite src={["D2", "D3"]} /> 팩 가격은 2025년 조사에서 전기차와 ESS를 모두 합친 평균이에요. 2026년 조사에서도 LFP 팩이 88달러로 가장 쌌어요. <Cite src={["D14"]} /> IEA는 2025년의 차이를 40&nbsp;%가 넘는다고 봤어요. <Cite src={["D15"]} />
      </figcaption>
    </figure>
  );
}
