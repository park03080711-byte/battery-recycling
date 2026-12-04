/* 1. 셀 네 개 — 데이터시트처럼 값을 고정폭으로, 그리고 시험 전체를 한 바퀴로 접은 '셀 지문' */
import { CELL_COLOR, EOL, NASA, fmtDate, regenEvents, sohOf, type Cell } from "./data";

const R0 = 50,
  R1 = 105;
/** 셀 지문: 12시에서 시계방향으로 한 바퀴 = 시험 전체, 중심에서 먼 정도 = SOH. 점선 고리는 70 %(수명 끝) */
export function CellGlyph({ c, size = 96 }: { c: Cell; size?: number }) {
  const s = sohOf(c);
  const h = size / 2;
  const rad = (v: number) => 8 + ((Math.min(R1, Math.max(R0, v)) - R0) / (R1 - R0)) * (h - 10);
  const pt = (i: number, v: number) => {
    const a = (i / s.length) * Math.PI * 2 - Math.PI / 2;
    return [h + Math.cos(a) * rad(v), h + Math.sin(a) * rad(v)] as const;
  };
  const d = s.map((v, i) => `${i ? "L" : "M"}${pt(i, v)[0].toFixed(1)},${pt(i, v)[1].toFixed(1)}`).join("") + "Z";
  const col = CELL_COLOR[c.id];
  const regen = regenEvents(c);
  return (
    <svg className="soh-glyph" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {[80, 60].map((v) => (
        <circle key={v} cx={h} cy={h} r={rad(v)} fill="none" stroke="#d4dae6" strokeWidth="0.8" />
      ))}
      <circle cx={h} cy={h} r={rad(EOL)} fill="none" stroke="#172033" strokeWidth="0.9" strokeDasharray="2 2.5" />
      <path d={d} fill={col} fillOpacity="0.1" stroke={col} strokeWidth="1.4" strokeLinejoin="round" />
      {regen.map((e) => {
        const [x, y] = pt(e.cycle - 1, s[e.cycle - 1]);
        return <circle key={e.cycle} cx={x} cy={y} r="1.9" fill="var(--rc-panel)" stroke={col} strokeWidth="1.2" />;
      })}
      <line x1={h} y1={2} x2={h} y2={9} stroke="#172033" strokeWidth="1" />
    </svg>
  );
}

export function CellCards() {
  return (
    <ul className="soh-cells">
      {NASA.cells.map((c) => {
        const s = sohOf(c);
        const last = s[s.length - 1];
        return (
          <li key={c.id} style={{ ["--c" as string]: CELL_COLOR[c.id] }}>
            <div className="soh-cell-top">
              <div>
                <b className="soh-cell-id">{c.id}</b>
                <span className="soh-cell-sub">18650 · 정격 {NASA.ratedAh} Ah</span>
              </div>
              <CellGlyph c={c} />
            </div>
            <dl className="soh-spec">
              <div>
                <dt>방전 끝 전압</dt>
                <dd>{c.cutoffV.toFixed(1)} V</dd>
              </div>
              <div>
                <dt>방전 횟수</dt>
                <dd>{c.cap.length} 회</dd>
              </div>
              <div>
                <dt>첫 용량</dt>
                <dd>
                  {c.cap[0].toFixed(3)} Ah <small>{s[0].toFixed(1)} %</small>
                </dd>
              </div>
              <div>
                <dt>마지막 용량</dt>
                <dd>
                  {c.cap[c.cap.length - 1].toFixed(3)} Ah <small>{last.toFixed(1)} %</small>
                </dd>
              </div>
              <div>
                <dt>70 % 아래로</dt>
                <dd>{c.eol ? `${c.eol} 회째` : "끝까지 안 내려감"}</dd>
              </div>
              <div>
                <dt>시험 기간</dt>
                <dd>
                  {fmtDate(c.start)} – {fmtDate(c.end).slice(5)}
                </dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}

export function GlyphKey() {
  return (
    <p className="soh-glyph-key">
      <svg width="64" height="40" viewBox="0 0 64 40" aria-hidden="true">
        <circle cx="20" cy="20" r="15" fill="none" stroke="#172033" strokeDasharray="2 2.5" />
        <path d="M20 3 A17 17 0 0 1 36 14" fill="none" stroke="var(--rc-sub)" strokeWidth="1.4" markerEnd="url(#soh-arr)" />
        <defs>
          <marker id="soh-arr" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0L6 3L0 6Z" fill="var(--rc-sub)" />
          </marker>
        </defs>
        <circle cx="48" cy="20" r="3" fill="var(--rc-panel)" stroke="var(--rc-sub)" strokeWidth="1.3" />
      </svg>
      <span>
        <b>셀 지문</b> 12시에서 시계 방향으로 한 바퀴가 시험 전체, 바깥으로 갈수록 SOH가 높아요. 점선 고리는 수명 끝(70 %), 흰 점은 쉬고 나서 용량이 다시 오른 회차예요.
      </span>
    </p>
  );
}
