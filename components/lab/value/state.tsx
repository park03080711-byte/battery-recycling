"use client";
/* LAB 05: 고른 셀 종류 · 회수 공정을 여러 절이 함께 쓴다. ver = 바꾼 횟수(바뀐 칸을 잠깐 빛낼 때 쓴다, 처음엔 0) */
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Chem, El, ProcId } from "./data";

/** 원소 색 — 뜻이 있는 색: 니켈 초록 · 코발트 블루 · 리튬 불꽃 진홍 · 망간 과망간산 보라 · 구리 · 알루미늄 회청 */
/* 원소 색 — CSS 변수 + 밝은 기본값(다크 모드는 app/dark.css가 변수만 바꾼다) */
export const EL_COLOR: Record<El, string> = { Ni: "var(--el-ni, #3f8a5a)", Co: "var(--el-co, #2f56c9)", Li: "var(--el-li, #c8324f)", Mn: "var(--el-mn, #7b4bb8)", Cu: "var(--el-cu, #c0692e)", Al: "var(--el-al, #7f93ab)" };

type V = { chem: Chem; setChem: (c: Chem) => void; proc: ProcId; setProc: (p: ProcId) => void; ver: number };
const Ctx = createContext<V | null>(null);

export function ValueProvider({ children }: { children: ReactNode }) {
  const [chem, setChemS] = useState<Chem>("NMC811");
  const [proc, setProcS] = useState<ProcId>("eu2031");
  const [ver, setVer] = useState(0);
  const setChem = (c: Chem) => {
    if (c === chem) return;
    setChemS(c);
    setVer((v) => v + 1);
  };
  const setProc = (p: ProcId) => {
    if (p === proc) return;
    setProcS(p);
    setVer((v) => v + 1);
  };
  return <Ctx.Provider value={{ chem, setChem, proc, setProc, ver }}>{children}</Ctx.Provider>;
}

export function useValue() {
  const v = useContext(Ctx);
  if (!v) throw new Error("ValueProvider 밖");
  return v;
}
