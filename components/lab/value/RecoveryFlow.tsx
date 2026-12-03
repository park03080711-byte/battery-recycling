"use client";
/* 4. 얼마나 되찾나 — 위: 흐름도(팩 속 금속 → 원소 → 되찾음 / 잃음), 아래: 원소별 상세.
   공정 · 기준이나 시료를 바꾸면 띠 굵기와 숫자가 이전 값에서 굴러간다.
   흐름도는 그릇 폭을 재서 그린다(글자 크기는 그대로, 배치만 폭에 맞춘다). */
import { useEffect, useRef, useState } from "react";
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import { ELS, EL_INFO, PROCS, elementsG, fmtG, procById, recoveredG, type El } from "./data";
import { radioKeys, useTweenVec } from "./motion";
import { EL_COLOR, useValue } from "./state";

const KIND = { recalc: "recalc", assumed: "assumed", policy: "policy" } as const;
const KIND_T = { recalc: "재계산", assumed: "가정", policy: "정책 · 규정" } as const;

/** 리본 띠: (x1, y1)에서 (x2, y2)로 굵기 w */
const rib = (x1: number, y1: number, x2: number, y2: number, w: number) => {
  const m = (x1 + x2) / 2;
  return `M${x1},${y1}C${m},${y1} ${m},${y2} ${x2},${y2}L${x2},${y2 + w}C${m},${y2 + w} ${m},${y1 + w} ${x1},${y1 + w}Z`;
};

function Sankey({ e, r }: { e: Record<El, number>; r: Record<El, number> }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(760);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([x]) => setW(Math.max(300, Math.round(x.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = W < 560;
  const H = narrow ? 300 : 320,
    top = 30,
    nw = 12,
    gap = 8;
  const els = ELS.filter((k) => e[k] > 0.05);
  const total = els.reduce((a, k) => a + e[k], 0);
  const got = els.reduce((a, k) => a + r[k], 0);
  const lost = total - got;
  const s = (H - top - 4 - gap * (els.length - 1)) / Math.max(total, 1);
  const x0 = 0,
    x1 = Math.round(W * (narrow ? 0.34 : 0.4)),
    rightLab = narrow ? 104 : 150,
    x2 = W - rightLab - nw;
  // 가운데(원소) 칸
  let yc = top;
  const mid: { k: El; y: number; h: number }[] = [];
  for (const k of els) {
    mid.push({ k, y: yc, h: e[k] * s });
    yc += e[k] * s + gap;
  }
  // 왼쪽(팩 속 금속) 한 칸: 가운데 칸 전체 높이의 가운데에 맞춘다
  const midH = yc - gap - top;
  const lh = total * s,
    ly = top + (midH - lh) / 2;
  // 오른쪽: 되찾음 위, 잃음 아래
  const gh = got * s,
    gy = top,
    lsh = lost * s,
    lsy = top + midH - lsh;
  // 띠 위치를 미리 쌓아 둔다(그리는 동안 값을 바꾸지 않게)
  let cl = ly,
    cg = gy,
    cs = lsy;
  const ribs: { k: El; a: string; pg: string | null; pl: string | null }[] = [];
  for (const m of mid) {
    const hg = r[m.k] * s,
      hl = m.h - hg;
    ribs.push({ k: m.k, a: rib(x0 + nw, cl, x1, m.y, m.h), pg: hg > 0.2 ? rib(x1 + nw, m.y, x2, cg, hg) : null, pl: hl > 0.2 ? rib(x1 + nw, m.y + hg, x2, cs, hl) : null });
    cl += m.h;
    cg += hg;
    cs += hl;
  }
  return (
    <div className="rv-sankey" ref={wrap}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`팩 1 kg 속 금속 ${fmtG(total)} g 중 ${fmtG(got)} g을 되찾고 ${fmtG(lost)} g을 잃거나 셈하지 않아요`}>
        <defs>
          <pattern id="rv-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#f3f4f7" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#b9c1ce" strokeWidth="2" />
          </pattern>
        </defs>
        <text className="rv-sk-h" x={x0} y={14}>
          {narrow ? `팩 속 금속 ${fmtG(total)} g` : "팩 속 금속"}
        </text>
        <text className="rv-sk-h" x={x1} y={14}>
          원소
        </text>
        <text className="rv-sk-h" x={x2} y={14}>
          공정 뒤
        </text>
        {/* 왼쪽 → 원소 → 되찾음 / 잃음 */}
        {ribs.map((b) => (
          <path key={`a-${b.k}`} d={b.a} fill={EL_COLOR[b.k]} opacity={0.16} />
        ))}
        {ribs.map((b) => (
          <g key={`b-${b.k}`}>
            {b.pg && <path d={b.pg} fill={EL_COLOR[b.k]} opacity={0.62} />}
            {b.pl && <path d={b.pl} fill="url(#rv-hatch)" stroke={EL_COLOR[b.k]} strokeOpacity={0.35} strokeWidth={0.8} />}
          </g>
        ))}
        {/* 칸 */}
        <rect x={x0} y={ly} width={nw} height={lh} fill="#172033" rx={2} />
        {mid.map((m) => (
          <rect key={`n-${m.k}`} x={x1} y={m.y} width={nw} height={Math.max(1, m.h)} fill={EL_COLOR[m.k]} rx={1.5} />
        ))}
        <rect x={x2} y={gy} width={nw} height={Math.max(1, gh)} fill="#172033" rx={2} />
        <rect x={x2} y={lsy} width={nw} height={Math.max(1, lsh)} fill="url(#rv-hatch)" stroke="#9aa3b2" strokeWidth={1} rx={2} />
        {/* 글자 */}
        {!narrow && (
          <>
            <text className="rv-sk-v" x={x0 + nw + 6} y={ly + lh / 2 - 4}>
              {fmtG(total)} g
            </text>
            <text className="rv-sk-s" x={x0 + nw + 6} y={ly + lh / 2 + 12}>
              들어 있던 금속
            </text>
          </>
        )}
        {mid.map((m) => (
          <text key={`t-${m.k}`} className="rv-sk-el" x={x1 - 6} textAnchor="end" y={m.y + Math.max(m.h, 12) / 2 + 4}>
            <tspan fill={EL_COLOR[m.k]}>{m.k}</tspan> {fmtG(e[m.k])} g
          </text>
        ))}
        <text className="rv-sk-v" x={x2 + nw + 8} y={gy + Math.max(gh, 30) / 2 - 2}>
          {fmtG(got)} g
        </text>
        <text className="rv-sk-s" x={x2 + nw + 8} y={gy + Math.max(gh, 30) / 2 + 14}>
          되찾음 {total ? Math.round((got / total) * 100) : 0} %
        </text>
        <text className="rv-sk-v dim" x={x2 + nw + 8} y={lsy + Math.max(lsh, 30) / 2 - 2}>
          {fmtG(lost)} g
        </text>
        <text className="rv-sk-s" x={x2 + nw + 8} y={lsy + Math.max(lsh, 30) / 2 + 14}>
          {narrow ? "잃음 · 셈 밖" : "잃거나 셈하지 않음"}
        </text>
      </svg>
    </div>
  );
}

export function RecoveryFlow() {
  const { chem, proc, setProc } = useValue();
  const e0 = elementsG(chem);
  const r0 = recoveredG(chem, proc);
  const p = procById(proc);
  // 원소 무게 6개 + 되찾는 무게 6개를 함께 굴린다
  const tw = useTweenVec([...ELS.map((k) => e0[k]), ...ELS.map((k) => r0[k])]);
  const e = Object.fromEntries(ELS.map((k, i) => [k, tw[i]])) as Record<El, number>;
  const r = Object.fromEntries(ELS.map((k, i) => [k, tw[i + ELS.length]])) as Record<El, number>;
  const max = Math.max(...ELS.map((k) => e[k]), 1);
  return (
    <div className="rv-flow">
      <div className="rv-fig-bar">
        <div
          className="rv-procs"
          role="radiogroup"
          aria-label="회수 공정 · 기준"
          onKeyDown={(ev) =>
            radioKeys(
              ev,
              PROCS.map((x) => x.id),
              proc,
              setProc,
            )
          }
        >
          {PROCS.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={proc === x.id} tabIndex={proc === x.id ? 0 : -1} className={proc === x.id ? "on" : undefined} onClick={() => setProc(x.id)}>
              {x.ko}
            </button>
          ))}
        </div>
        <span className="rv-marks">
          <Mark kind={KIND[p.kind]}>{KIND_T[p.kind]}</Mark>
          {p.src.length > 0 && <Cite src={p.src} />}
        </span>
      </div>
      <p className="rv-how" aria-live="polite">
        {p.how}
      </p>

      <Sankey e={e} r={r} />

      <ul className="rv-rows" aria-label="원소별 되찾는 무게">
        {ELS.map((k) => {
          const has = e0[k] >= 0.05;
          const rate = p.rate[k];
          return (
            <li key={k} className={has ? undefined : "none"} style={{ ["--c" as string]: EL_COLOR[k] }}>
              <span className="rv-row-el">
                <b>{k}</b>
                {EL_INFO[k].ko}
              </span>
              <span className="rv-row-bar" aria-hidden="true">
                <span className="track" style={{ width: `${(e[k] / max) * 100}%` }}>
                  <i className="got" style={{ width: `${e[k] > 0.05 ? (r[k] / e[k]) * 100 : 0}%` }} />
                </span>
              </span>
              <span className="rv-row-v">
                {has ? (
                  <>
                    <b>{fmtG(r[k])} g</b> / {fmtG(e[k])} g<em className={rate === 0 ? "zero" : undefined}>{Math.round(rate * 100)} %</em>
                  </>
                ) : (
                  <span className="dim">없음</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="rv-key">
        <span>
          <i className="got" />
          되찾는 몫
        </span>
        <span>
          <i className="lost" />
          잃거나 셈하지 않는 몫
        </span>
        {proc === "pyro" && e0.Li > 0 && <span className="rv-warn">리튬 0 % — 건식만으로는 EU 2027 리튬 목표(50 %)를 맞출 수 없어요.</span>}
      </p>
    </div>
  );
}
