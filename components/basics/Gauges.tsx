"use client";

/* SOC · DOD · SOH — 같은 셀을 막대 하나로. 막대 전체 = 정격 용량, 줄어든 몫은 다시 채울 수 없다
   지금은 쓰는 페이지가 없다. 2주차 페이지에 넣으려고 남겨 둔 그림이라, 그림 번호는 그때 새로 붙인다. */
import { useState } from "react";
import Mark from "@/components/Mark";
import { gauges } from "./load";
import { Range } from "./Range";

const p = (v: number) => `${Math.round(v * 100)} %`;

export function Gauges({ caps, rated }: { caps: number[]; rated: number }) {
  const [n, setN] = useState(caps.length);
  const [used, setUsed] = useState(50);
  const now = caps[n - 1];
  const g = gauges(rated, now, used / 100);
  const w = (v: number) => `${(v / rated) * 100}%`;
  return (
    <figure className="rc-panel bs-panel">
      <div className="bs-ctl">
        <div className="bs-seg" role="group" aria-label="셀을 쓴 횟수 고르기">
          {[1, 100, caps.length].map((x) => (
            <button key={x} type="button" aria-pressed={n === x} onClick={() => setN(x)}>
              {x}회째
            </button>
          ))}
        </div>
        <Mark kind="public" chip>
          공개 데이터 NASA B0005
        </Mark>
      </div>
      <div className="bs-sp">
        <label className="bs-range">
          <span>
            지금까지 쓴 횟수 <b>{n}회째</b>
          </span>
          <Range min={1} max={caps.length} value={n} onChange={(e) => setN(Number(e.target.value))} />
        </label>
        <label className="bs-range">
          <span>
            가득 채운 뒤 꺼내 쓴 양 <b>{used}&nbsp;%</b>
          </span>
          <Range min={0} max={100} step={5} value={used} onChange={(e) => setUsed(Number(e.target.value))} />
        </label>
      </div>
      <div className="bs-tank" role="img" aria-label={`정격 ${rated.toFixed(1)} Ah 가운데 남은 양 ${g.left.toFixed(2)}, 꺼내 쓴 양 ${g.out.toFixed(2)}, 줄어든 용량 ${g.lost.toFixed(2)} Ah`}>
        <div className="body">
          <i className="left" style={{ width: w(g.left) }} />
          <i className="out" style={{ width: w(g.out) }} />
          <i className="gone" style={{ width: w(g.lost) }} />
        </div>
        <div className="now" style={{ width: w(now) }}>
          <span>지금 가득 채운 용량 {now.toFixed(2)}&nbsp;Ah</span>
        </div>
        <div className="full">
          <span>정격 {rated.toFixed(1)}&nbsp;Ah</span>
        </div>
      </div>
      <ul className="bs-tk">
        <li className="left">남은 양 {g.left.toFixed(2)}&nbsp;Ah</li>
        <li className="out">꺼내 쓴 양 {g.out.toFixed(2)}&nbsp;Ah</li>
        <li className="gone">줄어든 용량 {g.lost.toFixed(2)}&nbsp;Ah</li>
      </ul>
      <dl className="bs-g3">
        <div>
          <dt>
            SOC <small>충전 상태</small>
          </dt>
          <dd>{p(g.soc)}</dd>
          <p>
            지금 얼마나 남았나
            <span>
              {g.left.toFixed(2)} ÷ {now.toFixed(2)}
            </span>
          </p>
        </div>
        <div>
          <dt>
            DOD <small>방전 깊이</small>
          </dt>
          <dd>{p(g.dod)}</dd>
          <p>
            지금 얼마나 꺼냈나
            <span>
              {g.out.toFixed(2)} ÷ {now.toFixed(2)}
            </span>
          </p>
        </div>
        <div className="soh">
          <dt>
            SOH <small>건강 상태</small>
          </dt>
          <dd>{p(g.soh)}</dd>
          <p>
            정격에 비해 얼마나 담나
            <span>
              {now.toFixed(2)} ÷ {rated.toFixed(2)}
            </span>
          </p>
        </div>
      </dl>
      <figcaption>그림 2-6. 용량은 실험에서 방전할 때마다 잰 기록이고, 꺼내 쓴 양은 직접 정한 값이에요. 이 셀은 처음부터 정격 {rated.toFixed(1)}&nbsp;Ah보다 조금 적게 담겨서 1회째도 SOH가 100&nbsp;%가 아니에요. 매번 1C로 거의 끝까지 비운 시험이라, 휴대폰도 168회 만에 이렇게 된다는 뜻은 아니에요.</figcaption>
    </figure>
  );
}
