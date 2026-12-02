/* 3D 해부의 해체 순서 · 접합 보기 화면 조각 — 3D(three.js)와 떨어진 순수 화면 */
import Link from "next/link";
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import { refById } from "@/data/references";
import { topicBySlug } from "@/data/topics";
import { BOLTS, COUNT, COUNTED, CUT_LEGEND, SECTIONS, STEPS, TOTAL_SEC, UNIT, fmtMin, secOf, type SectionId } from "./tour";

export type Mode = "look" | "tour" | "joint" | "cut";
export type XrayPick = "bolt" | "weld" | "all";

const MODES: { id: Mode; label: string }[] = [
  { id: "look", label: "둘러보기" },
  { id: "tour", label: "해체 순서" },
  { id: "joint", label: "접합 보기" },
  { id: "cut", label: "단면 보기" },
];

/* 아이콘: 색만으로 구분하지 않게 모양도 다르다 */
export const BoltIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="p3i p3i-bolt">
    <path d="M8 1.5 13.6 4.75v6.5L8 14.5 2.4 11.25v-6.5Z" />
    <circle cx="8" cy="8" r="2.3" />
  </svg>
);
export const WeldIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="p3i p3i-weld">
    <path d="M2 11.5 4.5 5l2.5 6.5L9.5 5l2.5 6.5L14 6" />
  </svg>
);
const RobotIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="p3i">
    <rect x="3" y="5" width="10" height="8" rx="2" />
    <path d="M8 5V2.5M6 9h.01M10 9h.01M1.5 8.5v2M14.5 8.5v2" />
  </svg>
);
const HandIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="p3i">
    <path d="M5 8V3.5a1 1 0 0 1 2 0V7M7 7V2.5a1 1 0 0 1 2 0V7M9 7V3.5a1 1 0 0 1 2 0V8.5M11 6.5a1 1 0 0 1 2 0v3.2A4.8 4.8 0 0 1 8.2 14.5 4.6 4.6 0 0 1 4 11.8L2.6 8.9a1 1 0 0 1 1.7-1L5 9" />
  </svg>
);

export function ModeSwitch({ mode, onMode }: { mode: Mode; onMode: (m: Mode) => void }) {
  return (
    <div className="p3-modes" role="group" aria-label="보기 방식">
      {MODES.map((m) => (
        <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => onMode(m.id)}>
          {m.label}
        </button>
      ))}
    </div>
  );
}

/** 진행 단계 표시 — 누르면 그 단계로 바로 간다 */
export function StepRail({ step, onStep }: { step: number; onStep: (i: number) => void }) {
  return (
    <ol className="p3-rail" aria-label="해체 단계">
      {STEPS.map((s, i) => (
        <li key={s.id} className={i < step ? "done" : i === step ? "on" : undefined}>
          <button type="button" onClick={() => onStep(i)} aria-current={i === step ? "step" : undefined}>
            <i>{i + 1}</i>
            <span>{s.short}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/* 막대 칸마다 시작하는 누적 시간 */
const SEG_START = COUNTED.map((_, j) => COUNTED.slice(0, j).reduce((a, c) => a + secOf(c.kind!), 0));
const cumBefore = (i: number) => STEPS.slice(0, i).reduce((a, s) => a + (s.kind ? secOf(s.kind) : 0), 0);
export const tourStart = cumBefore;
const SAFETY = topicBySlug("safety");

function Who({ who }: { who: "robot" | "human" }) {
  return (
    <p className={`p3-who is-${who}`}>
      {who === "robot" ? <RobotIcon /> : <HandIcon />}
      <b>{who === "robot" ? "로봇 쪽" : "사람 쪽"}</b>
      <span>
        {who === "robot" ? "나사 풀기는 대부분 자동화할 만하다고 본 연구가 있어요." : "들어 올리기는 대부분 사람이 맡는 편이 낫다고 본 연구가 있어요."} <Cite src={[64]} />
      </span>
    </p>
  );
}

/** 해체 순서 설명 — tick은 지금까지 쌓인 시간(초, 숫자가 굴러 올라간다) */
export function TourPanel({ step, tick, onStep, onReplay }: { step: number; tick: number; onStep: (i: number) => void; onReplay: () => void }) {
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  const done = last && tick >= TOTAL_SEC - 1;
  const weldPct = Math.round((secOf("weld") / TOTAL_SEC) * 100);
  return (
    <div className="p3t anat-info is-in" key={s.id}>
      <span className="anat-en">
        해체 순서 · {step + 1} / {STEPS.length}
      </span>
      <h2 aria-live="polite">{s.title}</h2>
      <p className="anat-lead">
        {s.text}
        {s.id === "safe" && SAFETY && (
          <>
            {" "}
            자세한 절차는{" "}
            <Link href="/topics/safety">
              {SAFETY.no} {SAFETY.title}
            </Link>
            에서 다뤄요.
          </>
        )}
      </p>
      {s.who && <Who who={s.who} />}

      <div className="p3t-time">
        <div className="p3t-row">
          <span>이 단계</span>
          {s.kind ? (
            <b>
              {COUNT[s.kind]}
              {s.kind === "weld" ? "곳" : "개"} × {s.kind === "weld" ? UNIT.weld : UNIT.bolt}초 = {fmtMin(secOf(s.kind))}
            </b>
          ) : (
            <b className="is-none">시간 넣지 않음</b>
          )}
        </div>
        <div className="p3t-row is-sum">
          <span>누적</span>
          <b className="p3t-tick" aria-live="off">
            {fmtMin(tick)}
          </b>
        </div>
        <div className="p3t-bar" aria-hidden="true">
          {COUNTED.map((c, j) => {
            const sec = secOf(c.kind!);
            const f = Math.min(1, Math.max(0, (tick - SEG_START[j]) / sec));
            return <span key={c.id} className={`seg is-${c.kind === "weld" ? "weld" : "bolt"}${c.id === s.id ? " is-now" : ""}`} style={{ flexGrow: sec, ["--f" as string]: f }} />;
          })}
        </div>
        <p className="p3t-legend">
          {COUNTED.map((c) => (
            <span key={c.id}>
              {c.short} {fmtMin(secOf(c.kind!)).replace("약 ", "")}
            </span>
          ))}
        </p>
        {s.skip && <p className="p3t-skip">{s.skip}</p>}
      </div>

      {done && (
        <div className="p3t-sum">
          <p>
            <b>합계 {fmtMin(TOTAL_SEC)}</b> — 그중 용접을 끊는 데 {weldPct} %가 들어요. 같은 연구에서 실제 닛산 리프 40 kWh 팩은 사람이 셀까지 뜯는 데 약 393분으로 계산됐어요. <Cite src={[102]} />
          </p>
          <Link href="/topics/design-for-disassembly">14 분해를 고려한 설계 — 체결을 바꾸면 무엇이 줄어드나</Link>
        </div>
      )}

      <p className="p3t-marks">
        <Mark kind="sim">개수 · 이 예시 팩 모델에서 셈</Mark>
        <Mark kind="paper">단위 시간 · 학술 문헌</Mark>
        <Cite src={[102]} />
        <Mark kind="recalc">시간 · 둘을 곱한 값</Mark>
      </p>

      <div className="anat-pager">
        <button type="button" onClick={() => onStep(step - 1)} disabled={step === 0}>
          ← 이전
        </button>
        <button type="button" onClick={onReplay}>
          다시 보기
        </button>
        <button type="button" onClick={() => onStep(step + 1)} disabled={last}>
          다음 →
        </button>
      </div>
      <Refs ids={[102, 64]} />
    </div>
  );
}

export function JointPanel({ pick, onPick }: { pick: XrayPick; onPick: (p: XrayPick) => void }) {
  const opts: { id: XrayPick; label: string }[] = [
    { id: "all", label: "전부" },
    { id: "bolt", label: `볼트 ${BOLTS}` },
    { id: "weld", label: `용접 ${COUNT.weld}` },
  ];
  return (
    <div className="p3t anat-info is-in">
      <span className="anat-en">접합 보기 · JOINTS</span>
      <h2>볼트는 풀면 되지만, 용접은 끊어야 해요</h2>
      <p className="anat-lead">나머지 부품을 비추고 체결부만 드러냈어요. 분해 막대를 밀면 모듈 옆면의 용접 줄이 더 잘 보여요.</p>
      <div className="p3-modes is-sub" role="group" aria-label="드러낼 체결부">
        {opts.map((o) => (
          <button key={o.id} type="button" aria-pressed={pick === o.id} onClick={() => onPick(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
      <ul className="p3t-joints">
        <li className="is-bolt">
          <BoltIcon />
          <div>
            <b>볼트 {BOLTS}개</b>
            <span>
              덮개 {COUNT.lid} · BMS {COUNT.bms} · 모듈 {COUNT.module}
            </span>
            <small>
              풀 수 있어 되돌리기 쉬워요. 하나 약 {UNIT.bolt}초 <Cite src={[102]} />
            </small>
          </div>
        </li>
        <li className="is-weld">
          <WeldIcon />
          <div>
            <b>용접 {COUNT.weld}곳</b>
            <span>모듈마다 셀 탭 {COUNT.weld / 7}곳</span>
            <small>
              끊어야 하고 셀을 다칠 수 있어요. 하나 약 {UNIT.weld}초 <Cite src={[102]} />
            </small>
          </div>
        </li>
      </ul>
      <p className="p3t-marks">
        <Mark kind="sim">개수 · 이 예시 팩 모델에서 셈</Mark>
        <Mark kind="paper">단위 시간 · 학술 문헌</Mark>
      </p>
      <p className="p3t-skip">팩을 차체에 거는 트레이 볼트는 해체 대상이 아니라 뺐어요. 실제 팩은 접착제 · 실런트도 쓰지만 이 모델에는 없어요.</p>
      <Refs ids={[102]} />
    </div>
  );
}

/** 단면 고르기 — 순서가 아니라 고를 곳이라 잇는 선 없이 */
export function SectionRail({ sec, onSec }: { sec: SectionId; onSec: (s: SectionId) => void }) {
  return (
    <ol className="p3-rail is-pick" aria-label="볼 단면">
      {SECTIONS.map((s, i) => (
        <li key={s.id} className={s.id === sec ? "on" : undefined}>
          <button type="button" onClick={() => onSec(s.id)} aria-pressed={s.id === sec}>
            <i>{String.fromCharCode(65 + i)}</i>
            <span>{s.short}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** 단면 보기 설명 — 고른 단면의 뜻 · 이 모델의 치수 · 잘린 면 범례 */
export function CutPanel({ sec, onSec }: { sec: SectionId; onSec: (s: SectionId) => void }) {
  const i = SECTIONS.findIndex((x) => x.id === sec);
  const s = SECTIONS[i];
  return (
    <div className="p3t anat-info is-in" key={s.id}>
      <span className="anat-en">
        단면 {String.fromCharCode(65 + i)} · SECTION {String.fromCharCode(65 + i)}-{String.fromCharCode(65 + i)}
      </span>
      <h2 aria-live="polite">{s.title}</h2>
      <p className="anat-lead">{s.text}</p>
      <ul className="p3c-facts">
        {s.facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <ul className="p3c-legend" aria-label="잘린 면 색">
        {CUT_LEGEND.map((l) => (
          <li key={l.label}>
            <i style={{ ["--c" as string]: l.c }} aria-hidden="true" />
            <b>{l.label}</b>
            <span>{l.note}</span>
          </li>
        ))}
      </ul>
      <p className="p3t-marks">
        <Mark kind="sim">치수 · 이 예시 팩 모델</Mark>
      </p>
      <p className="p3t-skip">
        셀 속 양극 · 분리막 · 음극 층은 이 모델에 없어 한 색으로 칠했어요. 셀 속 구조는 <Link href="/lab/remaining-life#h-why">LAB 04 잔존수명 진단실</Link>에서 볼 수 있어요.
      </p>
      <div className="anat-pager">
        <button type="button" onClick={() => onSec(SECTIONS[i - 1].id)} disabled={i === 0}>
          ← 이전 단면
        </button>
        <button type="button" onClick={() => onSec(SECTIONS[i + 1].id)} disabled={i === SECTIONS.length - 1}>
          다음 단면 →
        </button>
      </div>
    </div>
  );
}

function Refs({ ids }: { ids: number[] }) {
  return (
    <ol className="p3t-refs" aria-label="근거 문헌">
      {ids.map((id) => {
        const r = refById(id);
        return (
          <li key={id} id={`ref-${id}`}>
            <i>{id}</i>
            <span>
              {r.authors}, {r.title}. <em>{r.venue}</em>{" "}
              {r.doi && (
                <a href={`https://doi.org/${r.doi}`} target="_blank" rel="noreferrer">
                  DOI
                </a>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
