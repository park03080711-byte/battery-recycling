/* LAB 05 2부 — 금속 시세(공개 데이터)로 되찾은 금속의 값을 다시 계산한다.
   시세: 미국 지질조사국(USGS) Mineral Commodity Summaries 2026, 각 광물 장의 Salient Statistics 가격 줄을 인쇄된 그대로 옮겼다.
   2025는 USGS 추정값(e). 단위를 원소 1 kg당 달러로 바꾸는 계산만 이 파일에서 한다(재계산). */
import { CHEM_IDS, ELS, chemById, recoveredG, type Chem, type El, type ProcId } from "./data";

export type Year = 2021 | 2022 | 2023 | 2024 | 2025;
export const YEARS: Year[] = [2021, 2022, 2023, 2024, 2025];
export const EST_YEAR: Year = 2025;

/** 1 lb = 0.45359237 kg */
const LB = 0.45359237;
/** 탄산리튬 Li₂CO₃ 속 리튬의 무게 비율 = 2 × 6.94 ÷ 73.89 ≈ 18.8 % */
export const LI_IN_LCE = (2 * 6.94) / (2 * 6.94 + 12.011 + 3 * 15.999);

export type PriceRow = { label: string; unit: string; v: number[]; toKg: (x: number) => number; how: string };

/** USGS가 인쇄한 가격 줄(원소마다 하나) */
export const PRICE: Record<El, PriceRow> = {
  Ni: { label: "니켈 · LME 현금 연평균", unit: "$/t", v: [18476, 25815, 21495, 16812, 15000], toKg: (x) => x / 1000, how: "÷ 1,000" },
  Co: { label: "코발트 · LME 현금", unit: "$/lb", v: [23.17, 28.83, 15.48, 11.84, 15], toKg: (x) => x / LB, how: "÷ 0.4536" },
  Li: {
    label: "배터리급 탄산리튬 연평균",
    unit: "$/t Li₂CO₃",
    v: [11700, 63700, 39000, 11800, 9000],
    toKg: (x) => x / 1000 / LI_IN_LCE,
    how: "÷ 1,000 ÷ 18.8 %(탄산리튬 속 리튬)",
  },
  Mn: { label: "망간 광석 · 중국 도착 가격(CIF)", unit: "$/mtu", v: [5.27, 5.97, 4.8, 5.53, 4.5], toKg: (x) => x / 10, how: "÷ 10(1 mtu = 망간 10 kg)" },
  Cu: { label: "구리 · LME A급 현금", unit: "¢/lb", v: [422.5, 399.8, 384.8, 414.7, 440], toKg: (x) => x / 100 / LB, how: "÷ 100 ÷ 0.4536" },
  Al: { label: "알루미늄 잉곳 · 미국 시장 현물", unit: "¢/lb", v: [138.5, 152.6, 125.9, 129.5, 180], toKg: (x) => x / 100 / LB, how: "÷ 100 ÷ 0.4536" },
};

const yi = (y: Year) => YEARS.indexOf(y);

/** 원소 1 kg당 달러 */
export const perKg = (el: El, y: Year) => PRICE[el].toKg(PRICE[el].v[yi(y)]);

/** 팩 1 kg에서 되찾은 금속의 시세 값(달러), 원소별 */
export function valueBy(chem: Chem, proc: ProcId, y: Year): Record<El, number> {
  const r = recoveredG(chem, proc);
  return Object.fromEntries(ELS.map((k) => [k, (r[k] / 1000) * perKg(k, y)])) as Record<El, number>;
}

export const valueKg = (chem: Chem, proc: ProcId, y: Year) => {
  const v = valueBy(chem, proc, y);
  return ELS.reduce((a, k) => a + v[k], 0);
};

/** 1 kWh당 달러 = 팩 1 kg 값 ÷ (Wh/kg ÷ 1,000) */
export const valueKWh = (chem: Chem, proc: ProcId, y: Year) => valueKg(chem, proc, y) / (chemById(chem).whkg / 1000);

/** 다섯 종류 × 다섯 해, 1 kWh당 달러 */
export const grid = (proc: ProcId) => CHEM_IDS.map((c) => ({ chem: c, v: YEARS.map((y) => valueKWh(c, proc, y)) }));

export const fmtUsd = (x: number, d = x >= 100 ? 0 : x >= 10 ? 1 : 2) => `$${x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
