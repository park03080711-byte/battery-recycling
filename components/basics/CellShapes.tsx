/* 셀 모양 세 가지 — 겉을 열어 속의 층이 보이는 그림(tools/cells). 층의 색은 그림 1-1과 같다. 크기 비율은 실제와 다르다. */
import { Cite } from "@/components/rc/Cite";
import SIZE from "@/data/basics/cells.json";

const ROWS = [
  {
    id: "cyl",
    t: "원통형",
    w: "금속 통에 둘둘 말아 넣기",
    good: "통이 안쪽 압력을 잘 버티고 부풀지 않아요. 만들기 쉽고 값이 싸요.",
    bad: "둥글어서 나란히 놓으면 사이가 비어요. 대신 그 틈으로 식힐 수 있어요.",
    use: "공구 · 노트북 · 전기자전거",
  },
  {
    id: "pri",
    t: "각형",
    w: "네모난 금속 상자",
    good: "면끼리 맞닿아 빈틈 없이 쌓을 수 있어요.",
    bad: "넓은 옆면이 부풀어서 양쪽에서 눌러 묶어야 해요. 두꺼워서 가운데 열이 늦게 빠져요.",
    use: "전기차 · ESS",
  },
  {
    id: "pou",
    t: "파우치형",
    w: "얇은 필름 봉지",
    good: "금속 통이 없어 가볍고, 셀 자체의 공간 효율이 가장 높아요.",
    bad: "스스로 버티지 못해 받쳐 줄 틀과 부풀 자리가 필요해요. 습기와 열에 약해요.",
    use: "전기차 · 드론 · ESS",
  },
] as const;

const ATTRS = [
  { k: "good", t: "좋은 점" },
  { k: "bad", t: "약한 점" },
  { k: "use", t: "쓰이는 곳" },
] as const;

/* 그림에서 밖 → 안으로 드러나는 차례 */
const LAYERS = [
  { k: "cu", t: "구리박" },
  { k: "neg", t: "음극" },
  { k: "sep", t: "분리막" },
  { k: "pos", t: "양극" },
  { k: "al", t: "알루미늄박" },
] as const;

/* 세 그림을 같은 배율로 놓는다. 가장 넓은 그림이 칸을 채운다 */
const WIDE = Math.max(...ROWS.map((r) => SIZE[r.id][0]));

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
                <span className="pic">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/basics/cell-${r.id}.webp`} alt="" width={SIZE[r.id][0]} height={SIZE[r.id][1]} loading="lazy" style={{ width: `${(SIZE[r.id][0] / WIDE) * 100}%` }} />
                </span>
                <b>{r.t}</b>
                <small>{r.w}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr role="row" className="a-in">
            <th role="rowheader" scope="row">
              속의 층
            </th>
            <td role="cell" colSpan={3}>
              <ul className="lay">
                {LAYERS.map((l) => (
                  <li key={l.k} className={`l-${l.k}`}>
                    {l.t}
                  </li>
                ))}
              </ul>
              <span>
                셋 다 그림 1-1과 같은 층이에요. 원통형은 말고, 각형은 말거나 쌓고, 파우치형은 겹쳐 쌓아요.
              </span>
            </td>
          </tr>
          {ATTRS.map((a) => (
            <tr key={a.k} role="row" className={`a-${a.k}`}>
              <th role="rowheader" scope="row">
                {a.t}
              </th>
              {ROWS.map((r) => (
                <td key={r.id} role="cell">
                  <em aria-hidden="true">{r.t}</em>
                  <span>{r[a.k]}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>
        그림 3-1. 속이 보이도록 겉을 열어 그린 개념도예요. 크기 비율과 층의 두께는 실제와 달라요. 특징은 <Cite src={["D7", 109]} />에서 정리했어요.
      </figcaption>
    </figure>
  );
}
