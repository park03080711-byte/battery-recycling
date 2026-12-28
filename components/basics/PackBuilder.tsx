"use client";

/* 직렬 · 병렬을 직접 바꿔 본다. 가로 = 직렬(전압), 세로 = 병렬(용량). 셀을 누르면 끊어진다. */
import { useState } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "@/components/lab/useWidth";
import { CELL_AH, CELL_V, PRESETS, pack } from "./pack";

const f = (v: number) => (v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(1));

/* 막대로 크게, −/+ 단추로 하나씩 */
function Step({ name, k, v, max, on }: { name: string; k: string; v: number; max: number; on: (v: number) => void }) {
  return (
    <div className="bs-step">
      <span>
        {name} ({k}) <b>{v}개</b>
      </span>
      <div>
        <button type="button" aria-label={`${name} 하나 줄이기`} disabled={v <= 1} onClick={() => on(v - 1)}>
          −
        </button>
        <input type="range" aria-label={`${name} 셀 수`} min={1} max={max} value={v} onChange={(e) => on(Number(e.target.value))} />
        <button type="button" aria-label={`${name} 하나 늘리기`} disabled={v >= max} onClick={() => on(v + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

export function PackBuilder() {
  const [ref, W] = useWidth<HTMLDivElement>(1236);
  const [s, setS] = useState(4);
  const [p, setP] = useState(2);
  const [cut, setCut] = useState<ReadonlySet<number>>(new Set());
  const set = (a: number, b: number) => {
    setS(a);
    setP(b);
    setCut(new Set());
  };
  const toggle = (k: number) =>
    setCut((c) => {
      const n = new Set(c);
      if (!n.delete(k)) n.add(k);
      return n;
    });
  const r = pack(s, p, cut);
  const nar = W < 620;

  const M = nar ? 22 : 34;
  const colW = Math.min(nar ? 92 : 150, (W - 2 * M) / s);
  const bar = colW > 40 ? 4 : colW > 9 ? 1.6 : 0.6;
  const gap = colW > 40 ? 12 : colW > 9 ? 2 : 0.6;
  const rowH = 44,
    ch = 28;
  const H = Math.max(2, p) * rowH + 24;
  const x0 = (W - colW * s) / 2;
  const yT = (H - p * rowH) / 2;
  const cw = Math.max(1.5, colW - 2 * gap);
  const mid = H / 2;

  const say = r.dead
    ? "직렬로 이어진 길이 끊겨 전기가 흐르지 않아요. 나머지 셀이 모두 멀쩡해도 팩 전체가 멈춰요."
    : cut.size
      ? `팩은 돌아가지만 용량이 ${r.ah.toFixed(2)} Ah로 줄었어요. 직렬에서는 모든 묶음에 같은 전류가 흐르니, 셀이 모자란 묶음이 먼저 비면 거기서 멈춰야 해요.`
      : s > 1 && p > 1
        ? "가로로 이을수록 전압이, 세로로 묶을수록 용량이 커져요."
        : s > 1
          ? "직렬이에요. 전압이 셀 수만큼 더해지고 용량은 셀 하나와 같아요."
          : p > 1
            ? "병렬이에요. 용량이 셀 수만큼 더해지고 전압은 셀 하나와 같아요."
            : "셀 하나예요. 여기서 가로 · 세로로 늘려 보세요.";

  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-seg" role="group" aria-label="미리 정한 구성">
          {PRESETS.map((x) => (
            <button key={x.t} type="button" aria-pressed={x.s === s && x.p === p} onClick={() => set(x.s, x.p)}>
              {x.t} <small>{`${x.s}S${x.p}P`}</small>
            </button>
          ))}
        </div>
        <Mark kind="recalc">계산값</Mark>
      </div>
      <div className="bs-sp">
        <Step name="직렬" k="S" v={s} max={96} on={(v) => set(v, p)} />
        <Step name="병렬" k="P" v={p} max={6} on={(v) => set(s, v)} />
        <button type="button" className="bs-cut" onClick={() => (cut.size ? setCut(new Set()) : toggle(Math.floor(s / 2) * p))}>
          {cut.size ? "모두 되돌리기" : "셀 하나 끊어 보기"}
        </button>
      </div>
      <div ref={ref} className="bs-stage bs-pk">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`셀 ${r.cells}개를 직렬 ${s}, 병렬 ${p}로 이은 그림${cut.size ? `, 끊어진 셀 ${cut.size}개` : ""}`}>
          <path className="wire" d={`M4 ${mid} H${x0} M${x0 + colW * s} ${mid} H${W - 4}`} />
          <text x={4} y={mid - 10} fontSize="18">
            −
          </text>
          <text x={W - 4} y={mid - 10} fontSize="18" textAnchor="end">
            +
          </text>
          {/* 묶음 사이를 잇는 막대(버스바) */}
          {Array.from({ length: s + 1 }, (_, g) => (
            <rect key={g} className="bus" x={x0 + g * colW - bar / 2} y={yT + (rowH - ch) / 2 - 3} width={bar} height={p * rowH - (rowH - ch) + 6} />
          ))}
          {Array.from({ length: s * p }, (_, k) => {
            const g = Math.floor(k / p),
              j = k % p,
              x = x0 + g * colW,
              y = yT + j * rowH + rowH / 2,
              bad = cut.has(k);
            return (
              <g key={k} className={`pc${bad ? " is-cut" : ""}`} onClick={() => toggle(k)}>
                {!bad && gap > 3 && <path className="lead" d={`M${x} ${y} H${x + gap} M${x + gap + cw} ${y} H${x + colW}`} />}
                <rect className="body" x={x + gap} y={y - ch / 2} width={cw} height={ch} rx={colW > 40 ? 5 : 0.8} />
                {colW > 40 && (
                  <>
                    <rect className="tip" x={x + gap + cw} y={y - 5} width="5" height="10" rx="1.5" />
                    {bad ? (
                      <text x={x + gap + cw / 2} y={y + 5} textAnchor="middle" fontSize="13">
                        끊김
                      </text>
                    ) : (
                      <>
                        <text x={x + gap + 7} y={y + 6} fontSize="16">
                          −
                        </text>
                        <text x={x + gap + cw - 7} y={y + 6} textAnchor="end" fontSize="16">
                          +
                        </text>
                      </>
                    )}
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <dl className="bs-out">
        <div className="k-v">
          <dt>전압</dt>
          <dd>{f(r.v)} V</dd>
          <small>{r.dead ? "길이 끊김" : `${s} × ${CELL_V.toFixed(2)} V`}</small>
        </div>
        <div className="k-i">
          <dt>용량</dt>
          <dd>{r.ah.toFixed(2)} Ah</dd>
          <small>{r.dead ? "쓸 수 없음" : `${Math.round(r.ah / CELL_AH)} × ${CELL_AH.toFixed(2)} Ah`}</small>
        </div>
        <div>
          <dt>에너지</dt>
          <dd>{r.wh >= 1000 ? `${(r.wh / 1000).toFixed(2)} kWh` : `${f(r.wh)} Wh`}</dd>
          <small>전압 × 용량</small>
        </div>
        <p aria-live="polite">{say}</p>
      </dl>
      <figcaption>
        그림 3-2. 셀을 누르면 끊어져요. 2절에서 기록한 셀(방전 평균 {CELL_V.toFixed(2)} V · {CELL_AH.toFixed(2)} Ah)이 모두 똑같다고 보고 계산했어요. 해부도의 팩은 이보다 훨씬 큰 파우치 셀을 쓰므로 전압만 비슷하고 용량 · 에너지는 달라요.
      </figcaption>
    </figure>
  );
}
