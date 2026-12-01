/* 근거 표식 — 사이트 전체에서 '이 내용 · 숫자는 어디서 왔나'를 같은 모양으로 보인다.
   자료 출처(주제 페이지): 학술 문헌 ● · 정책 · 규정 ■ · 기업 발표 ▲ · 조사자 판단 ◆
   값의 성격(실험실):     실측 ◉ · 데이터시트 □ · 모의 ◌(점선 고리) · 재계산 ◐ · 가정 ○ · 공개 데이터 ▨(빗금 네모)
   색만이 아니라 모양과 글자로 구분한다. chip은 바탕을 깐 알약 모양. */
import type { ReactNode } from "react";
import type { Level } from "@/components/rc/sources";

export type ValueKind = "measured" | "datasheet" | "sim" | "recalc" | "assumed" | "public";
export type MarkKind = Level | ValueKind;

export const MARK_LABEL: Record<MarkKind, string> = {
  paper: "학술 문헌",
  policy: "정책 · 규정",
  company: "기업 발표",
  judgement: "조사자 판단",
  measured: "실측",
  datasheet: "데이터시트",
  sim: "모의",
  recalc: "재계산",
  assumed: "가정",
  public: "공개 데이터",
};

/** LAB 02 부품 근거(한글 값) → 표식 */
export const EVIDENCE_KIND: Record<string, ValueKind> = { 실측: "measured", 데이터시트: "datasheet", 가정: "assumed" };

export default function Mark({ kind, chip, children }: { kind: MarkKind; chip?: boolean; children?: ReactNode }) {
  return (
    <span className={`mk mk-${kind}${chip ? " chip" : ""}`}>
      <i aria-hidden="true" />
      {children ?? MARK_LABEL[kind]}
    </span>
  );
}
