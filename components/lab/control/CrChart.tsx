"use client";

import { useWidth } from "../useWidth";
import { LV, RULE, fin, mmss, type Run, type View } from "./engine";

/* 가로축 눈금: 기록 길이에 맞춰 (작은 칸 · 큰 칸 · 글자) */
function xScale(esMax: number, narrow: boolean) {
  if (esMax <= 260) {
    const max = Math.max(60, Math.ceil(esMax / 20) * 20);
    return { max, minor: 10, major: 50, label: narrow ? 100 : 50 };
  }
  const max = Math.ceil(esMax / 20) * 20;
  return { max, minor: 20, major: 100, label: narrow ? 200 : 100 };
}

/* 온도차 그래프 — 가로축은 ESP32가 잰 시각, 받은 기록만 그린다.
   도면처럼: 20 s · 0.5 °C 격자, 기준선, 치수선, 늦게 받은 구간 표시 */
export function CrChart({ run, view, hideScene = false, preview = false }: { run: Run; view: View; hideScene?: boolean; preview?: boolean }) {
  const [ref, w] = useWidth<HTMLDivElement>(760);
  const narrow = w < 560;
  const W = w, H = narrow ? 300 : w > 700 ? 410 : 340;
  const L = 34, R = narrow ? 14 : 80, Tp = 24, B = 26;
  const xs = xScale(run.esMax, narrow);
  const X_MAX = xs.max;
  const [Y_MIN, Y_MAX] = run.dtRange;
  const x = (s: number) => L + (Math.min(X_MAX, Math.max(0, s)) / X_MAX) * (W - L - R);
  const y = (v: number) => Tp + ((Y_MAX - Math.min(Y_MAX, Math.max(Y_MIN, v))) / (Y_MAX - Y_MIN)) * (H - Tp - B);
  const { seen, last, cut, esNow } = view;

  let d = "";
  for (let k = 0; k < seen.length; k++) {
    const p = seen[k];
    if (!fin(p.dT) || p.fault) continue; // 센서 고장: 펌웨어는 마지막 값을 그대로 보내므로 선을 끊는다
    // 순번이 비었거나(아직 안 온 구간 · 사라진 기록 · 센서 고장) 시각이 1.6초 넘게 벌어지면 선을 끊는다
    const q = seen[k - 1];
    const brk = k === 0 || !fin(q.dT) || q.fault || p.seq - q.seq > 1 || p.es - q.es > 1.6;
    d += `${brk ? "M" : "L"}${x(p.es).toFixed(1)} ${y(p.dT).toFixed(1)}`;
  }

  // 재생 전 미리보기: 받을 기록 전체를 흐린 길로 깔아 둔다(훈련에서는 끔)
  let pd = "";
  if (preview)
    for (let k = 0; k < run.bySeq.length; k++) {
      const p = run.bySeq[k];
      if (!fin(p.dT) || p.fault) continue;
      const q = run.bySeq[k - 1];
      const brk = k === 0 || !fin(q.dT) || q.fault || p.seq - q.seq > 1 || p.es - q.es > 1.6;
      pd += `${brk ? "M" : "L"}${x(p.es).toFixed(1)} ${y(p.dT).toFixed(1)}`;
    }

  const grid: React.ReactNode[] = [];
  for (let s = 0; s <= X_MAX; s += xs.minor) grid.push(<path key={`x${s}`} d={`M${x(s)} ${Tp}V${H - B}`} className={s % xs.major === 0 ? "cr-g1" : "cr-g2"} />);
  for (let v = Y_MIN; v <= Y_MAX + 1e-9; v += 0.5) grid.push(<path key={`y${v}`} d={`M${L} ${y(v)}H${W - R}`} className={Number.isInteger(v) ? "cr-g1" : "cr-g2"} />);

  const xtv: number[] = [];
  for (let s = 0; s <= X_MAX; s += xs.label) xtv.push(s);
  const xt = xtv.map((s) => (
    <text key={s} x={x(s)} y={H - 8} textAnchor="middle" className="cr-ax">
      {mmss(s)}
    </text>
  ));
  const ytv: number[] = [];
  for (let v = Math.ceil(Y_MIN); v <= Y_MAX; v++) ytv.push(v);
  const yt = ytv.map((v) => (
    <text key={v} x={L - 7} y={y(v) + 4} textAnchor="end" className="cr-ax">
      {v}
    </text>
  ));

  const thr = RULE.dt.map((v, i) => {
    const l = i + 1;
    return (
      <g key={v} className={`cr-thr l${l}`}>
        <path d={`M${L} ${y(v)}H${W - R}`} />
        {narrow ? (
          <text x={W - R - 2} y={y(v) - 5} textAnchor="end">
            {v.toFixed(1)} {LV[l]}
          </text>
        ) : (
          <text x={W - R + 8} y={y(v) + 4}>
            {v.toFixed(1)} {LV[l]}
          </text>
        )}
      </g>
    );
  });

  // 늦게 받은 구간 (받은 만큼만)
  const lateBands = run.late.map((b) => {
    const got = seen.filter((p) => p.es >= b.from && p.es <= b.to);
    if (!got.length) return null;
    const x1 = x(b.from), x2 = x(got[got.length - 1].es);
    const label = b.kind === "boot" ? "수신 프로그램 켜기 전 · 나중에 받음" : "Wi-Fi 끊김 · 나중에 받음";
    const short = b.kind === "boot" ? "나중에 받음" : "끊김 복구";
    return (
      <g key={b.kind} className="cr-late">
        <rect x={x1} y={Tp} width={Math.max(1, x2 - x1)} height={H - Tp - B} />
        <text x={x1 + 6} y={Tp + 13}>
          {narrow || x2 - x1 < 150 ? short : label}
        </text>
      </g>
    );
  });

  // 끝내 오지 않은 기록 (밀린 기록이 다 들어온 뒤에만 '사라짐'으로 표시)
  const lostBands: React.ReactNode[] = [];
  if (!cut && view.burst <= 3)
    for (let k = 1; k < seen.length; k++) {
      const a = seen[k - 1], b = seen[k];
      if (b.seq - a.seq <= 1) continue;
      const x1 = x(a.es + 0.5), x2 = x(b.es - 0.5);
      lostBands.push(
        <g key={`lost${a.seq}`} className="cr-lost">
          <rect x={x1} y={Tp} width={Math.max(1, x2 - x1)} height={H - Tp - B} fill="url(#cr-lost)" />
          <text x={(x1 + x2) / 2} y={y(Y_MIN) - 8} textAnchor="middle">
            {x2 - x1 > 60 ? `사라진 기록 ${b.seq - a.seq - 1}개` : `−${b.seq - a.seq - 1}`}
          </text>
        </g>
      );
    }

  // 지금 끊긴 구간: 마지막 기록 → 장치의 지금
  const hatch =
    cut && last ? (
      <g className="cr-wait">
        <rect x={x(last.es)} y={Tp} width={Math.max(1, x(esNow) - x(last.es))} height={H - Tp - B} fill="url(#cr-hatch)" />
        <text x={(x(last.es) + x(esNow)) / 2} y={y(Math.min(Y_MAX - 0.4, 4.55))} textAnchor="middle">
          수신 대기
        </text>
      </g>
    ) : null;

  // 사건 세로선
  const { heatOn, trip, fault } = run.marks;
  const evx = [heatOn && { ...heatOn, t: "히터 ON" }, trip && { ...trip, t: "차단" }, fault && { ...fault, t: "센서 고장" }]
    .filter((e): e is NonNullable<typeof e> => !!e && e.pc <= view.T)
    .map((e) => (
      <g key={e.t} className="cr-evx">
        <path d={`M${x(e.es)} ${Tp}V${H - B}`} />
        <text x={x(e.es) + 5} y={Tp - 8}>
          {e.t}
        </text>
      </g>
    ));

  // 히터를 켜는 순간 NTC 값이 잠깐 흔들린 자리 (측정 잡음)
  const dip = heatOn && heatOn.pc <= view.T && !narrow && run.source.kind === "real" ? seen.filter((p) => p.es > heatOn.es - 4 && p.es < heatOn.es + 4).sort((a, b) => a.dT - b.dT)[0] : undefined;
  const dipNote = dip ? (
    <g className="cr-note">
      <path d={`M${x(dip.es) - 6} ${y(dip.dT)}H${x(dip.es) - 30}`} />
      <text x={x(dip.es) - 34} y={y(dip.dT) + 4} textAnchor="end">
        히터 켤 때 측정 흔들림
      </text>
    </g>
  ) : null;

  // 치수선: 히터 ON → 지금, 그리고 4 °C까지 남은 폭
  let dims: React.ReactNode = null;
  if (last && heatOn && last.heat && !cut && last.es > heatOn.es + 2) {
    const yy = y(-1.15), x1 = x(heatOn.es), x2 = x(last.es), mid = (x1 + x2) / 2;
    const label = `히터 ON +${Math.round(last.es - heatOn.es)} s`;
    dims = (
      <g className="cr-dim">
        <path d={`M${x1} ${yy}H${x2}M${x1} ${yy - 5}v10M${x2} ${yy - 5}v10`} />
        {x2 - x1 > 104 && (
          <>
            <rect x={mid - 50} y={yy - 9} width={100} height={18} className="cr-dim-bg" />
            <text x={mid} y={yy + 4} textAnchor="middle">
              {label}
            </text>
          </>
        )}
        {!narrow && last.dT < RULE.dt[2] && last.dT > 0 && (
          <g>
            <path d={`M${x2 + 6} ${y(last.dT)}H${x2 + 24}M${x2 + 6} ${y(4)}H${x2 + 24}`} className="cr-dim-ext" />
            <path d={`M${x2 + 18} ${y(4)}V${y(last.dT)}M${x2 + 14} ${y(4) + 6}l4 -6 4 6M${x2 + 14} ${y(last.dT) - 6}l4 6 4 -6`} />
            <text x={x2 + 28} y={(y(last.dT) + y(4)) / 2 - 2}>
              Δ {(4 - last.dT).toFixed(2)} °C
            </text>
            {last.eta > 0 && (
              <text x={x2 + 28} y={(y(last.dT) + y(4)) / 2 + 13} className="cr-dim-sub">
                ≈ {last.eta} s
              </text>
            )}
          </g>
        )}
      </g>
    );
  }

  // 단계 띠 (그래프 위쪽): 같은 단계가 이어지는 구간마다 한 칸
  const band: React.ReactNode[] = [];
  for (let k = 0; k < seen.length; ) {
    let j = k;
    while (j + 1 < seen.length && seen[j + 1].lv === seen[k].lv && seen[j + 1].seq - seen[j].seq <= 1) j++;
    const x1 = x(seen[k].es - 0.5), x2 = x(seen[j].es + 0.5);
    band.push(<rect key={`b${seen[k].seq}`} x={x1} y={Tp} width={Math.max(1, x2 - x1)} height={6} className={`cr-band l${seen[k].lv}`} />);
    k = j + 1;
  }

  // 모의 실험의 사건 (가상 장치만 아는 실제 시각)
  const scene = !hideScene && run.ext.scene && run.ext.scene.es <= esNow ? (
    <g className="cr-scene">
      <path d={`M${x(run.ext.scene.es)} ${Tp + 8}V${H - B}`} />
      <text x={x(run.ext.scene.es) - 5} y={Tp + 20} textAnchor="end">
        사건 · {run.ext.scene.label}
      </text>
    </g>
  ) : null;

  // 아래 작은 그래프: 전류 (같은 가로축, 세로축은 따로)
  const cur = seen.filter((p) => fin(p.mA));
  const hasCur = run.bySeq.some((p) => fin(p.mA) && p.mA > 0);
  const CH = 78, C0 = H + 14; // 전류 판 위치
  const cMax = Math.max(35, Math.ceil(Math.max(0, ...run.bySeq.filter((p) => fin(p.mA)).map((p) => p.mA)) / 5) * 5 + 5);
  const cy = (v: number) => C0 + CH - (Math.max(0, Math.min(cMax, v)) / cMax) * CH;
  let cd = "";
  for (let k = 0; k < cur.length; k++) {
    const p = cur[k], q = cur[k - 1];
    const brk = k === 0 || p.seq - q.seq > 1;
    cd += `${brk ? "M" : "L"}${x(p.es).toFixed(1)} ${cy(p.mA).toFixed(1)}`;
  }
  const curPanel = hasCur ? (
    <g className="cr-curp">
      <rect x={L} y={C0} width={W - L - R} height={CH} className="cr-curp-bg" />
      {[0, 10, 20, 30].filter((v) => v <= cMax).map((v) => (
        <g key={v}>
          <path d={`M${L} ${cy(v)}H${W - R}`} className={v === 0 ? "cr-g1" : "cr-g2"} />
          <text x={L - 7} y={cy(v) + 4} textAnchor="end" className="cr-ax">
            {v}
          </text>
        </g>
      ))}
      {RULE.mA.map((v, i) => (
        <g key={v} className={`cr-thr l${i + 1}`}>
          <path d={`M${L} ${cy(v)}H${W - R}`} />
        </g>
      ))}
      {!narrow && (
        <text x={W - R + 8} y={cy(RULE.mA[1]) + 4} className="cr-ax">
          기준 23·27·32
        </text>
      )}
      <path d={cd} className="cr-line cur" />
      <text x={L} y={C0 - 3} className="cr-ax strong">
        전류 mA
      </text>
    </g>
  ) : null;
  const HT = hasCur ? H + CH + 22 : H;

  const label = last
    ? `온도차 그래프. 받은 기록 ${seen.length}개, 마지막 장치 시각 ${mmss(last.es)}, 온도차 ${last.dT.toFixed(2)} 도, ${LV[last.lv]} 단계${cut ? ", 지금 수신 대기 중" : ""}.`
    : "온도차 그래프. 아직 받은 기록이 없습니다.";

  return (
    <div ref={ref} className="cr-chart-box">
      <svg width={W} height={HT} viewBox={`0 0 ${W} ${HT}`} role="img" aria-label={label}>
        <defs>
          <pattern id="cr-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" className="cr-hatch-line" />
          </pattern>
          <pattern id="cr-lost" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line x1="0" y1="0" x2="0" y2="6" className="cr-lost-line" />
          </pattern>
        </defs>
        {grid}
        {lateBands}
        {band}
        {scene}
        {xt}
        {yt}
        {thr}
        {evx}
        {hatch}
        {pd && <path d={pd} className="cr-preview" />}
        {pd && (
          <text x={W - R} y={Tp + 14} textAnchor="end" className="cr-preview-t">
            미리보기 — 재생하면 이 길로 그려져요
          </text>
        )}
        <path d={d} className="cr-line" />
        {dipNote}
        {lostBands}
        {curPanel}
        {last && fin(last.dT) && !last.fault && <circle cx={x(last.es)} cy={y(last.dT)} r={4.5} className={`cr-now l${last.lv}`} />}
        {dims}
        <text x={L} y={Tp - 8} className="cr-ax">
          °C
        </text>
      </svg>
    </div>
  );
}
