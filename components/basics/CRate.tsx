"use client";

/* C-rate — 용량에 견준 전류의 크기. 줄을 누르면 그 빠르기의 전류와 시간이 나온다 (시간 = 1 ÷ C-rate, 계산값)
   지금은 쓰는 페이지가 없다. 2주차 페이지에 넣으려고 남겨 둔 그림이라, 그림 번호는 그때 새로 붙인다. */
import { useState } from "react";
import Mark from "@/components/Mark";
import { CAPS, RATES, hms } from "./charge";

export function CRate() {
  const [ah, setAh] = useState<number>(2);
  const [c, setC] = useState<number>(1);
  const amp = (x: number) => Number((ah * x).toFixed(2));
  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-seg" role="group" aria-label="셀 용량 고르기">
          {CAPS.map((k) => (
            <button key={k.ah} type="button" aria-pressed={k.ah === ah} onClick={() => setAh(k.ah)}>
              {k.ah} Ah <small>{`${k.t} · ${k.d}`}</small>
            </button>
          ))}
        </div>
        <Mark kind="recalc">계산값</Mark>
      </div>
      <div className="bs-rate">
        <div className="rows" role="group" aria-label="C-rate 고르기">
          {RATES.map((x) => (
            <button key={x} type="button" aria-pressed={x === c} onClick={() => setC(x)}>
              <b>{x}C</b>
              <span className="rb">
                <i style={{ width: `${(0.1 / x) * 100}%` }} />
              </span>
              <span className="tm">{hms(1 / x)}</span>
            </button>
          ))}
        </div>
        <div className="out" aria-live="polite">
          <p className="big">
            <b>{amp(c)}</b> A
          </p>
          <p>
            {ah}&nbsp;Ah × {c} = {amp(c)}&nbsp;A
          </p>
          <p>
            이 전류로 쓰면 <b>{hms(1 / c)}</b> 만에 비어요.
          </p>
        </div>
      </div>
      <figcaption>그림 2-3. 막대 길이는 다 쓰는 데 걸리는 시간이에요(시간 = 1 ÷ C-rate). 용량이 늘 같다고 본 계산값이라, 실제로는 전류가 크거나 셀이 늙으면 더 빨리 비어요.</figcaption>
    </figure>
  );
}
