/* 위험을 부르는 네 가지 — 작은 그림 넷. 개념도 */
const ITEMS = [
  { id: "over", t: "과충전", d: "다 찬 셀에 계속 밀어 넣으면 양극 구조가 무너지고 열이 나요.", go: "전용 충전기를 쓰고, 다 차면 뺀다" },
  { id: "short", t: "단락", d: "금속이 +와 −를 이으면 큰 전류가 한꺼번에 흘러 뜨거워져요.", go: "금속을 치우고 단자를 가린다" },
  { id: "hit", t: "충격 · 뜯기", d: "눌리거나 뚫리면 분리막이 찢어져 안에서 단락돼요.", go: "떨어뜨리거나 뜯지 않는다" },
  { id: "heat", t: "열", d: "뜨거운 곳에서는 안쪽 반응이 스스로 빨라져요.", go: "햇빛 · 난로 · 차 안을 피한다" },
] as const;

function Art({ id }: { id: (typeof ITEMS)[number]["id"] }) {
  const cell = (
    <>
      <rect className="b" x="40" y="42" width="104" height="48" rx="6" />
      <rect className="t" x="144" y="56" width="8" height="20" rx="2" />
    </>
  );
  return (
    <svg viewBox={`${id === "short" ? 21 : 38} 0 162 124`} aria-hidden="true">
      {id === "over" && (
        <>
          {cell}
          <rect className="li" x="45" y="47" width="94" height="38" rx="3" />
          <path className="r" d="M170 30 H184 V66 H156 M164 58 L156 66 L164 74" />
          <path className="r" d="M60 34 V22 M92 34 V16 M124 34 V22" />
        </>
      )}
      {id === "short" && (
        <>
          {cell}
          <rect className="li" x="45" y="47" width="60" height="38" rx="3" />
          <path className="mt" d="M40 66 H24 V106 H172 V66 H152" />
          <path className="z" d="M100 92 L88 110 H98 L92 122 L112 102 H101 L107 92 Z" />
        </>
      )}
      {id === "hit" && (
        <>
          <path className="b" d="M46 42 H80 L92 60 L104 42 H138 A6 6 0 0 1 144 48 V84 A6 6 0 0 1 138 90 H46 A6 6 0 0 1 40 84 V48 A6 6 0 0 1 46 42 Z" />
          <rect className="t" x="144" y="56" width="8" height="20" rx="2" />
          <path className="mt2" d="M80 6 H104 V36 L92 54 L80 36 Z" />
          <path className="r" d="M92 60 L84 70 L98 76 L88 88" />
        </>
      )}
      {id === "heat" && (
        <>
          {cell}
          <rect className="li" x="45" y="47" width="60" height="38" rx="3" />
          <path className="r" d="M58 116 C50 108 66 104 58 96 M92 116 C84 108 100 104 92 96 M126 116 C118 108 134 104 126 96" />
          <circle className="s" cx="170" cy="24" r="10" />
          <path className="r" d="M170 6 V2 M188 24 H192 M157 11 L154 8 M183 37 L186 40" />
        </>
      )}
    </svg>
  );
}

export function Hazards() {
  return (
    <ul className="bs-haz">
      {ITEMS.map((x) => (
        <li key={x.id}>
          <Art id={x.id} />
          <h4>{x.t}</h4>
          <p>{x.d}</p>
          <p className="go">{x.go}</p>
        </li>
      ))}
    </ul>
  );
}
