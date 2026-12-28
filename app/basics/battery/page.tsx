import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Mark from "@/components/Mark";
import Term from "@/components/Term";
import TitleBlock from "@/components/TitleBlock";
import { IonCell } from "@/components/basics/IonCell";
import { VoltageGap } from "@/components/basics/VoltageGap";
import { Cite } from "@/components/rc/Cite";
import { RefsSection } from "@/components/rc/kit";
import "../basics.css";

export const metadata: Metadata = {
  title: "배터리 기초",
  description: "리튬이온 배터리는 어떻게 전기를 내고 다시 담을까. 충전 · 방전을 눌러 리튬 이온과 전자가 움직이는 길을 따라가고, 전압이 생기는 이유를 본다.",
};

const PARTS = [
  { k: "neg", t: "음극", m: "흑연 + 구리박", d: "충전할 때 들어온 리튬을 흑연 층 사이에 담아 둬요." },
  { k: "sep", t: "분리막", m: "구멍 뚫린 얇은 필름", d: "두 전극이 닿지 않게 막고, 리튬 이온만 지나가게 해요. 전자는 못 지나가요." },
  { k: "ely", t: "전해액", m: "리튬염을 녹인 용매", d: "리튬 이온이 다니는 길이에요. 전자는 통하지 않아서 바깥으로 돌아가요." },
  { k: "pos", t: "양극", m: "리튬 금속 산화물 + 알루미늄박", d: "리튬이 처음부터 들어 있는 곳이에요. 어떤 재료냐가 전압과 값을 좌우해요." },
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
                <p className="rc-lead">다 쓴 배터리를 이야기하기 전에, 배터리가 무엇이고 어떻게 움직이는지부터 봐요. 리튬이 두 전극 사이를 오가는 것이 충전과 방전의 전부예요.</p>
                <TitleBlock
                  no="기초 01"
                  rows={[
                    { k: "성격", v: "개념 설명" },
                    { k: "예로 든 셀", v: "흑연 | LiCoO₂" },
                    { k: "근거", v: <Mark kind="paper" /> },
                  ]}
                />
              </div>
            </div>
          </div>
        </header>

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
            <VoltageGap />

            <h3 className="bs-h3">헷갈리기 쉬운 것</h3>
            <dl className="bs-qa">
              <div>
                <dt>방전하면 리튬이 없어지나요?</dt>
                <dd>
                  아니요, 자리만 옮겨요. 다만 오래 쓰면 일부가 음극 표면의 막(<Term id="sei">SEI</Term>)에 갇혀 오갈 수 있는 리튬이 줄어요. 이것이 노화의 한 원인이에요.
                </dd>
              </div>
              <div>
                <dt>100 % 충전하면 양극이 텅 비나요?</dt>
                <dd>
                  아니요. LiCoO₂는 리튬을 절반 넘게 남겨 두도록 충전 전압의 위쪽 끝을 정해요. 더 빼면 양극 구조가 불안정해져요. <Cite src={[108]} />
                </dd>
              </div>
              <div>
                <dt>충전할 때는 음극과 양극이 뒤바뀌나요?</dt>
                <dd>이름은 그대로예요. 우리말 음극 · 양극은 전위가 낮은 쪽 · 높은 쪽을 뜻해요. 바뀌는 것은 어느 쪽에서 산화가 일어나느냐예요.</dd>
              </div>
            </dl>
          </section>

          <RefsSection papers={[108]} other={["D4"]} note="그림 속 이온의 자리와 전압 계산은 components/basics/ion.ts에 있습니다." />
        </div>
      </main>
      <Footer />
    </div>
  );
}
