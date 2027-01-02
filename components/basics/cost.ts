/* 그림 1-3의 값 — 니켈 · 코발트가 든 팩(NMC)과 없는 팩(LFP), 모두 팩 1 kWh 기준
   ┌ 팩 가격(공개 데이터): BloombergNEF 2025년 조사(2025.12.9 발표). 전기차 · ESS 등 모든 쓰임새의 평균, 달러/kWh
   ├ 금속의 무게와 값(재계산): LAB 05와 같은 자료 — 아르곤의 팩 재료 구성 × USGS 2025년 평균 시세
   └ 철의 값: USGS Mineral Commodity Summaries 2026 철강 스크랩 장, No. 1 heavy melting 2025년 평균(추정) 319달러/t */
import { camFrac, chemById, elementsG, wt, type Chem } from "@/components/lab/value/data";
import { perKg } from "@/components/lab/value/price";

export const PACK_USD = { nmc: 128, lfp: 81 };
/** LFP 팩이 싼 만큼(달러) · 비율(%) */
export const SAVE = PACK_USD.nmc - PACK_USD.lfp;
export const SAVE_PCT = Math.round((SAVE / PACK_USD.nmc) * 100);

const YEAR = 2025;
const FE_PER_KG = 319 / 1000;
/** 팩 1 kWh의 무게(kg) */
const packKg = (c: Chem) => 1000 / chemById(c).whkg;

export type Metal = { id: "Ni" | "Co" | "Fe"; ko: string; g: number; usd: number };

/** 팩 1 kWh의 양극에 든 니켈 · 코발트 */
export function nickelCobalt(c: Chem): Metal[] {
  const e = elementsG(c),
    kg = packKg(c);
  return (["Ni", "Co"] as const).map((id) => {
    const g = e[id] * kg;
    return { id, ko: id === "Ni" ? "니켈" : "코발트", g, usd: (g / 1000) * perKg(id, YEAR) };
  });
}
export const usdOf = (m: Metal[]) => m.reduce((a, x) => a + x.usd, 0);

/** 그림에 그린 팩: 니켈 60 % · 코발트 20 %인 NMC622 */
export const NMC_METAL = nickelCobalt("NMC622");
export const NMC_METAL_USD = usdOf(NMC_METAL);
/** 코발트가 많은 NMC111부터 적은 NMC811까지 */
export const NMC_RANGE = (["NMC811", "NMC111"] as const).map((c) => usdOf(nickelCobalt(c)));

const feG = wt("LFP", "Active Material") * 10 * camFrac(chemById("LFP"), "Fe") * packKg("LFP");
export const LFP_METAL: Metal[] = [{ id: "Fe", ko: "철", g: feG, usd: (feG / 1000) * FE_PER_KG }];

/** 같은 에너지를 담는 LFP 팩이 NMC622 팩보다 몇 배 무거운가 */
export const HEAVIER = packKg("LFP") / packKg("NMC622");
