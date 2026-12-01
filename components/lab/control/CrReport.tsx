"use client";

/* 사건 보고서 — 재생한 데까지의 사건을 한 장으로. 인쇄(PDF 저장)와 사건 CSV 내려받기.
   값은 재생 중인 기록 그대로이고, 경보 확인 시각은 이 화면에서 누른 시각(PC 수신 기준)이다. */
import Mark from "@/components/Mark";
import { LV, mmss, reach, type Ev, type Run } from "./engine";

const KIND: Record<Ev["kind"], string> = {
  "heat-on": "히터",
  "heat-off": "히터",
  up: "단계 오름",
  down: "단계 내림",
  trip: "차단",
  fault: "고장",
  boot: "통신",
  cut: "통신 끊김",
  back: "다시 연결",
};

export function CrReport({ run, T, acked, evKey, onClose }: { run: Run; T: number; acked: Map<string, number>; evKey: (e: Ev) => string; onClose: () => void }) {
  const evs = run.events.filter((e) => e.pc <= T + 1e-6);
  const seenN = run.bySeq.filter((p) => p.pc <= T + 1e-6).length;
  const done = T >= run.span - 0.05;
  const maxLv = Math.max(0, ...evs.filter((e) => e.kind === "up" || e.kind === "trip").map((e) => e.lv ?? 0));
  const steps = reach(run).filter((x) => x.ev.pc <= T + 1e-6);
  const dups = run.pkts.filter((p) => p.dup && p.pc <= T).length;
  const resent = run.pkts.filter((p) => p.tx > 1 && !p.dup && p.pc <= T).length;
  const gapS = run.gap && run.gap.from <= T ? Math.round(run.gap.to - run.gap.from) : 0;
  const kind = run.source.kind === "sim" ? "sim" : "measured";
  const made = new Date();
  const stamp = `${made.getFullYear()}-${String(made.getMonth() + 1).padStart(2, "0")}-${String(made.getDate()).padStart(2, "0")} ${String(made.getHours()).padStart(2, "0")}:${String(made.getMinutes()).padStart(2, "0")}`;
  const ackOf = (e: Ev) => acked.get(evKey(e));

  const csv = () => {
    const q = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const head = ["device_s", "pc_s", "kind", "level", "title", "detail", "ack_pc_s"];
    const lines = evs.map((e) => [e.es.toFixed(1), e.pc.toFixed(1), e.kind, e.lv ?? "", e.title, e.detail, ackOf(e)?.toFixed(1) ?? ""].map((v) => q(String(v))).join(","));
    const blob = new Blob(["\uFEFF" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `events_${run.source.src.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || "run"}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <section className="cr-report" aria-labelledby="cr-report-h">
      <header className="cr-report-head">
        <div>
          <p className="cr-report-k">관제 사건 보고서</p>
          <h3 id="cr-report-h">{run.source.title}</h3>
          <p className="cr-report-meta">
            <Mark kind={kind} chip>
              {run.source.kind === "sim" ? "모의 · LAB 02 가상 장치" : run.source.kind === "file" ? "올린 기록" : "실측 · LAB 01 통신 실험"}
            </Mark>
            <span>작성 {stamp}</span>
            <span>
              재생 {mmss(T)} / {mmss(run.span)}
              {done ? " · 끝까지" : " · 여기까지"}
            </span>
          </p>
        </div>
        <div className="cr-report-btns">
          <button type="button" className="lab-btn" onClick={() => window.print()}>
            인쇄 · PDF로 저장
          </button>
          <button type="button" className="lab-btn" onClick={csv}>
            사건 CSV
          </button>
          <button type="button" className="lab-btn ghost" onClick={onClose}>
            닫기
          </button>
        </div>
      </header>

      <dl className="cr-report-sum">
        <div>
          <dt>받은 기록</dt>
          <dd>
            {seenN} / {run.total}개
          </dd>
        </div>
        <div>
          <dt>최고 단계</dt>
          <dd className={`l${maxLv}`}>{LV[maxLv]}</dd>
        </div>
        {steps.map((s) => (
          <div key={s.k}>
            <dt>{s.lv === 0 ? "차단 → 정상 복귀" : `히터 켬 → ${s.k}`}</dt>
            <dd>
              {s.ev.gapBefore ? "≤ " : ""}
              {(s.ev.es - s.from.es).toFixed(1)} s
            </dd>
          </div>
        ))}
        <div>
          <dt>통신 끊김</dt>
          <dd>{gapS ? `${gapS} s` : "없음"}</dd>
        </div>
        <div>
          <dt>재전송 · 중복</dt>
          <dd>
            {resent} · {dups}개
          </dd>
        </div>
        <div>
          <dt>잃은 기록</dt>
          <dd className={run.lost && done ? "bad" : undefined}>{done ? `${run.lost}개` : "재생 끝나면 확정"}</dd>
        </div>
      </dl>

      <div className="rc-table-wrap" tabIndex={0} role="region" aria-label="사건 기록">
        <table className="rc-table cr-report-table">
          <thead>
            <tr>
              <th scope="col">장치 시각</th>
              <th scope="col">PC 수신</th>
              <th scope="col">종류</th>
              <th scope="col">내용</th>
              <th scope="col">확인</th>
            </tr>
          </thead>
          <tbody>
            {evs.length ? (
              evs.map((e) => {
                const a = ackOf(e);
                const alarm = e.kind === "up" || e.kind === "trip" || e.kind === "fault" || e.kind === "cut";
                return (
                  <tr key={`${e.kind}${e.es}`}>
                    <td>{mmss(e.es)}</td>
                    <td>
                      {mmss(e.pc)}
                      {e.pc - (e.es - run.offset) > 3 && e.kind !== "cut" && e.kind !== "back" && e.kind !== "boot" ? <small> 늦게 받음</small> : null}
                    </td>
                    <td>
                      {KIND[e.kind]}
                      {e.lv !== undefined && (e.kind === "up" || e.kind === "down" || e.kind === "trip") ? ` · ${LV[e.lv]}` : ""}
                    </td>
                    <td>
                      {e.title}
                      {e.detail && <small>{e.detail}</small>}
                      {!!e.gapBefore && <small className="bad">바로 앞 기록 {e.gapBefore}개 빠짐 — 실제로는 이보다 먼저</small>}
                    </td>
                    <td>{a !== undefined ? `${mmss(a)} (+${Math.max(0, a - e.pc).toFixed(0)} s)` : alarm ? "미확인" : "—"}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5}>아직 사건이 없어요.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="cr-report-foot">
        시각은 기록 시작 기준(분:초). ‘확인’은 이 화면에서 경보 확인을 누른 PC 수신 시각과, 경보가 들어온 뒤 걸린 시간이에요. {run.source.kind === "sim" ? "모의 실험 값은 실제 기록이 아니에요." : ""}
      </p>
    </section>
  );
}
