"use client";
/* 1. 시료 고르기 — 셀 종류 다섯. 카드 아래 띠는 양극재 무게 속 원소 비율(화학식에서) */
import { CHEMS, CHEM_IDS, camFrac, type ChemInfo } from "./data";
import { radioKeys } from "./motion";
import { EL_COLOR, useValue } from "./state";

const BAND = ["Ni", "Co", "Mn", "Li"] as const;

function CamBand({ c }: { c: ChemInfo }) {
  return (
    <span className="rv-band" aria-hidden="true">
      {BAND.map((el) => {
        const f = camFrac(c, el);
        return f > 0 ? <i key={el} style={{ flexGrow: f, background: EL_COLOR[el] }} /> : null;
      })}
      <i className="rest" style={{ flexGrow: 1 - BAND.reduce((a, el) => a + camFrac(c, el), 0) }} />
    </span>
  );
}

export function ChemPicker() {
  const { chem, setChem } = useValue();
  return (
    <div className="rv-chems" role="radiogroup" aria-label="셀 종류" onKeyDown={(e) => radioKeys(e, CHEM_IDS, chem, setChem)}>
      {CHEMS.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={chem === c.id} tabIndex={chem === c.id ? 0 : -1} className={chem === c.id ? "on" : undefined} onClick={() => setChem(c.id)}>
          <span className="rv-chem-top">
            <b>{c.name}</b>
            <small>{c.whkg} Wh/kg</small>
          </span>
          <span className="rv-formula">{c.formula}</span>
          <CamBand c={c} />
          <span className="rv-chem-note">{c.note}</span>
        </button>
      ))}
    </div>
  );
}

/** 띠 범례: 양극재 속 원소 */
export function BandKey() {
  return (
    <p className="rv-key">
      카드 아래 띠 = 양극재 무게 속 비율
      {BAND.map((el) => (
        <span key={el}>
          <i style={{ background: EL_COLOR[el] }} />
          {el}
        </span>
      ))}
      <span>
        <i className="rest" />
        산소 · 철 · 인 등
      </span>
    </p>
  );
}
