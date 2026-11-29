/* 문헌 번호 → 그 문헌을 인용한 주제 페이지 (각 주제 data.ts의 cited에서 모음 — 페이지 아래 근거 목록과 같은 값) */
import { topics } from "@/data/topics";
import { cited as ad } from "../ad/data";
import { cited as bp } from "../bp/data";
import { cited as ce } from "../ce/data";
import { cited as df } from "../df/data";
import { cited as lc } from "../lc/data";
import { cited as rc } from "../rc/data";
import { cited as rm } from "../rm/data";
import { cited as rs } from "../rs/data";
import { cited as sc } from "../sc/data";
import { cited as sf } from "../sf/data";
import { cited as sh } from "../sh/data";
import { cited as te } from "../te/data";
import { cited as tr } from "../tr/data";
import { cited as up } from "../up/data";

const bySlug: Record<string, { papers: number[] }> = {
  remanufacturing: rm,
  reuse: rs,
  recycling: rc,
  upcycling: up,
  "soh-diagnosis": sh,
  safety: sf,
  "automated-disassembly": ad,
  "byproduct-recovery": bp,
  traceability: tr,
  certification: ce,
  lca: lc,
  "techno-economic": te,
  "supply-chain": sc,
  "design-for-disassembly": df,
};

export interface TopicTag {
  slug: string;
  no: string;
  title: string;
}

/** 주제 순서(01 → 14)대로 */
export const topicTags: TopicTag[] = topics.map((t) => ({ slug: t.slug, no: t.no, title: t.title }));

export function topicsCiting(id: number): string[] {
  return topicTags.filter((t) => bySlug[t.slug]?.papers.includes(id)).map((t) => t.slug);
}

export function citedCount(slug: string): number {
  return bySlug[slug]?.papers.length ?? 0;
}
