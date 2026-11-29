/**
 * 11 전과정평가 페이지 데이터. 모든 수치는 출처(src)와 근거 수준(level)을 함께 가진다.
 * 86~91번 문헌은 2026년 11월 이 페이지를 개편하며 추가했다(DOI로 실존 · 서지 확인). 90 · 91번은 국내 연구.
 * 방법은 ISO 14040 · 14044(P11), EU 탄소발자국은 규정 원문 제7조 · 부속서 II(P7)와 집행위 추진 페이지(P12).
 */
import type { MapStep } from "../rc/SystemMap";
import type { Level, Src } from "../rc/sources";
import { collectCited } from "../rc/sources";

export const facts: { value: string; unit?: string; label: string; detail: string; level: Level; src: Src[] }[] = [
  {
    value: "58",
    unit: "% 이상",
    label: "재활용 원료가 줄인 온실가스 (실제 공장 자료)",
    detail:
      "스탠퍼드대 연구진이 미국 재활용 기업의 실제 운영 자료로 계산한 결과, 다 쓴 배터리를 섞어 받아 배터리용 원료로 만들면 광산에서 오는 원료보다 환경영향이 적어도 58% 줄었습니다. 온실가스 · 에너지 · 물 세 가지를 모두 봤습니다.",
    level: "paper",
    src: [86],
  },
  {
    value: "5",
    unit: "배까지",
    label: "전기를 어디서 받느냐에 따른 차이",
    detail:
      "같은 연구에서 재활용 공장의 환경영향은 대부분 전기 사용에서 나왔고, 어떤 전력을 쓰느냐에 따라 온실가스가 최대 5배까지 달라졌습니다. 같은 공정도 어디에 세우느냐가 결과를 바꿉니다.",
    level: "paper",
    src: [86],
  },
  {
    value: "1/3",
    unit: "가까이",
    label: "재활용 이득을 두 번 셀 위험이 있는 연구 (25편 중)",
    detail:
      "스웨덴 찰머스공대 연구진이 배터리 전과정평가 25편을 살펴보니, 거의 3분의 1이 재활용 원료를 넣은 몫과 재활용으로 아낀 몫을 함께 계산하는 혼합 방식을 썼습니다. 이렇게 하면 재활용의 이득을 두 번 셀 수 있습니다.",
    level: "paper",
    src: [88],
  },
];

/* 전과정평가의 네 단계 (ISO 14040) */
export const phases: { k: string; t: string; d: string }[] = [
  { k: "1", t: "목적과 범위", d: "무엇을 비교할지, 기준 단위(기능 단위)와 어디까지 셀지(경계)를 정합니다." },
  { k: "2", t: "목록 분석", d: "경계 안의 모든 공정에 들어간 원료 · 전기 · 연료와 나온 배출을 적습니다." },
  { k: "3", t: "영향 평가", d: "적은 목록을 기후변화(CO₂ 환산) · 물 · 산성화 같은 영향으로 바꿉니다." },
  { k: "4", t: "해석", d: "결과가 가정에 얼마나 민감한지 확인하고 결론의 한계를 밝힙니다." },
];
export const phaseSrc: Src[] = ["P11"];

/* 두 갈래 공급망 — g: 0 광산에서 오는 원료, 1 폐배터리에서 오는 원료 */
export const steps: MapStep[] = [
  {
    id: "s1",
    g: 0,
    title: "광산 — 캐내는 데서 시작",
    short: "광산",
    detail:
      "리튬 · 니켈 · 코발트를 품은 광석을 캐고 1차로 골라 정광을 만듭니다. 광산 원료로 만드는 길에서는 이렇게 캐내고 옮기는 앞 단계가 영향의 최대 30%까지 차지했습니다.",
    in: "광석",
    out: "정광",
  },
  {
    id: "s2",
    g: 0,
    title: "제련 · 정제 — 가장 큰 몫",
    short: "제련",
    detail:
      "정광을 녹이고 걸러 배터리에 쓸 만큼 순수한 화합물로 만듭니다. 비교한 연구에서 공장 안 정제 단계만 따지면 양극재 1 kg당 14.5 kg CO₂e로, 재활용 공장의 두 배가 넘었습니다.",
    in: "정광",
    out: "배터리용 금속 화합물",
  },
  {
    id: "s3",
    g: 0,
    title: "운송 — 바다를 건너",
    short: "먼 운송",
    detail:
      "광산과 제련소, 양극재 공장은 서로 다른 대륙에 있는 경우가 많습니다. 같은 연구에서 광산 정광을 옮기는 데만 양극재 1 kg당 3.68 kg CO₂e가 나왔습니다.",
    in: "배터리용 금속 화합물",
    out: "양극재 공장으로",
  },
  {
    id: "d1",
    g: 1,
    title: "수거 — 가까이에서 모은다",
    short: "수거",
    detail:
      "다 쓴 전기차 배터리를 떼어 가까운 재활용 공장으로 옮깁니다. 같은 연구에서 전기차 팩을 옮기는 데 든 몫은 양극재 1 kg당 0.073 kg CO₂e로, 광산 정광 운송의 50분의 1 수준이었습니다.",
    in: "다 쓴 배터리 팩",
    out: "재활용 공장으로",
  },
  {
    id: "d2",
    g: 1,
    title: "재활용 공장 — 절반 아래로",
    short: "재활용",
    detail:
      "파쇄 · 선별로 블랙매스를 만들고 녹여 다시 배터리용 화합물로 만듭니다(03 재활용). 공장 안만 따지면 다 쓴 배터리로 만든 양극재는 1 kg당 6.1 kg CO₂e, 배터리를 만들다 나온 공정 스크랩으로 만들면 2.8 kg CO₂e였습니다.",
    in: "블랙매스",
    out: "배터리용 금속 화합물",
  },
  {
    id: "d3",
    g: 1,
    title: "전력 — 같은 공장, 다른 숫자",
    short: "전력",
    detail:
      "재활용 공장의 영향은 대부분 전기에서 나옵니다. 연구진이 공장의 전력만 다른 지역 전력으로 바꿔 계산하자 온실가스가 최대 5배까지 달라졌습니다. 더 깨끗한 지역 전력을 쓰면 광산 원료 대비 최대 87.4%까지 줄었습니다.",
    in: "전력망의 전기",
    out: "공장의 탄소발자국",
  },
];
export const stepSrc: Src[] = [86];

/* 그림: 공장 안(정제 단계) 온실가스 — 양극재 1 kg(NCA 환산)당 kg CO₂e (Machala 외 2025) */
export const gate: { k: string; v: number; note: string; tone: "mine" | "rec" | "scrap" }[] = [
  { k: "광산 원료 정제", v: 14.5, note: "기존 공급망", tone: "mine" },
  { k: "다 쓴 배터리 재활용", v: 6.1, note: "57.7% 적음", tone: "rec" },
  { k: "공정 스크랩 재활용", v: 2.8, note: "80.9% 적음", tone: "scrap" },
];
export const cuts: { k: string; bat: number; scrap: number }[] = [
  { k: "온실가스", bat: 57.7, scrap: 80.9 },
  { k: "에너지", bat: 77.1, scrap: 88.7 },
  { k: "물", bat: 72.2, scrap: 87.7 },
];

/* 경계 고르기 — 어떤 단계까지 세나 */
export const stages: { id: string; t: string }[] = [
  { id: "mine", t: "채굴" },
  { id: "refine", t: "정제" },
  { id: "ship", t: "운송" },
  { id: "cell", t: "셀 · 팩 제조" },
  { id: "dist", t: "유통" },
  { id: "use", t: "사용" },
  { id: "collect", t: "수거 · 해체" },
  { id: "recycle", t: "재활용" },
];
export const bounds: { id: string; t: string; sub: string; on: string[]; fu: string; d: string; src: Src[] }[] = [
  {
    id: "gate",
    t: "공장 안",
    sub: "gate-to-gate",
    on: ["refine", "recycle"],
    fu: "양극재 1 kg",
    d: "공장 문 안쪽의 정제 공정만 봅니다. 위 막대그래프의 14.5 · 6.1 · 2.8이 이 경계의 숫자입니다.",
    src: [86],
  },
  {
    id: "c2g",
    t: "요람에서 공장 문까지",
    sub: "cradle-to-gate",
    on: ["mine", "refine", "ship", "collect", "recycle"],
    fu: "양극재 1 kg",
    d: "캐내고(또는 모으고) 옮기는 앞 단계까지 넣습니다. 재활용 길에서는 앞 단계가 4% 미만, 광산 길에서는 최대 30%였습니다.",
    src: [86],
  },
  {
    id: "eu",
    t: "EU 배터리 탄소발자국",
    sub: "규정 부속서 II",
    on: ["mine", "refine", "ship", "cell", "dist", "collect", "recycle"],
    fu: "배터리가 일생 내놓는 전기 1 kWh",
    d: "원료 채굴 · 전처리, 셀 · 팩 제조, 유통, 수거 · 해체 · 재활용을 넣고 사용 단계는 뺍니다. 제조사가 손댈 수 없는 부분이라는 이유입니다.",
    src: ["P7"],
  },
  {
    id: "c2c",
    t: "요람에서 무덤까지",
    sub: "cradle-to-grave",
    on: ["mine", "refine", "ship", "cell", "dist", "use", "collect", "recycle"],
    fu: "예: 전기차 주행 1 km",
    d: "사용 단계까지 모두 넣습니다. 이때는 충전하는 전기가 결과를 크게 좌우합니다(02 재사용의 중국 사례).",
    src: [44],
  },
];

/* 경로마다 다르다 */
export const routes: { k: string; d: string; src: Src[] }[] = [
  {
    k: "건식 · 습식은 큰 차이를 못 낸다는 계산",
    d: "카네기멜런대 연구진은 NMC · NCA · LFP 셀을 놓고 세 재활용 경로를 비교해, 원소 단위로 되돌리는 건식 · 습식 재활용은 전과정 온실가스를 크게 줄이지 못하고 양극재를 그대로 되살리는 직접재생은 줄일 수 있다고 봤습니다.",
    src: [87],
  },
  {
    k: "습식이 건식보다 낫지만 대가가 있다",
    d: "리뷰 연구들은 건식제련이 에너지를 많이 쓰면서 리튬을 잃고, 습식제련이 회수율과 환경 성능에서 앞서지만 약품 · 폐수 관리가 필요하다고 정리했습니다(03 재활용).",
    src: [3, 2],
  },
  {
    k: "새 기술의 절감 수치는 대부분 실험실 값",
    d: "용융염으로 낮은 온도에서 되살리는 방식은 에너지 약 20% 절감이 보고됐지만 실험실 단계입니다(04 업사이클링).",
    src: [27],
  },
  {
    k: "국내 연구는 아직 적다",
    d: "국내 연구진은 폐배터리 재활용 공정의 전과정평가가 국내에서 활발하지 않다고 짚고 해외 사례를 정리했습니다. 다른 국내 리뷰는 재활용 공정용 국내 목록(LCI) 자료와 시나리오를 만드는 일을 과제로 꼽았습니다.",
    src: [90, 91],
  },
];

/* 재활용을 어느 쪽 장부에 적나 — 할당 방식 (개념) */
export const allocs: { id: string; t: string; sub: string; first: string[]; second: string[]; d: string; risk?: string }[] = [
  {
    id: "cut",
    t: "끊어 세기",
    sub: "cut-off · 재생원료 투입 방식",
    first: ["만들기", "사용", "수거"],
    second: ["재활용 공정", "재생원료로 만들기"],
    d: "첫 배터리는 수거까지만 책임집니다. 재활용 공정의 부담과 이득은 재생원료를 받아 쓰는 다음 배터리 몫입니다. EU 배터리 여권 사업단(Battery Pass 컨소시엄)은 가장 투명하다는 이유로 이 방식을 권했습니다.",
  },
  {
    id: "avoid",
    t: "아낀 만큼 빼기",
    sub: "avoided burden · 재활용 크레딧 방식",
    first: ["만들기", "사용", "수거", "재활용 공정", "아낀 광산 원료 (−)"],
    second: ["광산 원료로 만들기"],
    d: "첫 배터리가 재활용 공정까지 책임지는 대신, 재활용으로 아낀 광산 원료만큼을 빼 줍니다. 다음 배터리는 광산 원료를 쓴 것처럼 셉니다. 살펴본 25편 가운데 19편이 이 방식이었습니다.",
  },
  {
    id: "mix",
    t: "섞어 쓰기",
    sub: "혼합 — 두 번 셈",
    first: ["재생원료로 만들기", "사용", "수거", "재활용 공정", "아낀 광산 원료 (−)"],
    second: [],
    d: "한 배터리에 재생원료를 넣은 몫(끊어 세기)과 아낀 광산 원료(아낀 만큼 빼기)를 함께 적습니다. 같은 재활용을 두 번 세게 되어 결과가 실제보다 좋아 보일 수 있습니다.",
    risk: "이중 계산",
  },
];
export const allocSrc: Src[] = [88, "P13"];

/* 한국과 EU — 날짜순 */
export const timeline: { when: string; who: "KR" | "EU"; t: string; d: string; src: Src[]; done?: boolean }[] = [
  { when: "2023.8.17", who: "EU", t: "배터리 규정 발효", d: "전기차 배터리부터 전과정 탄소발자국 신고 · 등급 · 상한을 차례로 도입", src: ["P7"], done: true },
  { when: "2024.4~5", who: "EU", t: "계산법 초안 의견수렴", d: "전기차 배터리 탄소발자국 계산 · 검증법 위임규정 초안", src: ["P12"], done: true },
  { when: "2026.11 현재", who: "EU", t: "계산법 확정 전", d: "집행위 페이지에 '채택 예정'으로 남아 있음 — 신고는 계산법 시행 12개월 뒤부터", src: ["P12", "P7"] },
];

export const toc = [
  { id: "rc-summary", label: "요약" },
  { id: "lc-what", label: "무엇을, 어디까지 재나" },
  { id: "lc-map", label: "두 갈래 공급망" },
  { id: "lc-num", label: "숫자로 보기" },
  { id: "lc-route", label: "경로마다 다르다" },
  { id: "lc-method", label: "같은 재료, 다른 답" },
  { id: "lc-rules", label: "EU 탄소발자국" },
  { id: "lc-next", label: "남은 과제" },
  { id: "rc-refs", label: "근거 문헌" },
];

/** 이 주제 페이지가 인용한 문헌 · 기타 자료 — 페이지 아래 근거 목록과 참고문헌 페이지의 '인용한 주제'가 함께 씀 */
export const cited = collectCited(
  facts.flatMap((f) => f.src),
  phaseSrc,
  stepSrc,
  routes.flatMap((r) => r.src),
  allocSrc,
  timeline.flatMap((t) => t.src),
  [24, 44, 89, "P7"]
);
