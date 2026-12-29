"use client";

/* 직렬 · 병렬을 직접 바꿔 본다. 가로 = 직렬(전압), 세로 = 병렬(용량). 셀을 누르면 끊어진다.
   셀은 그림 2-2와 같은 18650(tools/cells), 자리 계산은 pack.ts의 place
   지금은 쓰는 페이지가 없다. 2주차 페이지에 넣으려고 남겨 둔 그림이라, 그림 번호는 그때 새로 붙인다. */
import { useState } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "@/components/lab/useWidth";
import { CELL_AH, CELL_V, PRESETS, pack, place } from "./pack";
import { Range } from "./Range";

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
        <Range aria-label={`${name} 셀 수`} min={1} max={max} value={v} onChange={(e) => on(Number(e.target.value))} />
        <button type="button" aria-label={`${name} 하나 늘리기`} disabled={v >= max} onClick={() => on(v + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

/* 팩에서 나온 전선과 둥근 단자. 살짝 늘어진 선을 세 겹(그늘 · 색 · 빛)으로 긋는다 */
function Lead({ x, y, to, neg, nar }: { x: number; y: number; to: -1 | 1; neg: boolean; nar: boolean }) {
  const len = nar ? 18 : 84,
    r = nar ? 11 : 18,
    sag = nar ? 5 : 18,
    k = nar ? 5 : 7;
  const e = x + to * len;
  const d = `M${x} ${y} C${x + to * len * 0.35} ${y + sag * 0.4} ${x + to * len * 0.65} ${y + sag} ${e} ${y}`;
  return (
    <g className={neg ? "ld neg" : "ld pos"}>
      <path className="w0" d={d} strokeWidth={k + 3} />
      <path className="w1" d={d} strokeWidth={k} />
      <path className="w2" d={d} strokeWidth={k * 0.25} transform={`translate(0 ${-k * 0.26})`} />
      <circle cx={e + to * r} cy={y} r={r} />
      <text x={e + to * r} y={y + (nar ? 5.5 : 8)} textAnchor="middle" fontSize={nar ? 16 : 24}>
        {neg ? "−" : "+"}
      </text>
    </g>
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
  const { H, w, h, per, lines, cells, bars, ends } = place(s, p, W);
  const weld = w > 90 && lines === 1;
  // 해부도의 팩은 12직렬 2병렬 모듈 여덟 개다. 넓은 화면에서는 한 줄이 모듈 하나가 된다
  const mods = s === 96 && p === 2 && per === 12;
  const edge = Math.max(...bars.map((b) => b.x + b.w));

  const say = r.dead
    ? "직렬로 이어진 길이 끊겨 전기가 흐르지 않아요. 나머지 셀이 모두 멀쩡해도 팩 전체가 멈춰요."
    : cut.size
      ? `팩은 돌아가지만 용량이 ${r.ah.toFixed(2)} Ah로 줄었어요. 직렬에서는 모든 묶음에 같은 전류가 흐르니, 셀이 모자란 묶음이 먼저 비면 거기서 멈춰야 해요.`
      : (s > 1 && p > 1
          ? "가로로 이을수록 전압이, 세로로 묶을수록 용량이 커져요."
          : s > 1
            ? "직렬이에요. 전압이 셀 수만큼 더해지고 용량은 셀 하나와 같아요."
            : p > 1
              ? "병렬이에요. 용량이 셀 수만큼 더해지고 전압은 셀 하나와 같아요."
              : "셀 하나예요. 여기서 가로 · 세로로 늘려 보세요.") + (lines > 1 ? " 한 줄이 길어서 끝에서 꺾어 이었어요." : "");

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
          <defs>
            <linearGradient id="bs-ni">
              <stop offset="0" stopColor="#8b94a1" />
              <stop offset="0.18" stopColor="#e9edf2" />
              <stop offset="0.5" stopColor="#b9c1cc" />
              <stop offset="0.82" stopColor="#eef1f5" />
              <stop offset="1" stopColor="#7d8693" />
            </linearGradient>
            <linearGradient id="bs-can" x2="0" y2="1">
              <stop offset="0" stopColor="#5aa3a8" />
              <stop offset="0.42" stopColor="#dfe9ea" />
              <stop offset="0.56" stopColor="#20808a" />
              <stop offset="1" stopColor="#2c5357" />
            </linearGradient>
            <radialGradient id="bs-shd">
              <stop offset="0.3" stopColor="#000" stopOpacity="0.32" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
          </defs>
          {ends.map((e, i) => (
            <Lead key={i} {...e} neg={i === 0} nar={nar} />
          ))}
          {cells.map(({ x, y, flip }, k) => {
            const bad = cut.has(k);
            return (
              <g key={k} className={`pc${bad ? " is-cut" : ""}`} onClick={() => toggle(k)}>
                {w > 60 && <ellipse className="shd" cx={x + w / 2} cy={y + h + 1} rx={w * 0.52} ry={h * 0.2} />}
                {/* 아주 작을 때는 그림 대신 같은 색의 네모로 */}
                {w > 22 ? (
                  <image href="/basics/cell-side.webp" width={w} height={h} transform={flip ? `translate(${x + w} ${y}) scale(-1 1)` : `translate(${x} ${y})`} />
                ) : (
                  <rect className="can" x={x} y={y} width={w} height={h} rx={h * 0.12} />
                )}
                <rect className="hit" x={x} y={y} width={w} height={h} rx={Math.min(5, h * 0.12)} />
                {bad && w > 90 && (
                  <>
                    <rect className="tag" x={x + w / 2 - 27} y={y + h / 2 - 13} width="54" height="26" rx="5" />
                    <text x={x + w / 2} y={y + h / 2 + 5} textAnchor="middle" fontSize="14">
                      끊김
                    </text>
                  </>
                )}
                {bad && w <= 90 && <path className="no" d={`M${x + w / 2 - h * 0.3} ${y + h * 0.2} l${h * 0.6} ${h * 0.6} m0 ${-h * 0.6} l${-h * 0.6} ${h * 0.6}`} strokeWidth={Math.max(1.4, h * 0.12)} />}
              </g>
            );
          })}
          {/* 셀 끝을 잇는 금속판과 점용접 자국 */}
          {bars.map((b, i) => (
            <g key={i}>
              <rect className="ni" x={b.x} y={b.y} width={b.w} height={b.h} rx={Math.min(3, b.w * 0.2)} />
              {weld &&
                cells.slice(0, p).map((c, j) =>
                  (b.end ? [0.5] : [0.21, 0.79]).flatMap((q) => [0.38, 0.62].map((z) => <circle key={`${j}-${q}-${z}`} className="wd" cx={b.x + b.w * q} cy={c.y + h * z} r="2" />)),
                )}
            </g>
          ))}
          {mods &&
            Array.from({ length: lines }, (_, l) => (
              <text key={l} className="sub" x={edge + 16} y={(cells[l * per * p].y + cells[l * per * p + p - 1].y + h) / 2 + 5} fontSize="14">
                모듈 {l + 1}
              </text>
            ))}
        </svg>
      </div>
      <dl className="bs-out">
        <div className="k-v">
          <dt>전압</dt>
          <dd>{f(r.v)}&nbsp;V</dd>
          <small>{r.dead ? "길이 끊김" : `${s} × ${CELL_V.toFixed(2)} V`}</small>
        </div>
        <div className="k-i">
          <dt>용량</dt>
          <dd>{r.ah.toFixed(2)}&nbsp;Ah</dd>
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
        그림 3-2. 셀을 누르면 끊어져요. 전기가 이어지는 길이 보이게 편 그림이라 실제 팩에서 셀을 놓는 모양과는 달라요. 2절에서 기록한 셀(방전 평균 {CELL_V.toFixed(2)}&nbsp;V · {CELL_AH.toFixed(2)}&nbsp;Ah)이 모두 똑같다고 보고 계산했어요. 해부도의 팩은 이보다 훨씬 큰 파우치 셀을 쓰므로 전압만 비슷하고 용량 · 에너지는 달라요.
      </figcaption>
    </figure>
  );
}
