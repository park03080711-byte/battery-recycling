"use client";

/* 전압은 왜 생기나 — 두 전극의 전위(리튬 금속 기준)를 물탱크의 수면 높이로. 수면은 눈금에 맞춰 놓고, 양극을 바꾸면 높은 탱크가 오르내린다.
   물이 내려가는 방향 = 전류의 방향(전자는 반대). 값의 출처는 ion.ts, 물탱크 그림은 tools/cells */
import { useEffect, useRef, useState } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "@/components/lab/useWidth";
import SIZE from "@/data/basics/cells.json";
import { CATHODES, V_GRAPHITE, type CathodeId } from "./ion";

const { lv: LV, bot: BOT, l: WL, r: WR } = SIZE.tankAt;
const RATIO = SIZE.tank[1] / SIZE.tank[0];

/** 값이 바뀌면 부드럽게 따라간다 */
function useGlide(to: number, ms = 520) {
  const [v, setV] = useState(to);
  const now = useRef(to);
  useEffect(() => {
    const from = now.current,
      still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0,
      t0 = 0;
    const step = (t: number) => {
      t0 ||= t;
      const k = still ? 1 : Math.min(1, (t - t0) / ms);
      now.current = from + (to - from) * (1 - (1 - k) ** 3);
      setV(now.current);
      if (k < 1) id = requestAnimationFrame(step);
    };
    if (from !== to) id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [to, ms]);
  return v;
}

/** save: LFP 팩이 NMC 팩보다 싼 비율(%) — 그림 1-3의 값 */
export function VoltageGap({ save }: { save: number }) {
  const [id, setId] = useState<CathodeId>("lco");
  const [ref, W] = useWidth<HTMLDivElement>(700);
  const c = CATHODES[id];
  const v = useGlide(c.v);
  const nar = W < 520;

  const x0 = nar ? 32 : 40,
    x1 = W - 4;
  const tw = nar ? 100 : 168, // 물탱크의 너비 · 높이
    th = tw * RATIO;
  const H = nar ? 336 : 376;
  const top4 = LV * th + 30; // 4 V 눈금: 탱크 입구와 이름이 들어갈 자리를 남긴다
  const zero = H - 14 - (BOT - LV) * th + 6;
  const y = (u: number) => zero - (u / 4) * (zero - top4);
  const xa = x0 + 6,
    xc = x1 - tw;
  const ya = y(V_GRAPHITE),
    yc = y(v);
  const floor = ya + (BOT - LV) * th;
  const under = yc + (BOT - LV) * th;
  const tank = (x: number, at: number) => <image href="/basics/tank.webp" x={x} y={at - LV * th} width={tw} height={th} />;

  // 관: 높은 탱크 옆구리 → 아래로 → 낮은 탱크 입구
  const pw = nar ? 11 : 15,
    r = nar ? 14 : 22;
  const sx = xc + WL * tw,
    sy = yc + 0.5 * th,
    px = sx - (nar ? 24 : 50),
    ey = ya - LV * th - (nar ? 26 : 36),
    ex = xa + 0.72 * tw;
  const pipe = `M${sx} ${sy} H${px + r} Q${px} ${sy} ${px} ${sy + r} V${ey - r} Q${px} ${ey} ${px - r} ${ey} H${ex + r * 0.7} Q${ex} ${ey} ${ex} ${ey + r * 0.7} v${nar ? 6 : 8}`;
  const mouth = ey + r * 0.7 + (nar ? 6 : 8);

  // 두 수면의 높이 차이
  const gx = xa + 0.27 * tw;
  const leg = tw * 0.3;

  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-seg" role="group" aria-label="양극 재료 고르기">
          {(Object.keys(CATHODES) as CathodeId[]).map((k) => (
            <button key={k} type="button" aria-pressed={k === id} onClick={() => setId(k)}>
              {CATHODES[k].name} <small>{CATHODES[k].ko}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="bs-volt">
        <div ref={ref} className="bs-stage bs-wt">
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="bs-v-t">
            <title id="bs-v-t">{`수면 높이로 나타낸 전위(리튬 금속 기준). 흑연 음극 ${V_GRAPHITE.toFixed(2)} V, ${c.name} 양극 ${c.v.toFixed(2)} V, 높이 차이 ${c.cell.toFixed(2)} V`}</title>
            <defs>
              <linearGradient id="bs-post">
                <stop offset="0" stopColor="#6d7788" />
                <stop offset="0.35" stopColor="#dfe4eb" />
                <stop offset="0.6" stopColor="#a4aebc" />
                <stop offset="1" stopColor="#5c6677" />
              </linearGradient>
              <linearGradient id="bs-slab" x2="0" y2="1">
                <stop offset="0" stopColor="#e3e8ee" />
                <stop offset="0.4" stopColor="#a9b3c0" />
                <stop offset="1" stopColor="#616c7d" />
              </linearGradient>
              <radialGradient id="bs-tsh">
                <stop offset="0.35" stopColor="#000" stopOpacity="0.34" />
                <stop offset="1" stopColor="#000" stopOpacity="0" />
              </radialGradient>
            </defs>
            {[0, 1, 2, 3, 4].map((g) => (
              <g key={g} className="grid">
                <line x1={x0} x2={x1} y1={y(g)} y2={y(g)} />
                <text x={x0 - 8} y={y(g) + 4} textAnchor="end" fontSize="12">
                  {g} V
                </text>
              </g>
            ))}
            <ellipse className="sh" cx={xa + tw / 2} cy={floor - 1} rx={tw * 0.62} ry={nar ? 7 : 11} />
            <ellipse className="sh" cx={xc + tw / 2} cy={floor - 1} rx={tw * 0.56} ry={nar ? 7 : 11} />

            {/* 높은 탱크의 받침대 */}
            {[-1, 1].map((k) => (
              <rect key={k} className="post" x={xc + tw / 2 + k * leg - (nar ? 4 : 6)} y={under} width={nar ? 8 : 12} height={floor - under - 4} />
            ))}
            <rect className="slab" x={xc + tw * 0.14} y={floor - (nar ? 7 : 9)} width={tw * 0.72} height={nar ? 7 : 9} rx="3" />
            <rect className="slab" x={xc + tw * 0.03} y={under - 3} width={tw * 0.94} height={nar ? 8 : 11} rx="3" />

            {/* 관과 떨어지는 물 */}
            <path className="p0" d={pipe} strokeWidth={pw} />
            <path className="p1" d={pipe} strokeWidth={pw * 0.56} />
            <path className="p2" d={pipe} strokeWidth={pw * 0.16} transform={`translate(${-pw * 0.17} ${-pw * 0.17})`} />
            <path className="p3" d={pipe} strokeWidth={pw * 0.24} />
            <path className="fall" d={`M${ex} ${mouth} V${ya}`} strokeWidth={pw * 0.5} />
            {tank(xa, ya)}
            <ellipse className="rip" cx={ex} cy={ya - 0.04 * th} rx={pw * 0.95} ry={pw * 0.3} />
            {tank(xc, yc)}
            <rect className="slab" x={sx - (nar ? 6 : 8)} y={sy - pw * 0.8} width={nar ? 7 : 10} height={pw * 1.6} rx="2" />

            {/* 높이 차이 */}
            <path className="lvl" d={`M${gx - 14} ${yc} H${xc + WL * tw}`} />
            <path className="v-gap" d={`M${gx} ${ya - 4} V${yc + 3} M${gx - 6} ${yc + 12} L${gx} ${yc + 3} L${gx + 6} ${yc + 12} M${gx - 6} ${ya - 13} L${gx} ${ya - 4} L${gx + 6} ${ya - 13}`} />
            <text x={gx + 14} y={y(2.75)} fontSize={nar ? 14 : 16}>
              높이 차이
            </text>
            <text className="em" x={gx + 14} y={y(2.75) + (nar ? 19 : 22)} fontSize={nar ? 14 : 16}>
              = 전압
            </text>
            <text x={px - pw} y={ey - pw - (nar ? 21 : 24)} fontSize={nar ? 13 : 15} textAnchor="end">
              흐르는 물
            </text>
            <text x={px - pw} y={ey - pw - 3} fontSize={nar ? 13 : 15} textAnchor="end">
              = 전류
            </text>

            <text className="v-t" x={x1 - (nar ? 0 : 4)} y={yc - LV * th - 9} fontSize={nar ? 13 : 15} textAnchor="end">
              양극 {c.name} {c.v.toFixed(1)} V
            </text>
            <text className="v-t" x={xa + WR * tw + 10} y={ya + 0.28 * th} fontSize={nar ? 13 : 15}>
              음극 흑연
            </text>
            <text className="v-t" x={xa + WR * tw + 10} y={ya + 0.28 * th + (nar ? 18 : 20)} fontSize={nar ? 13 : 15}>
              {V_GRAPHITE.toFixed(2)} V
            </text>
          </svg>
        </div>
        <div className="bs-volt-r" aria-live="polite">
          <p className="big">
            <b>{c.cell.toFixed(1)}</b> V
          </p>
          <p>
            {c.v.toFixed(2)} − {V_GRAPHITE.toFixed(2)} = <b>{c.cell.toFixed(2)}&nbsp;V</b>
          </p>
          <Mark kind={c.cellFrom}>{c.cellFrom === "paper" ? "셀 전압: 학술 문헌" : "셀 전압: 문헌 값으로 재계산"}</Mark>
          <p className="d">
            {id === "lco" ? (
              "휴대폰 · 노트북 배터리에 쓰여 온 조합이에요. 리튬이 양극에 더 단단히 붙어 전압이 높아요."
            ) : (
              <>
                ESS에 많이 쓰는 조합이에요. 전압은 낮지만 니켈 · 코발트가 들어가지 않아요. 팩 값은 둘 다 들어가는 NMC 배터리보다 <b>약 {save}&nbsp;%</b> 싸요. 까닭과 다른 좋은 점은 <a className="bs-nw" href="#g-lfp">그림 1-3</a>에 있어요.
              </>
            )}
          </p>
        </div>
      </div>
      <figcaption>
        그림 1-2. 물에 빗댄 그림이에요. 수면의 높이가 전위, 두 수면의 높이 차이가 셀 전압이에요. 물이 내려가는 쪽이 방전할 때 전류의 방향이고, 전자는 반대로 가요. 눈금은 리튬 금속을 0&nbsp;V로 둔 값이고, 재료의 열역학 값에서 구한 평균이라 실제 셀은 충전 정도와 전류에 따라 오르내려요.
      </figcaption>
    </figure>
  );
}
