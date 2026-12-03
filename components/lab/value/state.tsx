"use client";
/* LAB 05: 고른 셀 종류 · 회수 공정을 여러 절이 함께 쓴다 */
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Chem, El, ProcId } from "./data";

/** 원소 색 — 뜻이 있는 색: 니켈 초록 · 코발트 블루 · 리튬 불꽃 진홍 · 망간 과망간산 보라 · 구리 · 알루미늄 회청 */
export const EL_COLOR: Record<El, string> = { Ni: "#3f8a5a", Co: "#2f56c9", Li: "#c8324f", Mn: "#7b4bb8", Cu: "#c0692e", Al: "#7f93ab" };

type V = { chem: Chem; setChem: (c: Chem) => void; proc: ProcId; setProc: (p: ProcId) => void };
const Ctx = createContext<V | null>(null);

export function ValueProvider({ children }: { children: ReactNode }) {
  const [chem, setChem] = useState<Chem>("NMC811");
  const [proc, setProc] = useState<ProcId>("eu2031");
  return <Ctx.Provider value={{ chem, setChem, proc, setProc }}>{children}</Ctx.Provider>;
}

export function useValue() {
  const v = useContext(Ctx);
  if (!v) throw new Error("ValueProvider 밖");
  return v;
}
