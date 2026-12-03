"use client";
/* 3. 원소로 쪼개면 — 분석 성적서. 화학식의 몰질량 비 × 팩 속 양극재 무게 = 원소 무게(재계산).
   시료를 바꾸면 g 값이 이전 값에서 굴러가고, 값이 바뀐 칸이 잠깐 빛난다 */
import Mark from "@/components/Mark";
import { Cite } from "@/components/rc/Cite";
import { AW, ELS, EL_INFO, camFrac, chemById, elementsG, fmtG, molar, wt } from "./data";
import { useTweenVec } from "./motion";
import { EL_COLOR, useValue } from "./state";

export function AssaySheet() {
  const { chem, ver } = useValue();
  const c = chemById(chem);
  const e = elementsG(chem);
  const cam = wt(chem, "Active Material") * 10;
  const t = useTweenVec(ELS.map((k) => e[k]));
  const max = Math.max(...t, 1);
  const lead = chem === "LFP" ? "Li" : "Ni";
  const leadCam = cam * camFrac(c, lead);
  return (
    <div className="rv-assay">
      <header className="rv-assay-head">
        <dl>
          <div>
            <dt>시료</dt>
            <dd>S-{chem}</dd>
          </div>
          <div>
            <dt>기준</dt>
            <dd>팩 1 kg</dd>
          </div>
          <div>
            <dt>양극 활물질</dt>
            <dd>{Math.round(cam)} g</dd>
          </div>
          <div>
            <dt>화학식 · 몰질량</dt>
            <dd>
              {c.formula} · {molar(c).toFixed(2)} g/mol
            </dd>
          </div>
        </dl>
        <span className="rv-marks">
          <Mark kind="recalc">재계산 · 화학식 × 팩 구성</Mark>
          <Cite src={["D2"]} />
        </span>
      </header>

      <p className="rv-derive">
        예) {EL_INFO[lead].ko}: {lead} 원자량 {AW[lead]} × {+c.atoms[lead]!.toFixed(3)} ÷ {molar(c).toFixed(2)} = <b>{(camFrac(c, lead) * 100).toFixed(1)} %</b> → 양극재 {Math.round(cam)} g ×{" "}
        {(camFrac(c, lead) * 100).toFixed(1)} % = <b>{fmtG(leadCam)} g</b>
        {lead === "Li" && (
          <>
            {" "}
            (전해질 LiPF₆의 리튬 {fmtG(e.Li - leadCam)} g를 더해 {fmtG(e.Li)} g)
          </>
        )}
      </p>

      <ol className="rv-tiles">
        {ELS.map((k, i) => {
          const g = t[i];
          const none = e[k] < 0.05;
          return (
            <li key={`${k}-${ver}`} className={[none ? "none" : "", ver ? "is-flash" : ""].join(" ").trim() || undefined} style={{ ["--c" as string]: EL_COLOR[k] }}>
              <span className="z">{EL_INFO[k].z}</span>
              <b className="sym">{k}</b>
              <span className="ko">{EL_INFO[k].ko}</span>
              <span className="g">{none && g < 0.05 ? "없음" : `${fmtG(g)} g`}</span>
              <span className="meter" aria-hidden="true">
                <i style={{ width: `${(g / max) * 100}%` }} />
              </span>
              <span className="from">{none ? `${chem}에는 없어요` : EL_INFO[k].from}</span>
            </li>
          );
        })}
      </ol>
      <p className="rv-assay-foot">
        여섯 원소를 합치면 팩 1 kg 중 <b>{fmtG(t.reduce((a, b) => a + b, 0))} g</b>.{chem === "LFP" ? " LFP의 철 · 인은 값이 낮아 셈하지 않았어요." : ""} 흑연 · 전해액 용매 · 강철 · 플라스틱은 무게는 크지만 여기서는
        셈하지 않아요.
      </p>
    </div>
  );
}
