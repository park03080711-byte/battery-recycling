"use client";

/* 메인 '열네 개의 주제' — 층위별로 묶은 카드. 카드마다 그 주제 지도의 축소 그림(소개 페이지 개편 현황과 같은 public/about/*.webp).
   층위마다 한 줄 머리(A · 처리 경로 01—04 · 질문)를 두고, 칸 수로 강약을 준다: 처리 경로 4칸 · 지원 기술 3칸 × 2줄 · 평가 3칸 · 설계는 넓은 한 장. */
import { useState, ViewTransition } from "react";
import { morph } from "@/components/motion";
import { layers, type LayerId } from "@/data/layers";
import { topicsByLayer } from "@/data/topics";
import { revamped } from "@/components/about/data";
import HoverLink from "@/components/HoverLink";

const THUMB: Record<string, string> = Object.fromEntries(revamped.map((r) => [r.slug, r.thumb]));

export default function TopicGrid() {
  const [filter, setFilter] = useState<LayerId | "all">("all");

  return (
    <>
      <div className="topic-filter" role="group" aria-label="층위별 보기">
        <button aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
          전체 14
        </button>
        {layers.map((l) => (
          <button key={l.id} aria-pressed={filter === l.id} onClick={() => setFilter(l.id)}>
            {l.title} {l.range.replace(/ /g, "")}
          </button>
        ))}
      </div>
      <div className="tg">
        {layers.map((l) => (
          <section
            key={l.id}
            className={`tg-group tg-${l.id}`}
            hidden={filter !== "all" && filter !== l.id}
            aria-labelledby={`tg-h-${l.id}`}
            style={{ ["--layer" as string]: l.color, ["--layer-soft" as string]: l.colorSoft }}
          >
            <div className="tg-head">
              <span className="tg-no">{l.no}</span>
              <h3 id={`tg-h-${l.id}`}>
                {l.title} <span>{l.range}</span>
              </h3>
              <p>{l.question}</p>
            </div>
            <ul className="topic-grid">
              {topicsByLayer(l.id).map((t) => (
                <li key={t.slug} className="topic-card">
                  <span className="thumb" aria-hidden="true">
                    {THUMB[t.slug] && <img src={`/about/${THUMB[t.slug]}.webp`} alt="" width={560} height={330} loading="lazy" decoding="async" />}
                  </span>
                  <div className="body">
                    <ViewTransition name={`t-no-${t.slug}`} {...morph}>
                      <span className="no">{t.no}</span>
                    </ViewTransition>
                    <ViewTransition name={`t-title-${t.slug}`} {...morph}>
                      <h4>
                        <HoverLink href={`/topics/${t.slug}`}>{t.title}</HoverLink>
                      </h4>
                    </ViewTransition>
                    <p>{l.id === "design" ? t.lead : t.tagline}</p>
                  </div>
                  <span className="plus" aria-hidden="true">
                    +
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
