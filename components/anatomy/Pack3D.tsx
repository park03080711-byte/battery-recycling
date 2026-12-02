"use client";

/* 3D 배터리팩 해부 — 그림 해부도와 같은 Blender 모델을 돌려 보고, 층층이 띄우고, 부품을 골라 읽는다.
   WebGL이 없거나 불러오기에 실패하면 그림 해부도(Anatomy)로 돌아간다. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ANAT_IMG, partById, parts } from "@/data/anatomy";
import { topicBySlug } from "@/data/topics";
import Anatomy from "./Anatomy";
import type { FastState, Mark, PackHandle, PartId } from "./pack3d/scene";
import { CUT_AXES, HOLD_MS, STEPS, secOf, type CutAxis } from "./pack3d/tour";
import { CutPanel, JointPanel, ModeSwitch, StepRail, TourPanel, tourStart, type Mode, type XrayPick } from "./pack3d/TourUI";

type Info = {
  id: PartId;
  no: string;
  label: string;
  en: string;
  summary: string;
  title: string;
  lead: string;
  notes: { title: string; text: string }[];
  topics: string[];
};

const LID: Info = {
  id: "lid",
  no: "05",
  label: "덮개",
  en: "COVER",
  summary: "물과 먼지를 막는 뚜껑",
  title: "덮개 — 해체가 시작되는 곳",
  lead: "금속 덮개를 둘레의 볼트와 실런트로 트레이에 붙여 물과 먼지를 막습니다. 팩을 여는 첫 작업이 이 볼트를 풀고 실런트를 끊는 일이라, 덮개를 어떻게 붙였느냐가 해체 시간을 좌우합니다.",
  notes: [
    {
      title: "둘레 볼트",
      text: "덮개 가장자리를 따라 촘촘히 박혀 있습니다. 볼트는 풀 수 있지만 개수가 많아 시간이 듭니다.",
    },
    {
      title: "실런트 · 가스켓",
      text: "틈을 막는 접착성 밀봉재입니다. 볼트를 다 풀어도 칼이나 열로 끊어야 덮개가 떨어집니다.",
    },
    {
      title: "고전압 경고 · 명판",
      text: "고전압 부품임을 알리고 팩의 사양과 일련번호를 적은 판입니다. 이력관리의 출발점입니다.",
    },
  ],
  topics: ["automated-disassembly", "design-for-disassembly", "safety"],
};

const INFO: Info[] = [
  ...parts.map((p) => ({
    id: p.id as PartId,
    no: p.no,
    label: p.label,
    en: p.en,
    summary: p.summary,
    title: p.detail.title,
    lead: p.detail.lead,
    notes: p.detail.notes.map((n) => ({ title: n.title, text: n.text })),
    topics: p.detail.topics,
  })),
  LID,
];
const infoOf = (id: PartId | null) => INFO.find((x) => x.id === id) ?? null;

/* 분해 슬라이더 눈금 — scene.ts의 EXPLODE 순서와 맞춘다 */
const STOPS = [
  { t: 0, label: "닫힘" },
  { t: 0.3, label: "덮개" },
  { t: 0.5, label: "BMS" },
  { t: 0.72, label: "모듈" },
  { t: 1, label: "셀" },
];

const ZERO: FastState = { lid: 0, bms: 0, module: 0, weld: 0 };
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const XRAY_LABEL: Record<XrayPick, string> = {
  all: "전부",
  bolt: "볼트",
  weld: "용접",
};

/** WebGL을 쓸 수 있나 — 한 번만 확인하고, 확인용 문맥은 바로 돌려준다(브라우저마다 문맥 수 제한이 있다) */
let glOk: boolean | null = null;
const webgl = () => {
  if (glOk !== null) return glOk;
  try {
    const c = document.createElement("canvas");
    const g = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    g?.getExtension("WEBGL_lose_context")?.loseContext();
    glOk = !!g;
  } catch {
    glOk = false;
  }
  return glOk;
};

/* 번호 표식 · 치수선: 화면에 바로 쓴다(매 프레임 React를 거치지 않게) */
function paint(st: HTMLDivElement | null, marks: Map<string, HTMLElement>, svg: SVGSVGElement | null, ms: Mark[]) {
  if (!st) return;
  const W = st.clientWidth,
    H = st.clientHeight;
  const at = (id: string) => ms.find((m) => m.id === id)!;
  const placed: { x: number; y: number }[] = [];
  for (const m of ms) {
    const el = marks.get(m.id);
    if (!el) continue;
    const out = m.hidden || m.x < 0.02 || m.x > 0.98 || m.y < 0.03 || m.y > 0.97;
    // 번호끼리 겹치면 뒤의 것을 옆으로 비킨다
    let x = m.x * W;
    const y = m.y * H;
    for (let k = 0; k < 4 && placed.some((p) => Math.hypot(p.x - x, p.y - y) < 32); k++) x += 34;
    placed.push({ x, y });
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.style.opacity = out ? "0" : "";
    el.style.pointerEvents = out ? "none" : "";
  }
  if (svg) {
    for (const k of ["L", "W"]) {
      const a = at(`dim${k}-a`),
        b = at(`dim${k}-b`);
      const ln = svg.querySelector<SVGLineElement>(`.d${k}`)!;
      ln.setAttribute("x1", String(a.x * W));
      ln.setAttribute("y1", String(a.y * H));
      ln.setAttribute("x2", String(b.x * W));
      ln.setAttribute("y2", String(b.y * H));
      // 양 끝 꺾쇠: 선에 수직
      const dx = (b.x - a.x) * W,
        dy = (b.y - a.y) * H,
        len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 6,
        ny = (dx / len) * 6;
      svg.querySelectorAll<SVGLineElement>(`.t${k}`).forEach((t, i) => {
        const p = i ? b : a;
        t.setAttribute("x1", String(p.x * W - nx));
        t.setAttribute("y1", String(p.y * H - ny));
        t.setAttribute("x2", String(p.x * W + nx));
        t.setAttribute("y2", String(p.y * H + ny));
      });
      const lab = svg.querySelector<SVGTextElement>(`.l${k}`)!;
      lab.setAttribute("x", String(((a.x + b.x) / 2) * W + nx * 2.6));
      lab.setAttribute("y", String(((a.y + b.y) / 2) * H + ny * 2.6 + 4));
    }
  }
}

export default function Pack3D() {
  const [view, setView] = useState<"3d" | "image">("3d");
  const [status, setStatus] = useState<"loading" | "ready" | "fail">("loading");
  const [ex, setEx] = useState(0);
  const [sel, setSel] = useState<PartId | null>(null);
  const [hov, setHov] = useState<PartId | null>(null);
  const [size, setSize] = useState<{ L: number; W: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const h = useRef<PackHandle | null>(null);
  const markRefs = useRef(new Map<string, HTMLElement>());
  const dimRef = useRef<SVGSVGElement>(null);
  const [mode, setMode] = useState<Mode>("look");
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const [tick, setTick] = useState(0);
  const [xpick, setXpick] = useState<XrayPick>("all");
  const tickRaf = useRef(0);
  const [cutAxis, setCutAxis] = useState<CutAxis>("z");
  const [cutT, setCutT] = useState<number | null>(null);
  const [cutDef, setCutDef] = useState<Record<CutAxis, number>>({ z: 0.75, x: 0.3 });

  useEffect(() => {
    if (view !== "3d") return;
    if (!webgl()) {
      Promise.resolve().then(() => setView("image"));
      return;
    }
    let live = true;
    let handle: PackHandle | null = null;
    (async () => {
      try {
        const { createPack } = await import("./pack3d/scene");
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        handle = await createPack(canvasRef.current!, `${ANAT_IMG}/pack.glb`, {
          reduced,
        });
        if (!live) return handle.dispose();
        h.current = handle;
        handle.onPick((p) => setSel(p));
        handle.onHover((p) => setHov(p));
        handle.onChange(() => paint(stageRef.current, markRefs.current, dimRef.current, handle!.marks()));
        setCutDef({ z: handle.cutDefault("z"), x: handle.cutDefault("x") });
        const s = handle.size();
        setSize({ L: s.L, W: s.W });
        // 주소의 ?part= 로 바로 열기
        const q = partById(new URLSearchParams(location.search).get("part"))?.id as PartId | undefined;
        if (q) setSel(q);
        setStatus("ready");
      } catch {
        if (live) setStatus("fail");
      }
    })();
    return () => {
      live = false;
      handle?.dispose();
      h.current = null;
    };
  }, [view]);

  useEffect(() => h.current?.select(sel), [sel, status]);
  useEffect(() => h.current?.setExplode(ex), [ex, status]);

  /* 보기 방식: 둘러보기에서만 눌러 고르기. 접합 보기는 나머지를 비춘다 */
  useEffect(() => {
    const hd = h.current;
    if (!hd || status !== "ready") return;
    hd.interactive(mode === "look");
    hd.xray(mode === "joint" ? xpick : null);
    if (mode !== "tour") hd.setFast(ZERO, null);
  }, [mode, xpick, status]);

  /* 해체 순서: 단계에 들어가면 앞 단계까지 풀린 상태로 놓고 → 이 단계 체결부를 강조 → 하나씩 풀고(끊고) → 다음 높이로 띄운다 */
  useEffect(() => {
    const hd = h.current;
    if (!hd || status !== "ready" || mode !== "tour") return;
    const st = STEPS[step];
    const base: FastState = { ...ZERO };
    STEPS.slice(0, step).forEach((x) => x.kind && (base[x.kind] = 2));
    if (st.kind) base[st.kind] = 1;
    hd.select(st.spot ?? null);
    hd.setFast(base, null);
    hd.setExplode(st.ex[0]);
    hd.aim(st.aim);
    const red = reducedMotion();
    const hold = red ? 0 : HOLD_MS;
    const timers: number[] = [];
    if (st.kind) {
      const k = st.kind;
      const from = tourStart(step),
        to = from + secOf(k);
      timers.push(
        window.setTimeout(() => {
          hd.setFast({ ...base, [k]: 2 }, k);
          // 누적 시간은 실제로 풀리는 만큼 굴러 올라가고, 다 풀리면 다음 높이로 띄운다(느린 기기에서도 순서가 어긋나지 않게)
          const roll = () => {
            const q = hd.progress(k);
            setTick(from + (to - from) * q);
            if (q < 1) tickRaf.current = requestAnimationFrame(roll);
            else timers.push(window.setTimeout(() => hd.setExplode(st.ex[1]), red ? 0 : 300));
          };
          roll();
        }, hold),
      );
    } else if (st.ex[1] !== st.ex[0]) timers.push(window.setTimeout(() => hd.setExplode(st.ex[1]), hold));
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(tickRaf.current);
    };
  }, [mode, step, run, status]);

  /* 단면: 자르는 면 위치를 바꿀 때마다 자르고, 방향을 바꾸거나 들어올 때만 카메라를 잘린 면 쪽으로 */
  const cutAt = cutT ?? cutDef[cutAxis];
  useEffect(() => {
    const hd = h.current;
    if (!hd || status !== "ready") return;
    hd.cut(mode === "cut" ? { axis: cutAxis, t: cutAt } : null);
  }, [mode, cutAxis, cutAt, status]);
  useEffect(() => {
    if (mode === "cut" && status === "ready") h.current?.aim("cut");
  }, [mode, cutAxis, status]);

  const goStep = (i: number) => {
    const j = Math.max(0, Math.min(STEPS.length - 1, i));
    setStep(j);
    setTick(tourStart(j));
    setRun((r) => r + 1);
  };
  const changeMode = (m: Mode) => {
    if (m === mode) return;
    setSel(null);
    setHov(null);
    if (m === "tour") goStep(0);
    if (m === "cut") {
      setEx(0);
      setCutT(null);
    }
    // 단면에서 나오면 처음 시점으로(잘린 면 쪽으로 다가가 있던 카메라를 되돌린다)
    if (mode === "cut") h.current?.home();
    if (mode === "tour") {
      // 해체 순서를 나오면 조립 상태 · 처음 시점으로
      setEx(0);
      h.current?.setExplode(0);
      h.current?.home();
    }
    setMode(m);
  };

  if (view === "image") {
    return (
      <div className="p3-wrap">
        <Anatomy />
        {status !== "fail" && webgl() && (
          <p className="p3-switch">
            <button type="button" onClick={() => (setStatus("loading"), setView("3d"))}>
              3D로 돌려 보기
            </button>
          </p>
        )}
      </div>
    );
  }
  if (status === "fail") {
    return (
      <div className="p3-wrap">
        <p className="p3-fail">3D 모델을 불러오지 못해 그림 해부도로 보여 드려요.</p>
        <Anatomy />
      </div>
    );
  }

  const info = infoOf(sel);
  const mm = (v: number) => `바깥 ${(Math.round(v * 100) * 10).toLocaleString()} mm`;
  const stopAt = STOPS.reduce((a, s) => (Math.abs(s.t - ex) < Math.abs(a.t - ex) ? s : a), STOPS[0]);

  return (
    <div className="anat p3">
      <div className="p3-stage-col">
        <div ref={stageRef} className={`p3-stage${status === "ready" ? " is-ready" : ""}`}>
          <img className="p3-poster" src={`${ANAT_IMG}/pack_closed-1920.webp`} alt="" aria-hidden="true" />
          <canvas ref={canvasRef} className="p3-canvas" aria-label="배터리팩 3D 모델. 끌어서 돌리고, 부품을 누르면 설명이 열려요. 아래 목록 버튼으로도 고를 수 있어요." role="img" />
          {status === "loading" && (
            <p className="p3-loading" role="status">
              <i aria-hidden="true" />
              3D 모델 불러오는 중 · 약 1.2 MB
            </p>
          )}
          <svg
            ref={dimRef}
            className="p3-dims"
            aria-hidden="true"
            style={{
              opacity: status === "ready" && ex < 0.05 && mode === "look" ? 1 : 0,
            }}
          >
            <line className="dL" />
            <line className="tL" />
            <line className="tL" />
            <text className="lL" textAnchor="middle">
              {size ? mm(size.L) : ""}
            </text>
            <line className="dW" />
            <line className="tW" />
            <line className="tW" />
            <text className="lW" textAnchor="middle">
              {size ? mm(size.W) : ""}
            </text>
          </svg>
          {status === "ready" &&
            mode === "look" &&
            INFO.map((p) => (
              <button
                key={p.id}
                type="button"
                ref={(el) => {
                  if (el) markRefs.current.set(p.id, el);
                  else markRefs.current.delete(p.id);
                }}
                className={`p3-mark${sel === p.id ? " is-on" : ""}${hov === p.id ? " is-hov" : ""}`}
                onClick={() => setSel(sel === p.id ? null : p.id)}
                onMouseEnter={() => {
                  setHov(p.id);
                  h.current?.hover(p.id);
                }}
                onMouseLeave={() => {
                  setHov(null);
                  h.current?.hover(null);
                }}
                aria-label={`${p.no} ${p.label}`}
                tabIndex={-1}
              >
                <i>{p.no}</i>
                <b>{p.label}</b>
              </button>
            ))}
          <dl className="p3-tb" aria-label="모델 정보">
            <div>
              <dt>모델</dt>
              <dd>예시 팩 · 파우치 NCM</dd>
            </div>
            <div>
              <dt>구성</dt>
              <dd>모듈 7 / 8자리 · 셀 168장</dd>
            </div>
            <div>
              <dt>보기</dt>
              <dd>
                {mode === "tour"
                  ? `해체 · ${step + 1}/${STEPS.length}`
                  : mode === "joint"
                    ? `접합 · ${XRAY_LABEL[xpick]}`
                    : mode === "cut"
                      ? `단면 · ${CUT_AXES.find((a) => a.id === cutAxis)!.label}`
                      : ex < 0.02
                        ? "조립"
                        : `분해 · ${stopAt.label}`}
              </dd>
            </div>
          </dl>
          <p className="p3-hint" aria-hidden="true">
            <span className="only-hover">끌어서 돌리기 · 휠로 확대 · 부품을 누르면 설명</span>
            <span className="only-touch">한 손가락으로 돌리기 · 두 손가락으로 확대</span>
          </p>
        </div>

        <div className="p3-bar">
          <ModeSwitch mode={mode} onMode={changeMode} />
          {mode === "tour" ? (
            <StepRail step={step} onStep={goStep} />
          ) : mode === "cut" ? (
            <label className="p3-ex is-cut">
              <span>자르는 위치</span>
              <input
                type="range"
                min={0}
                max={1000}
                step={1}
                value={Math.round(cutAt * 1000)}
                onChange={(e) => setCutT(Number(e.target.value) / 1000)}
                aria-valuetext={`팩 ${cutAxis === "z" ? "앞뒤" : "좌우"}의 ${Math.round(cutAt * 100)} % 자리`}
              />
            </label>
          ) : (
            <label className="p3-ex">
              <span>분해</span>
              <input type="range" min={0} max={100} step={1} value={Math.round(ex * 100)} onChange={(e) => setEx(Number(e.target.value) / 100)} aria-valuetext={ex < 0.02 ? "조립 상태" : `${stopAt.label}까지 분해`} />
              <span className="p3-stops">
                {STOPS.map((s) => (
                  <button key={s.label} type="button" className={stopAt === s && (s.t === 0 ? ex < 0.02 : true) ? "on" : undefined} style={{ left: `${s.t * 100}%` }} onClick={() => setEx(s.t)}>
                    {s.label}
                  </button>
                ))}
              </span>
            </label>
          )}
          <div className="p3-btns">
            <button type="button" onClick={() => (mode === "tour" ? h.current?.aim(STEPS[step].aim) : (setSel(null), setEx(0), h.current?.home()))}>
              처음 시점
            </button>
            <button type="button" onClick={() => setView("image")}>
              그림으로 보기
            </button>
          </div>
        </div>
      </div>

      <aside className="anat-panel" aria-label={mode === "tour" ? "해체 순서" : mode === "joint" ? "접합 보기" : mode === "cut" ? "단면 보기" : "부위 설명"}>
        {mode === "tour" ? (
          <TourPanel step={step} tick={tick} onStep={goStep} onReplay={() => goStep(step)} />
        ) : mode === "joint" ? (
          <JointPanel pick={xpick} onPick={setXpick} />
        ) : mode === "cut" ? (
          <CutPanel axis={cutAxis} onAxis={(a) => (setCutAxis(a), setCutT(null))} />
        ) : !info ? (
          <div className="anat-list">
            <p className="anat-hint">부품을 누르거나 아래에서 고르면 그 부분을 비추고 설명을 보여 줘요. 분해 막대를 밀면 덮개부터 셀까지 층층이 떠올라요.</p>
            <ol>
              {INFO.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    className={hov === p.id ? "is-active" : ""}
                    onMouseEnter={() => (setHov(p.id), h.current?.hover(p.id))}
                    onMouseLeave={() => (setHov(null), h.current?.hover(null))}
                    onClick={() => setSel(p.id)}
                  >
                    <em>{p.no}</em>
                    <span>
                      <b>{p.label}</b>
                      <small>{p.summary}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="anat-info is-in" key={info.id}>
            <button type="button" className="anat-back" onClick={() => setSel(null)}>
              <span aria-hidden="true">←</span> 전체 보기
            </button>
            <span className="anat-en">
              {info.no} · {info.en}
            </span>
            <h2>{info.title}</h2>
            <p className="anat-lead">{info.lead}</p>
            <ol className="anat-notes">
              {info.notes.map((n, i) => (
                <li key={i}>
                  <i aria-hidden="true">{i + 1}</i>
                  <div>
                    <b>{n.title}</b>
                    <p>{n.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="anat-topics">
              <span>관련 주제</span>
              {info.topics.map((s) => {
                const t = topicBySlug(s);
                return t ? (
                  <Link key={s} href={`/topics/${s}`}>
                    {t.no} {t.title}
                  </Link>
                ) : null;
              })}
            </div>
            <div className="anat-pager">
              {(() => {
                const i = INFO.findIndex((x) => x.id === info.id);
                const prev = INFO[(i + INFO.length - 1) % INFO.length],
                  next = INFO[(i + 1) % INFO.length];
                return (
                  <>
                    <button type="button" onClick={() => setSel(prev.id)}>
                      ← {prev.label}
                    </button>
                    <button type="button" onClick={() => setSel(next.id)}>
                      {next.label} →
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
