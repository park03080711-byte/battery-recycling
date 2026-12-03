"use client";
/* 도전 과제 — 지금 설정을 모든 환경에 몰래 돌려(약 50 ms) 과제마다 통과했는지 바로 보여 준다.
   한 번 해낸 과제는 이 브라우저에 기억한다(다른 사람 · 다른 기기와 나누지 않음). 1번만 직접 실행해야 한다. */
import { useEffect, useState, useSyncExternalStore } from "react";
import { ENVS } from "./catalog";
import { SEED, Sim, type Config, type Score } from "./engine";

export type MissionId = "first" | "contact" | "keen" | "lean" | "site" | "all";
type Run = { env: string; variant?: string; v: Score["verdict"]; title: string };
type Ctx = { runs: Run[]; cfg: Config; lastRec: { env: string; verdict: Score["verdict"] } | null };
type Check = { ok: boolean; note: string };

const KEY = "rc-sim-missions";
export const MISSIONS_EVENT = "rc-sim-missions";

const pick = (rs: Run[], env: string, variant?: string) => rs.find((r) => r.env === env && (variant === undefined || r.variant === variant))!;
const failNote = (rs: Run[]) => {
  const bad = rs.filter((r) => r.v !== "pass");
  if (!bad.length) return "모두 통과";
  const name = (r: Run) => {
    const e = ENVS.find((x) => x.id === r.env)!;
    const v = e.variants?.find((x) => x.id === r.variant);
    return v ? `${e.name}(${v.name})` : e.name;
  };
  return `${bad.length}개 남음 — ${bad
    .slice(0, 2)
    .map((r) => `${name(r)}: ${r.title.split(" — ")[0]}`)
    .join(", ")}${bad.length > 2 ? " …" : ""}`;
};
const TEMP = ["heat", "room", "sensor"];

export const MISSIONS: { id: MissionId; title: string; goal: string; hint: string; check: (c: Ctx) => Check }[] = [
  {
    id: "first",
    title: "첫 차단",
    goal: "셀 내부 발열을 끝까지 실행해 ‘통과’ 성적표 받기",
    hint: "기본 설정 그대로 ▶ 실행 또는 ‘결과 바로 보기’를 누르면 돼요.",
    check: ({ lastRec }) => ({
      ok: lastRec?.env === "heat" && lastRec.verdict === "pass",
      note: lastRec?.env === "heat" ? `직접 실행: ${lastRec.verdict === "pass" ? "통과" : "아직 통과 못 함"}` : "아직 셀 내부 발열을 실행하지 않았어요",
    }),
  },
  {
    id: "contact",
    title: "접촉 불량 잡기",
    goal: "온도 센서 이상 · 접촉 불량에서 통과",
    hint: "센서가 셀을 덜 느끼면 ΔT가 늦고 낮게 올라요. 히터 전류가 흐르는데도 온도가 안 오르면 이상하다고 보는 규칙 카드가 있어요.",
    check: ({ runs }) => {
      const r = pick(runs, "sensor", "contact");
      return { ok: r.v === "pass", note: r.title };
    },
  },
  {
    id: "keen",
    title: "예민하지만 조용하게",
    goal: "주의 기준을 1.0 °C 이하로 낮추고도 셀 내부 발열 · 방 온도 변화 모두 통과",
    hint: "ΔT는 주변(NTC)보다 얼마나 더 뜨거운지라서, 방이 데워져도 같이 움직여요. 주변 센서를 빼면 어떻게 될까요?",
    check: ({ runs, cfg }) => {
      const c = cfg.params["dt.c"];
      const on = cfg.cards.dt && cfg.present.includes("ds");
      const rs = [pick(runs, "heat"), pick(runs, "room")];
      if (!on) return { ok: false, note: "온도차 단계 카드가 꺼져 있어요" };
      if (c > 1.0) return { ok: false, note: `지금 주의 기준 ${c.toFixed(1)} °C — 1.0 이하로 낮춰 보세요` };
      return { ok: rs.every((r) => r.v === "pass"), note: `주의 ${c.toFixed(1)} °C · ${failNote(rs)}` };
    },
  },
  {
    id: "lean",
    title: "적게 꽂고 다 지키기",
    goal: "부품 4종 이하로 온도 환경 넷(발열 · 방 온도 · 선 빠짐 · 접촉 불량) 모두 통과",
    hint: "LAB 01의 6종 중 꼭 필요한 건 무엇일까요? 셀 온도, 주변 온도, 끊는 장치… 그리고 접촉 불량을 잡을 단서 하나.",
    check: ({ runs, cfg }) => {
      const rs = runs.filter((r) => TEMP.includes(r.env));
      const n = cfg.present.length;
      if (n > 4) return { ok: false, note: `지금 부품 ${n}종 — ${n - 4}종 더 빼야 해요` };
      return { ok: rs.every((r) => r.v === "pass"), note: `부품 ${n}종 · ${failNote(rs)}` };
    },
  },
  {
    id: "site",
    title: "현장 지킴이",
    goal: "현장 환경 다섯(단락 · 결로 · 바닥 물 · 충격 · 문 열림) 모두 통과",
    hint: "키트 부품이 필요해요. 다 꽂으면 핀이 모자라 엉뚱한 핀에 물리니, 환경마다 하나씩만 골라 보세요.",
    check: ({ runs }) => {
      const rs = runs.filter((r) => ENVS.find((e) => e.id === r.env)!.group === "site");
      return { ok: rs.every((r) => r.v === "pass"), note: failNote(rs) };
    },
  },
  {
    id: "all",
    title: "완벽한 관제",
    goal: "모든 환경(온도 넷 · 현장 다섯 · Wi-Fi 끊김) 통과",
    hint: "앞의 과제 셋을 한 설정에 합쳐 보세요. ‘모든 환경 시험’ 표에서 어디가 빠졌는지 볼 수 있어요.",
    check: ({ runs }) => ({ ok: runs.every((r) => r.v === "pass"), note: failNote(runs) }),
  },
];

export function loadDone(): MissionId[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => MISSIONS.some((m) => m.id === x)) : [];
  } catch {
    return [];
  }
}
const subscribe = (cb: () => void) => {
  window.addEventListener(MISSIONS_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(MISSIONS_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const snap = () => {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
};
/** 이 브라우저에 기억한 달성 과제(서버에선 빈 목록) */
export function useDone(): MissionId[] {
  const raw = useSyncExternalStore(subscribe, snap, () => "[]");
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => MISSIONS.some((m) => m.id === x)) : [];
  } catch {
    return [];
  }
}
function saveDone(ids: MissionId[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* 저장을 못 해도 화면은 그대로 */
  }
  window.dispatchEvent(new CustomEvent(MISSIONS_EVENT, { detail: ids }));
}

function suite(cfg: Config): Run[] {
  const out: Run[] = [];
  for (const e of ENVS)
    for (const v of e.variants ?? [undefined]) {
      const sc = new Sim({ ...cfg, env: e.id, variant: v?.id, seed: SEED }).runAll().score();
      out.push({ env: e.id, variant: v?.id, v: sc.verdict, title: sc.title });
    }
  return out;
}

export function SimMissions({ cfg, lastRec }: { cfg: Config; lastRec: Ctx["lastRec"] }) {
  const [runs, setRuns] = useState<{ cfg: Config; rs: Run[] } | null>(null);
  const done = useDone();
  const [fresh, setFresh] = useState<MissionId | null>(null);
  // 설정이 바뀌면 잠깐 뒤에 몰래 채점(슬라이더를 끄는 동안 매번 돌지 않게). 새로 해낸 과제는 기억한다
  useEffect(() => {
    const id = setTimeout(() => {
      const rs = runs && runs.cfg === cfg ? runs.rs : suite(cfg);
      if (!runs || runs.cfg !== cfg) setRuns({ cfg, rs });
      const prev = loadDone();
      const add = MISSIONS.filter((m) => !prev.includes(m.id) && m.check({ runs: rs, cfg, lastRec }).ok).map((m) => m.id);
      if (add.length) {
        saveDone([...prev, ...add]);
        setFresh(add[add.length - 1]);
        setTimeout(() => setFresh(null), 2600);
      }
    }, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg, lastRec]);
  const checks = runs ? MISSIONS.map((m) => ({ m, c: m.check({ runs: runs.rs, cfg, lastRec }) })) : null;
  const reset = () => saveDone([]);
  const n = done.length;
  return (
    <section className="rc-panel sim-missions" id="sim-missions" aria-labelledby="sim-missions-h">
      <div className="sim-missions-h">
        <h3 id="sim-missions-h">
          도전 과제{" "}
          <span className="lab-mono">
            {n} / {MISSIONS.length}
          </span>
        </h3>
        <p>설정을 바꿀 때마다 모든 환경에 몰래 돌려 채점해요. 해낸 과제는 이 브라우저에 기억해요.</p>
        <span className="sim-missions-bar" aria-hidden="true">
          {MISSIONS.map((m) => (
            <i key={m.id} className={done.includes(m.id) ? "on" : undefined} />
          ))}
        </span>
        {n > 0 && (
          <button type="button" className="lab-btn sm" onClick={reset}>
            기록 지우기
          </button>
        )}
      </div>
      <ol className="sim-missions-list">
        {MISSIONS.map((m, i) => {
          const c = checks?.find((x) => x.m.id === m.id)?.c;
          const got = done.includes(m.id);
          const state = got ? "got" : c?.ok ? "now" : "todo";
          return (
            <li key={m.id} className={`sim-mission ${state}${fresh === m.id ? " fresh" : ""}`}>
              <span className="sim-mission-n" aria-hidden="true">
                {got ? "✓" : i + 1}
              </span>
              <div>
                <b>{m.title}</b>
                <p>{m.goal}</p>
                <small className="sim-mission-now" aria-live="polite">
                  {got ? "달성 · " : ""}
                  {c ? (c.ok ? "지금 설정으로 통과" : c.note) : "채점 중…"}
                </small>
                {!got && (
                  <details>
                    <summary>힌트</summary>
                    <span>{m.hint}</span>
                  </details>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
