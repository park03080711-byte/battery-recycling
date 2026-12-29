/* 위험을 부르는 네 가지 — 장면 넷(tools/cells). 셀의 붉은 빛은 열을 나타낸 표현이다 */
import SIZE from "@/data/basics/cells.json";

const ITEMS = [
  { id: "over", t: "과충전", alt: "100 %를 가리키는 충전기에 꽂힌 채 뜨거워진 셀", d: "다 찬 셀에 계속 밀어 넣으면 양극 구조가 무너지고 열이 나요.", go: "전용 충전기를 쓰고, 다 차면 뺀다" },
  { id: "short", t: "단락", alt: "목걸이 사슬이 셀의 +와 −를 이어 불꽃이 튀는 모습", d: "금속이 +와 −를 이으면 큰 전류가 한꺼번에 흘러 뜨거워져요.", go: "금속을 치우고 단자를 가린다" },
  { id: "hit", t: "충격 · 뜯기", alt: "못이 뚫고 들어가 찌그러진 셀", d: "눌리거나 뚫리면 분리막이 찢어져 안에서 단락돼요.", go: "떨어뜨리거나 뜯지 않는다" },
  { id: "heat", t: "열", alt: "켜진 난로 바로 앞에 놓인 셀", d: "뜨거운 곳에서는 안쪽 반응이 스스로 빨라져요.", go: "햇빛 · 난로 · 차 안을 피한다" },
] as const;

export function Hazards() {
  return (
    <>
      <ul className="bs-haz">
        {ITEMS.map((x) => (
          <li key={x.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/basics/haz-${x.id}.webp`} alt={x.alt} width={SIZE[x.id][0]} height={SIZE[x.id][1]} loading="lazy" />
            <h4>{x.t}</h4>
            <p>{x.d}</p>
            <p className="go">{x.go}</p>
          </li>
        ))}
      </ul>
      <p className="bs-go">그림의 붉은 빛은 열을 나타낸 표현이에요. 실제 셀은 뜨거워도 이렇게 붉게 보이지 않아서, 온도를 재야 알 수 있어요.</p>
    </>
  );
}
