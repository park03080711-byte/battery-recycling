import type { Metadata } from "next";
import { ViewTransition, type ComponentType } from "react";
import { slide } from "@/components/motion";
import { notFound } from "next/navigation";
import { topics, topicBySlug } from "@/data/topics";
import RemanPage from "@/components/rm/RemanPage";
import ReusePage from "@/components/rs/ReusePage";
import RecyclingPage from "@/components/rc/RecyclingPage";
import UpcyclingPage from "@/components/up/UpcyclingPage";
import SohPage from "@/components/sh/SohPage";
import SafetyPage from "@/components/sf/SafetyPage";
import DisassemblyPage from "@/components/ad/DisassemblyPage";
import ByproductPage from "@/components/bp/ByproductPage";
import TraceabilityPage from "@/components/tr/TraceabilityPage";
import CertificationPage from "@/components/ce/CertificationPage";
import LcaPage from "@/components/lc/LcaPage";
import TeaPage from "@/components/te/TeaPage";
import SupplyPage from "@/components/sc/SupplyPage";
import DesignPage from "@/components/df/DesignPage";

type Params = { slug: string };

/* 14개 주제 페이지 — 주제마다 지도 · 공정 재생 · 근거 문헌을 갖춘 전용 페이지 (2026년 9~11월 개편 완료) */
const PAGES: Record<string, ComponentType> = {
  remanufacturing: RemanPage,
  reuse: ReusePage,
  recycling: RecyclingPage,
  upcycling: UpcyclingPage,
  "soh-diagnosis": SohPage,
  safety: SafetyPage,
  "automated-disassembly": DisassemblyPage,
  "byproduct-recovery": ByproductPage,
  traceability: TraceabilityPage,
  certification: CertificationPage,
  lca: LcaPage,
  "techno-economic": TeaPage,
  "supply-chain": SupplyPage,
  "design-for-disassembly": DesignPage,
};

export function generateStaticParams(): Params[] {
  return topics.map((t) => ({ slug: t.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const t = topicBySlug(slug);
  if (!t) return {};
  return { title: `${t.no}. ${t.title}`, description: t.lead };
}

export default async function TopicPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const Page = PAGES[slug];
  if (!topicBySlug(slug) || !Page) notFound();
  // 이전 · 다음 주제 링크(nav-forward / nav-back)일 때만 좌우로 밀린다. 그 밖의 이동은 그대로 바뀐다
  return (
    <ViewTransition {...slide}>
      <Page />
    </ViewTransition>
  );
}
