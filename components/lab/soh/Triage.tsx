"use client";

/* 6. 분류소 — 분류 훈련(이력 모르는 셀 12개를 하나씩)과 전략 비교(측정 474개 전부로 '어디까지 다시 잴까').
   값: 셀 용량 · 저항은 NASA 공개 데이터, 빠른 진단 추정은 재계산, 측정 시간은 가정 */
import { useEffect, useMemo, useRef, useState } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "../useWidth";
import { CELL_COLOR, GRADES, gradeName, gradeOf, type GradeId } from "./data";
import { ALL_FULL_H, ALL_QUICK, BATCH_MIX, EST_ERR, FULL_H, ITEMS, QUICK_MIN, fmtDur, makeBatch, myPoint, straddles, strategy, type Item, type Judged } from "./triage";

const GC = Object.fromEntries(GRADES.map((g) => [g.id, g.c])) as Record<GradeId, string>;
const N = 12;
const TEST_MS = 1400;
const pct = (v: number) => `${v.toFixed(1)} %`;

export function Triage() {
  const [tab, setTab] = useState<"drill" | "plan">("drill");
  const [batchNo, setBatchNo] = useState(1);
  const items = useMemo(() => makeBatch(batchNo), [batchNo]);
  const [opened, setOpened] = useState<boolean[]>(() => [true, ...Array(N - 1).fill(false)]);
  const [full, setFull] = useState<boolean[]>(() => Array(N).fill(false));
  const [judged, setJudged] = useState<(Judged | undefined)[]>(() => Array(N).fill(undefined));
  const [cur, setCur] = useState(0);
  const [testing, setTesting] = useState(false);
  const [last, setLast] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const open = (i: number) => {
    if (testing) return;
    setCur(i);
    setOpened((o) => o.map((v, k) => v || k === i));
  };
  const runFull = () => {
    if (testing || full[cur] || judged[cur]) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const at = cur;
    setTesting(true);
    timer.current = setTimeout(
      () => {
        setFull((f) => f.map((v, k) => v || k === at));
        setTesting(false);
      },
      reduce ? 0 : TEST_MS,
    );
  };
  const judge = (g: GradeId, at = cur) => {
    if (testing || judged[at]) return;
    const nj = judged.map((v, k) => (k === at ? { full: full[at], grade: g } : v));
    setJudged(nj);
    setLast(at);
    const next = nj.findIndex((v, k) => !v && k > at);
    const nx = next >= 0 ? next : nj.findIndex((v) => !v);
    if (nx >= 0) open(nx);
  };
  const newBatch = () => {
    setBatchNo((b) => b + 1);
    setOpened([true, ...Array(N - 1).fill(false)]);
    setFull(Array(N).fill(false));
    setJudged(Array(N).fill(undefined));
    setCur(0);
    setLast(null);
  };

  const doneN = judged.filter(Boolean).length;
  const right = items.filter((p, i) => judged[i] && judged[i]!.grade === gradeOf(p.soh)).length;
  const minutes = opened.filter(Boolean).length * QUICK_MIN + full.filter(Boolean).length * FULL_H * 60;
  const mine = myPoint(items, judged);
  const finished = doneN === N;

  return (
    <div className="tri">
      <div className="tri-bar">
        <div className="soh-pick tri-tabs" role="tablist" aria-label="분류소 보기">
          <button type="button" role="tab" aria-selected={tab === "drill"} className={tab === "drill" ? "on" : undefined} onClick={() => setTab("drill")}>
            분류 훈련
          </button>
          <button type="button" role="tab" aria-selected={tab === "plan"} className={tab === "plan" ? "on" : undefined} onClick={() => setTab("plan")}>
            전략 비교
          </button>
        </div>
        {tab === "drill" ? (
          <dl className="tri-tb" aria-label="이번 묶음 현황">
            <div className="no">
              <dt>묶음</dt>
              <dd>#{batchNo}</dd>
            </div>
            <div>
              <dt>판정</dt>
              <dd>
                {doneN} / {N}
              </dd>
            </div>
            <div>
              <dt>맞힘</dt>
              <dd>
                {right} / {doneN}
              </dd>
            </div>
            <div>
              <dt>누적 작업 시간</dt>
              <dd>{fmtDur(minutes)}</dd>
            </div>
            <div className="mk-cell">
              <Mark kind="assumed">측정 시간은 가정</Mark>
            </div>
          </dl>
        ) : (
          <Mark kind="recalc" chip>
            재계산 · 임피던스 측정 {ITEMS.length}개 전부
          </Mark>
        )}
      </div>

      {tab === "drill" ? (
        <>
          <div className="tri-grid">
            <Queue items={items} judged={judged} cur={cur} full={full} onOpen={open} />
            {finished ? (
              <Finished items={items} judged={judged} right={right} minutes={minutes} batchNo={batchNo} onNext={newBatch} onPlan={() => setTab("plan")} />
            ) : (
              <Bench key={`${batchNo}-${cur}`} item={items[cur]} no={cur + 1} full={full[cur]} testing={testing} onFull={runFull} onJudge={judge} />
            )}
            <Ledger items={items} opened={opened} full={full} testing={testing ? cur : null} />
          </div>
          <p className="tri-toast" role="status" aria-live="polite">
            {last !== null && judged[last] && <Verdict item={items[last]} no={last + 1} j={judged[last]!} />}
          </p>
          <Bins items={items} judged={judged} canDrop={!finished && !testing && !judged[cur]} onDrop={(g) => judge(g)} />
          <p className="tri-note">
            한 묶음은 재제조 {BATCH_MIX.reman} · 재사용 {BATCH_MIX.reuse} · 재활용 {BATCH_MIX.recycle}개예요. 이 데이터에서 재활용 등급은 드물어서(측정 {ITEMS.filter((p) => gradeOf(p.soh) === "recycle").length}개) 실제 비율보다 많이 넣었고, 등급 경계 근처 셀도 일부러 섞었어요.
          </p>
        </>
      ) : (
        <Plan mine={mine} />
      )}
    </div>
  );
}

/* ---------- 18650 작은 그림: 은색 캔 + 금색 캡. 정체가 드러나면 캔 띠가 셀 색 ---------- */
function MiniCell({ color, size = 34 }: { color?: string; size?: number }) {
  const h = size * 0.42;
  return (
    <svg className="tri-cellico" width={size} height={h} viewBox="0 0 40 17" aria-hidden="true">
      <defs>
        <linearGradient id="tri-can" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8e98aa" />
          <stop offset="0.3" stopColor="#eef1f6" />
          <stop offset="1" stopColor="#6f7a8d" />
        </linearGradient>
        <linearGradient id="tri-cap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9c7d2e" />
          <stop offset="0.3" stopColor="#f3e0a2" />
          <stop offset="1" stopColor="#86691f" />
        </linearGradient>
      </defs>
      <rect x="1" y="1.5" width="33" height="14" rx="3" fill="url(#tri-can)" stroke="#172033" strokeWidth="1" />
      {color && <rect x="9" y="1.5" width="6" height="14" fill={color} opacity="0.85" />}
      <rect x="34" y="5" width="4.5" height="7" rx="1.2" fill="url(#tri-cap)" stroke="#172033" strokeWidth="1" />
    </svg>
  );
}

function Queue({ items, judged, cur, full, onOpen }: { items: Item[]; judged: (Judged | undefined)[]; cur: number; full: boolean[]; onOpen: (i: number) => void }) {
  return (
    <div className="tri-q">
      <h4>입고 대기 · {items.length}개</h4>
      <ol>
        {items.map((p, i) => {
          const j = judged[i];
          const ok = j && j.grade === gradeOf(p.soh);
          return (
            <li key={i}>
              <button type="button" className={i === cur && !j ? "now" : j ? "done" : undefined} onClick={() => onOpen(i)} disabled={!!j} aria-current={i === cur && !j ? "true" : undefined}>
                <MiniCell color={j ? CELL_COLOR[p.id] : undefined} size={26} />
                <b>#{String(i + 1).padStart(2, "0")}</b>
                <span>
                  {j ? (
                    <>
                      {gradeName(j.grade)} <em className={ok ? "ok" : "ng"}>{ok ? "✓" : "✗"}</em>
                    </>
                  ) : i === cur ? (
                    full[i] ? "시험 끝" : "검사 중"
                  ) : (
                    "대기"
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Bench({ item, no, full, testing, onFull, onJudge }: { item: Item; no: number; full: boolean; testing: boolean; onFull: () => void; onJudge: (g: GradeId) => void }) {
  const risky = straddles(item.est);
  const lo = item.est - EST_ERR,
    hi = item.est + EST_ERR;
  return (
    <div className="tri-bench">
      <div className="tri-bh">
        <div
          className="tri-tag"
          draggable={!testing}
          onDragStart={(e) => {
            e.dataTransfer.setData("text/plain", String(no));
            e.dataTransfer.effectAllowed = "move";
          }}
          title="아래 칸으로 끌어 놓아도 판정돼요"
        >
          <MiniCell size={46} />
          <div>
            <b>셀 #{String(no).padStart(2, "0")}</b>
            <small>18650 · 정격 2 Ah · 사용 이력 모름</small>
          </div>
        </div>
        <Mark kind="recalc">재계산 · NASA 데이터</Mark>
      </div>
      <ol className="tri-steps" aria-label="이 셀의 검사 단계">
        <li className="ok">입고</li>
        <li className={full ? "ok" : "ok cur"}>빠른 진단</li>
        <li className={full ? "ok cur" : testing ? "cur" : undefined}>용량 시험</li>
        <li>판정</li>
      </ol>
      <div className="tri-read">
        <div>
          <span>내부 저항 Re + Rct</span>
          <b>
            {item.r.toFixed(1)}
            <small> mΩ</small>
          </b>
        </div>
        <i aria-hidden="true">→</i>
        <div>
          <span>추정 SOH</span>
          <b>
            {item.est.toFixed(1)}
            <small> %</small>
          </b>
        </div>
        {full && (
          <div className="real">
            <span>
              용량 시험 <Mark kind="public">실측 용량</Mark>
            </span>
            <b>
              {item.soh.toFixed(1)}
              <small> %</small>
            </b>
          </div>
        )}
        <p>4에서 맞춘 직선 · 처음 보는 셀 오차 ± {EST_ERR.toFixed(1)} %p</p>
      </div>
      <Ruler est={item.est} err={EST_ERR} real={full ? item.soh : null} />
      {full ? (
        <p className="tri-msg ok">용량 시험으로 실제 값을 쟀어요. 이제 확실하게 판정할 수 있어요.</p>
      ) : risky ? (
        <p className="tri-msg warn">
          추정 범위({lo.toFixed(0)}~{hi.toFixed(0)} %)가 <b>등급 경계({Math.abs(item.est - 80) < EST_ERR ? "80" : "60"} %)</b>를 가로질러요. 지금 판정하면 틀릴 수 있어요.
        </p>
      ) : (
        <p className="tri-msg">추정 범위({lo.toFixed(0)}~{hi.toFixed(0)} %)가 한 등급 안에 있어요. 빠른 진단만으로 판정해도 될 만해요.</p>
      )}
      <div className="tri-acts">
        <button type="button" className={`deep${testing ? " run" : ""}`} onClick={onFull} disabled={full || testing} aria-busy={testing}>
          {testing ? <Ring /> : null}
          <span>
            {full ? "용량 시험 끝" : testing ? "용량 시험 중…" : "용량 시험"}
            <small>약 {FULL_H}시간 · 정확</small>
          </span>
        </button>
        {GRADES.map((g) => (
          <button key={g.id} type="button" className="grade" style={{ ["--g" as string]: g.c }} onClick={() => onJudge(g.id)} disabled={testing}>
            {g.name}
            <small>{full ? "판정" : "지금 판정"}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/** 용량 시험 진행 고리 — 약 3시간을 짧게 줄여 보인다. 움직임 줄이기에서는 바로 끝난다 */
function Ring() {
  return (
    <svg className="tri-ring" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="10" fill="none" stroke="#f3e3c8" strokeWidth="4" />
      <circle cx="13" cy="13" r="10" fill="none" stroke="#b0650a" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray="100" transform="rotate(-90 13 13)" style={{ animationDuration: `${TEST_MS}ms` }} />
    </svg>
  );
}

/** 판정 자: 등급 띠 위에 추정값과 ± 오차를 치수선으로, 용량 시험을 하면 실제 값을 점으로 */
function Ruler({ est, err, real }: { est: number; err: number; real: number | null }) {
  const [ref, w] = useWidth<HTMLDivElement>(560);
  const H = 132,
    x0 = 14,
    x1 = w - 14,
    y = 62;
  const A = 48,
    B = 106;
  const X = (v: number) => x0 + ((Math.max(A, Math.min(B, v)) - A) / (B - A)) * (x1 - x0);
  const lo = est - err,
    hi = est + err;
  const hit = [80, 60].filter((b) => lo < b && hi > b);
  return (
    <div ref={ref} className="tri-ruler">
      <svg width={w} height={H} role="img" aria-label={`판정 자: 추정 ${est.toFixed(1)} % ± ${err} %p${real !== null ? `, 용량 시험 ${real.toFixed(1)} %` : ""}`}>
        {GRADES.map((g) => (
          <rect key={g.id} x={X(Math.max(A, g.min))} y={y - 26} width={X(Math.min(B, g.max)) - X(Math.max(A, g.min))} height="52" fill={g.c} opacity={g.id === "recycle" ? 0.16 : g.id === "reuse" ? 0.12 : 0.1} />
        ))}
        {GRADES.map((g) => (
          <text key={g.id} x={(X(Math.max(A, g.min)) + X(Math.min(B, g.max))) / 2} y={y - 32} textAnchor="middle" className="tri-bt" style={{ fill: g.id === "recycle" ? "var(--grade-recycle-t, #5b6577)" : `color-mix(in oklab, ${g.c} var(--tx-k, 82%), black)` }}>
            {g.name}
          </text>
        ))}
        <line x1={x0} x2={x1} y1={y} y2={y} stroke="#172033" strokeWidth="1.2" />
        {[50, 60, 70, 80, 90, 100].map((v) => (
          <g key={v}>
            <line x1={X(v)} x2={X(v)} y1={y - 5} y2={y + 5} stroke="#172033" />
            <text x={X(v)} y={y + 44} textAnchor="middle" className="soh-ax">
              {v}
            </text>
          </g>
        ))}
        {hit.map((b) => (
          <line key={b} x1={X(b)} x2={X(b)} y1={y - 26} y2={y + 26} stroke="#d03b3b" strokeWidth="2.2" />
        ))}
        <g stroke="#2e6a99" strokeWidth="1.6" opacity={real !== null ? 0.45 : 1}>
          <line x1={X(lo)} x2={X(hi)} y1={y + 16} y2={y + 16} />
          <line x1={X(lo)} x2={X(lo)} y1={y + 10} y2={y + 22} />
          <line x1={X(hi)} x2={X(hi)} y1={y + 10} y2={y + 22} />
        </g>
        <circle cx={X(est)} cy={y} r="6.5" fill="#2e6a99" stroke="#fff" strokeWidth="2" opacity={real !== null ? 0.5 : 1} />
        <text x={X(est)} y={y - 11} textAnchor="middle" className="soh-dimt">
          추정 {est.toFixed(1)}
        </text>
        <text x={X(est)} y={y + 31} textAnchor="middle" className="soh-dimt" style={{ fill: "var(--soh-dim, #24547a)" }}>
          ±{err.toFixed(1)}
        </text>
        {real !== null && (
          <g>
            <path d={`M${X(real)} ${y - 9} l7 9 l-7 9 l-7 -9 Z`} fill="#b0650a" stroke="#fff" strokeWidth="1.5" />
            <text x={X(real)} y={y - 13} textAnchor="middle" className="soh-dimt" style={{ fill: "var(--soh-amber, #8a4f08)" }} dy={Math.abs(real - est) < 8 ? -14 : 0}>
              실제 {real.toFixed(1)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

function Ledger({ items, opened, full, testing }: { items: Item[]; opened: boolean[]; full: boolean[]; testing: number | null }) {
  const quickN = opened.filter(Boolean).length;
  const fullN = full.filter(Boolean).length;
  return (
    <div className="tri-led">
      <h4>작업 시간 기록</h4>
      <ol>
        {items.map((_, i) =>
          opened[i] ? (
            <li key={i}>
              <b>#{String(i + 1).padStart(2, "0")}</b>
              <span className="bar">
                <i className="q" />
                {(full[i] || testing === i) && <i className={`f${testing === i ? " run" : ""}`} style={{ animationDuration: `${TEST_MS}ms` }} />}
              </span>
              <em>{full[i] ? `${FULL_H}시간 5분` : testing === i ? "시험 중" : `${QUICK_MIN}분`}</em>
            </li>
          ) : null,
        )}
      </ol>
      <div className="tri-led-key">
        <span>
          <i className="q" />
          빠른 진단 {QUICK_MIN}분
        </span>
        <span>
          <i className="f" />
          용량 시험 {FULL_H}시간
        </span>
      </div>
      <dl className="tri-led-sum">
        <div>
          <dt>빠른 진단만</dt>
          <dd>{quickN - fullN}개</dd>
        </div>
        <div>
          <dt>용량 시험까지</dt>
          <dd>{fullN}개</dd>
        </div>
      </dl>
    </div>
  );
}

function Verdict({ item, no, j }: { item: Item; no: number; j: Judged }) {
  const truth = gradeOf(item.soh);
  const ok = j.grade === truth;
  return (
    <span className={ok ? "ok" : "ng"}>
      <b>{ok ? "✓ 맞았어요" : "✗ 틀렸어요"}</b> #{String(no).padStart(2, "0")}은 {item.id}의 {item.k}회째, 실제 {pct(item.soh)}({gradeName(truth)})
      {!ok && ` — ${gradeName(j.grade)}로 보냈어요`}.{!ok && !j.full && straddles(item.est) ? " 경계에 걸린 셀은 용량 시험으로 다시 재면 피할 수 있었어요." : ""}
    </span>
  );
}

function Bins({ items, judged, canDrop, onDrop }: { items: Item[]; judged: (Judged | undefined)[]; canDrop: boolean; onDrop: (g: GradeId) => void }) {
  const [over, setOver] = useState<GradeId | null>(null);
  return (
    <div className="tri-bins">
      {GRADES.map((g) => {
        const here = items.map((p, i) => ({ p, i, j: judged[i] })).filter((x) => x.j?.grade === g.id);
        return (
          <section
            key={g.id}
            className={`tri-bin${over === g.id ? " over" : ""}`}
            style={{ ["--g" as string]: g.c }}
            aria-label={`${g.name} 칸`}
            onDragOver={(e) => {
              if (!canDrop) return;
              e.preventDefault();
              setOver(g.id);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              if (canDrop) onDrop(g.id);
            }}
          >
            <h5>
              {g.name}
              <span>
                {g.band} · {here.length}개
              </span>
            </h5>
            {here.length === 0 && <p className="tri-empty">{canDrop ? "위 판정 버튼을 누르거나 셀 태그를 끌어 놓으면 여기로 와요" : "아직 없어요"}</p>}
            <ul>
              {here.map(({ p, i, j }) => {
                const truth = gradeOf(p.soh);
                const ok = truth === g.id;
                return (
                  <li key={i} className="tri-card" style={{ ["--t" as string]: GC[truth] }}>
                    <b>#{String(i + 1).padStart(2, "0")}</b>
                    <span>
                      <i style={{ background: CELL_COLOR[p.id] }} aria-hidden="true" />
                      {p.id} · {p.k}회째 · 실제 {pct(p.soh)}
                      {j!.full && <small> (용량 시험)</small>}
                    </span>
                    <em className={ok ? "ok" : "ng"}>{ok ? "✓" : `✗ ${gradeName(truth)}였음`}</em>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Finished({ items, judged, right, minutes, batchNo, onNext, onPlan }: { items: Item[]; judged: (Judged | undefined)[]; right: number; minutes: number; batchNo: number; onNext: () => void; onPlan: () => void }) {
  const fullN = judged.filter((j) => j?.full).length;
  const allFull = N * (FULL_H * 60 + QUICK_MIN);
  return (
    <div className="tri-bench tri-fin">
      <p className="tri-fin-k">검사 성적서 · 묶음 #{batchNo}</p>
      <h4>
        {N}개 중 <b>{right}개</b> 맞힘 · {fmtDur(minutes)}
      </h4>
      <p>
        용량 시험은 {fullN}개에만 했어요. 전부 시험했다면 약 {fmtDur(allFull)}이 걸렸을 거예요. <Mark kind="assumed">시간은 가정</Mark>
      </p>
      <div className="rc-table-wrap" tabIndex={0} role="region" aria-label="검사 성적서">
        <table className="rc-table tri-table">
          <thead>
            <tr>
              <th scope="col">셀</th>
              <th scope="col">추정</th>
              <th scope="col">시험</th>
              <th scope="col">판정</th>
              <th scope="col">실제</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p, i) => {
              const j = judged[i]!;
              const ok = j.grade === gradeOf(p.soh);
              return (
                <tr key={i}>
                  <th scope="row">
                    #{String(i + 1).padStart(2, "0")} <small>{p.id} · {p.k}회째</small>
                  </th>
                  <td>{pct(p.est)}</td>
                  <td>{j.full ? "용량 시험" : "—"}</td>
                  <td>{gradeName(j.grade)}</td>
                  <td className={ok ? "ok" : "ng"}>
                    {pct(p.soh)} {ok ? "✓" : "✗"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="tri-fin-acts">
        <button type="button" className="lab-btn primary" onClick={onNext}>
          다음 묶음
        </button>
        <button type="button" className="lab-btn" onClick={onPlan}>
          전략 비교에서 내 위치 보기 →
        </button>
      </div>
    </div>
  );
}

/* ---------- 전략 비교 ---------- */
const BANDS = Array.from({ length: 13 }, (_, i) => i);
const CURVE = BANDS.map(strategy);

function Plan({ mine }: { mine: ReturnType<typeof myPoint> }) {
  const [band, setBand] = useState(6);
  const s = CURVE[band];
  const saved = ALL_FULL_H - s.hours;
  return (
    <div className="tri-plan">
      <div>
        <label className="tri-slider">
          <span>빠른 진단 추정이 경계(80 · 60 %)에서 이만큼 안이면 용량 시험으로</span>
          <input type="range" min={0} max={12} step={1} value={band} onChange={(e) => setBand(Number(e.target.value))} aria-valuetext={`± ${band} %p`} />
          <b>± {band} %p</b>
        </label>
        <PlanChart band={band} mine={mine} />
      </div>
      <div className="tri-plan-side">
        <dl className="soh-kpis four">
          <div>
            <dt>용량 시험으로 넘긴 셀</dt>
            <dd>
              {s.full}개<small>{Math.round((s.full / s.n) * 100)} %</small>
            </dd>
          </div>
          <div className="hot">
            <dt>잘못 매긴 셀</dt>
            <dd>
              {s.wrong}개<small>{s.wrongPct.toFixed(1)} %</small>
            </dd>
          </div>
          <div>
            <dt>걸린 시간</dt>
            <dd>{Math.round(s.hours).toLocaleString()} h</dd>
          </div>
          <div>
            <dt>전부 시험보다</dt>
            <dd>{saved >= 0 ? `${Math.round((saved / ALL_FULL_H) * 100)} % 빠름` : `${Math.round(-saved)} h 더 걸림`}</dd>
          </div>
        </dl>
        <p>
          전부 빠른 진단으로 가르면 {Math.round(ALL_QUICK.hours)}시간이면 끝나지만 {ALL_QUICK.wrongPct.toFixed(0)} %를 잘못 매겨요. 전부 용량 시험이면 틀리지 않지만 {ALL_FULL_H.toLocaleString()}시간이 걸려요.
        </p>
        <p>
          경계 근처만 다시 재면 그 사이 어딘가를 고를 수 있어요. 폭을 너무 넓게 잡으면 거의 다 다시 재게 되어, 빠른 진단 {QUICK_MIN}분이 <b>시간만 더한</b> 셈이 돼요.
        </p>
        <p className="tri-mine">
          {mine
            ? `◇ 훈련에서 판정한 ${mine.done}개를 같은 비율로 ${ITEMS.length}개에 늘리면: 시간 ${Math.round(mine.hours).toLocaleString()} h, 잘못 매김 ${mine.wrongPct.toFixed(0)} %. 훈련 묶음은 경계 셀이 많아 실제보다 어려워요.`
            : "◇ 분류 훈련에서 셀을 판정하면 내 방식도 같은 그래프에 점으로 찍혀요."}
        </p>
      </div>
    </div>
  );
}

function PlanChart({ band, mine }: { band: number; mine: ReturnType<typeof myPoint> }) {
  const [ref, w] = useWidth<HTMLDivElement>(700);
  const narrow = w < 520;
  const H = narrow ? 300 : 360,
    L = 46,
    R = 16,
    T = 26,
    B = 58;
  const XM = 1500,
    YM = Math.max(35, mine ? Math.ceil((mine.wrongPct + 6) / 10) * 10 : 0);
  const X = (h: number) => L + (Math.min(h, XM) / XM) * (w - L - R);
  const Y = (p: number) => T + (1 - Math.min(p, YM) / YM) * (H - T - B);
  const s = CURVE[band];
  const d = CURVE.map((c, i) => `${i ? "L" : "M"}${X(c.hours).toFixed(1)},${Y(c.wrongPct).toFixed(1)}`).join("");
  const yd = Y(0) + 18;
  const saved = ALL_FULL_H - s.hours;
  return (
    <div ref={ref} className="soh-chart">
      <svg width={w} height={H} role="img" aria-label={`두 단계 분류 폭 ±${band} %p: 시간 ${Math.round(s.hours)} h, 잘못 매긴 비율 ${s.wrongPct.toFixed(1)} %`}>
        {Array.from({ length: Math.floor(YM / 10) + 1 }, (_, i) => i * 10).map((p) => (
          <g key={p}>
            <line x1={L} x2={w - R} y1={Y(p)} y2={Y(p)} stroke="#e6e9f0" />
            <text x={L - 8} y={Y(p) + 4} textAnchor="end" className="soh-ax">
              {p}%
            </text>
          </g>
        ))}
        {[0, 500, 1000, 1500].map((h) => (
          <text key={h} x={X(h)} y={H - 26} textAnchor={h === 1500 ? "end" : h === 0 ? "start" : "middle"} className="soh-ax">
            {h} h
          </text>
        ))}
        <text x={(L + w - R) / 2} y={H - 6} textAnchor="middle" className="soh-ax">
          측정 {ITEMS.length}개를 분류하는 데 드는 시간 (가정한 측정 시간으로)
        </text>
        <text x={L} y={14} className="soh-ax">
          등급을 잘못 매긴 비율
        </text>
        <path d={d} fill="none" stroke="#172033" strokeWidth="1.8" />
        {CURVE.map((c) => (
          <circle key={c.band} cx={X(c.hours)} cy={Y(c.wrongPct)} r="3.2" fill="#fff" stroke="#172033" strokeWidth="1.3" />
        ))}
        <circle cx={X(ALL_QUICK.hours)} cy={Y(ALL_QUICK.wrongPct)} r="7" fill="#2e6a99" />
        {!narrow && (
          <text x={X(ALL_QUICK.hours) + 12} y={Y(ALL_QUICK.wrongPct) + 4} className="soh-dimt">
            전부 빠른 진단 · {Math.round(ALL_QUICK.hours)} h · {ALL_QUICK.wrongPct.toFixed(1)} %
          </text>
        )}
        <circle cx={X(ALL_FULL_H)} cy={Y(0)} r="7" fill="#b0650a" />
        <text x={X(ALL_FULL_H) + 10} y={Y(0) - 30} textAnchor="end" className="soh-dimt" style={{ fill: "var(--soh-amber, #8a4f08)" }}>
          전부 용량 시험 · {ALL_FULL_H.toLocaleString()} h
        </text>
        {mine && (
          <g>
            <rect x={X(mine.hours) - 7} y={Y(mine.wrongPct) - 7} width="14" height="14" fill="#fff" stroke="#c96a00" strokeWidth="2.2" transform={`rotate(45 ${X(mine.hours)} ${Y(mine.wrongPct)})`} />
            <text x={X(mine.hours) + 13} y={Y(mine.wrongPct) + 4} className="soh-dimt" style={{ fill: "var(--soh-amber, #8a4b00)" }}>
              내 판정
            </text>
          </g>
        )}
        {band > 0 && (
          <g>
            {saved > 0 && (
              <g stroke="#1a8a70" strokeWidth="1.4">
                <line x1={X(s.hours)} x2={X(ALL_FULL_H)} y1={yd} y2={yd} />
                <line x1={X(s.hours)} x2={X(s.hours)} y1={yd - 6} y2={yd + 6} />
                <line x1={X(ALL_FULL_H)} x2={X(ALL_FULL_H)} y1={yd - 6} y2={yd + 6} />
                <line x1={X(s.hours)} x2={X(s.hours)} y1={Y(s.wrongPct) + 10} y2={yd - 6} strokeDasharray="2 3" />
              </g>
            )}
            {saved > 0 && (
              <text x={(X(s.hours) + X(ALL_FULL_H)) / 2} y={yd - 6} textAnchor="middle" className="soh-dimt" style={{ fill: "var(--grade-reman, #0b4f40)" }}>
                {Math.round(saved)} h 절약
              </text>
            )}
            <circle cx={X(s.hours)} cy={Y(s.wrongPct)} r="9" fill="#1a8a70" stroke="#fff" strokeWidth="2.5" />
            <text x={X(s.hours) + (X(s.hours) > w * 0.45 ? -14 : 14)} y={Y(s.wrongPct) + (X(s.hours) > w * 0.45 ? 24 : -14)} textAnchor={X(s.hours) > w * 0.45 ? "end" : "start"} className="soh-dimt" style={{ fill: "var(--grade-reman, #0b4f40)" }}>
              ±{band} %p · {Math.round(s.hours)} h · {s.wrongPct.toFixed(1)} %
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
