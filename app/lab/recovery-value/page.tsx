import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { LabMotif } from "@/components/lab/LabMotif";
import Mark from "@/components/Mark";
import Term from "@/components/Term";
import TitleBlock from "@/components/TitleBlock";
import { RefsSection } from "@/components/rc/kit";
import { Cite } from "@/components/rc/Cite";
import { ValueProvider } from "@/components/lab/value/state";
import { BandKey, ChemPicker } from "@/components/lab/value/ChemPicker";
import { PackBar } from "@/components/lab/value/PackBar";
import { AssaySheet } from "@/components/lab/value/AssaySheet";
import { RecoveryFlow } from "@/components/lab/value/RecoveryFlow";
import { HeroTag } from "@/components/lab/value/HeroTag";
import { PriceSection } from "@/components/lab/value/PriceSection";
import { CHEMS, ELS, elementsG } from "@/components/lab/value/data";
import "../lab.css";
import "./value.css";

export const metadata: Metadata = {
  title: "회수 가치 계산실",
  description: "전기차 배터리 팩 1 kg 속에 니켈 · 코발트 · 리튬이 얼마나 들어 있고, 재활용 공정과 EU 규정에 따라 얼마나 되찾으며, 그 금속이 해마다 얼마짜리였는지 공개 데이터로 다시 계산해 봅니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "RE:CELL 14",
    title: "회수 가치 계산실 | RE:CELL 14 실험실",
    description: "다 쓴 배터리 1 kg 속 금속, 얼마나 되찾나 — 아르곤 연구소 팩 구성 · 화학식 · EU 회수 목표로 다시 계산.",
  },
  twitter: { card: "summary_large_image" },
};

const ni811 = Math.round(elementsG("NMC811").Ni);

export default function RecoveryValuePage() {
  return (
    <div className="rc lab rv">
      <main id="main">
        <header className="rc-head">
          <LabMotif kind="value" />
          <div className="rc-wrap">
            <nav className="rc-crumb" aria-label="현재 위치">
              <ol>
                <li>
                  <Link href="/">홈</Link>
                </li>
                <li>
                  <Link href="/lab">실험실</Link>
                </li>
                <li aria-current="page">회수 가치 계산실</li>
              </ol>
            </nav>
            <div className="rc-hero">
              <div className="rc-title">
                <p className="rc-meta">
                  <span className="rc-chip">
                    <b>LAB 05</b> 공개 데이터 재계산
                  </span>
                </p>
                <h1>회수 가치 계산실</h1>
                <p className="rc-tag">다 쓴 배터리 1 kg 속 금속, 얼마나 되찾나</p>
                <HeroTag />
              </div>
              <div className="rc-hero-side">
                <p className="rc-lead">
                  <Link href="/lab/remaining-life">LAB 04</Link>에서 재활용으로 보낸 셀은 부수고 녹여 금속으로 돌아가요. 미국 아르곤 국립연구소가 공개한 전기차 팩 구성과 양극재 화학식으로 팩 1 kg 속 금속을 다시 계산하고,{" "}
                  <Link href="/topics/recycling">03 재활용</Link>의 공정과 EU 규정이 그중 얼마를 되찾게 하는지 대 봐요. 우리가 잰 값이 아니라 <b>공개 자료를 다시 계산</b>한 것이에요.
                </p>
                <TitleBlock
                  no="LAB 05"
                  rows={[
                    { k: "성격", v: <Mark kind="public">공개 데이터 · 재계산</Mark> },
                    { k: "셀 종류", v: `${CHEMS.length}가지` },
                    { k: "원소", v: `${ELS.length}가지` },
                    { k: "기준", v: "전기 승용차 팩 1 kg" },
                    { k: "시세", v: "2021–2025 USGS" },
                  ]}
                />
              </div>
            </div>
          </div>
        </header>

        <ValueProvider>
          <div className="rc-wrap">
            <section className="rc-sec" aria-labelledby="h-chem">
              <h2 id="h-chem" className="rc-h2">
                <span>1</span>시료 고르기
                <em className="lab-h2sub">셀 종류 다섯 — 양극재가 다르다</em>
              </h2>
              <p className="rv-p">
                전기차 배터리는 양극에 무엇을 쓰느냐로 이름이 갈려요. 니켈 · 망간 · 코발트를 섞은 NMC 셋, 망간 대신 알루미늄을 넣은 NCA, 니켈 · 코발트 없이 철과 인을 쓰는 LFP. 하나를 고르면 아래 세 절이 모두 그 종류로
                바뀌어요. 에너지 밀도는 같은 연구소가 계산한 400마일(약 640 km) 승용차 팩 값이에요. <Cite src={["D2"]} />
              </p>
              <ChemPicker />
              <BandKey />
            </section>

            <section className="rc-sec" aria-labelledby="h-pack">
              <h2 id="h-pack" className="rc-h2">
                <span>2</span>팩 1 kg의 성분
                <em className="lab-h2sub">값나가는 건 4분의 1</em>
              </h2>
              <p className="rv-p">
                팩은 셀만으로 되어 있지 않아요. 모듈을 묶는 강철, 케이스와 집전체의 알루미늄, 전해액, 냉각액까지 무게를 나눠 가져요. 니켈 · 코발트 · 리튬은 거의 다 <Term id="cam">양극 활물질</Term>이라는 가루 하나에 들어
                있어요.
              </p>
              <figure className="rc-panel rv-panel">
                <PackBar />
              </figure>
            </section>

            <section className="rc-sec" aria-labelledby="h-assay">
              <h2 id="h-assay" className="rc-h2">
                <span>3</span>원소로 쪼개면
                <em className="lab-h2sub">화학식으로 계산한 분석 성적서</em>
              </h2>
              <p className="rv-p">
                양극재의 화학식을 알면 그 가루 속 각 원소의 무게 비율이 원자량으로 정해져요. 그 비율에 팩 속 양극재 무게를 곱하면 원소 무게가 나와요. NMC811 팩 1 kg이면 니켈만 {ni811} g이에요. 구리 · 알루미늄은 표의
                무게를 그대로 쓰고, 리튬은 전해질에 든 몫까지 더했어요.
              </p>
              <figure className="rc-panel rv-panel">
                <AssaySheet />
              </figure>
            </section>

            <section className="rc-sec" aria-labelledby="h-flow">
              <h2 id="h-flow" className="rc-h2">
                <span>4</span>얼마나 되찾나
                <em className="lab-h2sub">공정과 규정이 정하는 몫</em>
              </h2>
              <p className="rv-p">
                들어 있다고 다 되찾는 건 아니에요. 원소마다 <Term id="recovery-rate">물질 회수율</Term>이 달라요. 팩을 통째로 녹이는 <Term id="pyro">건식제련</Term>은 무거운 금속만 합금으로 모으고, EU는 2027년과 2031년에
                재활용 업체가 넘어야 할 최소 회수율을 정해 두었어요. <Cite src={["P18"]} />
              </p>
              <figure className="rc-panel rv-panel">
                <RecoveryFlow />
              </figure>
            </section>

            <section className="rc-sec" aria-labelledby="h-price">
              <h2 id="h-price" className="rc-h2">
                <span>5</span>얼마짜리인가
                <em className="lab-h2sub">금속값은 해마다 흔들린다</em>
              </h2>
              <p className="rv-p">
                되찾은 금속 무게에 그해 금속 시세를 곱하면 팩 속 금속이 얼마짜리인지 나와요. 시세는 미국 지질조사국이 해마다 내는 광물 요약집의 연평균값을 썼어요. 같은 팩이라도 탄산리튬 값이 다섯 배로 뛴 2022년엔 리튬이
                니켈보다 값나갔고, 2024년엔 그 몫이 크게 줄었어요. <Cite src={["D3"]} />
              </p>
              <figure className="rc-panel rv-panel">
                <PriceSection />
              </figure>
            </section>

            <section className="rc-sec" aria-labelledby="h-limit">
              <h2 id="h-limit" className="rc-h2">
                <span>6</span>한계
              </h2>
              <ul className="lab-limits">
                <li>
                  <b>모델로 계산한 팩</b>
                  <span>재료 구성은 아르곤 연구소가 BatPaC 모델로 계산한 400마일 승용차 팩 값이에요. 실제 팩은 셀 모양 · 모듈 구조 · 차급에 따라 다르고, 에너지저장장치(ESS) 팩은 또 달라요.</span>
                </li>
                <li>
                  <b>원소별 한 숫자로 단순화</b>
                  <span>실제 회수율은 공장 · 전처리 · 원료 상태마다 달라요. 건식제련의 합금 쪽 95 %는 이 사이트의 가정이고, EU 기준에서는 목표가 없는 망간 · 알루미늄을 0으로 셌어요(실제로는 일부 되찾기도 해요).</span>
                </li>
                <li>
                  <b>여섯 원소만 셈</b>
                  <span>흑연 · 전해액 용매 · 강철 · 플라스틱도 재활용되지만 여기서는 무게만 보였어요. LFP의 철 · 인도 셈하지 않았어요.</span>
                </li>
                <li>
                  <b>시세로 셈한 위쪽 끝</b>
                  <span>
                    되찾은 금속을 거래소 · 시장 연평균 시세 그대로 팔았다고 셈했어요. 실제 재활용 업체는 시세의 일부만 받고 공정비를 내므로 손에 쥐는 돈은 이보다 훨씬 적어요. 2025년 시세는 USGS 추정이고, 물가는 보정하지
                    않았어요.
                  </span>
                </li>
                <li>
                  <b>가격 기준이 원소마다 다름</b>
                  <span>니켈 · 코발트 · 구리는 런던금속거래소 현금가, 리튬은 배터리급 탄산리튬 값을 리튬 무게로 바꾼 값, 망간은 광석 값, 알루미늄은 미국 시장 잉곳 값이에요. 같은 해라도 거래 형태가 달라요.</span>
                </li>
              </ul>
            </section>

            <RefsSection slug="recycling" papers={[2, 4]} other={["D2", "D3", "P18"]} note="원소 무게 계산은 components/lab/value/data.ts, 시세 환산은 components/lab/value/price.ts에 있습니다." />
          </div>
        </ValueProvider>
      </main>
      <Footer />
    </div>
  );
}
