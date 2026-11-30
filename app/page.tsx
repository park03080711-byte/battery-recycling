import Link from "next/link";
import { layers } from "@/data/layers";
import { topicBySlug, topicsByLayer } from "@/data/topics";
import Fullpage from "@/components/home/Fullpage";
import Hero from "@/components/home/Hero";
import { refTotal } from "@/data/references";
import { AnatomyPreview } from "@/components/anatomy/Anatomy";
import { parts } from "@/data/anatomy";
import TopicGrid from "@/components/home/TopicGrid";
import Footer from "@/components/Footer";
import LayerArt from "@/components/home/LayerArt";
import HoverLink from "@/components/HoverLink";
import Ticker from "@/components/Ticker";

const sections = [
  { id: "s-intro", label: "처음" },
  { id: "s-anatomy", label: "해부도" },
  { id: "s-layers", label: "네 층위" },
  { id: "s-topics", label: "열네 주제" },
  { id: "s-why", label: "왜 지금" },
  { id: "s-report", label: "자료실" },
];

/* WHY NOW 숫자 넷 — 각 숫자를 다룬 주제 페이지로 잇는다 (출처는 그 페이지에 번호로) */
const whyStats = [
  { v: "107,500개", label: "2030년 국내 사용후 배터리 배출 전망", note: "2023년 2,355개 · 환경부 등 집계", href: "/topics/supply-chain", to: "13 공급망 · 자원안보" },
  { v: "리튬 50%", label: "EU 폐배터리 리튬 추출률 목표", note: "2027년 말까지 · EU 배터리 규정", href: "/topics/recycling", to: "03 재활용" },
  { v: "58%+", label: "광산 원료보다 줄어든 재활용 원료의 환경영향", note: "미국 재활용 공장 실제 자료 · 온실가스 · 에너지 · 물", href: "/topics/lca", to: "11 전과정평가" },
  { v: "4 / 9", label: "재활용 공정 9종 가운데 상용 · 준상용", note: "나머지 5종은 연구 단계", href: "/topics/recycling#rc-nine", to: "03 재활용 · 공정 9종" },
];

/* 첫 화면 영상의 여섯 단계 — 각 단계를 다루는 주제 페이지로 잇는다 (시각은 tools/hero/life.py의 STAGES와 같다) */
const life = (
  [
    [0, "제조", "design-for-disassembly"],
    [2.6, "사용", "traceability"],
    [5.0, "진단", "soh-diagnosis"],
    [7.4, "재사용", "reuse"],
    [9.8, "해체 · 파쇄", "automated-disassembly"],
    [12.4, "소재 회수", "recycling"],
  ] as const
).map(([at, label, slug]) => {
  const t = topicBySlug(slug)!;
  return { at, label, href: `/topics/${slug}`, to: `${t.no} ${t.title}` };
});

export default function Home() {
  return (
    <Fullpage items={sections}>
      <Hero refTotal={refTotal} life={life} />

      {/* 배터리팩 해부도 미리보기 — 누르면 전용 페이지의 해당 부위로 */}
      <section className="fp-section sec-anat anat-dark" id="s-anatomy" data-dark="true" aria-labelledby="anat-sec-title">
        <div className="sec-anat-inner">
          <div className="sec-anat-copy">
            <span className="eyebrow">ANATOMY</span>
            <h2 id="anat-sec-title">
              배터리팩을
              <br />
              열어 보면
            </h2>
            <p>셀 → 모듈 → 팩. 어느 층에서 무엇을 떼어 내느냐가 재제조·재사용·재활용의 갈림길이 됩니다. 번호를 누르면 그 부위로 들어갑니다.</p>
            <ol>
              {parts.map((p) => (
                <li key={p.id}>
                  <Link href={`/anatomy?part=${p.id}`}>
                    <em>{p.no}</em>
                    {p.label}
                  </Link>
                </li>
              ))}
            </ol>
            <Link className="sec-anat-cta" href="/anatomy">
              해부도 자세히 보기 <span aria-hidden="true">→</span>
            </Link>
          </div>
          <AnatomyPreview />
        </div>
      </section>

      {/* 네 층위 — 호버 시 확장되는 패널 */}
      <section className="fp-section" id="s-layers" data-dark="true" aria-label="네 가지 층위">
        <div className="panels">
          {layers.map((l) => (
            <article className="panel" key={l.id} data-layer={l.id}>
              <div className="panel-bg">
                <LayerArt layer={l.id} />
              </div>
              <div className="panel-body">
                <div className="panel-range">{l.range}</div>
                <h2 className="panel-title">{l.title}</h2>
                <div className="en">{l.en}</div>
                <div className="panel-more">
                  <div>
                    <p>
                      <b>{l.question}.</b> {l.description}
                    </p>
                    <ul>
                      {topicsByLayer(l.id).map((t) => (
                        <li key={t.slug}>
                          <HoverLink href={`/topics/${t.slug}`}>
                            {t.no} {t.title}
                          </HoverLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 14개 주제 카드 */}
      <section className="fp-section sec-topics" id="s-topics" aria-labelledby="topics-title">
        <div className="container">
          <div className="sec-head">
            <span className="eyebrow">TOPICS</span>
            <h2 id="topics-title">열네 개의 주제</h2>
            <p>카드를 누르면 주제별 상세 페이지로 이동합니다.</p>
          </div>
          <TopicGrid />
        </div>
      </section>

      {/* 왜 지금인가 */}
      <section className="fp-section sec-why" id="s-why" aria-labelledby="why-title">
        <div className="why-copy">
          <span className="eyebrow">WHY NOW</span>
          <h2 id="why-title">
            규제가 수요를 만들고,
            <br />
            수요가 기술을 끌어낸다
          </h2>
          <p>
            폐배터리 재활용은 환경 보호라는 명분만으로 움직이는 분야가 아닙니다. 전기차 배터리의 교체 주기가 돌아오고, EU는 재생원료 사용을 시장 진입
            요건으로 바꿨습니다.
          </p>
          <ul className="why-stats">
            {whyStats.map((w) => (
              <li key={w.v}>
                <HoverLink href={w.href}>
                  <b>
                    <Ticker value={w.v} />
                  </b>
                  <span>{w.label}</span>
                  <small>{w.note}</small>
                  <em>
                    {w.to} <span aria-hidden="true">→</span>
                  </em>
                </HoverLink>
              </li>
            ))}
          </ul>
        </div>
        <div className="why-art">
          <figure className="why-3d">
            <div className="why-stage">
              {/* 장식 그림 — 뜻은 아래 이름표와 설명 글이 전한다 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/home/why.webp" width={1400} height={592} alt="" loading="lazy" decoding="async" />
              <span className="why-lbl y23" style={{ left: "20.8%", top: "62.6%" }}>
                <b>2023</b>2,355개
              </span>
              <span className="why-lbl y30" style={{ left: "57.1%", top: "79.7%" }}>
                <b>2030</b>107,500개 (전망)
              </span>
            </div>
            <figcaption>
              팩 하나 = 2023년 한 해 사용후 배터리 약 2,355개. 2030년 전망 107,500개는 팩 약 46개입니다(환경부 등 집계).
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 자료실 */}
      <section className="fp-section sec-report" id="s-report" aria-labelledby="report-title">
        <div className="report-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/archive.webp" width={761} height={981} alt="" loading="lazy" decoding="async" />
        </div>
        <div className="report-inner">
          <span className="eyebrow">ARCHIVE</span>
          <h2 id="report-title">
            모든 수치에는
            <br />
            출처가 있습니다
          </h2>
          <div className="report-cards four">
            <div className="report-card">
              <div className="ic">
                <img src="/home/ic-topics.webp" alt="" loading="lazy" decoding="async" />
              </div>
              <h3>주제 한눈에</h3>
              <p>
                네 층위로 묶은
                <br />
                14개 주제의 전체 지도
              </p>
              <Link className="btn-line" href="/topics">
                자세히보기
              </Link>
            </div>
            <div className="report-card">
              <div className="ic">
                <img src="/home/ic-about.webp" alt="" loading="lazy" decoding="async" />
              </div>
              <h3>사이트 소개</h3>
              <p>
                조사 배경과 범위,
                <br />
                주제 분류의 기준
              </p>
              <Link className="btn-line" href="/about">
                자세히보기
              </Link>
            </div>
            <div className="report-card">
              <div className="ic">
                <img src="/home/ic-refs.webp" alt="" loading="lazy" decoding="async" />
              </div>
              <h3>참고문헌</h3>
              <p>
                DOI · PMID · KCI로
                <br />
                개별 검증한 {refTotal}편
              </p>
              <Link className="btn-line" href="/references">
                자세히보기
              </Link>
            </div>
            <div className="report-card">
              <div className="ic">
                <img src="/home/ic-lab.webp" alt="" loading="lazy" decoding="async" />
              </div>
              <h3>실험실</h3>
              <p>
                작은 장치로 직접 재 본
                <br />
                ESS 상태진단 실측 기록
              </p>
              <Link className="btn-line" href="/lab">
                자세히보기
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer snap />
    </Fullpage>
  );
}
