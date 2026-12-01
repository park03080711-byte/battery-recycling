/* 18650 셀 분해도 — 왜 용량이 줄고 저항이 커지나. 번호는 오른쪽 목록과 짝.
   노화 원리는 문헌 [106] Vetter 2005 · [107] Birkl 2017, 무릎점은 [53] Attia 2022. 모양은 구조를 보이기 위한 그림(축척 아님). */
import { Cite } from "@/components/rc/Cite";

const INK = "#172033";
const SUB = "#5e6678";

function Badge({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g className="soh-xb">
      <circle cx={x} cy={y} r="12" fill={INK} />
      <text x={x} y={y + 5.5} textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">
        {n}
      </text>
    </g>
  );
}

export function CellExploded() {
  // 젤리롤에서 풀려 나온 네 겹: y 위치와 모양
  const sheet = (y: number, fill: string, stroke: string, dash?: string) => (
    <path d={`M300 ${y} L470 ${y - 26} L470 ${y - 8} L300 ${y + 18} Z`} fill={fill} stroke={stroke} strokeWidth="1" strokeDasharray={dash} />
  );
  return (
    <div className="soh-x">
      <figure className="soh-x-fig">
        <svg viewBox="0 0 600 300" role="img" aria-labelledby="soh-x-t">
          <title id="soh-x-t">18650 원통형 셀을 캔 · 젤리롤(양극 · 분리막 · 음극) · 전해액 · 캡으로 펼친 분해도와, 노화가 일어나는 네 곳</title>
          <defs>
            <pattern id="soh-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" stroke="#9aa3b5" strokeWidth="1" />
            </pattern>
            <clipPath id="soh-zoom">
              <circle cx="420" cy="62" r="46" />
            </clipPath>
          </defs>

          {/* 조립 축 */}
          <line x1="12" y1="150" x2="592" y2="150" stroke={SUB} strokeWidth="0.8" strokeDasharray="10 3 2 3" />

          {/* 캔 */}
          <path d="M40 92 L140 92 A12 58 0 0 1 140 208 L40 208 A12 58 0 0 1 40 92 Z" fill="url(#soh-hatch)" stroke={INK} strokeWidth="1.3" />
          <ellipse cx="140" cy="150" rx="12" ry="58" fill="#fff" stroke={INK} strokeWidth="1.3" />
          <text x="90" y="232" textAnchor="middle" className="soh-x-lb">
            캔 · 음극 단자
          </text>
          {/* 치수: 길이 65 · 지름 18 (조립 상태 기준) */}
          <g stroke={SUB} strokeWidth="0.9">
            <line x1="28" y1="258" x2="152" y2="258" />
            <line x1="28" y1="252" x2="28" y2="264" />
            <line x1="152" y1="252" x2="152" y2="264" />
            <line x1="16" y1="92" x2="16" y2="208" />
            <line x1="10" y1="92" x2="22" y2="92" />
            <line x1="10" y1="208" x2="22" y2="208" />
          </g>
          <text x="90" y="276" textAnchor="middle" className="soh-x-dim">
            65 mm
          </text>
          <text x="12" y="84" className="soh-x-dim">
            ⌀18
          </text>

          {/* 젤리롤 */}
          <path d="M190 100 L280 100 A10 50 0 0 1 280 200 L190 200 A10 50 0 0 1 190 100 Z" fill="#fff" stroke={INK} strokeWidth="1.3" />
          <ellipse cx="280" cy="150" rx="10" ry="50" fill="#fff" stroke={INK} strokeWidth="1.3" />
          <path d="M280 150 m0 -6 a4 6 0 1 1 -1 12 a6 12 0 1 1 2 -24 a8 20 0 1 1 -2 40 a9 30 0 1 1 1 -58" fill="none" stroke={SUB} strokeWidth="0.9" />
          <text x="236" y="232" textAnchor="middle" className="soh-x-lb">
            젤리롤
          </text>

          {/* 풀려 나온 네 겹 */}
          {sheet(118, "#3a4256", INK)}
          {sheet(140, "#eef1f6", SUB, "3 2")}
          {sheet(162, "#2b2b2b", INK)}
          {sheet(184, "#eef1f6", SUB, "3 2")}
          <line x1="280" y1="118" x2="300" y2="118" stroke={SUB} strokeWidth="0.8" />
          <line x1="280" y1="184" x2="300" y2="202" stroke={SUB} strokeWidth="0.8" />
          <g className="soh-x-tag">
            <line x1="470" y1="101" x2="486" y2="101" />
            <text x="490" y="105">
              양극
            </text>
            <line x1="470" y1="124" x2="486" y2="124" />
            <text x="490" y="128">
              분리막
            </text>
            <line x1="470" y1="145" x2="486" y2="145" />
            <text x="490" y="149">
              음극
            </text>
          </g>

          {/* 전해액 */}
          {[
            [214, 82],
            [232, 70],
            [252, 84],
          ].map(([x, y]) => (
            <path key={x} d={`M${x} ${y - 9} C${x + 5} ${y - 2} ${x + 6} ${y + 4} ${x} ${y + 5} C${x - 6} ${y + 4} ${x - 5} ${y - 2} ${x} ${y - 9} Z`} fill="#dfe9f7" stroke="#2e6a99" strokeWidth="1" />
          ))}
          <text x="232" y="52" textAnchor="middle" className="soh-x-lb">
            전해액
          </text>

          {/* 캡 */}
          <path d="M556 128 L576 128 A5 22 0 0 1 576 172 L556 172 A5 22 0 0 1 556 128 Z" fill="#fff" stroke={INK} strokeWidth="1.3" />
          <rect x="576" y="140" width="10" height="20" rx="2" fill="#fff" stroke={INK} strokeWidth="1.3" />
          <text x="568" y="196" textAnchor="middle" className="soh-x-lb">
            캡
          </text>

          {/* 확대: 음극 흑연 입자와 SEI */}
          <line x1="392" y1="146" x2="404" y2="106" stroke={INK} strokeWidth="0.9" strokeDasharray="2 2" />
          <circle cx="420" cy="62" r="46" fill="#fff" stroke={INK} strokeWidth="1.3" />
          <g clipPath="url(#soh-zoom)">
            <rect x="372" y="92" width="100" height="20" fill="#b8743a" />
            {[
              [392, 78, 15, 10],
              [428, 72, 17, 12],
              [460, 82, 13, 9],
              [406, 46, 13, 9],
              [446, 40, 14, 10],
            ].map(([x, y, rx, ry], i) => (
              <g key={i}>
                <ellipse cx={x} cy={y} rx={rx + 3.5} ry={ry + 3.5} fill="#c9a8e8" opacity="0.55" />
                <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#2b2b2b" />
              </g>
            ))}
            {[
              [384, 66],
              [420, 60],
              [452, 70],
              [440, 86],
              [400, 34],
            ].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" fill="#e0a100" />
            ))}
          </g>
          <text x="472" y="24" className="soh-x-note">
            음극 확대
          </text>

          <Badge x={364} y={26} n={1} />
          <line x1="374" y1="32" x2="392" y2="62" stroke={INK} strokeWidth="0.9" />
          <Badge x={318} y={100} n={2} />
          <Badge x={196} y={48} n={3} />
          <Badge x={318} y={214} n={4} />
          <line x1="326" y1="205" x2="344" y2="166" stroke={INK} strokeWidth="0.9" />
        </svg>
        <figcaption>
          그림 2. 18650 = 지름 18 mm · 길이 65 mm. 젤리롤은 양극 · 분리막 · 음극을 겹쳐 만 것이에요. 그림은 구조를 보이기 위한 것으로 축척이 맞지 않아요. 확대 그림의 보라 테두리가 SEI, 노란 점이 갇힌 리튬.
        </figcaption>
      </figure>
      <ol className="soh-x-list">
        <li>
          <b>SEI가 두꺼워진다</b>
          <span>
            음극 표면의 막이 충방전마다 조금씩 자라며 리튬을 붙잡아 둬요. 오갈 리튬이 줄어 <em>용량이 줄어요</em>. 가장 흔한 노화예요. <Cite src={[106, 107]} />
          </span>
        </li>
        <li>
          <b>양극 입자가 갈라진다</b>
          <span>
            부풀고 줄기를 반복하며 입자에 금이 가고 금속이 녹아 나와, 리튬을 받아 줄 자리가 줄어요(<em>용량↓</em>). <Cite src={[106, 107]} />
          </span>
        </li>
        <li>
          <b>전해액이 분해된다</b>
          <span>
            분해 산물이 막과 가스가 되어 이온이 지나는 길을 좁혀요. <em>내부 저항</em>이 커지는데, 4에서 보는 Re · Rct가 바로 이것이에요. <Cite src={[106]} />
          </span>
        </li>
        <li>
          <b>리튬이 금속으로 쌓인다</b>
          <span>
            빠른 충전이나 추위에 음극이 리튬을 다 못 받으면 표면에 금속으로 쌓여요. 한번 시작되면 감소가 빨라지는 <em>무릎점</em>의 원인 중 하나예요. <Cite src={[53, 106]} />
          </span>
        </li>
      </ol>
    </div>
  );
}
