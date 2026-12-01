/* 실측 기록에 판정 규칙 대어 보기
   LAB 01에서 잰 센서 값(DS18B20 · NTC · 전류 · 전압)을 가상 펌웨어에 그대로 넣고,
   지금 LAB 02에서 고른 규칙 카드 · 기준값으로 판정을 다시 계산한다(재계산).
   - 세계(열 모형)는 쓰지 않는다. 기록 밖 일은 모른다.
   - 기록 속 히터는 실제 장치가 켜고 끈 그대로라, 규칙이 더 일찍 차단해도 기록의 온도는 계속 오른다.
     그래서 비교는 '언제 단계가 올랐나'까지만 한다. */
import { Sim, type Config, type Sample, type SimEvent, type Trace, type TracePt } from "./engine";

export type RecordId = "stage2_run2" | "stage2_run1" | "comm_run1" | "heat1" | "heat2" | "heat3";

export const RECORDS: { id: RecordId; file: string; name: string; note: string }[] = [
  { id: "stage2_run2", file: "stage2_run2.csv", name: "판정 실험 (재실험)", note: "주의 → 경고 → 위험 · 차단까지 간 회차. 장치가 기록한 단계와 비교할 수 있어요." },
  { id: "comm_run1", file: "comm_run1.csv", name: "통신 실험", note: "관제실이 재생하는 기록. 판정 실험보다 오래 데웠어요(차단까지 약 2분)." },
  { id: "stage2_run1", file: "stage2_run1.csv", name: "판정 실험 (센서 떨어진 첫 회)", note: "온도 센서가 히터에서 떨어져 온도가 늦게 오른 실패 회차. ‘가열 대비 온도 확인’ 카드가 이를 잡는지 볼 수 있어요." },
  { id: "heat1", file: "heat_cool_220ohm_run1.csv", name: "발열 실험 1회", note: "판정 없이 150초 데우고 150초 식힌 기록. 장치 판정이 없어 내 규칙만 보이고, 식는 동안 잘못 오른 단계가 없는지 봐요." },
  { id: "heat2", file: "heat_cool_220ohm_run2.csv", name: "발열 실험 2회", note: "발열 실험과 같은 조건의 두 번째 기록." },
  { id: "heat3", file: "heat_cool_220ohm_run3.csv", name: "발열 실험 3회", note: "발열 실험과 같은 조건의 세 번째 기록." },
];

export type Recorded = { t: number; dT: number; lv: number | null; heat: boolean };
export type Loaded = { trace: Trace; rec: Recorded[]; hasLevel: boolean; heatOn: number | null; heatOff: number | null };

const LV_NAME: Record<string, number> = { NORMAL: 0, CAUTION: 1, WARNING: 2, DANGER: 3 };
const median = (a: number[]) => {
  const b = a.filter(Number.isFinite).sort((x, y) => x - y);
  return b.length ? b[Math.floor(b.length / 2)] : 0;
};

/** CSV 글 → 기록 (세 가지 형식: 판정 실험 · 통신 실험 · 발열 실험) */
export function loadRecord(id: RecordId, text: string): Loaded {
  const lines = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  const head = lines[0].split(",");
  const col = (n: string) => head.indexOf(n);
  const rows = lines.slice(1).map((l) => l.split(","));
  const num = (r: string[], n: string) => {
    const k = col(n);
    return k < 0 ? NaN : r[k] === "" || r[k] === "nan" ? NaN : Number(r[k]);
  };
  let pts: TracePt[] = [];
  let rec: Recorded[] = [];
  let hasLevel = true;
  let offset = 0;

  if (id.startsWith("stage2")) {
    const t0 = num(rows[0], "time_s");
    for (const r of rows) {
      const t = Math.round((num(r, "time_s") - t0) * 10) / 10;
      const heat = r[col("heater")] === "ON";
      pts.push({ t, ds: num(r, "ds_C"), ntc: num(r, "ntc_C"), mA: num(r, "current_mA"), V: num(r, "bus_V"), heat });
      rec.push({ t, dT: num(r, "dT_C"), lv: LV_NAME[r[col("level")]] ?? 0, heat });
    }
    offset = median(rows.slice(0, 6).map((r) => num(r, "ds_C") - num(r, "ntc_C") - num(r, "dT_C")));
  } else if (id === "comm_run1") {
    const seen = new Set<number>();
    const rs = rows
      .filter((r) => {
        const q = num(r, "seq");
        if (num(r, "duplicate") || seen.has(q)) return false;
        seen.add(q);
        return true;
      })
      .sort((a, b) => num(a, "seq") - num(b, "seq"));
    const e0 = num(rs[0], "esp_ms");
    for (const r of rs) {
      const t = Math.round((num(r, "esp_ms") - e0) / 100) / 10;
      const heat = num(r, "heater") === 1;
      pts.push({ t, ds: num(r, "ds_C"), ntc: num(r, "ntc_C"), mA: num(r, "current_mA"), V: num(r, "bus_mV") / 1000, heat });
      rec.push({ t, dT: num(r, "dT_C"), lv: num(r, "level"), heat });
    }
    offset = median(rs.slice(0, 6).map((r) => num(r, "ds_C") - num(r, "ntc_C") - num(r, "dT_C")));
  } else {
    // 발열 실험: 판정 · 히터 열이 없다. 전류가 흐르면 히터가 켜진 것. 전압은 기록이 있지만 다른 회로라 쓰지 않는다
    hasLevel = false;
    for (const r of rows) {
      const t = num(r, "time_s");
      const mA = num(r, "current_mA");
      const heat = r[col("phase")] === "heat" && t > 0;
      pts.push({ t, ds: num(r, "ds_C"), ntc: num(r, "ntc_C"), mA, V: NaN, heat });
      rec.push({ t, dT: NaN, lv: null, heat });
    }
    offset = pts[0].ds - pts[0].ntc;
  }
  pts = pts.filter((p) => Number.isFinite(p.t));
  rec = rec.filter((p) => Number.isFinite(p.t));
  const on = rec.find((r) => r.heat);
  const off = on ? rec.find((r) => r.t > on.t && !r.heat) : undefined;
  return { trace: { pts, offset, filtered: hasLevel }, rec, hasLevel, heatOn: on?.t ?? null, heatOff: off?.t ?? null };
}

export type Cmp = { lv: number; name: string; rec: number | null; mine: number | null };
export type OnRecord = {
  samples: Sample[];
  events: SimEvent[];
  cmp: Cmp[];
  /** 식는 동안(히터를 끈 뒤) 내 규칙이 단계를 올린 횟수 */
  coolRaises: number;
  /** 장치가 이 기록에서 히터를 끊은 시각 — 그 뒤 기록은 이미 '끊긴 뒤'의 온도 */
  recTrip: number | null;
  mineTrip: number | null;
  /** 내 규칙의 ΔT와 기록된 ΔT의 평균 차이 (기록에 ΔT가 있을 때) */
  dTGap: number | null;
};

const NAMES = ["", "주의", "경고", "위험 · 차단"];

export function runOnRecord(cfg: Config, L: Loaded): OnRecord {
  const sim = new Sim({ ...cfg, env: "heat", variant: undefined, trace: L.trace });
  sim.runAll();
  const h0 = L.heatOn ?? 0;
  const firstAt = (arr: { t: number; lv: number | null }[], k: number) => {
    const x = arr.find((s) => s.t >= h0 && (s.lv ?? 0) >= k);
    return x ? Math.round((x.t - h0) * 10) / 10 : null;
  };
  const mineLv = sim.samples.map((s) => ({ t: s.t, lv: s.level }));
  const cmp: Cmp[] = [1, 2, 3].map((k) => ({ lv: k, name: NAMES[k], rec: L.hasLevel ? firstAt(L.rec, k) : null, mine: firstAt(mineLv, k) }));
  let coolRaises = 0;
  if (L.heatOff !== null) {
    let prev = sim.samples.find((s) => s.t >= L.heatOff!)?.level ?? 0;
    for (const s of sim.samples) {
      if (s.t <= L.heatOff) continue;
      if (s.level > prev) coolRaises++;
      prev = s.level;
    }
  }
  const tripRec = L.hasLevel ? L.rec.find((r) => r.t >= h0 && (r.lv ?? 0) >= 3) : undefined;
  const tripMine = sim.samples.find((s) => s.trip);
  let dTGap: number | null = null;
  if (L.hasLevel) {
    const d: number[] = [];
    for (const r of L.rec) {
      const s = sim.samples.find((q) => Math.abs(q.t - r.t) < 0.26);
      if (s && s.dT !== null && Number.isFinite(r.dT) && r.t > 3) d.push(Math.abs(s.dT - r.dT));
    }
    dTGap = d.length ? Math.round((d.reduce((a, b) => a + b, 0) / d.length) * 100) / 100 : null;
  }
  return {
    samples: sim.samples,
    events: sim.events,
    cmp,
    coolRaises,
    recTrip: tripRec ? Math.round((tripRec.t - h0) * 10) / 10 : null,
    mineTrip: tripMine ? Math.round((tripMine.t - h0) * 10) / 10 : null,
    dTGap,
  };
}
