/* 3D 해체 순서 투어 · 접합 보기 데이터 (three.js 없이 — 화면 글과 숫자)
   개수: export_glb.py가 이 예시 팩 모델에서 센 값(data/anatomy-fasteners.json) → 모의
   단위 시간: Lander 외(2023, 102)가 실제 팩 여섯의 분해 비용을 계산할 때 쓴 작업 시간 → 학술 문헌
   두 값을 곱한 시간 → 재계산. 안전 확인 · 실런트 끊기 · 커넥터 뽑기 · 들어 올리기 시간은 넣지 않았다(근거 값이 없음)
   로봇 · 사람 표시: Hellmuth 외(2021, 64) — 나사 풀기는 대부분 자동화, 들어 올리기는 대부분 사람이 맡는 편이 낫다 */
import F from "@/data/anatomy-fasteners.json";
import type { Aim, FastKind, PartId } from "./scene";

export const COUNT: Record<FastKind, number> = {
  lid: F.lid,
  bms: F.bms,
  module: F.module,
  weld: F.weld,
};
export const BOLTS = F.lid + F.bms + F.module;
/** 단위 작업 시간(초) — Lander 외(2023): 나사 하나 약 14초 · 용접 하나 약 40초 */
export const UNIT = { bolt: 14, weld: 40 };
/** 화면에서 한 묶음이 다 풀리는 데 걸리는 시간(초) — 보기용이고 실제 작업 시간이 아니다 */
export const FAST_DUR: Record<FastKind, number> = {
  lid: 2.6,
  bms: 1.4,
  module: 2.4,
  weld: 3.4,
};
/** 단계에 들어가 강조한 뒤 풀기 시작할 때까지(밀리초) */
export const HOLD_MS = 900;
export const secOf = (k: FastKind) => COUNT[k] * (k === "weld" ? UNIT.weld : UNIT.bolt);

export type Step = {
  id: string;
  title: string;
  /** 진행 막대 · 단계 버튼의 짧은 이름 */
  short: string;
  /** 이 단계에서 풀거나 끊는 체결부 */
  kind: FastKind | null;
  /** 들어갈 때 · 다 풀고 난 뒤의 분해 정도(0~1, scene.ts의 EXPLODE) */
  ex: [number, number];
  aim: Aim;
  /** 고른 것처럼 비출 부품(안전 확인의 고전압 부품) */
  spot?: PartId;
  text: string;
  /** 시간을 왜 넣지 않았나 */
  skip?: string;
  who?: "robot" | "human";
};

export const STEPS: Step[] = [
  {
    id: "safe",
    title: "방전 · 차단 확인",
    short: "안전",
    kind: null,
    ex: [0, 0],
    aim: "bms",
    spot: "bms",
    text: "고전압 팩은 뜯기 전에 방전하고, 메인 릴레이가 끊겼는지 · 전압이 남았는지부터 확인해요. 주황색 피복이 고전압 부품이에요.",
    skip: "안전 확인 시간은 넣지 않았어요.",
  },
  {
    id: "lid",
    title: `덮개 볼트 ${F.lid}개 풀기`,
    short: "덮개",
    kind: "lid",
    ex: [0, 0.3],
    aim: "home",
    text: `덮개 둘레를 따라 박힌 볼트 ${F.lid}개를 하나씩 풀고 덮개를 들어 올려요.`,
    skip: "볼트를 다 풀어도 실런트를 끊어야 열리는데, 그 시간은 넣지 않았어요.",
    who: "robot",
  },
  {
    id: "bms",
    title: `BMS 볼트 ${F.bms}개 풀기`,
    short: "BMS",
    kind: "bms",
    ex: [0.3, 0.5],
    aim: "bms",
    text: "차단 장치 단자 너트 4개와 BMS 보드 고정 나사 4개를 풀고 BMS 칸을 들어내요.",
    skip: "모듈마다 이어진 감시 배선의 커넥터를 뽑는 시간은 넣지 않았어요.",
    who: "robot",
  },
  {
    id: "module",
    title: `모듈 볼트 ${F.module}개 풀기`,
    short: "모듈 볼트",
    kind: "module",
    ex: [0.5, 0.5],
    aim: "home",
    text: "모듈 7개마다 엔드플레이트 고정 볼트 4개와 단자 볼트 2개를 풀어요. 모듈 사이 버스바도 이 볼트로 물려 있어요.",
    who: "robot",
  },
  {
    id: "lift",
    title: "모듈 들어내기",
    short: "들어내기",
    kind: null,
    ex: [0.5, 0.72],
    aim: "home",
    text: "볼트가 빠진 모듈을 들어내요. 모듈 아래 갭필러가 접착형이면 떼어 내기가 훨씬 어려워져요.",
    skip: "들어 올리는 시간은 넣지 않았어요.",
    who: "human",
  },
  {
    id: "weld",
    title: `셀 탭 용접 ${F.weld}곳 끊기`,
    short: "용접",
    kind: "weld",
    ex: [0.72, 1],
    aim: "near-module",
    text: `모듈마다 셀 24장의 탭이 양쪽 버스바에 레이저로 용접돼 있어요(모듈 하나에 ${F.weld / 7}곳). 끊을 때 셀을 다칠 수 있어, 실제로는 모듈을 셀로 나누지 않고 통째로 파쇄하는 경우가 많아요.`,
  },
];

export const COUNTED = STEPS.filter((s) => s.kind);
export const TOTAL_SEC = COUNTED.reduce((a, s) => a + secOf(s.kind!), 0);

/** 초 → "약 12분" / "약 4시간 7분" */
export const fmtMin = (sec: number) => {
  const m = Math.round(sec / 60);
  if (m < 60) return `약 ${m}분`;
  return `약 ${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`;
};

/* ── 단면 보기 ──
   잘린 면 색: 재질 이름 → 색. 3D(scene.ts)와 범례가 같은 표를 쓴다. 빗금은 도면의 단면 표시 */
export const CUT_COLOR: Record<string, string> = {
  pouch: "#f2b544",
  pouch_edge: "#f2b544",
  foam: "#5b6474",
  gap_filler: "#3fc1a4",
  alu_brushed: "#9fb0c4",
  alu_cast: "#7d8ca1",
  stainless: "#c7ccd3",
  copper: "#e08a4f",
  tinned_cu: "#e08a4f",
  gold: "#e08a4f",
  hv_orange: "#ff7a2f",
  lid_paint: "#7d8796",
  coolant_blue: "#3b82f6",
  al_tab: "#e6e9ee",
  nickel: "#c98d5a",
};
export const CUT_OTHER = "#6b7280";

export type CutAxis = "z" | "x";

/* 미리 고른 단면 네 곳 — 자리와 카메라는 scene.ts가 모델 좌표에서 계산한다. 치수는 이 예시 팩 모델(tools/anatomy/scene.py) 값 */
export type SectionId = "stack" | "cell" | "tab" | "heat";
export const SECTIONS: { id: SectionId; short: string; title: string; text: string; facts: string[] }[] = [
  {
    id: "stack",
    short: "셀 적층",
    title: "셀 24장이 서 있는 모습",
    text: "앞줄 모듈을 길이 방향으로 잘랐어요. 셀 24장이 촘촘히 서 있고 두 장마다 폼이 끼어 있어요. 가운데 빈 자리는 모듈 하나를 뺀 곳이라 냉각판이 드러나요.",
    facts: ["셀 두께 8.6 mm · 간격 11.2 mm", "폼 2.2 mm — 충방전 때 조금씩 부푸는 셀을 받친다", "셀 2장씩 병렬로 묶어 모듈 하나에 12직렬"],
  },
  {
    id: "cell",
    short: "셀 한 장",
    title: "셀 한 장의 넓은 면",
    text: "셀 한 장의 한가운데를 폭 방향으로 잘랐어요. 넓고 얇은 파우치 셀이 모듈 폭을 거의 다 차지하고, 앞뒤 끝으로 탭이 나와 버스바에 이어져요.",
    facts: ["셀 372 × 98 mm", "모듈 높이 108 mm 가운데 셀이 98 mm", "모듈 2줄이 가운데 칸막이를 사이에 두고 마주 본다"],
  },
  {
    id: "tab",
    short: "탭 · 용접",
    title: "탭이 버스바에 붙는 곳",
    text: `셀 끝을 가까이서 봐요. 얇은 탭이 셀 연결 기판을 지나 구리 버스바에 레이저로 용접돼 있어요. 해체 순서에서 가장 오래 걸린 곳이에요(용접 ${F.weld}곳 · ${fmtMin(secOf("weld"))}).`,
    facts: ["탭 두께 0.9 mm — 양극은 알루미늄, 음극은 니켈 도금 구리", "버스바 두께 3 mm — 셀 2장씩 묶는다", "용접을 끊을 때 셀을 다칠 수 있다"],
  },
  {
    id: "heat",
    short: "열 통로",
    title: "열이 빠지는 길",
    text: "모듈 바닥을 가까이서 봐요. 셀의 열은 아래로 갭필러 → 냉각판 → 냉각수로 빠져요. 갭필러가 접착형이면 모듈을 떼어 내기가 훨씬 어려워져요(해체 순서 5단계).",
    facts: ["갭필러 3 mm — 모듈과 냉각판 사이 틈을 메운다", "냉각판 12 mm + 위쪽 유로 돌기 4.5 mm", "트레이 바닥 6 mm"],
  },
];

/** 범례 — 잘린 면에 보이는 층 */
export const CUT_LEGEND: { c: string; label: string; note: string }[] = [
  { c: CUT_COLOR.pouch, label: "셀 (파우치)", note: "에너지가 저장되는 곳" },
  { c: CUT_COLOR.foam, label: "셀 사이 폼", note: "부풀음을 받친다" },
  { c: CUT_COLOR.al_tab, label: "탭", note: "셀의 양극 · 음극 출구" },
  { c: CUT_COLOR.copper, label: "구리", note: "버스바 · 단자" },
  { c: CUT_COLOR.alu_brushed, label: "알루미늄", note: "엔드플레이트 · 냉각판 · 트레이" },
  { c: CUT_COLOR.gap_filler, label: "갭필러", note: "열을 냉각판으로 넘긴다" },
  { c: CUT_OTHER, label: "플라스틱 · 기타", note: "셀 연결 기판 · 커버" },
];
