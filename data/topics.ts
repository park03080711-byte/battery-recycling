import type { LayerId } from "./layers";

export interface Fact {
  value: string;
  label: string;
  note?: string;
}

export type Coverage = "심층 분석" | "개괄" | "병목으로 다룸" | "확장 후보";

export interface Topic {
  no: string;
  slug: string;
  layer: LayerId;
  title: string;
  en: string;
  tagline: string;
  lead: string;
  coverage: Coverage;
  facts: Fact[];
  related: string[];
}

export const topics: Topic[] = [
  /* ───────────────────────── A. 처리 경로 ───────────────────────── */
  {
    no: "01",
    slug: "remanufacturing",
    layer: "paths",
    title: "재제조",
    en: "Remanufacturing",
    tagline: "지친 셀만 바꿔 다시 전기차로",
    lead: "잔존용량이 80% 이상 남은 배터리를 분해하고, 열화된 셀만 교체한 뒤 다시 조립해 본래 성능으로 되돌리는 경로입니다. 다시 자동차에 실리기 때문에 세 경로 가운데 안전 기준이 가장 높습니다.",
    coverage: "개괄",
    facts: [
      { value: "80%+", label: "잔존용량 분류 기준", note: "일반적 기준, 사업자·용도별 상이" },
      { value: "3단계", label: "품질 점검 체계", note: "성능평가 · 유통 전 안전검사 · 정기 안전검사" },
      { value: "국토교통부", label: "소관 부처", note: "자동차관리법 제30조의2" },
    ],
    related: ["soh-diagnosis", "automated-disassembly", "reuse"],
  },
  {
    no: "02",
    slug: "reuse",
    layer: "paths",
    title: "재사용",
    en: "Reuse · Second Life",
    tagline: "자동차엔 부족해도 ESS엔 충분하다",
    lead: "잔존용량 60~80%의 배터리를 에너지저장장치(ESS)처럼 성능 요구가 낮은 용도로 옮겨 쓰는 경로입니다. 배터리 제조에 이미 들어간 에너지를 더 오래 활용한다는 점이 핵심입니다.",
    coverage: "개괄",
    facts: [
      { value: "60~80%", label: "잔존용량 분류 기준", note: "일반적 기준" },
      { value: "6+", label: "대표 활용처", note: "ESS · UPS · 태양광 가로등 · 골프카 · 전기이륜차 · 전동휠체어" },
      { value: "환경부", label: "소관 부처", note: "친환경산업법(신설 예정)" },
    ],
    related: ["soh-diagnosis", "lca", "recycling"],
  },
  {
    no: "03",
    slug: "recycling",
    layer: "paths",
    title: "재활용",
    en: "Recycling",
    tagline: "배터리를 원소로 되돌리는 일",
    lead: "잔존용량 60% 미만의 배터리를 부수고 녹여 리튬·니켈·코발트 같은 유가금속을 원소 단위로 회수합니다. 리사이클링 공정은 크게 9가지로 분류되며, 이 중 상용화된 것은 4가지입니다.",
    coverage: "심층 분석",
    facts: [
      { value: "95%+", label: "습식제련 회수율", note: "기업 자체 발표 기준" },
      { value: "9 / 4", label: "공정 분류 / 상용화", note: "세부 변형 포함 시 14가지" },
      { value: "4 of 5", label: "세계 상위 양산 업체 중 습식 채택", note: "이유는 리튬 회수" },
    ],
    related: ["upcycling", "byproduct-recovery", "lca"],
  },
  {
    no: "04",
    slug: "upcycling",
    layer: "paths",
    title: "업사이클링",
    en: "Upcycling",
    tagline: "원소로 돌아가지 않고 새 소재로",
    lead: "지금까지의 방식은 모두 폐배터리를 원소나 재생 활물질로 되돌려 다시 배터리 원료로 쓰는 순환을 전제합니다. 업사이클링은 그 고리를 끊고, 금속을 회수하지 않은 채 곧바로 다른 기능성 소재로 재구성합니다.",
    coverage: "심층 분석",
    facts: [
      { value: "1,170", label: "CoTPA 전극 용량 (mAh/g)", note: "폐LiCoO₂ + 폐PET" },
      { value: "92.1%", label: "500사이클 후 용량 유지", note: "Dai 외, 2026" },
      { value: "2", label: "세부 변형", note: "레독스 흐름전지 투입 / 금속-유기 전극" },
    ],
    related: ["recycling", "techno-economic", "supply-chain"],
  },

  /* ───────────────────────── B. 지원 기술 ───────────────────────── */
  {
    no: "05",
    slug: "soh-diagnosis",
    layer: "support",
    title: "잔존수명 진단",
    en: "State-of-Health Diagnosis",
    tagline: "세 갈래 길의 입구",
    lead: "배터리의 남은 성능을 빠르고 정확하게 매기는 기술입니다. 재제조·재사용·재활용 중 어디로 보낼지가 여기서 정해지므로, 세 경로 전체의 입구에 해당합니다.",
    coverage: "병목으로 다룸",
    facts: [
      { value: "80 · 60", label: "경로가 갈리는 잔존용량(%)", note: "일반적 기준" },
      { value: "70%+", label: "짧은 펄스 시험의 시간 단축", note: "완전 용량 측정 대비" },
      { value: "2027.5", label: "탈거 전 성능평가 의무화", note: "사용후배터리법 시행" },
    ],
    related: ["remanufacturing", "reuse", "traceability"],
  },
  {
    no: "06",
    slug: "safety",
    layer: "support",
    title: "안전 관리",
    en: "Safety Management",
    tagline: "모든 공정은 방전에서 시작한다",
    lead: "완전 방전, 열폭주 방지, 운송 규제 대응을 아우르는 주제입니다. 폐배터리는 비어 보여도 전기와 가연성 전해액을 품고 있어, 어떤 경로든 첫 단계는 위험을 없애는 일입니다.",
    coverage: "확장 후보",
    facts: [
      { value: "0.6 V", label: "방전 뒤 되살아난 전압", note: "소금물 방전 연구" },
      { value: "20~200", label: "화재 시 불화수소 (mg/Wh)", note: "상용 배터리 7종 연소 시험" },
      { value: "3년", label: "재사용 제품 정기 안전검사", note: "사용후배터리법 제16조" },
    ],
    related: ["automated-disassembly", "byproduct-recovery", "recycling"],
  },
  {
    no: "07",
    slug: "automated-disassembly",
    layer: "support",
    title: "자동화 해체",
    en: "Automated Disassembly",
    tagline: "사람 손에서 로봇 팔로",
    lead: "배터리 팩 해체는 지금도 대부분 수작업입니다. 위험하고, 팩마다 설계가 달라 표준화도 어렵습니다. 로보틱스와 원격조작으로 안전성과 비용 효율을 함께 잡으려는 연구가 이 주제입니다.",
    coverage: "병목으로 다룸",
    facts: [
      { value: "57%", label: "곧바로 자동화할 수 있는 팩→모듈 해체 작업", note: "PHEV 팩 기술경제성 분석" },
      { value: "약 2배", label: "절단에서 로봇이 사람보다 빠른 정도", note: "집어 옮기기 · 분류는 사람이 빠름" },
      { value: "46단계", label: "팩 하나의 해체 순서", note: "나사 풀기는 자동화, 들기는 사람" },
    ],
    related: ["safety", "remanufacturing", "design-for-disassembly"],
  },
  {
    no: "08",
    slug: "byproduct-recovery",
    layer: "support",
    title: "부산물 회수",
    en: "By-product Recovery",
    tagline: "버려지던 전해액과 흑연",
    lead: "현재 재활용 공정은 리튬·니켈·코발트 같은 금속에 집중합니다. 전해액은 열처리로 휘발시키고 흑연도 대부분 회수하지 않습니다. 안전을 위해 없애는 것이지 회수하는 것이 아니며, 이 공백이 가장 큰 영역입니다.",
    coverage: "확장 후보",
    facts: [
      { value: "89.1%", label: "CO₂로 뽑아낸 전해액", note: "액체 CO₂ + 용매, 실험실" },
      { value: "99.82%+", label: "CO₂와 물로 먼저 뽑은 탄산리튬 순도", note: "COOL 공정 · 200 L 파일럿" },
      { value: "387", label: "되살린 흑연 용량 (mAh/g)", note: "상용 흑연과 비슷" },
    ],
    related: ["recycling", "safety", "lca"],
  },
  {
    no: "09",
    slug: "traceability",
    layer: "support",
    title: "이력관리",
    en: "Battery Passport · Traceability",
    tagline: "제조부터 재활용까지 한 줄로",
    lead: "배터리의 제조부터 운행, 회수, 재활용까지 생긴 기록을 식별번호 하나에 묶어 따라다니게 하는 장치입니다. EU는 2027년 2월부터 배터리 여권을 의무화하고, 한국은 2025년 2월부터 배터리 식별번호를 자동차등록원부에 올리고 있습니다.",
    coverage: "확장 후보",
    facts: [
      { value: "2027.2", label: "EU 배터리 여권 의무", note: "전기차 · 2 kWh 초과 산업용 배터리" },
      { value: "3번", label: "남겨야 할 SOH 기록", note: "남은 수명을 내다보려면" },
      { value: "2.24%p", label: "검사 기록으로 예측한 SOH 오차", note: "국내 연구" },
    ],
    related: ["certification", "design-for-disassembly", "soh-diagnosis"],
  },
  {
    no: "10",
    slug: "certification",
    layer: "support",
    title: "재생원료 인증",
    en: "Recycled Content Certification",
    tagline: "얼마나 되살렸는지 증명하는 일",
    lead: "재생원료의 생산과 사용을 제3자가 확인해 주는 제도입니다. 재생원료는 광물 원료와 화학적으로 같아 기록으로 증명해야 하므로, 국내 인증은 공장의 투입량 대비 생산량을 공정 단위로 확인합니다. EU의 재생원료 최소 비율에 대응하는 근거가 됩니다.",
    coverage: "확장 후보",
    facts: [
      { value: "8종", label: "국내 재생원료 생산 인증 시범 대상", note: "2026.6 시범사업, 2027.5 시행" },
      { value: "12개월", label: "EU 초안의 질량수지 기간 상한", note: "공장 단위 · 확정 전" },
      { value: "69/108", label: "2036 코발트 목표에 재생 코발트가 모자란 시나리오", note: "Zhou 외, 2024" },
    ],
    related: ["traceability", "supply-chain", "recycling"],
  },

  /* ───────────────────────── C. 평가 ───────────────────────── */
  {
    no: "11",
    slug: "lca",
    layer: "evaluation",
    title: "전과정평가",
    en: "Life Cycle Assessment",
    tagline: "환경에 정말 이로운가를 숫자로",
    lead: "원료 채취부터 폐기까지 전 과정의 환경영향을 더하는 방법론입니다. 실제 공장 자료로 비교하면 재활용 원료가 광산 원료보다 온실가스를 58% 이상 덜 내지만, 결과는 기준 단위 · 경계 · 전력 · 할당 방식에 따라 크게 달라지므로 전제와 함께 읽어야 합니다.",
    coverage: "심층 분석",
    facts: [
      { value: "58%+", label: "재활용 원료의 온실가스 절감 (실제 공장 자료)", note: "Machala 외, 2025" },
      { value: "5배", label: "전력원에 따른 재활용 온실가스 차이", note: "Machala 외, 2025" },
      { value: "1/3", label: "재활용 이득을 두 번 셀 위험이 있는 연구 (25편 중 거의)", note: "Nordelöf 외, 2019" },
    ],
    related: ["techno-economic", "reuse", "recycling"],
  },
  {
    no: "12",
    slug: "techno-economic",
    layer: "evaluation",
    title: "기술경제성 분석",
    en: "Techno-Economic Analysis",
    tagline: "실험실 99%와 공장 흑자 사이",
    lead: "재활용 공장이 남는 장사인지 따지는 분석입니다. 같은 전기차 배터리 재활용도 어디서, 얼마나 많이, 어떤 배터리를 어떤 방법으로 처리하느냐에 따라 1 kWh당 21달러 손해에서 22달러 이익까지 뒤집히므로, 결과는 경계 · 가격 · 규모 같은 전제와 함께 읽어야 합니다.",
    coverage: "심층 분석",
    facts: [
      { value: "−21~+22", label: "같은 재활용의 손익 범위($/kWh)", note: "Lander 외, 2021" },
      { value: "16배", label: "해체 작업 시급의 나라별 차이", note: "중국 3 · 벨기에 48.1 $/h" },
      { value: "1.06", label: "국내 중대형 전지 재활용 사업의 B/C", note: "모정윤, 2018" },
    ],
    related: ["lca", "supply-chain", "upcycling"],
  },
  {
    no: "13",
    slug: "supply-chain",
    layer: "evaluation",
    title: "공급망 · 자원안보",
    en: "Supply Chain & Resource Security",
    tagline: "폐배터리는 도시광산이다",
    lead: "배터리 원료는 몇몇 나라에서 캐고 더 적은 나라에서 정제됩니다. 다 쓴 배터리에서 원료를 되찾는 도시광산은 이 쏠림을 덜어 줄 수 있지만, 국내 배출량이 늘기 전까지는 채우는 몫이 작아 설비 · 수입 원료 · 정책이 함께 맞물려야 합니다.",
    coverage: "확장 후보",
    facts: [
      { value: "72%", label: "핵심 광물 정제 1위 나라의 평균 점유율 (2025)", note: "IEA 2026, 희토류 제외" },
      { value: "11%", label: "2030년 국내 사용후 배터리가 채우는 국내 전처리 용량", note: "김유정, 2024" },
      { value: "2→20%", label: "핵심광물 재자원화 비중 (현재 → 2030 목표)", note: "산업부 핵심광물 확보전략, 2023" },
    ],
    related: ["certification", "techno-economic", "recycling"],
  },

  /* ───────────────────────── D. 설계 ───────────────────────── */
  {
    no: "14",
    slug: "design-for-disassembly",
    layer: "design",
    title: "분해를 고려한 설계",
    en: "Design for Disassembly",
    tagline: "처리하기 쉽게, 처음부터",
    lead: "앞의 열세 주제는 이미 만들어진 배터리를 어떻게 처리할지 다룹니다. 이 주제는 순서를 뒤집습니다. 나사 · 접착제 · 용접처럼 만들 때 고른 방식이 다 쓴 뒤 몇 분 만에 뜯기느냐, 통째로 파쇄되느냐를 이미 정해 두기 때문입니다.",
    coverage: "확장 후보",
    facts: [
      { value: "1,810개", label: "닛산 리프 40 kWh 팩을 셀까지 뜯을 때 풀어야 하는 나사", note: "Lander 외, 2023" },
      { value: "194→47달러", label: "팩 하나를 셀까지 손으로 뜯는 비용 (리프 → BYD 한)", note: "Lander 외, 2023 · 영국 인건비 기준" },
      { value: "78%", label: "반자동 해체로 줄일 수 있는 분해 시간 (최대)", note: "Lander 외, 2023" },
    ],
    related: ["traceability", "automated-disassembly", "recycling"],
  },
];

export const topicBySlug = (slug: string) => topics.find((t) => t.slug === slug);
export const topicsByLayer = (layer: LayerId) => topics.filter((t) => t.layer === layer);
