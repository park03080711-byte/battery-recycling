/* 그림 2-1이 무엇을 어떻게 잰 기록인지 — 셀의 크기(AA 건전지와 견줌)와 실험 순서. 실험 조건은 NASA 자료의 설명서(README)와 기록 파일에서 옮긴 값 */
import C from "@/data/basics/cells.json";
import { Cite } from "@/components/rc/Cite";
import { CD } from "./charge";

const [w, h] = C.size;
const at = C.sizeAt;
const TOP = 72; // 위 치수선이 들어갈 자리
const VW = w + 188,
  VH = TOP + h + 70;
const X = (k: keyof typeof at) => at[k][0] * w;
const Y = (k: keyof typeof at) => TOP + Math.max(0, at[k][1]) * h;
const [y0, m0] = CD.test.from.split("-").map(Number);
const m1 = Number(CD.test.to.split("-")[1]);

export function TestCard() {
  const tick = 11;
  const yb = TOP + h + 16,
    xr = w + 26;
  return (
    <div className="bs-test">
      <svg viewBox={`0 0 ${VW} ${VH}`} role="img" aria-labelledby="bs-sz-t">
        <title id="bs-sz-t">18650 셀과 AA 건전지의 크기 비교. 18650은 길이 65 mm, 지름 18 mm이고 AA 건전지는 길이 약 50 mm다.</title>
        <image href="/basics/size.webp" x="0" y={TOP} width={w} height={h} />
        <path className="dim" d={`M${X("l")} ${TOP - 16}H${X("r")}M${X("l")} ${TOP - 16 - tick}v${tick * 2}M${X("r")} ${TOP - 16 - tick}v${tick * 2}`} />
        <text x={(X("l") + X("r")) / 2} y={TOP - 28} textAnchor="middle">
          길이 65&nbsp;mm
        </text>
        <path className="dim" d={`M${xr} ${Y("r")}V${Y("rl")}M${xr - tick} ${Y("r")}h${tick * 2}M${xr - tick} ${Y("rl")}h${tick * 2}`} />
        <text x={xr + 18} y={(Y("r") + Y("rl")) / 2 - 12}>
          지름
        </text>
        <text x={xr + 18} y={(Y("r") + Y("rl")) / 2 + 34}>
          18&nbsp;mm
        </text>
        <path className="dim aa" d={`M${X("al")} ${yb}H${X("ar")}M${X("al")} ${yb - tick}v${tick * 2}M${X("ar")} ${yb - tick}v${tick * 2}`} />
        <text className="sub" x={(X("al") + X("ar")) / 2} y={yb + 44} textAnchor="middle">
          AA 건전지 약 50&nbsp;mm
        </text>
      </svg>
      <dl>
        <div>
          <dt>충전한 것</dt>
          <dd>
            <b>18650 리튬이온 셀 하나.</b> 시중에 파는 원통형 셀이고, 정격 용량은 {CD.ratedAh.toFixed(0)}&nbsp;Ah예요.
          </dd>
        </div>
        <div>
          <dt>실험한 곳</dt>
          <dd>
            NASA 에임스 연구센터의 배터리 시험 장치, {y0}년 {m0}~{m1}월, 주변 온도 {CD.test.ambient}&nbsp;°C
          </dd>
        </div>
        <div>
          <dt>한 번의 순서</dt>
          <dd>
            1.5&nbsp;A로 4.2&nbsp;V까지 넣고, 4.2&nbsp;V를 붙잡아 20&nbsp;mA로 줄 때까지 마저 넣은 뒤, 2&nbsp;A로 2.7&nbsp;V까지 꺼내요.
          </dd>
        </div>
        <div>
          <dt>되풀이</dt>
          <dd>
            충전과 방전을 {CD.test.discharges}번 되풀이했어요. 아래는 그중 2번째 충전과 바로 뒤의 방전이에요. <Cite src={["D1"]} />
          </dd>
        </div>
      </dl>
    </div>
  );
}
