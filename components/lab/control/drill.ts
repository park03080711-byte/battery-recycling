/* 관제 훈련 — 시나리오 이름을 가린 채 재생하고, 화면 값만 보고 원인을 맞힌다.
   보기는 원인 갈래 7개. 같은 갈래 안의 시나리오(예: 선 빠짐 · 접촉 불량)는 같은 답으로 친다. */
import { LV, type Ev, type Run } from "./engine";

export const CAUSES = [
  { id: "heat", name: "셀 과열", presets: ["heat"] },
  { id: "current", name: "과전류", presets: ["short"] },
  { id: "sensor", name: "온도 센서 이상", presets: ["cut", "contact"] },
  { id: "comm", name: "통신 끊김", presets: ["wifi", "wifi-small", "wifi-nobuf"] },
  { id: "dew", name: "결로", presets: ["condense"] },
  { id: "leak", name: "바닥 누수", presets: ["leak"] },
  { id: "shock", name: "충격 · 기울어짐", presets: ["shock"] },
  { id: "door", name: "문 열림 · 사람 접근", presets: ["door"] },
] as const;
export type CauseId = (typeof CAUSES)[number]["id"];

export const causeOf = (preset: string) => CAUSES.find((c) => (c.presets as readonly string[]).includes(preset))!;

/** 다음 문제: 갈래를 고르게 뽑고(직전 갈래 제외), 그 안에서 시나리오 하나 */
export function nextPreset(prev?: string | null, rnd: () => number = Math.random) {
  const prevCause = prev ? causeOf(prev).id : null;
  const pool = CAUSES.filter((c) => c.id !== prevCause);
  const c = pool[Math.floor(rnd() * pool.length)];
  return c.presets[Math.floor(rnd() * c.presets.length)];
}

/** 정답이 드러나는 사유 문장 대신, 화면에 보이는 사실만 */
export function maskTitle(e: Ev): string {
  switch (e.kind) {
    case "up":
      return `${LV[e.lv ?? 1]} 단계로 올라감`;
    case "trip":
      return "위험 · 히터 차단";
    case "down":
      return `${LV[e.lv ?? 0]} 단계로 내려감`;
    case "fault":
      return "장치가 이상 신호를 보냄";
    case "cut":
      return "수신 끊김";
    case "back":
      return "다시 수신";
    case "heat-on":
      return "히터 켜짐";
    case "heat-off":
      return "히터 꺼짐";
    default:
      return e.title;
  }
}

/** 판단 시간의 기준: 가상 장치만 아는 사건 시각, 없으면 히터 켠 시각 */
export const truthEs = (run: Run) => run.ext.scene?.es ?? run.marks.heatOn?.es ?? 0;
