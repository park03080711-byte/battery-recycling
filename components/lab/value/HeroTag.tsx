"use client";
/* 머리의 시료 꼬리표 — 이 실험실의 답을 숫자 셋으로: 팩 1 kg → 금속 → 되찾는 금속 (NMC811 · EU 2031 최소) */
import { elementsG, recoveredG, sumG } from "./data";
import { useRollIn } from "./motion";

const ALL = sumG(elementsG("NMC811"));
const GOT = sumG(recoveredG("NMC811", "eu2031"));

export function HeroTag() {
  const [a, b, c] = useRollIn([1000, ALL, GOT]);
  const steps = [
    { k: "팩", v: Math.round(a).toLocaleString(), u: "g" },
    { k: "든 금속", v: Math.round(b).toString(), u: "g" },
    { k: "되찾는 금속", v: Math.round(c).toString(), u: "g" },
  ];
  return (
    <figure className="rv-tag" aria-label={`시료 NMC811 팩 1,000 g 속 금속 ${Math.round(ALL)} g 중 EU 2031 최소 회수율로 되찾는 금속 ${Math.round(GOT)} g`}>
      <span className="rv-tag-hole" aria-hidden="true" />
      <span className="rv-tag-id">S-NMC811</span>
      <ol aria-hidden="true">
        {steps.map((s, i) => (
          <li key={s.k} className={i === 2 ? "is-got" : undefined}>
            <span>{s.k}</span>
            <b>
              {s.v}
              <small>{s.u}</small>
            </b>
          </li>
        ))}
      </ol>
      <figcaption>니켈 · 코발트 · 리튬 · 망간 · 구리 · 알루미늄 · EU 2031 최소 회수율 기준</figcaption>
    </figure>
  );
}
