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
            {/* 원통 음영: 위에서 아래로 밝음 → 어두움 */}
            <linearGradient id="soh-can" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8e98aa" />
              <stop offset="0.28" stopColor="#eef1f6" />
              <stop offset="0.55" stopColor="#c4cbd7" />
              <stop offset="1" stopColor="#6f7a8d" />
            </linearGradient>
            <linearGradient id="soh-roll" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8a5428" />
              <stop offset="0.3" stopColor="#e6b27c" />
              <stop offset="0.6" stopColor="#c4844a" />
              <stop offset="1" stopColor="#6e3f1c" />
            </linearGradient>
            <linearGradient id="soh-cap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9c7d2e" />
              <stop offset="0.3" stopColor="#f3e0a2" />
              <stop offset="0.6" stopColor="#d2b25e" />
              <stop offset="1" stopColor="#86691f" />
            </linearGradient>
            <radialGradient id="soh-can-in" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#3b4252" />
              <stop offset="1" stopColor="#7d8798" />
            </radialGradient>
            <clipPath id="soh-zoom">
              <circle cx="420" cy="62" r="46" />
            </clipPath>
          </defs>

          {/* 조립 축 */}
          <line x1="12" y1="150" x2="592" y2="150" stroke={SUB} strokeWidth="0.8" strokeDasharray="10 3 2 3" />

          {/* 캔 */}
          <path d="M40 92 L140 92 A12 58 0 0 1 140 208 L40 208 A12 58 0 0 1 40 92 Z" fill="url(#soh-can)" stroke={INK} strokeWidth="1.3" />
          <ellipse cx="140" cy="150" rx="12" ry="58" fill="url(#soh-can-in)" stroke={INK} strokeWidth="1.3" />
          <ellipse cx="140" cy="150" rx="9" ry="52" fill="none" stroke="#c4cbd7" strokeWidth="1" />
          <text x="62" y="86" textAnchor="middle" className="soh-x-pol">
            −
          </text>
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
          <path d="M190 100 L280 100 A10 50 0 0 1 280 200 L190 200 A10 50 0 0 1 190 100 Z" fill="url(#soh-roll)" stroke={INK} strokeWidth="1.3" />
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="184" x2="274" y1={100 + f * 100} y2={100 + f * 100} stroke="#5a3214" strokeOpacity="0.25" strokeWidth="0.8" />
          ))}
          <ellipse cx="280" cy="150" rx="10" ry="50" fill="#eef1f6" stroke={INK} strokeWidth="1.3" />
          {/* 단면: 양극 · 분리막 · 음극이 번갈아 감긴 고리 */}
          {[44, 36, 28, 20, 12].map((ry, i) => (
            <ellipse key={ry} cx="280" cy="150" rx={(ry / 50) * 10} ry={ry} fill="none" stroke={i % 2 ? "#3a4256" : "#c27a3a"} strokeWidth="3" />
          ))}
          <ellipse cx="280" cy="150" rx="1.2" ry="5" fill={INK} />
          <text x="236" y="232" textAnchor="middle" className="soh-x-lb">
            젤리롤
          </text>

          {/* 풀려 나온 네 겹 */}
          {sheet(118, "#3a4256", INK)}
          {sheet(140, "#e6eef9", SUB, "3 2")}
          {sheet(162, "#2b2b2b", INK)}
          {sheet(184, "#e6eef9", SUB, "3 2")}
          {/* 집전체: 양극은 알루미늄박, 음극은 구리박 */}
          <path d="M300 118 L470 92 L470 96 L300 122 Z" fill="#c9ced8" />
          <path d="M300 162 L470 136 L470 140 L300 166 Z" fill="#c27a3a" />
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
          <path d="M556 128 L576 128 A5 22 0 0 1 576 172 L556 172 A5 22 0 0 1 556 128 Z" fill="url(#soh-cap)" stroke={INK} strokeWidth="1.3" />
          <rect x="576" y="140" width="10" height="20" rx="2" fill="url(#soh-cap)" stroke={INK} strokeWidth="1.3" />
          <text x="566" y="120" textAnchor="middle" className="soh-x-pol">
            +
          </text>
          <text x="592" y="196" textAnchor="end" className="soh-x-lb">
            캡 · 양극 단자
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
          그림 2. 18650 = 지름 18 mm · 길이 65 mm. 젤리롤은 양극 · 분리막 · 음극을 겹쳐 만 것이에요. 그림은 구조를 보이기 위한 것으로 축척이 맞지 않아요. 펼친 겹의 은색 띠는 양극의 알루미늄박, 구리색 띠는 음극의 구리박이에요. 확대 그림의 보라 테두리가 SEI, 노란 점이 갇힌 리튬.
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
