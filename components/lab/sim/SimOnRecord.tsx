"use client";

/* 실측 기록에 판정 규칙 대어 보기 — LAB 01 센서 값을 지금 고른 규칙 카드 · 기준값으로 다시 판정(재계산) */
import { useEffect, useMemo, useState } from "react";
import Mark from "@/components/Mark";
import { useWidth } from "../useWidth";
import type { Config } from "./engine";
import { RECORDS, loadRecord, runOnRecord, type Loaded, type RecordId } from "./onRecord";

const LVC = ["var(--lv0)", "var(--lv1)", "var(--lv2)", "var(--lv3)"];
const cache = new Map<RecordId, Loaded>();

export function SimOnRecord({ cfg }: { cfg: Config }) {
  const [id, setId] = useState<RecordId>("stage2_run2");
  const [loaded, setLoaded] = useState<{ id: RecordId; L: Loaded } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const hit = cache.get(id);
    const done = (L: Loaded) => live && setLoaded({ id, L });
    if (hit) {
      Promise.resolve(hit).then(done);
      return () => {
        live = false;
      };
    }
    const rec = RECORDS.find((r) => r.id === id)!;
    fetch(`/lab/${rec.file}`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((text) => {
        const L = loadRecord(id, text);
        cache.set(id, L);
        done(L);
        if (live) setErr(null);
      })
      .catch(() => live && setErr("기록 파일을 불러오지 못했어요. 새로 고침해 보세요."));
    return () => {
      live = false;
    };
  }, [id]);

  const L = loaded && loaded.id === id ? loaded.L : null;
  const out = useMemo(() => (L ? runOnRecord(cfg, L) : null), [L, cfg]);
  const meta = RECORDS.find((r) => r.id === id)!;
  const faults = out ? out.events.filter((e) => e.kind === "fault") : [];
  const h0 = L?.heatOn ?? 0;

  return (
    <section className="rc-panel sim-tests sim-onrec" aria-labelledby="sim-onrec-h">
      <div className="sim-tests-h">
        <h3 id="sim-onrec-h">
          실측 기록에 대어 보기 <Mark kind="recalc" chip />
        </h3>
        <p>지금 고른 규칙 카드 · 기준값으로 LAB 01에서 잰 센서 값을 다시 판정해요. 가상 세계 대신 실제 기록을 펌웨어에 넣는 거예요.</p>
        <label className="sim-onrec-pick">
          <span>실측 기록</span>
          <select value={id} onChange={(e) => setId(e.target.value as RecordId)}>
            {RECORDS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="sim-onrec-note">{meta.note}</p>
      {err && <p className="sim-tests-old">{err}</p>}
      {!L && !err && <p className="sim-tests-empty">기록 불러오는 중…</p>}
      {L && out && (
        <>
          <div className="rc-table-wrap" tabIndex={0} role="region" aria-label="단계가 오른 시각 비교">
            <table className="rc-table sim-onrec-table">
              <thead>
                <tr>
                  <th scope="col">히터 켠 뒤</th>
                  <th scope="col">
                    <Mark kind="measured">장치 기록</Mark>
                  </th>
                  <th scope="col">
                    <Mark kind="recalc">내 규칙</Mark>
                  </th>
                  <th scope="col">차이</th>
                </tr>
              </thead>
              <tbody>
                {out.cmp.map((c) => {
                  const d = c.rec !== null && c.mine !== null ? Math.round((c.mine - c.rec) * 10) / 10 : null;
                  return (
                    <tr key={c.lv}>
                      <th scope="row">
                        <i className="sim-onrec-dot" style={{ background: LVC[c.lv] }} aria-hidden="true" />
                        {c.name}
                      </th>
                      <td>{L.hasLevel ? (c.rec !== null ? `${c.rec.toFixed(1)} s` : "닿지 않음") : "판정 없음"}</td>
                      <td>{c.mine !== null ? `${c.mine.toFixed(1)} s` : "닿지 않음"}</td>
                      <td className={d === null ? "" : d < -0.6 ? "fast" : d > 0.6 ? "slow" : "same"}>
                        {d === null ? "—" : Math.abs(d) <= 0.6 ? "거의 같음" : `${Math.abs(d).toFixed(1)} s ${d < 0 ? "빨리" : "늦게"}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="sim-onrec-facts">
            {out.dTGap !== null && (
              <li>
                <b>펌웨어 재현</b> 다시 계산한 ΔT와 장치가 기록한 ΔT의 평균 차이 {out.dTGap.toFixed(2)} °C
              </li>
            )}
            {L.heatOff !== null && (
              <li className={out.coolRaises ? "bad" : undefined}>
                <b>식는 동안</b> {out.coolRaises ? `히터를 끈 뒤 단계가 ${out.coolRaises}번 올라감 — 잘못된 경보` : "히터를 끈 뒤 단계가 다시 오르지 않음"}
              </li>
            )}
            {faults.length > 0 && (
              <li className="bad">
                <b>고장 판단</b> {Math.max(0, faults[0].t - h0).toFixed(1)} s · {faults[0].text}
              </li>
            )}
          </ul>
          <OnRecChart L={L} samples={out.samples} />
          <p className="sim-onrec-limit">
            기록 속 히터는 실제 장치가 켜고 끈 그대로예요. 내 규칙이 더 일찍 차단해도 기록의 온도는 실제로 계속 데운 값이라, 비교는 <b>단계가 처음 오른 시각</b>까지만 의미가 있어요.
            {L.hasLevel && out.recTrip !== null && ` 장치는 히터 켠 뒤 ${out.recTrip.toFixed(1)}초에 히터를 끊었고, 그 뒤 기록은 끊긴 뒤의 온도예요.`}
          </p>
        </>
      )}
    </section>
  );
}

function OnRecChart({ L, samples }: { L: Loaded; samples: { t: number; dT: number | null; level: number }[] }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const H = 190,
    padL = 38,
    padR = 10,
    top = 12,
    plotH = 112,
    band = 14;
  const t0 = Math.max(0, (L.heatOn ?? 0) - 15);
  const t1 = L.rec[L.rec.length - 1].t;
  const recD = L.rec.filter((r) => Number.isFinite(r.dT));
  const mine = samples.filter((s) => s.dT !== null) as { t: number; dT: number; level: number }[];
  const ys = [...recD.map((r) => r.dT), ...mine.map((s) => s.dT), 4.5];
  const yMax = Math.ceil(Math.max(...ys) + 0.3);
  const yMin = Math.min(0, Math.floor(Math.min(...ys)));
  const X = (t: number) => padL + ((t - t0) / (t1 - t0)) * (w - padL - padR);
  const Y = (v: number) => top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;
  const line = (pts: { t: number; v: number }[]) => pts.filter((p) => p.t >= t0).map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join("");
  const runs = (arr: { t: number; lv: number }[]) => {
    const out: { a: number; b: number; lv: number }[] = [];
    for (const p of arr) {
      if (p.t < t0) continue;
      const lst = out[out.length - 1];
      if (lst && lst.lv === p.lv) lst.b = p.t;
      else out.push({ a: lst ? lst.b : p.t, b: p.t, lv: p.lv });
    }
    return out;
  };
  const rowY1 = top + plotH + 18,
    rowY2 = rowY1 + band + 8;
  const heatOn = L.heatOn,
    heatOff = L.heatOff;
  const ticks: number[] = [];
  const step = t1 - t0 > 240 ? 60 : t1 - t0 > 100 ? 30 : 10;
  for (let s = Math.ceil((t0 - (heatOn ?? 0)) / step) * step; (heatOn ?? 0) + s <= t1; s += step) ticks.push(s);
  return (
    <figure className="sim-onrec-fig" ref={ref}>
      <svg width={w} height={H} role="img" aria-label="장치가 기록한 ΔT와 내 규칙으로 다시 계산한 ΔT, 그리고 두 판정 단계 띠">
        {[0, 2, 3, 4].filter((v) => v >= yMin && v <= yMax).map((v) => (
          <g key={v}>
            <line x1={padL} x2={w - padR} y1={Y(v)} y2={Y(v)} stroke="#e3e7f0" strokeDasharray={v ? "3 3" : undefined} />
            <text x={padL - 6} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="var(--rc-sub)">
              {v}
            </text>
          </g>
        ))}
        <text x={padL} y={top - 2} fontSize="10.5" fill="var(--rc-sub)">
          ΔT °C
        </text>
        {heatOn !== null && <line x1={X(heatOn)} x2={X(heatOn)} y1={top} y2={rowY2 + band} stroke="#c98a1c" strokeDasharray="2 3" />}
        {heatOff !== null && <line x1={X(heatOff)} x2={X(heatOff)} y1={top} y2={rowY2 + band} stroke="var(--rc-sub)" strokeDasharray="2 3" />}
        {recD.length > 0 && <path d={line(recD.map((r) => ({ t: r.t, v: r.dT })))} fill="none" stroke="#8b93a7" strokeWidth="3" strokeLinejoin="round" />}
        <path d={line(mine.map((s) => ({ t: s.t, v: s.dT })))} fill="none" stroke="#2e6a99" strokeWidth="1.6" strokeLinejoin="round" />
        {L.hasLevel &&
          runs(L.rec.map((r) => ({ t: r.t, lv: r.lv ?? 0 }))).map((r, i) => (
            <rect key={`a${i}`} x={X(r.a)} y={rowY1} width={Math.max(1, X(r.b) - X(r.a))} height={band} fill={LVC[r.lv]} />
          ))}
        {runs(samples.map((s) => ({ t: s.t, lv: s.level }))).map((r, i) => (
          <rect key={`b${i}`} x={X(r.a)} y={rowY2} width={Math.max(1, X(r.b) - X(r.a))} height={band} fill={LVC[r.lv]} />
        ))}
        <text x={padL - 6} y={rowY1 + 11} textAnchor="end" fontSize="10.5" fill="var(--rc-sub)">
          장치
        </text>
        <text x={padL - 6} y={rowY2 + 11} textAnchor="end" fontSize="10.5" fill="var(--rc-sub)">
          내 규칙
        </text>
        {!L.hasLevel && (
          <text x={padL + 6} y={rowY1 + 11} fontSize="10.5" fill="#8b93a7">
            이 기록에는 장치 판정이 없어요
          </text>
        )}
        {ticks.map((s) => (
          <text key={s} x={X((heatOn ?? 0) + s)} y={H - 4} textAnchor="middle" fontSize="10.5" fill="var(--rc-sub)">
            {s}s
          </text>
        ))}
      </svg>
      <figcaption>
        <span>
          <i className="sw rec" aria-hidden="true" />
          장치가 기록한 ΔT
        </span>
        <span>
          <i className="sw mine" aria-hidden="true" />내 규칙으로 다시 계산한 ΔT
        </span>
        <span>
          <i className="sw on" aria-hidden="true" />
          히터 켬 · <i className="sw off" aria-hidden="true" />
          히터 끔
        </span>
        <span>가로축: 히터 켠 뒤 초</span>
      </figcaption>
    </figure>
  );
}
