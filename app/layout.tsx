import type { Metadata, Viewport } from "next";
import Header from "@/components/Header";
import { refTotal } from "@/data/references";
import { ThemeSync } from "@/components/theme/ThemeSync";
import { THEME_INIT } from "@/components/theme/theme";
/* Pretendard 가변 글꼴(v1.3.9, SIL OFL 1.1)을 사이트에서 직접 제공한다. 글자 범위별로 나뉜 파일이라 페이지에 쓰인 글자 묶음만 받는다. */
import "./fonts/pretendard/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import "./hero.css";
import "./anatomy.css";
import "./rc.css";
/* 다크 모드 덮어쓰기 — 맨 마지막에 둔다 */
import "./dark.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://battery-recycling-xi.vercel.app"),
  title: {
    default: "RE:CELL 14 — 폐배터리 활용방안 14개 주제",
    template: "%s | RE:CELL 14",
  },
  description:
    `재제조·재사용·재활용부터 이력관리, 전과정평가, 분해를 고려한 설계까지. 국내외 문헌 ${refTotal}편을 바탕으로 정리한 폐배터리 활용방안 14개 주제 소개 사이트 (학생 과제).`,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0b3f8c" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1320" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* 화면 모드(자동 · 밝게 · 어둡게)를 첫 페인트 전에 건다 — 번쩍임 방지 */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        {/* 메인 첫 화면 등장 애니메이션의 준비 상태를 첫 페인트 전에 건다.
            JS·WAAPI가 없거나 움직임 줄이기 설정이면 붙지 않아 완성 상태로 바로 보인다. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var d=document.documentElement;if(location.pathname!=='/')return;if(!('animate' in Element.prototype))return;if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('pre');setTimeout(function(){d.classList.remove('pre')},4000);})();",
          }}
        />
      </head>
      <body>
        <ThemeSync />
        <Header refTotal={refTotal} />
        {children}
      </body>
    </html>
  );
}
