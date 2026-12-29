import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Term from "@/components/Term";
import TitleBlock from "@/components/TitleBlock";
import { IonCell } from "@/components/basics/IonCell";
import { ChargeCycle } from "@/components/basics/ChargeCycle";
import { CRate } from "@/components/basics/CRate";
import { CD, CV_FILL, EFF, T_CHG, T_DIS, vAtFill } from "@/components/basics/charge";
import { CellShapes } from "@/components/basics/CellShapes";
import { PackBuilder } from "@/components/basics/PackBuilder";
import { CELL_V } from "@/components/basics/pack";
import { Hazards } from "@/components/basics/Hazards";
import { SafetyCheck } from "@/components/basics/SafetyCheck";
import { SectionBar } from "@/components/basics/SectionBar";
import { Faq } from "@/components/basics/Faq";
import { LoadDrop } from "@/components/basics/LoadDrop";
import { ColdCurves } from "@/components/basics/ColdCurves";
import { Gauges } from "@/components/basics/Gauges";
import { NASA, cellById } from "@/components/lab/soh/data";
import { VoltageWindow } from "@/components/basics/VoltageWindow";
import { Runaway } from "@/components/basics/Runaway";
import { CATHODES, V_GRAPHITE } from "@/components/basics/ion";
import { VoltageGap } from "@/components/basics/VoltageGap";
import { Cite } from "@/components/rc/Cite";
import { RefsSection } from "@/components/rc/kit";
import "../basics.css";

export const metadata: Metadata = {
  title: "배터리 기초",
  description: "리튬이온 배터리는 어떻게 전기를 내고 다시 담을까. 충전 · 방전을 눌러 리튬 이온과 전자가 움직이는 길을 따라가고, 실제 셀의 충전 기록 · 내부 저항과 온도 · 직렬과 병렬 · 실습 전 안전 확인표까지 네 절로 배운다.",
};

const B5 = cellById("B0005");
const pct = (v: number) => Math.round(v * 100);
const cvMin = Math.round(CD.cvAt / 60);

const PARTS = [
  { k: "neg", t: "음극", m: "흑연 + 구리박", d: "충전할 때 들어온 리튬을 흑연 층 사이에 담아 둬요." },
  { k: "sep", t: "분리막", m: "구멍 뚫린 얇은 필름", d: "두 전극이 닿지 않게 막고, 리튬 이온만 지나가게 해요. 전자는 못 지나가요." },
  { k: "ely", t: "전해액", m: "리튬염을 녹인 용매", d: "리튬 이온이 다니는 길이에요. 전자는 통하지 않아서 바깥으로 돌아가요." },
  { k: "pos", t: "양극", m: "리튬 금속 산화물 + 알루미늄박", d: "리튬이 처음부터 들어 있는 곳이에요. 어떤 재료냐가 전압과 값을 좌우해요." },
];

const INDEX = [
  { id: "h-work", t: "작동원리", s: "원리" },
  { id: "h-charge", t: "충전과 방전", s: "충전·방전" },
  { id: "h-pack", t: "셀 → 모듈 → 팩", s: "셀·팩" },
  { id: "h-safe", t: "안전 수칙", s: "안전" },
];

/* LAB 01 기준값은 app/lab/ess-monitoring의 판정표(주의 · 경고)와 같다 */
const SUM = [
  { t: "전압", a: "한계 안에 있는지, 얼마나 남았는지", b: "전류가 흐르면 낮게 나오고, 가운데가 완만해 남은 양을 정확히 알기 어려워요", c: "4.30\u00a0V 아래 주의, 4.0\u00a0V 아래 경고" },
  { t: "전류", a: "드나든 양(SOC)과 셀 안에서 나는 열", b: "센서의 작은 오차도 오래 더하면 커져요", c: "23\u00a0mA부터 주의, 27\u00a0mA부터 경고" },
  { t: "온도", a: "열이 쌓이고 있는지, 저항이 커지는 추위인지", b: "겉에서 재므로 셀 속보다 늦게 올라요", c: "처음보다 2\u00a0°C 오르면 주의, 3\u00a0°C 오르면 경고" },
];

const STACK = [
  { img: "detail_cell", href: "/anatomy?part=cell", t: "셀", n: "1장", d: "에너지가 저장되는 가장 작은 단위" },
  { img: "one_module", href: "/anatomy?part=module", t: "모듈", n: "셀 24장", d: "셀을 묶어 눌러 주고, 전압 · 온도를 재는 보드를 단 덩어리" },
  { img: "pack_open", href: "/anatomy", t: "팩", n: "모듈 8개 · 셀 192장", d: "모듈에 BMS · 차단 장치 · 냉각판 · 케이스를 더한 완성품" },
];

export default function BatteryBasicsPage() {
  return (
    <div className="rc bs">
      <main id="main">
        <header className="rc-head">
          <div className="rc-wrap">
            <nav className="rc-crumb" aria-label="현재 위치">
              <ol>
                <li>
                  <Link href="/">홈</Link>
                </li>
                <li aria-current="page">배터리 기초</li>
              </ol>
            </nav>
            <div className="rc-hero">
              <div className="rc-title">
                <p className="rc-meta">
                  <span className="rc-chip">
                    <b>1주차</b> 기초
                  </span>
                </p>
                <h1>배터리 기초</h1>
                <p className="rc-tag">배터리는 어떻게 전기를 낼까</p>
              </div>
              <div className="rc-hero-side">
                <p className="rc-lead">ESS를 지켜보려면 <b>전압 · 전류 · 온도</b>가 무엇을 말해 주는지 알아야 해요. 그 바탕이 되는 배터리의 원리를 봐요. 충전과 방전은 리튬이 두 전극 사이를 오가는 일이에요.</p>
                <TitleBlock
                  no="기초 01"
                  rows={[
                    { k: "성격", v: "개념 설명" },
                    { k: "예로 든 셀", v: "흑연 | LiCoO₂" },
                    { k: "근거", v: "논문 · 공개 데이터 · 공식 안내" },
                  ]}
                />
              </div>
            </div>
          </div>
        </header>
        <SectionBar items={INDEX} />

        <div className="rc-wrap">
          <section className="rc-sec" aria-labelledby="h-work">
            <h2 id="h-work" className="rc-h2">
              <span>1</span>작동원리
            </h2>
            <p>
              방전하면 리튬이 음극에서 양극으로, 충전하면 양극에서 음극으로 옮겨 가요. 이때 리튬 이온은 <b>셀 안</b>으로, 전자는 <b>바깥 전선</b>으로 길이 갈려요. 바깥으로 도는 전자의 흐름이 우리가 쓰는
              전기예요. <Cite src={[108, "D4"]} />
            </p>
            <IonCell />

            <h3 className="bs-h3">부품마다 하는 일</h3>
            <ul className="bs-parts">
              {PARTS.map((x) => (
                <li key={x.k} className={`p-${x.k}`}>
                  <b>{x.t}</b>
                  <small>{x.m}</small>
                  <span>{x.d}</span>
                </li>
              ))}
            </ul>
            <p className="bs-go">
              실제 모양이 궁금하면 <Link href="/anatomy?part=cell">해부도의 파우치 셀</Link>과 <Link href="/lab/remaining-life">LAB 04의 18650 셀 분해도</Link>를 보세요.
            </p>

            <h3 className="bs-h3">전압은 왜 생기나</h3>
            <p>
              같은 리튬이라도 붙는 재료에 따라 붙는 힘이 달라요. 흑연에는 느슨하게, 양극 재료에는 단단하게 붙어요. 그 차이가 전자를 밀어내는 힘, 곧 전압이 돼요. <Cite src={[108]} />
            </p>
            <p>
              높은 곳의 물이 낮은 곳으로 흐르려는 것과 비슷해요. 높이 차이가 전압, 흐르는 물의 양이 전류예요. 전선을 끊으면 전자가 갈 길이 없고, 이온도 전자 없이 혼자 계속 갈 수 없어서 함께 멈춰요. 그래서 스위치를 켰을 때만 전기가 나와요.
            </p>
            <VoltageGap />

            <p className="bs-key">
              <b>한 줄 정리</b>
              <span>리튬이 양극으로 가려는 힘이 전압이고, 이온과 전자의 길이 갈리기 때문에 그 힘을 전기로 꺼내 쓸 수 있어요.</span>
            </p>

            <h3 className="bs-h3">헷갈리기 쉬운 것</h3>
            <Faq
              items={[
                { q: "전압을 식으로 쓰면 어떻게 되나요?", a: <p>V = −ΔG ÷ (n·F)예요. 리튬이 옮겨 가며 내놓는 에너지(−ΔG)를 옮겨 간 전하량(n·F)으로 나눈 값이에요. 리튬은 하나에 전자 하나라 n = 1이고, 그림 1-2의 3.84&nbsp;V는 리튬 1몰에 약 {Math.round((CATHODES.lco.v - V_GRAPHITE) * 96.485)}&nbsp;kJ이에요. <Cite src={[108]} /></p> },
                { q: "방전하면 리튬이 없어지나요?", a: <p>아니요, 자리만 옮겨요. 다만 오래 쓰면 일부가 음극 표면의 막(<Term id="sei">SEI</Term>)에 갇혀 오갈 수 있는 리튬이 줄어요. 이것이 노화의 한 원인이에요.</p> },
                { q: "100\u00a0% 충전하면 양극이 텅 비나요?", a: <p>아니요. LiCoO₂는 리튬을 절반 넘게 남겨 두도록 충전 전압의 위쪽 끝을 정해요. 더 빼면 양극 구조가 불안정해져요. <Cite src={[108]} /></p> },
                { q: "전류와 전자는 같은 방향으로 흐르나요?", a: <p>반대예요. 전류의 방향은 양전하가 움직이는 쪽으로 약속했는데, 전선 속에서 실제로 움직이는 것은 음전하인 전자예요. 그래서 방전할 때 전자는 음극에서 나와 양극으로, 전류는 양극에서 나와 음극으로 흐른다고 말해요. 멀티미터나 전류 센서의 + 방향은 전류 기준이에요. <Cite src={["D12"]} /></p> },
                { q: "충전할 때는 음극과 양극이 뒤바뀌나요?", a: <p>이름은 그대로예요. 우리말 음극 · 양극은 전위가 낮은 쪽 · 높은 쪽을 뜻해요. 바뀌는 것은 어느 쪽에서 산화가 일어나느냐예요.</p> },
              ]}
            />
          </section>

          <section className="rc-sec" aria-labelledby="h-charge">
            <h2 id="h-charge" className="rc-h2">
              <span>2</span>충전과 방전
            </h2>
            <p>
              충전기는 처음부터 끝까지 같은 힘으로 밀어 넣지 않아요. 앞에서는 <b>전류</b>를, 뒤에서는 <b>전압</b>을 붙잡아요. 이것을 정전류 · 정전압(CC-CV) 충전이라고 해요. 아래는 실제 셀 하나를 채우고 비운
              기록이에요. 그래프를 짚어 보세요. <Cite src={["D1"]} />
            </p>
            <ChargeCycle />

            <h3 className="bs-h3">기록에서 읽을 수 있는 것</h3>
            <ul className="bs-find">
              <li>
                <b>{pct(CV_FILL)}&nbsp;%</b>
                <span>
                  처음 {cvMin}분에 넣은 양이에요. 남은 {100 - pct(CV_FILL)}&nbsp;%를 채우는 데 {Math.round((T_CHG - CD.cvAt) / 60)}분이 더 걸렸어요. 끝으로 갈수록 느린 이유가 정전압 구간이에요.
                </span>
              </li>
              <li>
                <b>{(vAtFill(0.9) - vAtFill(0.2)).toFixed(1)}&nbsp;V</b>
                <span>
                  90&nbsp;%에서 20&nbsp;%까지 쓰는 동안 떨어진 전압이에요. 가운데가 이렇게 완만해서 전압만으로는 남은 양(<Term id="soc">SOC</Term>)을 알기 어렵고, 드나든 전류를 함께 세요.
                </span>
              </li>
              <li>
                <b>{pct(EFF)}&nbsp;%</b>
                <span>
                  넣은 에너지 {CD.charge.wh.toFixed(2)}&nbsp;Wh 가운데 돌려받은 {CD.discharge.wh.toFixed(2)}&nbsp;Wh의 비율이에요. 셀 안의 저항 때문에 넣을 때는 전압이 높아지고 쓸 때는 낮아지는데, 그 차이는 대부분 열이 돼요(그림 2-4).
                </span>
              </li>
            </ul>

            <h3 className="bs-h3">왜 4.2&nbsp;V와 2.5&nbsp;V에서 멈출까</h3>
            <p>
              셀에는 넘으면 안 되는 전압이 위아래로 정해져 있어요. 멀티미터로 셀의 +와 −를 재는 장면이에요. 눈금을 움직이거나 숫자를 눌러 보세요. 이 페이지에 나오는 전압이 모두 이 눈금 위에 있어요.
            </p>
            <VoltageWindow />

            <h3 className="bs-h3">얼마나 빨리 — C-rate</h3>
            <p>
              같은 2&nbsp;A라도 작은 셀에는 세고 큰 셀에는 약해요. 그래서 전류를 용량에 견줘 말해요. 1시간에 다 쓰는 전류가 1C, 30분이면 2C예요. 위 기록은 정격 2&nbsp;Ah 셀이라 충전이 0.75C, 방전이 1C예요.{" "}
              <Cite src={["D5"]} />
            </p>
            <CRate />
            <p className="bs-go">
              계산대로면 1C는 60분이지만 위 기록에서는 {Math.round(T_DIS / 60)}분 만에 비었어요. 이 셀에서 실제로 나온 용량이 정격 2&nbsp;Ah보다 적은 {CD.discharge.capacity.toFixed(2)}&nbsp;Ah였기 때문이에요. 셀이 늙으면 이 시간이 더
              짧아져요. <Link href="/lab/remaining-life">LAB 04에서 168회까지 이어 보기</Link>
            </p>

            <h3 className="bs-h3">전류를 많이 쓰면 전압이 떨어진다</h3>
            <p>
              셀 안에도 저항이 있어요. 전류가 흐르면 전압의 일부를 셀이 스스로 먹고, 그만큼 열이 나요. 그래서 바깥에서 잰 전압은 전류가 없을 때보다 늘 낮아요. <Cite src={["D12", "D5"]} />
            </p>
            <LoadDrop />

            <h3 className="bs-h3">추운 날 빨리 닳는 까닭</h3>
            <p>
              추우면 내부 저항이 커져요. 잃어버린 용량은 아니어서, 다시 따뜻해지면 돌아와요. 같은 셀을 온도만 바꿔 꺼내 쓴 곡선이에요. <Cite src={["D10", "D9"]} />
            </p>
            <ColdCurves />

            <h3 className="bs-h3">100&nbsp;%인데 왜 금방 닳을까 — SOC · DOD · SOH</h3>
            <p>
              화면의 100&nbsp;%는 <b>지금 담을 수 있는 만큼</b> 찼다는 뜻이에요. 셀이 늙으면 그 그릇이 작아져요. 남은 양과 그릇의 크기는 따로 봐야 해요. <Cite src={["D5", "D1"]} />
            </p>
            <Gauges caps={B5.cap} rated={NASA.ratedAh} />
            <p className="bs-go">
              그릇이 작아지는 과정과 까닭은 <Link href="/lab/remaining-life">LAB 04 잔존수명</Link>에서 이어져요.
            </p>

            <p className="bs-key">
              <b>한 줄 정리</b>
              <span>전압은 정해진 범위 안에서만 써요. 그 값은 남은 양 · 전류 · 온도에 따라 함께 움직이므로 전압 하나만 보고 판단할 수 없어요.</span>
            </p>

            <h3 className="bs-h3">헷갈리기 쉬운 것</h3>
            <Faq
              items={[
                { q: "전류를 두 배로 하면 충전이 두 배 빨라지나요?", a: <p>그렇지 않아요. 4.2&nbsp;V에 더 일찍 닿을 뿐, 뒤의 정전압 구간이 길어져서 끝나는 시각은 많이 당겨지지 않아요. <Cite src={["D6"]} /></p> },
                { q: "빨리 충전하면 왜 안 좋다고 하나요?", a: <p>음극이 리튬을 미처 받지 못하면 층 사이로 들어가지 못한 리튬이 표면에 금속으로 쌓여요. 추울 때 더 그래요. 용량이 줄고 노화가 빨라지는 원인이 돼요. <Cite src={[53, 106]} /></p> },
                { q: "조금 쓰고 충전해도 한 번 쓴 것으로 세나요?", a: <p>쓴 양을 더해서 세요. 첫날 75&nbsp;%를 쓰고 채운 뒤 다음 날 25&nbsp;%를 쓰면 합쳐서 100&nbsp;%, 한 번(1사이클)이에요. <Cite src={["D13"]} /></p> },
                { q: "추운 날 충전해도 되나요?", a: <p>꺼내 쓰는 것보다 충전이 더 위험해요. 일반 리튬이온 셀은 0&nbsp;°C 아래에서 충전하면 리튬이 음극 표면에 금속으로 쌓여 성능과 안전이 영구히 나빠져요. 그림 2-5의 셀도 방전은 −40&nbsp;°C부터, 충전은 0&nbsp;°C부터만 허용해요. <Cite src={["D11", "D9"]} /></p> },
                { q: "다 찼는데 계속 꽂아 두면 더 들어가나요?", a: <p>더 넣으면 안 돼요. 리튬이온 셀은 넘치는 전기를 받아 줄 곳이 없어서, 다 차면 충전기가 전류를 끊어야 해요. <Cite src={["D6"]} /></p> },
              ]}
            />
          </section>

          <section className="rc-sec" aria-labelledby="h-pack">
            <h2 id="h-pack" className="rc-h2">
              <span>3</span>셀 → 모듈 → 팩
            </h2>
            <p>
              셀 하나는 공칭 {CELL_V.toFixed(1)}&nbsp;V쯤이라 전기차나 ESS를 움직이기엔 부족해요. 그래서 셀을 묶어 모듈을, 모듈을 묶어 팩을 만들어요. 아래는 이 사이트 해부도의 예시 팩이에요.
            </p>
            <ol className="bs-stack">
              {STACK.map((x) => (
                <li key={x.t}>
                  <Link href={x.href}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/anatomy/${x.img}-1200.webp`} alt={`${x.t} 렌더 그림`} width={1200} height={675} loading="lazy" />
                    <b>
                      {x.t} <small>{x.n}</small>
                    </b>
                    <span>{x.d}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <p className="bs-go">
              누르면 해부도로 가요. 해부도의 팩은 정비 중인 모습이라 모듈 8개 자리 가운데 7개만 들어 있어요. <Link href="/anatomy">3D로 층층이 분해해 보기</Link>
            </p>

            <p className="bs-go">
              팩에 들어가는 <Term id="bms">BMS</Term>는 셀의 전압과 온도, 팩의 전류를 재다가 한계를 벗어나면 전류를 끊는 장치예요. 2절의 4.2&nbsp;V와 2.5&nbsp;V를 실제로 지키는 역할이에요. 자세한 내용은 2주차에 다룰 예정이에요.
            </p>

            <h3 className="bs-h3">셀 모양 세 가지</h3>
            <p>속 재료가 같아도 담는 그릇이 달라요. 그릇에 따라 쌓는 법, 식히는 법, 나중에 뜯는 법까지 달라져요.</p>
            <CellShapes />

            <h3 className="bs-h3">직렬과 병렬</h3>
            <p>
              셀을 한 줄로 이으면(직렬) <b>전압</b>이 더해지고, 나란히 묶으면(병렬) <b>용량</b>이 더해져요. 96S2P는 병렬 2개짜리 묶음을 96개 직렬로 이었다는 뜻이에요. <Cite src={["D8"]} />
            </p>
            <PackBuilder />

            <p className="bs-key">
              <b>한 줄 정리</b>
              <span>직렬은 전압을, 병렬은 용량을 키워요. 직렬에서는 가장 약한 셀이 전체를 정하므로 셀마다 지켜봐야 해요.</span>
            </p>

            <h3 className="bs-h3">헷갈리기 쉬운 것</h3>
            <Faq
              items={[
                { q: "직렬로 이으면 에너지가 더 많아지나요?", a: <p>같은 셀 수라면 어떻게 이어도 에너지는 같아요. 위에서 직렬 4개와 병렬 4개를 번갈아 눌러 보세요. 달라지는 것은 전압과 용량의 몫이에요.</p> },
                { q: "Ah와 Wh는 어떻게 다른가요?", a: <p>Ah는 꺼낼 수 있는 전기의 양, Wh는 그 전기로 할 수 있는 일의 양이에요. Wh = 전압 × Ah라서, 같은 1&nbsp;Ah라도 3&nbsp;V면 3&nbsp;Wh, 4&nbsp;V면 4&nbsp;Wh예요. 전압이 다른 배터리끼리는 Wh로 견줘야 해요. <Cite src={["D5"]} /></p> },
                { q: "팩의 상태는 셀들의 평균인가요?", a: <p>아니요. 직렬에서는 가장 약한 셀이 정해요. 먼저 비고 먼저 차서 나머지까지 멈추게 하니까요. 그래서 셀을 고르게 맞추는 일이 중요해요. <Cite src={["D8"]} />{" "}
                  <Link href="/topics/remanufacturing">01 재제조의 셀 밸런싱 그림</Link></p> },
                { q: "병렬이면 셀 하나가 고장 나도 안전한가요?", a: <p>고장 방식에 달렸어요. 끊어진 셀은 용량만 줄이지만, 안에서 합선된 셀은 옆 셀의 전기까지 끌어와 불이 날 수 있어요. <Cite src={["D8"]} /></p> },
              ]}
            />
          </section>

          <section className="rc-sec" aria-labelledby="h-safe">
            <h2 id="h-safe" className="rc-h2">
              <span>4</span>안전 수칙
            </h2>
            <p>
              배터리는 꺼 둘 수 없어요. 전원을 뽑아도 안에 에너지가 남아 있어서, 잘못 다루면 스스로 뜨거워지는 <Term id="thermal-runaway">열폭주</Term>로 이어질 수 있어요. 시작은 대개 아래 네 가지예요.{" "}
              <Cite src={["S3", "S4", 108]} />
            </p>
            <Hazards />

            <h3 className="bs-h3">왜 스스로 뜨거워질까</h3>
            <Runaway />

            <h3 className="bs-h3">많이 차 있을수록 위험하다</h3>
            <p>
              국립소방연구원이 다 쓴 18650 셀을 남은 전압별로 나눠 밖에서 가열했어요. 같은 열을 받아도 남은 에너지에 따라 결과가 갈렸어요. <Cite src={["S6"]} />
            </p>
            <div className="bs-vs">
              <div className="lo">
                <p className="v">3.45&nbsp;V</p>
                <b>열폭주 없음</b>
                <span>가스가 나오고 전해액이 새는 데서 그쳤어요.</span>
              </div>
              <div className="hi">
                <p className="v">
                  3.94&nbsp;V <small>이상</small>
                </p>
                <b>불꽃을 낸 열폭주</b>
                <span>온도가 갑자기 치솟으며 불길이 나왔어요.</span>
              </div>
            </div>
            <p className="bs-go">
              그렇다고 덜 찬 셀이 안전하다는 뜻은 아니에요. 새어 나온 가스와 전해액도 해로워요. <Link href="/topics/safety">06 안전 관리에서 불보다 위험한 가스와 방전 뒤 전압 반등 보기</Link>
            </p>

            <h3 className="bs-h3">실습 전 확인표</h3>
            <SafetyCheck />

            <h3 className="bs-h3">일이 생기면</h3>
            <div className="bs-emg">
              <div className="e1">
                <h4>뜨겁다 · 냄새 · 액체 · 색이 변함</h4>
                <ol>
                  <li>충전과 사용을 바로 멈춰요.</li>
                  <li>만지지 말고 떨어져요.</li>
                  <li>지도교수나 안전 담당에게 알려요.</li>
                </ol>
                <Cite src={["S1"]} />
              </div>
              <div className="e2">
                <h4>부풂 · 연기 · 불꽃</h4>
                <ol>
                  <li>
                    <b>먼저 벗어나 대피해요.</b>
                  </li>
                  <li>
                    밖에서 <b>119</b>에 신고해요.
                  </li>
                  <li>다른 사람이 들어가지 못하게 해요.</li>
                </ol>
                <Cite src={["S1", "S2"]} />
              </div>
              <div className="e3">
                <h4>눈 · 피부에 전해액이 닿음</h4>
                <ol>
                  <li>흐르는 물로 10분 이상 씻어요.</li>
                  <li>바로 의사에게 보여요.</li>
                </ol>
                <Cite src={["S1"]} />
              </div>
            </div>
            <p className="bs-go">
              왜 끄기보다 대피가 먼저일까요? 국립소방연구원이 방 크기의 공간에서 전기 오토바이 배터리를 태우자, 폭발 뒤 약 40초 만에 앞이 보이지 않았고 1분 안팎에 300&nbsp;°C를 넘었어요. <Cite src={["S5"]} />
            </p>

            <p className="bs-key">
              <b>한 줄 정리</b>
              <span>생기는 열이 빠져나가는 열보다 많아지면 위험해져요. 그래서 온도 변화를 일찍 알아차리고, 이상하면 먼저 벗어나요.</span>
            </p>

            <h3 className="bs-h3">헷갈리기 쉬운 것</h3>
            <Faq
              items={[
                { q: "소화기로 끄면 안 되나요?", a: <p>매뉴얼은 막 타기 시작한 때는 분말소화기를, 커진 뒤에는 거리를 두고 많은 물을 쓰라고 해요. 하지만 불길이나 전해액이 뿜어져 나오면 다가가지 말고 신고하라고도 해요. 실습생이라면 끄려 하지 말고
                  나오세요. <Cite src={["S1"]} /></p> },
                { q: "우리 실습은 5\u00a0V인데 이런 수칙이 필요한가요?", a: <p><Link href="/lab/ess-monitoring">LAB 01</Link>은 진짜 셀 대신 저항을 써서 열폭주 위험이 없어요. 위 수칙은 실제 셀을 만질 때를 위한 거예요. 전기차 팩은 전압이 수백 V라 교육받은 사람만 열어야 해요.</p> },
              ]}
            />
          </section>

          <section className="rc-sec" aria-labelledby="h-sum">
            <h2 id="h-sum" className="rc-h2">
              <span>=</span>세 가지를 재면 알 수 있는 것
            </h2>
            <p>
              우리 과제는 ESP32로 ESS의 상태를 지켜보고 이상을 미리 알리는 일이에요. 재는 값은 셋이고, 앞의 네 절이 그 값을 읽는 법이에요.
            </p>
            <div className="bs-sum">
              <table>
                <thead>
                  <tr>
                    <th scope="col">재는 값</th>
                    <th scope="col">배터리에서 말해 주는 것</th>
                    <th scope="col">혼자서는 모르는 것</th>
                    <th scope="col">LAB 01에서 경보를 낸 기준</th>
                  </tr>
                </thead>
                <tbody>
                  {SUM.map((x) => (
                    <tr key={x.t}>
                      <th scope="row">{x.t}</th>
                      <td data-h="말해 주는 것">{x.a}</td>
                      <td data-h="혼자서는 모르는 것">{x.b}</td>
                      <td data-h="LAB 01 기준">{x.c}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="bs-go">
              <Link href="/lab/ess-monitoring">LAB 01</Link>은 실제 배터리 대신 5&nbsp;V 저항 회로로 했어요. 그래서 경보 기준은 그 회로에 맞춘 값이고, 실제 셀에는 2절의 한계 전압처럼 셀에 맞는 기준을 새로 정해야 해요.
            </p>
          </section>

          <nav className="rc-sec" aria-labelledby="h-next">
            <h2 id="h-next" className="rc-h2">
              <span>→</span>다음으로
            </h2>
            <ul className="bs-next">
              <li>
                <Link href="/anatomy">
                  <b>배터리팩 해부도</b>
                  <span>방금 배운 셀 · 모듈 · 팩을 3D로 분해</span>
                </Link>
              </li>
              <li>
                <Link href="/lab/remaining-life">
                  <b>LAB 04 잔존수명</b>
                  <span>2절의 그 셀이 168회 동안 늙는 과정</span>
                </Link>
              </li>
              <li>
                <Link href="/topics">
                  <b>14개 주제</b>
                  <span>다 쓴 배터리는 어디로 가나</span>
                </Link>
              </li>
            </ul>
          </nav>

          <RefsSection papers={[53, 106, 108, 109, 110, 111]} other={["D1", "D4", "D5", "D6", "D7", "D8", "D9", "D10", "D11", "D12", "D13", "S1", "S2", "S3", "S4", "S5", "S6"]} note="그림 속 계산은 components/basics의 ion.ts · charge.ts · load.ts · pack.ts, 기록 처리는 tools/nasa/charge.py · tools/molicel/curves.py, 그림 1-1의 장면은 tools/ion, 2-2는 tools/meter, 1-2 · 3-1 · 3-2와 4절의 그림은 tools/cells, 3절의 셀 · 모듈 · 팩 사진은 tools/anatomy에 있습니다." />
        </div>
      </main>
      <Footer />
    </div>
  );
}
