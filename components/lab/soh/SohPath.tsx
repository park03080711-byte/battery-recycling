"use client";

/* 2. 용량이 줄어드는 길 — 그림은 붙어 있고(넓은 화면) 오른쪽 설명을 내려 읽으면 그림이 그 대목을 짚는다.
   좁은 화면에서는 단계 버튼으로 넘긴다. 값은 NASA 공개 데이터 그대로, 등급 띠는 05 잔존수명 진단 기준 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import Term from "@/components/Term";
import { useWidth } from "../useWidth";
import { CellPicker } from "./CellPicker";
import { CELLS, CELL_COLOR, EOL, GRADES, cellById, firstBelow, gradeShare, medianRestH, regenEvents, sohOf, type CellId } from "./data";

const STEPS = ["등급 띠", "쉬면 돌아온다", "등급에 머문 기간", "수명 끝 70 %"] as const;

export function SohPath() {
  const [id, setId] = useState<CellId>("B0006");
  const [step, setStep] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  // 넓은 화면: 화면 가운데에 온 설명을 현재 단계로
  useEffect(() => {
    const list = listRef.current;
    if (!list || !window.matchMedia("(min-width: 960px)").matches) return;
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    list.querySelectorAll("li").forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, []);

  const c = cellById(id);
  const s = sohOf(c);
  const regen = regenEvents(c);
  const big = [...regen].sort((a, b) => b.dSoh - a.dSoh).slice(0, 2);
  const b80 = firstBelow(s, 80);
  const share = gradeShare(c).n;
  const longRests = regen.filter((e) => e.restH >= 24);

  const notes = [
    <>
      <Link05 />의 기준을 띠로 깔았어요. 네 셀 모두 <b>재제조</b>(80 % 이상)에서 출발해 <b>재사용</b>으로 내려와요. 끝까지 <b>재활용</b> 띠에 닿은 건 가장 깊게(2.5 V) 방전한 B0006뿐이에요.
    </>,
    <>
      평소엔 {medianRestH(c).toFixed(0)}시간쯤 간격으로 충방전했는데, {c.id}는 길게 쉰 뒤 용량이 다시 올랐어요. 가장 큰 것은 {big[0].restH.toFixed(0)}시간 쉰 뒤 <b>+{big[0].dSoh} %p</b>. 하루 넘게 쉰 뒤 회복이 따라온 경우가 {longRests.length}번이에요(
      <Term id="regen">용량 회복</Term>). 다시 쓰면 몇 회 안에 원래 추세로 내려가서, <b>한 번 잰 값만 믿으면 등급이 한 칸 위로</b> 나올 수 있어요.
    </>,
    <>
      {c.id}는 처음 {b80 ? b80 - 1 : s.length}회 동안 재제조 등급이었고{b80 ? `, ${b80}회째에 80 % 아래로 내려갔어요` : ""}. 회복으로 오르내린 것까지 세면 재제조 {share.reman}회 · 재사용 {share.reuse}회
      {share.recycle ? ` · 재활용 ${share.recycle}회` : ""}예요. 같은 셀이라도 <b>언제 꺼냈느냐</b>에 따라 갈 곳이 달라져요.
    </>,
    <>
      NASA는 정격의 70 %(1.4 Ah)를 수명 끝으로 보고 시험을 멈췄어요. B0006은 {cellById("B0006").eol}회, B0005는 {cellById("B0005").eol}회, B0018은 {cellById("B0018").eol}회째에 처음 70 % 아래로 내려갔고, B0007은 168회 안에 끝내 내려가지 않았어요. 70 %는 이 사이트의 재사용 띠 한가운데라, <b>수명 끝은 버릴 때가 아니라 용도를 바꿀 때</b>예요.
    </>,
  ];

  return (
    <div className="soh-path">
      <div className="soh-path-fig">
        <div className="soh-fig-bar">
          <CellPicker value={id} onChange={setId} label="짚어 볼 셀" />
          <Mark kind="public" chip />
        </div>
        <ol className="soh-stepper" aria-label="설명 단계">
          {STEPS.map((t, i) => (
            <li key={t}>
              <button type="button" aria-current={i === step ? "step" : undefined} onClick={() => setStep(i)}>
                <b>{i + 1}</b>
                {t}
              </button>
            </li>
          ))}
        </ol>
        <SohChart id={id} step={step} />
        <p className="soh-step-now" aria-live="polite">
          {notes[step]}
        </p>
        <GradeStrips focus={id} />
        <p className="soh-cap">그림 3. 방전할 때마다 잰 용량 ÷ 정격 2 Ah. 띠는 05 잔존수명 진단의 분류 기준, 점선은 NASA의 수명 끝 기준(70 %).</p>
      </div>
      <ol className="soh-steps" ref={listRef}>
        {STEPS.map((t, i) => (
          <li key={t} data-step={i} className={i === step ? "on" : undefined}>
            <button type="button" onClick={() => setStep(i)} aria-pressed={i === step}>
              <b>{i + 1}</b>
              {t}
            </button>
            <p>{notes[i]}</p>
            {i === 3 && (
              <p className="soh-steps-ref">
                용량이 처음엔 천천히 줄다 어느 순간 빨라지는 <Term id="knee">무릎점</Term>은 이 네 셀에서는 뚜렷하지 않아요. 더 오래 쓴 셀에서 자주 보고돼요. <Cite src={[53, 54]} />
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Link05() {
  return (
    <Link href="/topics/soh-diagnosis" className="soh-inl">
      05 잔존수명 진단
    </Link>
  );
}

function SohChart({ id, step }: { id: CellId; step: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const narrow = w < 520;
  const H = narrow ? 280 : 340,
    L = 40,
    R = 12,
    T = 30,
    B = 30;
  const X = (k: number) => L + (k / 170) * (w - L - R);
  const Y = (v: number) => T + ((104 - v) / (104 - 52)) * (H - T - B);
  const c = cellById(id);
  const s = sohOf(c);
  const regen = regenEvents(c);
  const big = [...regen].sort((a, b) => b.dSoh - a.dSoh).slice(0, 2);
  const b80 = firstBelow(s, 80);
  const b60 = firstBelow(s, 60);
  const path = (v: number[]) => v.map((y, i) => `${i ? "L" : "M"}${X(i + 1).toFixed(1)},${Y(y).toFixed(1)}`).join("");
  const dimY = T - 14;
  return (
    <div ref={ref} className="soh-chart">
      <svg width={w} height={H} role="img" aria-label={`네 셀의 SOH가 방전 회차에 따라 줄어드는 그래프. 지금 짚는 셀 ${id}, 단계 ${step + 1}: ${STEPS[step]}`}>
        {GRADES.map((g) => {
          const top = Y(Math.min(104, g.max));
          const bot = Y(Math.max(52, g.min));
          return <rect key={g.id} x={L} y={top} width={w - L - R} height={bot - top} fill={g.c} opacity={g.id === "recycle" ? 0.13 : 0.08} className={step === 0 ? "soh-band on" : "soh-band"} />;
        })}
        {[100, 80, 60].map((v) => (
          <g key={v}>
            <line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#c6d1e1" />
            <text x={L - 6} y={Y(v) + 4} textAnchor="end" className="soh-ax">
              {v}%
            </text>
          </g>
        ))}
        <line x1={L} x2={w - R} y1={Y(EOL)} y2={Y(EOL)} stroke="#172033" strokeDasharray="5 4" strokeWidth={step === 3 ? 1.6 : 1} />
        <text x={L - 6} y={Y(EOL) + 4} textAnchor="end" className="soh-ax strong">
          70
        </text>
        {(step === 0 || !narrow) &&
          GRADES.map((g) => (
            <text key={g.id} x={w - R - 6} y={Y(g.id === "reman" ? 92 : g.id === "reuse" ? 76 : 55) + 4} textAnchor="end" className="soh-band-t" style={{ fill: g.id === "recycle" ? "var(--grade-recycle-t, #5b6577)" : `color-mix(in oklab, ${g.c} var(--tx-k, 82%), black)` }}>
              {g.name} {g.band}
            </text>
          ))}

        {CELLS.filter((x) => x.id !== id).map((x) => (
          <path key={x.id} d={path(sohOf(x))} fill="none" stroke={CELL_COLOR[x.id]} strokeWidth="1.2" opacity={step === 3 ? 0.6 : 0.28} />
        ))}
        <path d={path(s)} fill="none" stroke={CELL_COLOR[id]} strokeWidth="2.4" strokeLinejoin="round" />

        {/* 1: 회복 */}
        {step === 1 &&
          regen.map((e) => <circle key={e.cycle} cx={X(e.cycle)} cy={Y(s[e.cycle - 1])} r="4" fill="var(--rc-panel)" stroke={CELL_COLOR[id]} strokeWidth="2" />)}
        {step === 1 &&
          big.map((e, i) => {
            const x = X(e.cycle),
              y = Y(s[e.cycle - 1]);
            const lx = Math.min(w - R - 120, Math.max(L + 4, x + (i ? 18 : -110)));
            const ly = y - 34 - i * 8;
            return (
              <g key={e.cycle} className="soh-callout">
                <line x1={x} y1={y - 5} x2={lx + (i ? 0 : 106)} y2={ly + 4} />
                <text x={lx} y={ly}>
                  {e.restH.toFixed(0)}시간 쉼 → +{e.dSoh} %p
                </text>
              </g>
            );
          })}

        {/* 2: 등급에 머문 기간 치수선 */}
        {step === 2 && (
          <g className="soh-dim">
            <DimH x1={X(1)} x2={X((b80 ?? s.length + 1) - 1)} y={dimY} label={`재제조 ${(b80 ?? s.length + 1) - 1}회`} c={GRADES[0].c} />
            {b80 && <DimH x1={X(b80)} x2={X((b60 ?? s.length + 1) - 1)} y={dimY} label={`재사용 ${(b60 ?? s.length + 1) - b80}회`} c={GRADES[1].c} />}
            {b80 && <line x1={X(b80)} x2={X(b80)} y1={dimY} y2={Y(80)} stroke="#172033" strokeDasharray="2 3" strokeOpacity="0.55" />}
            {b60 && <line x1={X(b60)} x2={X(b60)} y1={dimY} y2={Y(60)} stroke="#172033" strokeDasharray="2 3" strokeOpacity="0.55" />}
          </g>
        )}

        {/* 3: 수명 끝 */}
        {step === 3 &&
          CELLS.map((x) => {
            if (!x.eol) {
              const sx = sohOf(x);
              return (
                <text key={x.id} x={X(sx.length) - 4} y={Y(sx[sx.length - 1]) - 8} textAnchor="end" className="soh-ax strong" style={{ fill: CELL_COLOR[x.id] }}>
                  {x.id} 끝까지 70 % 위
                </text>
              );
            }
            return (
              <g key={x.id}>
                <circle cx={X(x.eol)} cy={Y(EOL)} r="4.5" fill={CELL_COLOR[x.id]} stroke="var(--rc-panel)" strokeWidth="1.5" />
                <text x={X(x.eol)} y={Y(EOL) + 18 + (x.id === "B0005" ? 13 : 0)} textAnchor="middle" className="soh-ax strong" style={{ fill: CELL_COLOR[x.id] }}>
                  {x.eol}
                </text>
              </g>
            );
          })}

        {(narrow ? [0, 50, 100] : [0, 50, 100, 150]).map((k) => (
          <text key={k} x={X(k)} y={H - 10} textAnchor="middle" className="soh-ax">
            {k}
          </text>
        ))}
        <text x={w - R} y={H - 10} textAnchor="end" className="soh-ax">
          방전 회차
        </text>
        <text x={4} y={12} className="soh-ax">
          SOH
        </text>
      </svg>
    </div>
  );
}

function DimH({ x1, x2, y, label, c }: { x1: number; x2: number; y: number; label: string; c: string }) {
  if (x2 - x1 < 4) return null;
  return (
    <g>
      <line x1={x1} x2={x2} y1={y} y2={y} stroke={c} strokeWidth="1.4" />
      <line x1={x1} x2={x1} y1={y - 5} y2={y + 5} stroke={c} strokeWidth="1.4" />
      <line x1={x2} x2={x2} y1={y - 5} y2={y + 5} stroke={c} strokeWidth="1.4" />
      <text x={(x1 + x2) / 2} y={y - 6} textAnchor="middle" className="soh-dimt" style={{ fill: c }}>
        {label}
      </text>
    </g>
  );
}

function GradeStrips({ focus }: { focus: CellId }) {
  return (
    <div className="soh-strips" aria-label="셀마다 등급별로 머문 회차 비율">
      {CELLS.map((c) => {
        const { n, total } = gradeShare(c);
        let x = 0;
        return (
          <div key={c.id} className={c.id === focus ? "on" : undefined}>
            <b style={{ color: `color-mix(in oklab, ${CELL_COLOR[c.id]} var(--tx-k, 82%), black)` }}>{c.id}</b>
            <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
              {GRADES.map((g) => {
                const wv = (n[g.id] / total) * 100;
                const r = <rect key={g.id} x={x} y="0" width={wv} height="10" fill={g.c} />;
                x += wv;
                return wv > 0 ? r : null;
              })}
            </svg>
            <span>
              {GRADES.map((g) => n[g.id])
                .filter(Boolean)
                .join(" · ")}
              회
            </span>
          </div>
        );
      })}
      <p className="soh-strips-key">
        {GRADES.map((g) => (
          <span key={g.id}>
            <i style={{ background: g.c }} />
            {g.name}
          </span>
        ))}
      </p>
    </div>
  );
}
