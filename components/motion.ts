/* 페이지 전환 설정 (React <ViewTransition>, Next 16 App Router) — 지원하지 않는 브라우저는 그냥 바뀐다.
   · morph: 주제 카드의 번호 · 제목이 주제 페이지 머리로 이어진다 (design-isms 효과 60 · 89)
     이전 · 다음 주제로 밀려 갈 때(nav-forward/back)는 제목도 페이지와 함께 밀리도록 따로 떼지 않는다.
   · slide: 이전 · 다음 주제 이동의 방향 (CSS는 globals.css의 ::view-transition-*) */
const dir = { "nav-forward": "none", "nav-back": "none", default: "auto" } as const;
export const morph = { share: "t-morph", enter: dir, exit: dir } as const;

const way = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" } as const;
export const slide = { enter: way, exit: way, default: "none" } as const;
