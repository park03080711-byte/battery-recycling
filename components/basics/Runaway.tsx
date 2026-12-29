/* 열폭주 — 열이 열을 부르는 고리와 온도 계단. 온도는 문헌 111의 값 */
import { Cite } from "@/components/rc/Cite";

const STEPS = [
  { t: "80\u00a0°C쯤", h: "보호막이 분해돼요", d: "음극을 덮은 막(SEI)이 무너지면서 열이 나요." },
  { t: "100~130\u00a0°C", h: "분리막이 녹아요", d: "전해액이 분해되고, 두 전극이 맞닿아 안에서 단락돼요." },
  { t: "130\u00a0°C 위", h: "양극이 산소를 내요", d: "양극이 무너지며 나온 산소가 타는 것을 도와요." },
  { t: "150\u00a0°C 위", h: "스스로 이어져요", d: "열을 빨리 빼지 못하면 바깥 열이 없어도 멈추지 않아요." },
];

export function Runaway() {
  return (
    <figure className="rc-panel bs-panel bs-tr">
      <div className="loop" role="img" aria-label="열이 난다, 안쪽 반응이 빨라진다, 열이 더 난다. 다시 처음으로 돌아가 되풀이된다">
        <span>열이 난다</span>
        <i>→</i>
        <span>안쪽 반응이 빨라진다</span>
        <i>→</i>
        <span>열이 더 난다</span>
        <i>↺</i>
      </div>
      <p>
        <b>생기는 열이 빠져나가는 열보다 많아지는 순간</b>부터 이 고리가 멈추지 않아요. 이것이 열폭주예요. <Cite src={[111]} />
      </p>
      <ol>
        {STEPS.map((s, i) => (
          <li key={s.t} className={`s${i}`}>
            <b className="t">{s.t}</b>
            <h4>{s.h}</h4>
            <p>{s.d}</p>
          </li>
        ))}
      </ol>
      <figcaption>
        그림 4-1. 시작 온도는 재료 · 충전 정도 · 데우는 속도에 따라 달라요. 끝에는 셀 온도가 900&nbsp;°C 가까이 오를 수 있어요. 안에서 단락되면 앞 단계를 건너뛰고 갑자기 뜨거워지기도 해요. 계단 높이는 온도 비율이 아니에요.
      </figcaption>
    </figure>
  );
}
