/* 실험실 머리 뒤 상징 — 그 실험의 실제 데이터를 크게, 흐리게 그린다(꾸밈이지만 근거 자료).
   선 모양은 근거 종류를 따른다: 실측 = 실선 · 모의 = 파선 · 공개 데이터 = 점선.
   색은 모두 currentColor(= --lab-motif)라 다크 모드에선 토큰만 바꾸면 된다. 서버에서 그려 스크립트가 없다. */
import { comm, heatRuns } from "@/data/lab/essData";
import nasa from "@/data/lab/nasa-soh.json";
import { SEED, Sim, defaultPresent } from "./sim/engine";
import { defaultCards, defaultFlags, defaultParams, defaultPins } from "./sim/catalog";
import { ELS, EL_INFO, elementsG } from "./value/data";

export type MotifKind = "ess" | "sim" | "control" | "soh" | "value";

const W = 1600,
  H = 480,
  PAD = 24;
const STROKE = { measured: undefined, sim: "14 10", public: "1 9" } as const;
type Ev = keyof typeof STROKE;

/** 점들 → 폴리라인 좌표(빈 값에서 끊김) */
function paths(pts: [number, number | null][], xMax: number, yMin: number, yMax: number) {
  const out: string[] = [];
  let cur: string[] = [];
  for (const [x, y] of pts) {
    if (y === null || Number.isNaN(y)) {
      if (cur.length > 1) out.push(cur.join(" "));
      cur = [];
      continue;
    }
    cur.push(`${((x / xMax) * W).toFixed(1)},${(H - PAD - ((y - yMin) / (yMax - yMin)) * (H - 2 * PAD)).toFixed(1)}`);
  }
  if (cur.length > 1) out.push(cur.join(" "));
  return out;
}
const yOf = (v: number, yMin: number, yMax: number) => H - PAD - ((v - yMin) / (yMax - yMin)) * (H - 2 * PAD);

function Lines({ sets, ev }: { sets: { pts: string[]; o: number }[]; ev: Ev }) {
  return (
    <>
      {sets.flatMap((s, i) =>
        s.pts.map((p, k) => <polyline key={`${i}-${k}`} points={p} fill="none" stroke="currentColor" strokeOpacity={s.o} strokeWidth={3} strokeDasharray={STROKE[ev]} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)
      )}
    </>
  );
}
const HLine = ({ y, o = 0.5 }: { y: number; o?: number }) => <line x1={0} x2={W} y1={y} y2={y} stroke="currentColor" strokeOpacity={o} strokeWidth={2} strokeDasharray="10 8" vectorEffect="non-scaling-stroke" />;

function body(kind: MotifKind): { svg: React.ReactNode; cap: string; vbW?: number; par?: string } {
  if (kind === "ess") {
    const sets = [0, 2].map((i, k) => ({ pts: paths(heatRuns[i].map((p) => [p[0], p[1]] as [number, number | null]), 300, -0.3, 7), o: k ? 1 : 0.55 }));
    return {
      svg: (
        <>
          <HLine y={yOf(4, -0.3, 7)} />
          <line x1={(180 / 300) * W} x2={(180 / 300) * W} y1={0} y2={H} stroke="currentColor" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 8" vectorEffect="non-scaling-stroke" />
          <Lines sets={sets} ev="measured" />
        </>
      ),
      cap: "배경 = 발열 1 · 3회 실측 ΔT (실선) · 점선 4 °C",
    };
  }
  if (kind === "sim") {
    const s = new Sim({ env: "heat", variant: "cut", present: defaultPresent(), pins: defaultPins(), cards: defaultCards(), params: defaultParams(), flags: defaultFlags(), seed: SEED }).runAll();
    const dur = s.samples[s.samples.length - 1]?.t ?? 200;
    const sets = [
      { pts: paths(s.samples.map((p) => [p.t, p.truth] as [number, number | null]), dur, -0.5, 6), o: 0.5 },
      { pts: paths(s.samples.map((p) => [p.t, p.dT] as [number, number | null]), dur, -0.5, 6), o: 1 },
    ];
    // 판정 단계 띠(아래): 단계가 높을수록 진하게
    const bands: { a: number; b: number; lv: number }[] = [];
    for (const p of s.samples) {
      const last = bands[bands.length - 1];
      if (last && last.lv === p.level) last.b = p.t;
      else bands.push({ a: last ? last.b : 0, b: p.t, lv: p.level });
    }
    return {
      svg: (
        <>
          <HLine y={yOf(4, -0.5, 6)} />
          {bands.map((b, i) => (
            <rect key={i} x={(b.a / dur) * W} y={H - 10} width={Math.max(0, ((b.b - b.a) / dur) * W)} height={8} fill="currentColor" fillOpacity={0.12 + b.lv * 0.18} />
          ))}
          <Lines sets={sets} ev="sim" />
        </>
      ),
      cap: "배경 = 기본 환경 모의 ΔT (파선) · 아래 띠 = 판정 단계",
    };
  }
  if (kind === "control") {
    // 통신 실험 616개: 순번 → 늦게 도착한 시간(초). 바로 온 것은 바닥, 버퍼에 담겼다 온 것은 사선
    const max = 616;
    const dots = comm.map((r) => ({ x: (r[0] / max) * W, y: yOf(Math.min(140, r[1]), -5, 140) }));
    return {
      svg: (
        <>
          {dots.map((d, i) => (
            <circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={3.2} fill="currentColor" fillOpacity={0.75} />
          ))}
        </>
      ),
      cap: "배경 = 통신 실험 616개 · 늦게 도착한 시간 (실측 점)",
    };
  }
  if (kind === "soh") {
    const cells = (nasa as { cells: { cap: number[] }[] }).cells;
    const n = Math.max(...cells.map((c) => c.cap.length));
    const sets = cells.map((c, i) => ({ pts: paths(c.cap.map((v, k) => [k, v] as [number, number | null]), n - 1, 1.1, 2.05), o: 0.55 + (i % 2) * 0.35 }));
    return {
      svg: (
        <>
          <HLine y={yOf(1.4, 1.1, 2.05)} />
          <Lines sets={sets} ev="public" />
        </>
      ),
      cap: "배경 = NASA 셀 4개 용량 변화 (점선) · 파선 = 수명 끝 70 %",
    };
  }
  // value: 원소 여섯 칸 — 칸 크기 = NMC811 팩 1 kg 속 무게(제곱근 비례)
  const e = elementsG("NMC811");
  const max = Math.max(...ELS.map((k) => e[k]));
  let x = 40;
  const tiles = ELS.map((k) => {
    const s = 120 + 220 * Math.sqrt(e[k] / max);
    const t = { k, x, y: H - PAD - s, s };
    x += s + 40;
    return t;
  });
  return {
    vbW: x,
    par: "xMaxYMax meet",
    svg: (
      <g>
        {tiles.map((t) => (
          <g key={t.k}>
            <rect x={t.x} y={t.y} width={t.s} height={t.s} rx={10} fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="1 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <text x={t.x + 18} y={t.y + 44} fill="currentColor" fontSize={30} fontWeight={800} fillOpacity={0.85}>
              {t.k}
            </text>
            <text x={t.x + t.s - 18} y={t.y + 40} textAnchor="end" fill="currentColor" fontSize={22} fontWeight={700} fillOpacity={0.6}>
              {EL_INFO[t.k].z}
            </text>
          </g>
        ))}
      </g>
    ),
    cap: "배경 = 원소 여섯 칸 · 크기 = NMC811 팩 1 kg 속 무게 (공개 데이터 재계산)",
  };
}

export function LabMotif({ kind }: { kind: MotifKind }) {
  const { svg, cap, vbW = W, par = "none" } = body(kind);
  return (
    <div className={`lab-motif lab-motif-${kind}`} aria-hidden="true">
      <svg viewBox={`0 0 ${vbW} ${H}`} preserveAspectRatio={par} focusable="false">
        {svg}
      </svg>
      <span className="lab-motif-cap">{cap}</span>
    </div>
  );
}
