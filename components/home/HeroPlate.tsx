/* 첫 화면 배경판 — 밝은 청백색 스튜디오, 궤도 고리, 떠도는 원소 타일 (코드로 직접 그림)
   셀 본체는 Blender로 직접 렌더한 21700 절개 셀 이미지(.hx-cell, public/hero)이고,
   고리의 앞쪽 반은 셀 위에 겹치는 HeroRingFront가 그린다.
   움직임은 거의 느껴지지 않을 정도로: 느린 줌인 · 흐르는 반사광 · 입자 부유
   (화면 밖이거나 탭이 숨겨지면 Hero가 [data-off]를 붙여 모두 멈춘다) */

/* 떠도는 원소 타일 — 재활용이 되찾는 유가금속(주제 03: 리튬 · 니켈 · 코발트).
   장식이지만 "다시 자원으로"라는 제목과 같은 말을 한다 */
const elements = [
  { x: 1000, y: 286, sym: "Li", no: 3, name: "리튬", c: "#2BB594" },
  { x: 1296, y: 432, sym: "Ni", no: 28, name: "니켈", c: "#6f8bb3" },
  { x: 1012, y: 676, sym: "Co", no: 27, name: "코발트", c: "#E0527E" },
];
const dust = [
  { x: 1330, y: 250, r: 5, c: "#F2B8C6" },
  { x: 1300, y: 760, r: 6, c: "#9fd9c9" },
  { x: 1420, y: 640, r: 5, c: "#c6d3e6" },
];

/* 궤도 고리 — 뒤쪽 반은 배경판에, 앞쪽 반은 셀 위 덮개판(HeroRingFront)에 그린다 */
const RING = { cx: 1150, cy: 510, rx: 560, ry: 104, transform: "rotate(-9 1150 510)" };

export default function HeroPlate() {
  /* 성능: 흐림 필터가 든 큰 판은 한 번만 그리고, 움직이는 것은 따로 떼어 낸 가벼운 층에서만 움직인다.
     느린 줌은 SVG 안이 아니라 감싼 div(.hx-push)의 transform으로 걸어 GPU가 합성하게 한다. */
  return (
    <div className="hx-bg" aria-hidden="true">
      <div className="hx-push">
        {/* 정지층: 하늘 · 빛 · 바닥 그림자 · 고리 뒤쪽 */}
        <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="hxSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F4F7FB" />
              <stop offset=".55" stopColor="#E6EDF6" />
              <stop offset="1" stopColor="#D8E2EE" />
            </linearGradient>
            <radialGradient id="hxGlow" cx=".53" cy=".42" r=".45">
              <stop offset="0" stopColor="#fff" stopOpacity=".95" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="hxRing" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset=".3" stopColor="#fff" stopOpacity=".95" />
              <stop offset=".55" stopColor="#9fbde0" stopOpacity=".55" />
              <stop offset=".8" stopColor="#fff" stopOpacity=".9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <filter id="hxBlur" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="34" />
            </filter>
          </defs>
          <rect width="1920" height="1080" fill="url(#hxSky)" />
          <rect width="1920" height="1080" fill="url(#hxGlow)" />
          {/* 바닥 그림자 */}
          <ellipse cx="1000" cy="905" rx="430" ry="46" fill="#284878" opacity=".10" filter="url(#hxBlur)" />
          {/* 셀을 관통하는 순환 고리(뒤쪽) */}
          <ellipse {...RING} fill="none" stroke="url(#hxRing)" strokeWidth="7" />
        </svg>

        {/* 흐르는 반사광(caustics) — 흐림은 이 층 안에서 한 번 그려지고, 층 전체가 옆으로 미끄러진다 */}
        <div className="hx-caustic">
          <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <defs>
              <filter id="hxBlurC" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="34" />
              </filter>
            </defs>
            <g filter="url(#hxBlurC)">
              <ellipse cx="880" cy="880" rx="190" ry="40" fill="#8fd6c4" opacity=".35" />
              <ellipse cx="1130" cy="870" rx="160" ry="34" fill="#f3a9bd" opacity=".30" />
              <ellipse cx="1010" cy="900" rx="120" ry="26" fill="#ffffff" opacity=".9" />
            </g>
          </svg>
        </div>

        {/* 움직이는 층: 떠도는 원소 타일(Li · Ni · Co)과 고리의 반사광 — 필터가 없어 다시 그리기가 가볍다 */}
        <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
          {dust.map((p, i) => (
            <circle
              key={i}
              className="hx-float"
              cx={p.x}
              cy={p.y}
              r={p.r}
              fill={p.c}
              opacity=".7"
              style={{ animationDuration: `${10 + i * 2.5}s`, animationDelay: `${-i * 1.7}s` }}
            />
          ))}
          {elements.map((e, i) => (
            <g key={e.sym} className="hx-float hx-el" style={{ animationDuration: `${11 + i * 2}s`, animationDelay: `${-i * 2.2}s` }}>
              <rect x={e.x} y={e.y} width="62" height="70" rx="11" className="hx-el-tile" />
              <rect x={e.x + 9} y={e.y + 10} width="6" height="6" rx="3" fill={e.c} />
              <text x={e.x + 52} y={e.y + 18} textAnchor="end" className="hx-el-no">
                {e.no}
              </text>
              <text x={e.x + 31} y={e.y + 47} textAnchor="middle" className="hx-el-sym">
                {e.sym}
              </text>
              <text x={e.x + 31} y={e.y + 62} textAnchor="middle" className="hx-el-name">
                {e.name}
              </text>
            </g>
          ))}
          <ellipse
            className="hx-ring-shine"
            {...RING}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="160 2100"
          />
        </svg>
      </div>
    </div>
  );
}

/** 셀 이미지 위에 겹쳐 고리의 앞쪽 반만 그린다 (배경판과 같은 좌표·같은 줌) */
export function HeroRingFront() {
  return (
    <div className="hx-fg" aria-hidden="true">
      <div className="hx-push">
        <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="hxRingF" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset=".3" stopColor="#fff" stopOpacity=".95" />
              <stop offset=".55" stopColor="#9fbde0" stopOpacity=".55" />
              <stop offset=".8" stopColor="#fff" stopOpacity=".9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <clipPath id="hxRingFrontClip">
              <rect x="0" y={RING.cy} width="1920" height="700" transform={RING.transform} />
            </clipPath>
          </defs>
          <g className="hx-ring-wrap" clipPath="url(#hxRingFrontClip)">
            <ellipse {...RING} fill="none" stroke="url(#hxRingF)" strokeWidth="7" />
            <ellipse className="hx-ring-shine" {...RING} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="160 2100" />
          </g>
        </svg>
      </div>
    </div>
  );
}
