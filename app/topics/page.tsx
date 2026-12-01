import { ViewTransition } from "react";
import Ticker from "@/components/Ticker";
import { morph } from "@/components/motion";
import type { Metadata } from "next";
import { layers } from "@/data/layers";
import { topics, topicsByLayer } from "@/data/topics";
import PageHead from "@/components/PageHead";
import { refTotal } from "@/data/references";
import Footer from "@/components/Footer";
import LayerNav from "@/components/topics/LayerNav";
import { revamped } from "@/components/about/data";
import HoverLink from "@/components/HoverLink";

export const metadata: Metadata = { title: "14개 주제 한눈에" };

/* 주제별 지도 그림 · 장면 이름 · 보강 문헌 범위 (소개 페이지 개편 현황과 같은 자료) */
const REV = Object.fromEntries(revamped.map((r) => [r.slug, r]));
const added = (slug: string) => {
  const a = REV[slug]?.added;
  return a ? a[1] - a[0] + 1 : 0;
};

export default function TopicsPage() {
  return (
    <>
      <main id="main" className="tp">
        <PageHead
          crumbs={[{ href: "/", label: "홈" }, { label: "주제 한눈에" }]}
          en="TOPIC MAP"
          name="주제 한눈에"
          title="네 개의 질문, 열네 개의 주제"
          tag="폐배터리 활용방안은 리사이클링 공정만으로 이루어지지 않습니다."
          art={{ src: "/topics/banner.webp", w: 1635, h: 400 }}
          lead="어떤 길로 보낼지(처리 경로), 무엇이 받쳐 주는지(지원 기술), 할 만한지(평가), 처음부터 어떻게 만들지(설계) — 네 질문 아래 주제 14개를 모았습니다. 카드를 누르면 주제 페이지로 이어집니다."
          no="TOPICS"
          rows={[
            { k: "주제", v: `${topics.length}개` },
            { k: "층위", v: `${layers.length}개` },
            { k: "학술 문헌", v: `${refTotal}편` },
          ]}
        />
        <LayerNav items={[...layers.map((l) => ({ id: l.id, no: l.no, label: l.title, range: l.range, color: l.color })), { id: "coverage", no: "+", label: "조사의 깊이", range: "", color: "#0b3f8c" }]} />
        <div className="container">
          {layers.map((l) => (
            <section
              key={l.id}
              id={l.id}
              className={`layer-block tp-${l.id}`}
              style={{ ["--layer" as string]: l.color, ["--layer-soft" as string]: l.colorSoft }}
              aria-labelledby={`lh-${l.id}`}
            >
              <div className="layer-head">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="obj" src={`/home/layer-${l.id}-m.webp`} width={780} height={440} alt="" loading="lazy" decoding="async" />
                <div>
                  <div className="code">
                    {l.no} · {l.en} · {l.range}
                  </div>
                  <h2 id={`lh-${l.id}`}>{l.title}</h2>
                </div>
                <div>
                  <p className="q">{l.question}</p>
                  <p>{l.description}</p>
                </div>
              </div>
              <ul className="tp-grid">
                {topicsByLayer(l.id).map((t) => {
                  const f = t.facts[0];
                  const r = REV[t.slug];
                  return (
                    <li key={t.slug} className="tp-card">
                      <span className="thumb" aria-hidden="true">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {r && <img src={`/about/${r.thumb}.webp`} alt="" width={560} height={330} loading="lazy" decoding="async" />}
                      </span>
                      <div className="body">
                        <p className="top">
                          <ViewTransition name={`t-no-${t.slug}`} {...morph}>
                            <span className="no">{t.no}</span>
                          </ViewTransition>
                          <span className="en">{t.en}</span>
                        </p>
                        <ViewTransition name={`t-title-${t.slug}`} {...morph}>
                          <h3>
                            <HoverLink href={`/topics/${t.slug}`}>{t.title}</HoverLink>
                          </h3>
                        </ViewTransition>
                        <p className="tl">{t.tagline}</p>
                        {f && (
                          <p className="fact">
                            <b>
                              <Ticker value={f.value} />
                            </b>
                            <span>
                              {f.label}
                              {f.note && <small> · {f.note}</small>}
                            </span>
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          <section id="coverage" className="layer-block tp-cov" aria-labelledby="cov-title">
            <div className="layer-head">
              <div>
                <div className="code" style={{ color: "var(--blue)" }}>COVERAGE</div>
                <h2 id="cov-title">조사의 깊이</h2>
              </div>
              <p>
                처음 바탕 보고서는 주제마다 다룬 깊이가 달랐습니다(심층 분석 · 개괄 · 병목으로 다룸 · 확장 후보). 그 뒤 14개 주제를 모두 지도와 공정 재생을 갖춘 페이지로 다시 만들며
                문헌을 보강했습니다. 아래 표는 두 시점을 나란히 보여 줍니다.
              </p>
            </div>
            <div className="table-wrap" tabIndex={0} role="region" aria-label="주제별 조사의 깊이 표">
              <table>
                <thead>
                  <tr>
                    <th scope="col">주제</th>
                    <th scope="col">처음 보고서가 다룬 깊이</th>
                    <th scope="col">지금 페이지 — 지도 장면</th>
                    <th scope="col">보강 문헌</th>
                  </tr>
                </thead>
                <tbody>
                  {topics.map((t) => (
                    <tr key={t.slug}>
                      <td>
                        <HoverLink href={`/topics/${t.slug}`}>
                          {t.no} {t.title}
                        </HoverLink>
                      </td>
                      <td>{t.coverage}</td>
                      <td>{REV[t.slug]?.scene ?? "—"}</td>
                      <td>{added(t.slug) ? `${added(t.slug)}편` : "바탕 문헌으로 구성"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <div style={{ height: 96 }} />
        </div>
      </main>
      <Footer />
    </>
  );
}
