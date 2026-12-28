"use client";

/* 작동원리 — 충전 · 방전을 누르면 리튬 이온은 셀 안으로, 전자는 바깥 길로 간다.
   움직임 줄이기 설정이면 미끄러지지 않고 한 칸씩 넘어간다. */
import { useEffect, useRef, useState } from "react";
import { useWidth } from "@/components/lab/useWidth";
import { N_ION, arrived, progress } from "./ion";

type Mode = "discharge" | "charge";
const FULL_MS = 9000;

const SAY: Record<Mode, { ion: string; el: string; en: string; neg: [string, string]; pos: [string, string] }> = {
  discharge: {
    ion: "음극의 흑연 층에서 빠져나와 분리막을 지나 양극으로 들어가요.",
    el: "분리막을 지나지 못해 바깥 전선으로 돌아가요. 가는 길에 전구를 켜요.",
    en: "리튬이 더 단단히 붙는 양극으로 옮겨 가며 에너지가 나와요. 그래서 저절로 일어나요.",
    neg: ["전자를 내놓는다 (산화)", "LiₓC₆ → 6C + xLi⁺ + xe⁻"],
    pos: ["전자를 받는다 (환원)", "Li₁₋ₓCoO₂ + xLi⁺ + xe⁻ → LiCoO₂"],
  },
  charge: {
    ion: "양극에서 밀려 나와 분리막을 지나 음극의 흑연 층 사이로 들어가요.",
    el: "충전기가 양극에서 끌어내 바깥 전선으로 음극까지 밀어 올려요.",
    en: "단단히 붙어 있던 리튬을 떼어 내야 하니 바깥에서 에너지를 넣어 줘야 해요.",
    neg: ["전자를 받는다 (환원)", "6C + xLi⁺ + xe⁻ → LiₓC₆"],
    pos: ["전자를 내놓는다 (산화)", "LiCoO₂ → Li₁₋ₓCoO₂ + xLi⁺ + xe⁻"],
  },
};

export function IonCell() {
  const [ref, W] = useWidth<HTMLDivElement>(780);
  const [mode, setMode] = useState<Mode>("discharge");
  const [p, setP] = useState(0.62);
  const [playing, setPlaying] = useState(false);
  const pRef = useRef(p);
  useEffect(() => {
    pRef.current = p;
  }, [p]);

  useEffect(() => {
    if (!playing) return;
    const dir = mode === "charge" ? 1 : -1;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const move = (d: number) => {
      const v = Math.min(1, Math.max(0, pRef.current + dir * d));
      pRef.current = v;
      setP(v);
      if (v === (dir > 0 ? 1 : 0)) setPlaying(false); // 도착점에서만 멈춘다(출발점은 아님)
    };
    if (still) {
      const step = () => move(1 / N_ION);
      const first = requestAnimationFrame(step); // 첫 칸은 기다리지 않고 바로
      const id = window.setInterval(step, 900);
      return () => {
        cancelAnimationFrame(first);
        window.clearInterval(id);
      };
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      move(Math.min(60, Math.max(0, now - last)) / FULL_MS); // 첫 프레임 시각은 last보다 이를 수 있다
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, mode]);

  const run = (m: Mode, clicks: number) => {
    if (clicks > 1) return; // 두 번 누름의 둘째 클릭이 곧바로 멈추지 않게
    if (playing && m === mode) return setPlaying(false);
    // 누를 때마다 처음부터 — 방전은 100 %에서, 충전은 0 %에서
    pRef.current = m === "discharge" ? 1 : 0;
    setP(pRef.current);
    setMode(m);
    setPlaying(true);
  };

  /* ── 자리 ── */
  const nar = W < 620;
  const H = nar ? 340 : 420;
  const m = nar ? 6 : 8;
  const wireY = nar ? 34 : 46;
  const top = nar ? 82 : 124;
  const bot = H - (nar ? 52 : 58);
  const cw = nar ? 8 : 14; // 집전체 두께
  const eW = nar ? W * 0.33 : W * 0.35; // 전극 폭
  const r = nar ? 9 : 14;
  const aL = m + cw,
    aR = aL + eW,
    cR = W - m - cw,
    cL = cR - eW,
    mid = W / 2;
  const pad = nar ? 12 : 16;
  const layY = Array.from({ length: 5 }, (_, i) => top + pad + ((bot - top - 2 * pad) * i) / 4);
  const rowY = [0, 1, 2, 3].map((i) => (layY[i] + layY[i + 1]) / 2);
  const ORDER = [1, 2, 0, 3];
  const ions = Array.from({ length: N_ION }, (_, i) => {
    const k = i < 4 ? 0 : 1;
    const t = progress(i, p);
    const e = 0.6 * t + 0.4 * t * t * (3 - 2 * t); // 누르자마자 움직임이 보이도록 출발을 늦추지 않는다
    // 양극: 분리막 쪽 자리부터 떠난다 · 음극: 깊은 자리부터 찬다
    const x0 = cL + eW * (k === 0 ? 0.14 : 0.38);
    const x1 = aL + eW * (k === 0 ? 0.32 : 0.7);
    return { t, x: x0 + (x1 - x0) * e, y: rowY[ORDER[i % 4]] };
  });
  // 양극에 늘 남는 리튬 — 실제로도 절반 넘게 남긴다
  const stay = rowY.flatMap((y) => [0.62, 0.86].map((f) => ({ x: cL + eW * f, y })));

  // 전자의 길: 양극 집전체 → 위 → 음극 집전체
  const xa = m + cw / 2,
    xc = W - m - cw / 2;
  const up = top - wireY,
    across = xc - xa,
    len = 2 * up + across;
  const onWire = (t: number) => {
    const d = t * len;
    if (d < up) return { x: xc, y: top - d };
    if (d < up + across) return { x: xc - (d - up), y: wireY };
    return { x: xa, y: wireY + (d - up - across) };
  };

  const dis = mode === "discharge";
  const say = SAY[mode];
  const lit = dis && ions.some((i) => i.t > 0 && i.t < 1);
  const inNeg = arrived(p);
  const sgn = dis ? 1 : -1; // 화면에서 방전은 왼쪽 → 오른쪽
  const chev = (x: number, y: number, s = nar ? 5 : 7) => `M${x - s * 0.6 * sgn} ${y - s} L${x + s * 0.6 * sgn} ${y} L${x - s * 0.6 * sgn} ${y + s}`;
  const fs = nar ? 13 : 15;

  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-btns" role="group" aria-label="움직여 보기">
          <button type="button" className="is-dis" aria-pressed={dis} onClick={(e) => run("discharge", e.detail)}>
            {playing && dis ? "멈춤" : "방전"}
            <small>전기를 쓴다</small>
          </button>
          <button type="button" className="is-chg" aria-pressed={!dis} onClick={(e) => run("charge", e.detail)}>
            {playing && !dis ? "멈춤" : "충전"}
            <small>전기를 넣는다</small>
          </button>
        </div>
        <label className="bs-range">
          <span>
            충전 정도 <b>{Math.round(p * 100)} %</b>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(p * 100)}
            aria-valuetext={`${Math.round(p * 100)}퍼센트, 음극에 도착한 리튬 ${inNeg}개`}
            onChange={(e) => {
              setPlaying(false);
              setP(Number(e.target.value) / 100);
            }}
          />
        </label>
      </div>

      <div className="bs-ion">
        <div ref={ref} className="bs-stage">
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="bs-ion-t" className={dis ? "is-dis" : "is-chg"}>
            <title id="bs-ion-t">
              {`리튬이온 셀 개념도. 왼쪽 음극(흑연), 가운데 분리막, 오른쪽 양극(코발트산리튬). ${dis ? "방전: 리튬 이온은 셀 안에서, 전자는 바깥 전선으로 음극에서 양극으로 간다." : "충전: 리튬 이온은 셀 안에서, 전자는 바깥 전선으로 양극에서 음극으로 간다."}`}
            </title>
            {/* 전선 */}
            <path className="wire" d={`M${xa} ${top} V${wireY} H${xc} V${top}`} />
            {[0.27, 0.73].map((f) => (
              <path key={f} className="chev" d={chev(xa + across * f, wireY + (nar ? 15 : 20))} />
            ))}
            {!nar && (
              <text className="t-el" x={xa + across * 0.27 + 16} y={wireY + 26} fontSize={fs}>
                전자 e⁻
              </text>
            )}

            {/* 셀: 전해액 바탕 · 분리막 */}
            <rect className="elyte" x={m} y={top} width={W - 2 * m} height={bot - top} rx="4" />
            <rect className="foil-cu" x={m} y={top} width={cw} height={bot - top} />
            <rect className="foil-al" x={W - m - cw} y={top} width={cw} height={bot - top} />
            <rect className="neg-bg" x={aL} y={top} width={eW} height={bot - top} />
            <rect className="pos-bg" x={cL} y={top} width={eW} height={bot - top} />
            {(() => {
              const g = r + 5;
              const edges = [top, ...rowY.flatMap((y) => [y - g, y + g]), bot];
              return [0, 2, 4, 6, 8].map((i) => <rect key={i} className="sep" x={mid - (nar ? 4 : 7)} y={edges[i]} width={nar ? 8 : 14} height={edges[i + 1] - edges[i]} rx="2" />);
            })()}

            {/* 음극: 흑연 층 · 탄소 원자 */}
            {layY.map((y) => (
              <g key={y} className="c-layer">
                <line x1={aL + 4} x2={aR - 4} y1={y} y2={y} />
                {Array.from({ length: nar ? 7 : 13 }, (_, i, n = nar ? 7 : 13) => (
                  <circle key={i} cx={aL + 10 + ((eW - 20) * i) / (n - 1)} cy={y} r={nar ? 2.6 : 4} />
                ))}
              </g>
            ))}
            {/* 양극: CoO₂ 판(팔면체 띠) */}
            {layY.map((y) => {
              const n = nar ? 5 : 9,
                s = (eW - 8) / n,
                h = nar ? 6 : 10;
              return (
                <g key={y} className="o-layer">
                  {Array.from({ length: n }, (_, i) => {
                    const x = cL + 4 + s * i;
                    return <path key={i} d={`M${x} ${y + h} L${x + s * 0.28} ${y - h} H${x + s} L${x + s * 0.72} ${y + h} Z M${x + s * 0.28} ${y - h} L${x + s * 0.72} ${y + h}`} />;
                  })}
                </g>
              );
            })}

            {!nar && (
              <g className="dir">
                <path
                  d={`M${mid - 58} ${top - 14} H${mid + 58} ${dis ? `M${mid + 50} ${top - 20} L${mid + 58} ${top - 14} L${mid + 50} ${top - 8}` : `M${mid - 50} ${top - 20} L${mid - 58} ${top - 14} L${mid - 50} ${top - 8}`}`}
                />
                <text x={mid} y={top - 22} textAnchor="middle" fontSize={fs}>
                  리튬 이온 Li⁺
                </text>
              </g>
            )}

            {/* 리튬 이온 */}
            {stay.map((s, i) => (
              <circle key={i} className="li is-stay" cx={s.x} cy={s.y} r={r * 0.78} />
            ))}
            {ions.map((s, i) => {
              const go = s.t > 0 && s.t < 1;
              return (
                <g key={i} className={`li${go ? " is-go" : ""}`} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`}>
                  <circle r={r} />
                  <text textAnchor="middle" y={nar ? 4 : 5} fontSize={nar ? 10.5 : 13}>
                    Li{nar ? "" : "⁺"}
                  </text>
                </g>
              );
            })}

            {/* 전자 */}
            {ions.map((s, i) => {
              if (s.t <= 0 || s.t >= 1) return null;
              const q = onWire(s.t);
              return (
                <g key={i} className="el" transform={`translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`}>
                  <circle r={nar ? 7 : 9} />
                  <path d={nar ? "M-3 0H3" : "M-4 0H4"} />
                </g>
              );
            })}

            {/* 전구 / 충전기 */}
            <g transform={`translate(${mid} ${wireY})`} className={`dev${lit ? " is-lit" : ""}`}>
              {dis ? (
                <>
                  {lit && <circle className="glow" r={nar ? 32 : 42} />}
                  <circle className="bulb" r={nar ? 20 : 26} />
                  <path className="fil" d={nar ? "M-20 0H-8L-4 -8L0 6L4 -8L8 0H20" : "M-26 0H-11L-6 -11L0 8L6 -11L11 0H26"} />
                </>
              ) : (
                <>
                  <rect className="chg" x={nar ? -34 : -44} y={nar ? -17 : -21} width={nar ? 68 : 88} height={nar ? 34 : 42} rx="6" />
                  <text textAnchor="middle" y="5" fontSize={fs}>
                    충전기
                  </text>
                </>
              )}
            </g>

            {/* 이름 */}
            <g className="nm" fontSize={fs} textAnchor="middle">
              <text x={aL + eW / 2} y={bot + 22}>
                음극 (−)
              </text>
              <text className="sub" x={aL + eW / 2} y={bot + 41} fontSize="12.5">
                흑연
              </text>
              <text x={mid} y={bot + 22}>
                분리막
              </text>
              <text x={cL + eW / 2} y={bot + 22}>
                양극 (+)
              </text>
              <text className="sub" x={cL + eW / 2} y={bot + 41} fontSize="12.5">
                코발트산리튬
              </text>
              {!nar && (
                <text className="sub" x={mid} y={bot + 41} fontSize="12.5">
                  사이는 전해액이 채운다
                </text>
              )}
            </g>
          </svg>
        </div>

        <div className="bs-ion-r">
          <dl className="bs-say" aria-live="polite">
            <div className="k-li">
              <dt>리튬 이온</dt>
              <dd>{say.ion}</dd>
            </div>
            <div className="k-el">
              <dt>전자</dt>
              <dd>{say.el}</dd>
            </div>
            <div className="k-en">
              <dt>에너지</dt>
              <dd>{say.en}</dd>
            </div>
          </dl>
          <div className="bs-eq">
            <div>
              <span>음극</span>
              <b>{say.neg[1]}</b>
              <small>{say.neg[0]}</small>
            </div>
            <div>
              <span>양극</span>
              <b>{say.pos[1]}</b>
              <small>{say.pos[0]}</small>
            </div>
          </div>
        </div>
      </div>
      <figcaption>그림 1-1. 리튬이온 셀의 작동 개념도. 이온의 개수 · 크기 · 속도는 보기 쉽게 정한 것이에요. 흐린 점은 충전해도 양극에 남는 리튬이에요.</figcaption>
    </figure>
  );
}
