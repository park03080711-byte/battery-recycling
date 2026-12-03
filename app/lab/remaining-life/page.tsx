import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { LabMotif } from "@/components/lab/LabMotif";
import Mark from "@/components/Mark";
import Term from "@/components/Term";
import TitleBlock from "@/components/TitleBlock";
import { RefsSection } from "@/components/rc/kit";
import { Cite } from "@/components/rc/Cite";
import { CellCards, GlyphKey } from "@/components/lab/soh/CellCards";
import { CellExploded } from "@/components/lab/soh/CellExploded";
import { DischargeCurves } from "@/components/lab/soh/DischargeCurves";
import { SohPath } from "@/components/lab/soh/SohPath";
import { ImpedanceFit } from "@/components/lab/soh/ImpedanceFit";
import { RulForecast } from "@/components/lab/soh/RulForecast";
import { Triage } from "@/components/lab/soh/Triage";
import { ALL_FULL_H, ALL_QUICK, EST_ERR, QUICK_MIN, strategy } from "@/components/lab/soh/triage";
import { CELLS, NASA } from "@/components/lab/soh/data";
import "../lab.css";
import "./soh.css";

export const metadata: Metadata = {
  title: "잔존수명 진단실",
  description: "NASA가 공개한 18650 셀 4개의 수명 시험 기록으로 용량 감소, 임피던스로 하는 빠른 진단, 남은 수명 예측을 직접 다시 계산해 봅니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "RE:CELL 14",
    title: "잔존수명 진단실 | RE:CELL 14 실험실",
    description: "은퇴한 셀을 어디로 보낼지, 데이터로 가른다 — NASA 공개 데이터로 다시 그린 SOH · 임피던스 · 수명 예측.",
  },
  twitter: { card: "summary_large_image" },
};

const total = CELLS.reduce((a, c) => a + c.cap.length, 0);
const impN = CELLS.reduce((a, c) => a + c.imp.length, 0);
const two = strategy(6);


export default function RemainingLifePage() {
  return (
    <div className="rc lab soh">
      <main id="main">
        <header className="rc-head">
          <LabMotif kind="soh" />
          <div className="rc-wrap">
            <nav className="rc-crumb" aria-label="현재 위치">
              <ol>
                <li>
                  <Link href="/">홈</Link>
                </li>
                <li>
                  <Link href="/lab">실험실</Link>
                </li>
                <li aria-current="page">잔존수명 진단실</li>
              </ol>
            </nav>
            <div className="rc-hero">
              <div className="rc-title">
                <p className="rc-meta">
                  <span className="rc-chip">
                    <b>LAB 04</b> 공개 데이터 분석
                  </span>
                </p>
                <h1>잔존수명 진단실</h1>
                <p className="rc-tag">은퇴한 셀을 어디로 보낼지, 데이터로 가른다</p>
              </div>
              <div className="rc-hero-side">
                <p className="rc-lead">
                  NASA가 공개한 18650 셀 4개의 수명 시험 기록으로 <Link href="/topics/soh-diagnosis">05 잔존수명 진단</Link>의 기준(80 · 60 %)을 직접 대 봐요. 우리가 잰 실험이 아니라 <b>공개 데이터</b>를 받아 다시 그리고 다시 계산한 것이에요.
                </p>
                <TitleBlock
                  no="LAB 04"
                  rows={[
                    { k: "성격", v: <Mark kind="public">공개 데이터 · NASA</Mark> },
                    { k: "셀", v: "18650 · 4개" },
                    { k: "방전 기록", v: `${total}회` },
                    { k: "임피던스", v: `${impN}회` },
                  ]}
                />
              </div>
            </div>
          </div>
        </header>

        <div className="rc-wrap">
          <section className="rc-sec" aria-labelledby="h-cells">
            <h2 id="h-cells" className="rc-h2">
              <span>1</span>셀 네 개
              <em className="lab-h2sub">같은 셀을 같은 전류로, 방전 끝 전압만 다르게</em>
            </h2>
            <p className="soh-p">
              네 셀은 같은 종류(정격 {NASA.ratedAh} Ah)이고 실온 24 °C에서 똑같이 충전했어요. 충전은 {NASA.chargeA} A로 4.2 V까지 올린 뒤 전압을 유지하며 전류가 20 mA로 줄 때까지, 방전은 {NASA.dischargeA} A로 셀마다 정한 끝 전압까지. 중간중간{" "}
              <Term id="eis">EIS</Term>로 내부 저항을 쟀어요. 용량이 정격의 70 %(1.4 Ah)로 줄면 수명 끝으로 보고 멈췄어요. <Cite src={["D1"]} />
            </p>
            <CellCards />
            <GlyphKey />
            <figure className="rc-panel soh-panel">
              <DischargeCurves />
            </figure>
          </section>

          <section className="rc-sec" aria-labelledby="h-why">
            <h2 id="h-why" className="rc-h2">
              <span>2</span>셀 안에서 일어나는 일
              <em className="lab-h2sub">용량이 줄고 저항이 커지는 네 곳</em>
            </h2>
            <figure className="rc-panel soh-panel">
              <CellExploded />
            </figure>
          </section>

          <section className="rc-sec" aria-labelledby="h-path">
            <h2 id="h-path" className="rc-h2">
              <span>3</span>용량이 줄어드는 길
              <em className="lab-h2sub">재제조 → 재사용 → 재활용</em>
            </h2>
            <SohPath />
          </section>

          <section className="rc-sec" aria-labelledby="h-imp">
            <h2 id="h-imp" className="rc-h2">
              <span>4</span>빠른 진단
              <em className="lab-h2sub">몇 시간 충방전 대신 몇 분 임피던스</em>
            </h2>
            <p className="soh-p">
              은퇴한 셀은 한꺼번에 수백 개씩 들어와서 하나하나 완전히 충방전해 용량을 재기엔 시간이 너무 걸려요. 그래서 짧게 잴 수 있는 내부 저항으로 SOH를 추정하려는 연구가 많아요. <Cite src={[50, 52]} /> 이 데이터로 그 방법이 얼마나 맞는지 대 봐요.
            </p>
            <figure className="rc-panel soh-panel">
              <ImpedanceFit />
            </figure>
          </section>

          <section className="rc-sec" aria-labelledby="h-rul">
            <h2 id="h-rul" className="rc-h2">
              <span>5</span>남은 수명 예측
              <em className="lab-h2sub">적게 볼수록 크게 틀린다</em>
            </h2>
            <p className="soh-p">
              파란 손잡이를 좌우로 끌어 ‘지금까지 본 방전’을 바꿔 보세요. 본 구간에 직선을 맞추고, 그 직선이 70 %에 닿는 회차를 예측해요. 일부러 가장 단순한 방법을 썼어요. 실제 연구는 더 복잡한 모델을 쓰지만, 초반 기록이 적을수록 흔들린다는 점은 같아요.
            </p>
            <figure className="rc-panel soh-panel">
              <RulForecast />
            </figure>
          </section>

          <section className="rc-sec" aria-labelledby="h-tri">
            <h2 id="h-tri" className="rc-h2">
              <span>6</span>분류소
              <em className="lab-h2sub">빠르게 볼까, 오래 잴까</em>
            </h2>
            <p className="soh-p">
              이력을 모르는 셀이 12개 들어왔어요. 셀마다 빠른 진단(약 {QUICK_MIN}분)은 기본으로 하고, 추정이 애매하면 완전 용량 시험(약 3시간)까지 한 뒤 재제조 · 재사용 · 재활용 중 한 칸으로 보내세요. 빠른 진단 추정은 4에서처럼 <b>그 셀을 빼고 맞춘 직선</b>으로 내서, 처음 보는 셀과 같은 조건이에요(평균 오차 ± {EST_ERR.toFixed(1)} %p).
            </p>
            <figure className="rc-panel soh-panel">
              <Triage />
            </figure>
            <p className="soh-cap">
              측정 {ALL_QUICK.n}개 전부로 계산하면, 전부 빠른 진단은 {Math.round(ALL_QUICK.hours)}시간에 {ALL_QUICK.wrongPct.toFixed(1)} %를 잘못 매기고, 경계 ± 6 %p 안만 다시 재면 {Math.round(two.hours)}시간에 {two.wrongPct.toFixed(1)} %, 전부 용량 시험은 {ALL_FULL_H.toLocaleString()}시간이에요.
            </p>
          </section>

          <section className="rc-sec" aria-labelledby="h-limit">
            <h2 id="h-limit" className="rc-h2">
              <span>7</span>한계
            </h2>
            <ul className="lab-limits">
              <li>
                <b>우리가 잰 값이 아님</b>
                <span>모든 용량 · 저항 값은 NASA가 2008년에 잰 공개 데이터예요. GitHub에 원본 .mat 파일 그대로 올라온 사본에서 받아, 원본 설명서의 조건 · 회차 수와 맞는지 확인한 뒤 썼어요.</span>
              </li>
              <li>
                <b>셀 4개 · 한 가지 조건</b>
                <span>같은 종류의 새 셀을 실온 · 같은 전류로 시험했어요. 실제 은퇴 배터리는 쓰인 방식 · 온도 · 나이가 제각각이라 오차가 더 커질 수 있어요.</span>
              </li>
              <li>
                <b>등급 기준을 덧댄 것</b>
                <span>80 · 60 % 등급은 이 사이트 05 페이지의 기준이고, NASA 시험의 목적은 아니에요. 같은 데이터에 우리 기준을 대어 본 것이에요. 분류소의 ‘셀’은 네 셀의 서로 다른 회차를 다른 셀처럼 꺼낸 것이라, 같은 셀이 여러 번 나올 수 있어요.</span>
              </li>
              <li>
                <b>가장 단순한 계산</b>
                <span>저항 → SOH는 직선 하나, 수명 예측도 직선 하나예요. 흩어짐 범위는 맞춤선 ± 잔차 2배로, 통계적 신뢰구간이 아니에요. 측정 시간(빠른 진단 약 5분 · 용량 시험 약 3시간)은 가정이고, 실제로는 충전 상태 맞추기 · 쉬는 시간 · 장비 대수에 따라 달라져요.</span>
              </li>
            </ul>
          </section>

          <RefsSection slug="soh-diagnosis" papers={[50, 52, 53, 54, 106, 107]} other={["D1"]} note="NASA 데이터의 처리 과정은 저장소의 tools/nasa/build.py에 있습니다." />
        </div>
      </main>
      <Footer />
    </div>
  );
}
