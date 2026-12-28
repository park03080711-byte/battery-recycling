/* 셀 모양 세 가지 — 같은 시점 · 같은 빛(왼쪽 위)으로 그린 개념도. 크기 비율은 실제와 다르다. */
import { Cite } from "@/components/rc/Cite";

const ROWS = [
  {
    id: "cyl",
    t: "원통형",
    w: "금속 통에 둘둘 말아 넣기",
    good: "통이 안쪽 압력을 잘 버티고 부풀지 않아요. 만들기 쉽고 값이 싸요.",
    bad: "둥글어서 나란히 놓으면 사이가 비어요. 대신 그 틈으로 식힐 수 있어요.",
    use: "공구 · 노트북 · 전기자전거",
    fill: 36,
  },
  {
    id: "pri",
    t: "각형",
    w: "네모난 금속 상자",
    good: "네모나서 빈틈 없이 쌓기 좋아요.",
    bad: "쓰다 보면 부풀어서 눌러 줄 틀이 필요해요. 열을 빼기가 원통형보다 불리해요.",
    use: "전기차 · ESS",
    fill: 73,
  },
  {
    id: "pou",
    t: "파우치형",
    w: "얇은 필름 봉지",
    good: "금속 통이 없어 가볍고, 셀 자체의 공간 효율이 가장 높아요.",
    bad: "스스로 버티지 못해 받쳐 줄 틀과 부풀 자리가 필요해요. 습기와 열에 약해요.",
    use: "전기차 · 드론 · ESS",
    fill: 73,
  },
] as const;

const ATTRS = [
  { k: "good", t: "좋은 점" },
  { k: "bad", t: "약한 점" },
  { k: "use", t: "쓰이는 곳" },
  { k: "fill", t: "모듈 부피 가운데 셀" },
] as const;

function Art({ id }: { id: (typeof ROWS)[number]["id"] }) {
  return (
    <svg viewBox="0 0 220 170" className="bs-shape" aria-hidden="true">
      {id === "cyl" && (
        <g>
          <ellipse className="shade" cx="112" cy="152" rx="46" ry="9" />
          <path className="f2" d="M76 38 V142 A34 10 0 0 0 144 142 V38 Z" />
          <path className="hi" d="M84 44 V146 A34 10 0 0 0 96 150 V48 Z" />
          <path className="f3" d="M128 47 V150 A34 10 0 0 0 144 142 V38 Z" />
          <ellipse className="f1" cx="110" cy="38" rx="34" ry="10" />
          <path className="m2" d="M97 27 V36 A13 4 0 0 0 123 36 V27 Z" />
          <ellipse className="m1" cx="110" cy="27" rx="13" ry="4" />
        </g>
      )}
      {id === "pri" && (
        <g>
          <path className="shade" d="M36 144 L150 159 L182 148 L70 134 Z" />
          <path className="f2" d="M36 50 L150 64 V156 L36 142 Z" />
          <path className="f3" d="M150 64 L176 54 V146 L150 156 Z" />
          <path className="f1" d="M36 50 L62 40 L176 54 L150 64 Z" />
          <path className="hi" d="M46 58 L62 60 V138 L46 136 Z" />
          <g>
            <path className="m2" d="M54 40 V46 L71 48 V42 Z M71 42 L80 38.5 V44.5 L71 48 Z" />
            <path className="m1" d="M54 40 L63 36.5 L80 38.5 L71 42 Z" />
          </g>
          <g transform="translate(74 9)">
            <path className="m2" d="M54 40 V46 L71 48 V42 Z M71 42 L80 38.5 V44.5 L71 48 Z" />
            <path className="m1" d="M54 40 L63 36.5 L80 38.5 L71 42 Z" />
          </g>
        </g>
      )}
      {id === "pou" && (
        <g>
          <path className="shade" d="M30 142 L160 158 L200 146 L70 134 Z" />
          <path className="m1" d="M62 44 V24 H86 V48 Z" />
          <path className="m3" d="M128 54 V32 H152 V57 Z" />
          <path className="f3" d="M34 42 L182 60 L186 150 L36 134 Z" />
          <path className="f1" d="M30 40 L178 58 L182 148 L32 132 Z" />
          <path className="f2" d="M44 52 L166 67 L169 136 L46 122 Z" />
          <path className="hi" d="M54 58 L74 60 L76 122 L56 120 Z" />
        </g>
      )}
    </svg>
  );
}

export function CellShapes() {
  return (
    <figure className="bs-shapes">
      {/* 좁은 화면에서는 display가 바뀌므로 표 역할을 직접 적는다 */}
      <table role="table" aria-label="셀 모양 세 가지 비교">
        <thead role="rowgroup">
          <tr role="row">
            <td role="cell" className="x" />
            {ROWS.map((r) => (
              <th key={r.id} role="columnheader" scope="col">
                <Art id={r.id} />
                <b>{r.t}</b>
                <small>{r.w}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {ATTRS.map((a) => (
            <tr key={a.k} role="row" className={`a-${a.k}`}>
              <th role="rowheader" scope="row">
                {a.t}
              </th>
              {ROWS.map((r) => (
                <td key={r.id} role="cell">
                  <em aria-hidden="true">{r.t}</em>
                  {a.k === "fill" ? (
                    <span className="bar-w">
                      <b>{r.fill} %</b>
                      <span className="bar-t">
                        <i style={{ width: `${r.fill}%` }} />
                      </span>
                    </span>
                  ) : (
                    <span>{r[a.k]}</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>
        그림 3-1. 크기 비율은 실제와 달라요. 특징은 <Cite src={["D7"]} />, 부피 비율은 2020년 논문이 시판 전기차를 조사한 평균이라 요즘 팩과는 다를 수 있어요. 각형과 파우치형은 논문이 한 묶음으로 낸 값이라 숫자가 같아요. <Cite src={[109]} />
      </figcaption>
    </figure>
  );
}
