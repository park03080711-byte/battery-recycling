"use client";

/* 그림 1-1의 장면 — 재료의 결정 구조는 미리 렌더한 그림(tools/ion), 그 위에서 이온 · 전자만 움직인다.
   그림을 찍은 카메라의 투영 행렬(data/basics/ion-scene.json)로 3차원 자리를 화면 자리로 바꾼다 */
import { useSyncExternalStore } from "react";
import scenes from "@/data/basics/ion-scene.json";
import { N_ION, progress } from "./ion";

const NARROW = "(max-width: 700px)";
const sub = (f: () => void) => {
  const m = window.matchMedia(NARROW);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
const useNarrow = () =>
  useSyncExternalStore(
    sub,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );

type Geo = (typeof scenes)["wide"];
type Part = keyof Geo["part"];

/** 3차원 자리 → 그림 좌표와 그 깊이에서의 배율 */
function project(g: Geo, x: number, y: number, z: number) {
  const m = g.vp;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  const u = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
  const v = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
  return { x: ((u + 1) / 2) * g.w, y: ((1 - v) / 2) * g.h, k: g.f / w };
}

/** 전선을 따라 길이 비율 t만큼 간 자리(0 = 양극 집전체, 1 = 음극 집전체) */
function alongWire(g: Geo, t: number) {
  const p = g.wire;
  const seg = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
  let d = t * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) {
      const f = seg[i] ? d / seg[i] : 0;
      return { x: p[i][0] + (p[i + 1][0] - p[i][0]) * f, y: p[i][1] + (p[i + 1][1] - p[i][1]) * f };
    }
    d -= seg[i];
  }
  const e = p[p.length - 1];
  return { x: e[0], y: e[1] };
}

const ORDER = [1, 2, 0, 3];
const BELOW = { wide: 76, nar: 112 }; // 그림 아래 이름 자리

export function IonStage({ p, dis }: { p: number; dis: boolean }) {
  const nar = useNarrow();
  const g = (nar ? scenes.nar : scenes.wide) as Geo;
  const tag = nar ? "-s" : "";
  const below = nar ? BELOW.nar : BELOW.wide;
  const [a0, a1] = g.a,
    [c0, c1] = g.c;
  const ions = Array.from({ length: N_ION }, (_, i) => {
    const k = i < 4 ? 0 : 1;
    const t = progress(i, p);
    const e = 0.6 * t + 0.4 * t * t * (3 - 2 * t); // 누르자마자 움직임이 보이도록 출발을 늦추지 않는다
    // 양극: 분리막 쪽 자리부터 떠난다 · 음극: 깊은 자리부터 찬다
    const x0 = c0 + (c1 - c0) * (k === 0 ? 0.13 : 0.37);
    const x1 = a0 + (a1 - a0) * (k === 0 ? 0.3 : 0.7);
    return { t, ...project(g, x0 + (x1 - x0) * e, g.rows[ORDER[i % 4]], g.z) };
  });
  // 양극에 늘 남는 리튬 — 실제로도 절반 넘게 남긴다
  const stay = g.rows.flatMap((y) => [0.62, 0.86].map((f) => project(g, c0 + (c1 - c0) * f, y, g.z)));
  const lit = dis && ions.some((i) => i.t > 0 && i.t < 1);
  const nameX = [(a0 + a1) / 2, 0, (c0 + c1) / 2].map((x) => project(g, x, -2.5, 1.1).x);
  const mid = project(g, 0, g.top, 0);
  const wy = project(g, 0, g.wireY, 0).y;
  const fs = nar ? 36 : 22,
    fs2 = nar ? 34 : 19,
    er = nar ? 21 : 14;
  const sgn = dis ? 1 : -1; // 화면에서 방전은 왼쪽 → 오른쪽
  const arrow = (x: number, y: number, len: number, h: number) => {
    const tip = x + (len / 2) * sgn;
    return `M${x - (len / 2) * sgn} ${y}H${tip}M${tip - h * sgn} ${y - h}L${tip} ${y}L${tip - h * sgn} ${y + h}`;
  };
  const lx = g.w * (nar ? 0.2 : 0.23); // 전자 이름표
  const part = (k: Part, cls?: string) => {
    const [x, y, w, h] = g.part[k];
    return <image key={k} className={cls} href={`/basics/ion-${k}${tag}.webp`} x={x} y={y} width={w} height={h} />;
  };

  return (
    <div
      className={`bs-stage bs-lat ${dis ? "is-dis" : "is-chg"}${lit ? " is-lit" : ""}`}
      role="img"
      aria-label={`리튬이온 셀 속 그림. 왼쪽 음극은 구리박과 벌집 모양 탄소 층(흑연), 가운데는 구멍 뚫린 분리막, 오른쪽 양극은 코발트를 산소가 둘러싼 층(코발트산리튬)과 알루미늄박. ${dis ? "방전: 리튬 이온은 셀 안에서, 전자는 바깥 전선으로 음극에서 양극으로 가며 전구를 켠다." : "충전: 충전기가 리튬 이온은 셀 안으로, 전자는 바깥 전선으로 양극에서 음극으로 보낸다."}`}
    >
      <picture>
        <source media={NARROW} srcSet="/basics/ion-base-s.webp" width={scenes.nar.w} height={scenes.nar.h + BELOW.nar} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/basics/ion-base.webp" alt="" width={scenes.wide.w} height={scenes.wide.h + BELOW.wide} />
      </picture>
      <svg viewBox={`0 0 ${g.w} ${g.h + below}`} aria-hidden="true">
        <defs>
          {/* 공처럼 보이게: 왼쪽 위는 밝고 오른쪽 아래는 어둡다 */}
          <radialGradient id="bs-ball" cx="0.36" cy="0.3" r="0.78">
            <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="0.62" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.34" />
          </radialGradient>
        </defs>

        {/* 방향 */}
        <g className="t-el">
          <text x={lx} y={wy - (nar ? 66 : 44)} textAnchor="middle" fontSize={fs}>
            전자 e⁻
          </text>
          <path className="chev" d={arrow(lx, wy - (nar ? 42 : 28), nar ? 120 : 96, nar ? 11 : 8)} />
        </g>
        <g className="dir">
          <text x={mid.x} y={mid.y - (nar ? 38 : 28)} textAnchor="middle" fontSize={fs}>
            리튬 이온 Li⁺
          </text>
          <path d={arrow(mid.x, mid.y - (nar ? 18 : 13), nar ? 190 : 150, nar ? 11 : 8)} />
        </g>

        {/* 양극에 남는 리튬 */}
        {stay.map((s, i) => (
          <g key={i} className="li is-stay" transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`}>
            <circle r={g.r * s.k * 0.78} />
            <circle className="sh" r={g.r * s.k * 0.78} />
          </g>
        ))}
        {/* 리튬 이온 */}
        {ions.map((s, i) => (
          <g key={i} className={`li${s.t > 0 && s.t < 1 ? " is-go" : ""}`} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`}>
            <circle r={g.r * s.k} />
            <circle className="sh" r={g.r * s.k} />
            <text textAnchor="middle" y={nar ? 11 : 7} fontSize={nar ? 31 : 20}>
              Li⁺
            </text>
          </g>
        ))}
        {/* 분리막은 이온 앞에 한 번 더 얹어, 이온이 구멍 사이로 지나가게 보인다 */}
        {part("sep")}

        {/* 전자: 전구 · 충전기 뒤로 지나간다 */}
        {ions.map((s, i) => {
          if (s.t <= 0 || s.t >= 1) return null;
          const q = alongWire(g, s.t);
          return (
            <g key={i} className="el" transform={`translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`}>
              <circle r={er} />
              <circle className="sh" r={er} />
              <path d={`M${-er * 0.45} 0H${er * 0.45}`} />
            </g>
          );
        })}
        {dis ? [part("off"), part("on", "lamp")] : part("chg")}
        {!dis && (
          <g className="plate">
            <rect x={g.w / 2 - (nar ? 74 : 46)} y={wy - (nar ? 27 : 18)} width={nar ? 148 : 92} height={nar ? 54 : 36} rx={nar ? 8 : 5} />
            <text x={g.w / 2} y={wy + (nar ? 13 : 8)} textAnchor="middle" fontSize={fs}>
              충전기
            </text>
          </g>
        )}

        {/* 이름 */}
        <g textAnchor="middle">
          {[
            ["음극 (−)", nar ? "흑연" : "구리박 · 흑연 층"],
            ["분리막", nar ? "구멍 뚫린 막" : "구멍 뚫린 얇은 막"],
            ["양극 (+)", nar ? "코발트산리튬" : "코발트산리튬 · 알루미늄박"],
          ].map(([t, d], i) => (
            <g key={t}>
              <text x={nameX[i]} y={g.h + (nar ? 46 : 32)} fontSize={fs}>
                {t}
              </text>
              <text className="sub" x={nameX[i]} y={g.h + (nar ? 92 : 60)} fontSize={fs2}>
                {d}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
