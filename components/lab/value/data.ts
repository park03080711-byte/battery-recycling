/* LAB 05 회수 가치 계산실 — 데이터와 계산
   ┌ 팩 재료 구성 (공개 데이터): 아르곤 국립연구소 GREET, R.K. Iyer · J.C. Kelly, 「Updates to Lithium-Ion Battery Material
   │   Composition for Vehicles」(2023.10) 표 12 — 400마일(약 640 km) 전기 승용차 팩의 무게 비율(wt.%), 표 5 — 같은 팩의 Wh/kg.
   │   BatPaC 5.1 모델로 계산한 구성이라 실측이 아니다.
   ├ 원소 함량 (재계산): 양극재 화학식의 몰질량 비 × 팩 속 양극재 무게. 전해질 LiPF₆의 리튬도 더한다.
   └ 회수율: EU 배터리 규정 2023/1542 부속서 XII 물질 회수 목표(정책) · 건식제련은 가정(리튬 · 망간 · 알루미늄은 슬래그로).
   2부(가격 · 연도 · 화학 비교)는 USGS 광물 요약 2026의 연평균 가격을 더한다. */
import type { Src } from "@/components/rc/sources";

export type Chem = "NMC111" | "NMC622" | "NMC811" | "NCA" | "LFP";
export const CHEM_IDS: Chem[] = ["NMC111", "NMC622", "NMC811", "NCA", "LFP"];

/** 값을 매기는 원소 (철 · 인 · 흑연 · 전해액 용매는 무게만 보이고 값은 매기지 않는다) */
export type El = "Li" | "Ni" | "Co" | "Mn" | "Cu" | "Al";
export const ELS: El[] = ["Ni", "Co", "Li", "Mn", "Cu", "Al"];

/** 원자량 (IUPAC 표준, g/mol) */
export const AW = { Li: 6.94, Ni: 58.693, Co: 58.933, Mn: 54.938, Al: 26.982, Fe: 55.845, P: 30.974, O: 15.999, F: 18.998 } as const;
type Atom = keyof typeof AW;

export const EL_INFO: Record<El, { z: number; ko: string; from: string }> = {
  Ni: { z: 28, ko: "니켈", from: "양극재" },
  Co: { z: 27, ko: "코발트", from: "양극재" },
  Li: { z: 3, ko: "리튬", from: "양극재 · 전해질" },
  Mn: { z: 25, ko: "망간", from: "양극재" },
  Cu: { z: 29, ko: "구리", from: "음극 집전체 · 버스바" },
  Al: { z: 13, ko: "알루미늄", from: "양극 집전체 · 케이스" },
};

export type ChemInfo = {
  id: Chem;
  name: string;
  /** 화면용 화학식(아래 첨자 포함) */
  formula: string;
  /** 화학식 한 단위의 원자 수 */
  atoms: Partial<Record<Atom, number>>;
  /** 팩 에너지 밀도 Wh/kg (아르곤 표 5, 400마일 팩) */
  whkg: number;
  note: string;
};

export const CHEMS: ChemInfo[] = [
  { id: "NMC111", name: "NMC111", formula: "LiNi⅓Mn⅓Co⅓O₂", atoms: { Li: 1, Ni: 1 / 3, Mn: 1 / 3, Co: 1 / 3, O: 2 }, whkg: 182.3, note: "니켈 · 망간 · 코발트를 같은 비율로. 초기 전기차의 표준" },
  { id: "NMC622", name: "NMC622", formula: "LiNi₀.₆Mn₀.₂Co₀.₂O₂", atoms: { Li: 1, Ni: 0.6, Mn: 0.2, Co: 0.2, O: 2 }, whkg: 192.3, note: "니켈을 늘리고 코발트를 줄인 중간 단계" },
  { id: "NMC811", name: "NMC811", formula: "LiNi₀.₈Mn₀.₁Co₀.₁O₂", atoms: { Li: 1, Ni: 0.8, Mn: 0.1, Co: 0.1, O: 2 }, whkg: 203.3, note: "니켈 80 % — 에너지 밀도가 높은 고니켈" },
  { id: "NCA", name: "NCA", formula: "LiNi₀.₈Co₀.₁₅Al₀.₀₅O₂", atoms: { Li: 1, Ni: 0.8, Co: 0.15, Al: 0.05, O: 2 }, whkg: 198.2, note: "망간 대신 알루미늄을 조금 넣은 고니켈" },
  { id: "LFP", name: "LFP", formula: "LiFePO₄", atoms: { Li: 1, Fe: 1, P: 1, O: 4 }, whkg: 148.4, note: "니켈 · 코발트가 없다 — 싸고 오래가지만 무겁다" },
];
export const chemById = (id: Chem) => CHEMS.find((c) => c.id === id)!;

/** 아르곤 표 12 — 400마일 전기 승용차 팩 재료 무게 비율(wt.%) 그대로. 순서: LFP · NMC111 · NMC622 · NMC811 · NCA */
const T12: [string, number, number, number, number, number][] = [
  ["Active Material", 28.64, 28.88, 27.43, 25.9, 26.79],
  ["Graphite", 14.74, 16.28, 17.19, 18.11, 17.75],
  ["Silicon", 0, 0, 0, 0, 0],
  ["PVDF", 0.89, 0.92, 0.91, 0.9, 0.91],
  ["Copper", 9.64, 7.82, 7.59, 7.38, 7.39],
  ["Aluminum Sheet", 12.72, 12.08, 12.16, 12.26, 12.15],
  ["Cast Aluminum", 0, 0, 0, 0, 0],
  ["LiPF6", 1.24, 1.08, 1.08, 1.07, 1.07],
  ["Ethylene Carbonate", 3.46, 3.02, 3.01, 2.99, 2.98],
  ["Dimethyl Carbonate", 3.46, 3.02, 3.01, 2.99, 2.98],
  ["Polypropylene", 2.07, 1.77, 1.74, 1.71, 1.71],
  ["Polyethylene", 0, 0, 0, 0, 0],
  ["Polymer", 0.02, 0.02, 0.02, 0.02, 0.02],
  ["Polyethylene Terephthalate", 0.29, 0.28, 0.28, 0.28, 0.28],
  ["Steel", 13.82, 15.21, 15.7, 16.22, 15.98],
  ["Stainless Steel", 6.05, 6.38, 6.55, 6.71, 6.63],
  ["Rubber", 0.01, 0.01, 0.01, 0.01, 0.01],
  ["Thermal Insulation", 0.32, 0.35, 0.36, 0.37, 0.37],
  ["Glycol", 2.05, 2.14, 2.2, 2.25, 2.22],
  ["Electronic Parts", 0.58, 0.74, 0.76, 0.83, 0.76],
];
const COL: Record<Chem, number> = { LFP: 1, NMC111: 2, NMC622: 3, NMC811: 4, NCA: 5 };
export const wt = (chem: Chem, row: string) => {
  const r = T12.find((x) => x[0] === row);
  if (!r) throw new Error(`표 12에 없는 행: ${row}`);
  return r[COL[chem]] as number;
};
export const T12_ROWS = T12.map((r) => r[0]);

/** 재료 묶음 — 막대 하나의 칸. 표 12의 행을 겹치지 않게 모두 나눠 담는다 */
export type Group = { id: string; ko: string; c: string; rows: string[]; note: string };
export const GROUPS: Group[] = [
  { id: "cam", ko: "양극 활물질", c: "#d9a521", rows: ["Active Material"], note: "니켈 · 코발트 · 리튬이 든 가루" },
  { id: "gr", ko: "흑연", c: "#3d4452", rows: ["Graphite", "Silicon"], note: "음극" },
  { id: "cu", ko: "구리", c: "#c8763a", rows: ["Copper"], note: "음극 집전체 · 버스바" },
  { id: "al", ko: "알루미늄", c: "#8fa3bb", rows: ["Aluminum Sheet", "Cast Aluminum"], note: "양극 집전체 · 케이스" },
  { id: "el", ko: "전해액", c: "#5aa6a0", rows: ["LiPF6", "Ethylene Carbonate", "Dimethyl Carbonate"], note: "LiPF₆ + 용매" },
  { id: "st", ko: "강철", c: "#5d6b80", rows: ["Steel", "Stainless Steel"], note: "모듈 · 팩 구조" },
  {
    id: "etc",
    ko: "플라스틱 · 기타",
    c: "#b8bfcc",
    rows: ["PVDF", "Polypropylene", "Polyethylene", "Polymer", "Polyethylene Terephthalate", "Rubber", "Thermal Insulation", "Electronic Parts"],
    note: "결합제 · 분리막 · 단열재 · 전자부품",
  },
  { id: "gl", ko: "냉각액", c: "#9ec3e6", rows: ["Glycol"], note: "글리콜" },
];
export const groupPct = (chem: Chem, g: Group) => g.rows.reduce((a, r) => a + wt(chem, r), 0);

/** 화학식 한 단위의 몰질량(g/mol) */
export const molar = (c: ChemInfo) => (Object.entries(c.atoms) as [Atom, number][]).reduce((a, [k, n]) => a + AW[k] * n, 0);
/** 양극재 안 원소의 무게 비율(0~1) */
export const camFrac = (c: ChemInfo, el: Atom) => ((c.atoms[el] ?? 0) * AW[el]) / molar(c);
const LIPF6 = AW.Li + AW.P + 6 * AW.F;

/** 팩 1 kg 속 원소 무게(g) — 양극재 화학식 · 전해질 LiPF₆ · 구리 · 알루미늄 행에서 */
export function elementsG(chem: Chem): Record<El, number> {
  const c = chemById(chem);
  const cam = wt(chem, "Active Material") * 10; // wt.% → g/kg
  const g = (el: Atom) => cam * camFrac(c, el);
  return {
    Ni: g("Ni"),
    Co: g("Co"),
    Mn: g("Mn"),
    Li: g("Li") + wt(chem, "LiPF6") * 10 * (AW.Li / LIPF6),
    Cu: wt(chem, "Copper") * 10,
    Al: (wt(chem, "Aluminum Sheet") + wt(chem, "Cast Aluminum")) * 10 + g("Al"),
  };
}

/* ── 회수율 ── */
export type ProcId = "max" | "pyro" | "eu2027" | "eu2031";
export type Proc = { id: ProcId; ko: string; short: string; rate: Record<El, number>; kind: "recalc" | "assumed" | "policy"; how: string; src: Src[] };
export const PROCS: Proc[] = [
  {
    id: "max",
    ko: "이론 최대",
    short: "최대",
    rate: { Li: 1, Ni: 1, Co: 1, Mn: 1, Cu: 1, Al: 1 },
    kind: "recalc",
    how: "들어 있는 금속을 하나도 잃지 않고 되찾는다고 할 때. 실제 공정의 위쪽 끝이에요.",
    src: [],
  },
  {
    id: "pyro",
    ko: "건식제련",
    short: "건식",
    rate: { Li: 0, Ni: 0.95, Co: 0.95, Mn: 0, Cu: 0.95, Al: 0 },
    kind: "assumed",
    how: "팩을 통째로 녹이면 니켈 · 코발트 · 구리는 합금으로 모이지만, 가벼운 리튬 · 망간 · 알루미늄은 슬래그로 빠져요. 합금 쪽 95 %는 이 사이트의 가정이에요.",
    src: [2, 4],
  },
  {
    id: "eu2027",
    ko: "EU 2027 최소",
    short: "EU 2027",
    rate: { Li: 0.5, Ni: 0.9, Co: 0.9, Mn: 0, Cu: 0.9, Al: 0 },
    kind: "policy",
    how: "EU 배터리 규정이 2027년 말까지 재활용 업체에 요구하는 최소 회수율. 목표가 없는 망간 · 알루미늄은 0으로 셌어요.",
    src: ["P18"],
  },
  {
    id: "eu2031",
    ko: "EU 2031 최소",
    short: "EU 2031",
    rate: { Li: 0.8, Ni: 0.95, Co: 0.95, Mn: 0, Cu: 0.95, Al: 0 },
    kind: "policy",
    how: "2031년 말부터의 최소 회수율. 리튬 80 %는 리튬을 되찾지 못하는 건식만으로는 맞출 수 없어요.",
    src: ["P18"],
  },
];
export const procById = (id: ProcId) => PROCS.find((p) => p.id === id)!;

/** 팩 1 kg에서 되찾는 원소 무게(g) */
export function recoveredG(chem: Chem, proc: ProcId): Record<El, number> {
  const e = elementsG(chem),
    r = procById(proc).rate;
  return Object.fromEntries(ELS.map((k) => [k, e[k] * r[k]])) as Record<El, number>;
}
export const sumG = (r: Record<El, number>) => ELS.reduce((a, k) => a + r[k], 0);

/** 표시용 g: 10 g 이상은 정수, 그 아래는 소수 한 자리 */
export const fmtG = (g: number) => (g < 0.05 ? "0" : g >= 10 ? Math.round(g).toLocaleString() : g.toFixed(1));
