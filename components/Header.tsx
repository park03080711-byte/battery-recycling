"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { layers } from "@/data/layers";
import { topicBySlug, topicsByLayer } from "@/data/topics";
import { Logo } from "./Icons";
import HoverLink from "@/components/HoverLink";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const menu = [
  { href: "/about", label: "소개" },
  { href: "/basics/battery", label: "기초" },
  { href: "/anatomy", label: "해부도" },
  { href: "/topics#paths", label: "처리 경로", layer: "paths" },
  { href: "/topics#support", label: "지원 기술", layer: "support" },
  { href: "/topics#evaluation", label: "평가 · 설계", layer: "evaluation" },
  { href: "/lab", label: "실험실" },
  { href: "/references", label: "참고문헌" },
];

export default function Header({ refTotal }: { refTotal: number }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [atTop, setAtTop] = useState(true);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  // 메인 첫 화면은 자체 헤더가 있으므로 공통 헤더를 숨긴다
  const [onHero, setOnHero] = useState(isHome);

  // 메인에서는 풀페이지 컨테이너의 스크롤 위치(첫 섹션 여부)로 헤더 스타일을 바꾼다
  useEffect(() => {
    const onSection = (e: Event) => {
      const { dark, id } = (e as CustomEvent<{ dark: boolean; id: string }>).detail;
      setOnHero(id === "s-intro");
      // 좁은 화면에서는 패널 글이 헤더 아래로 지나가므로 첫 화면에서만 투명 처리
      setAtTop(dark && (id === "s-intro" || window.innerWidth > 900));
    };
    window.addEventListener("fp:section", onSection);
    return () => window.removeEventListener("fp:section", onSection);
  }, []);

  // Esc로 메가메뉴 · 모바일 메뉴 닫기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMegaOpen(false);
    setAtTop(true);
    setOnHero(pathname === "/");
  }, [pathname]);

  // 서브페이지: 짙은 머리 위에 있을 때만 투명
  useEffect(() => {
    if (isHome) return;
    const onScroll = () => setAtTop(window.scrollY < 200);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  // 투명(흰 글씨) 헤더는 머리가 짙은 페이지(해부도)에서만. 나머지는 모두 밝은 머리라 처음부터 흰 헤더
  const darkTop = pathname === "/anatomy";
  const overlay = atTop && !megaOpen && !mobileOpen && darkTop;
  const hidden = isHome && onHero && !mobileOpen;
  const cls = ["header", overlay ? "is-overlay" : "", megaOpen || mobileOpen ? "is-open" : "", hidden ? "is-hidden" : ""].join(" ");

  const currentTopic = pathname.startsWith("/topics/") ? topicBySlug(pathname.split("/")[2]) : undefined;
  const isActive = (m: (typeof menu)[number]) => {
    if (m.layer) {
      if (!currentTopic) return false;
      return m.layer === "evaluation" ? ["evaluation", "design"].includes(currentTopic.layer) : currentTopic.layer === m.layer;
    }
    if (m.href === "/lab") return pathname.startsWith("/lab");
    if (m.href.startsWith("/basics")) return pathname.startsWith("/basics");
    return pathname === m.href;
  };

  return (
    <>
      <a href="#main" className="skip-link">
        본문 바로가기
      </a>
      <header
        className={cls}
        style={{ viewTransitionName: "site-header" }}
        onMouseLeave={() => setMegaOpen(false)}
        onBlur={(e) => {
          // 키보드 포커스가 헤더 밖으로 나가면 메가메뉴를 닫는다
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMegaOpen(false);
        }}
      >
        <div className="header-inner">
          <Link href="/" className="logo" aria-label="RE:CELL 14 홈">
            <Logo />
            <span>
              RE:CELL 14
              <small>BATTERY AFTERLIFE</small>
            </span>
          </Link>

          <nav aria-label="주 메뉴">
            <ul className="gnb" onMouseEnter={() => setMegaOpen(true)}>
              {menu.map((m) => (
                <li key={m.label}>
                  <Link href={m.href} aria-current={isActive(m) ? "page" : undefined} onFocus={() => setMegaOpen(true)}>
                    {m.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header-util">
            <ThemeToggle />
            <button
              className="menu-btn"
              aria-label={mobileOpen ? "메뉴 닫기" : "전체 메뉴 열기"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              <span />
            </button>
          </div>
        </div>

        {/* 메가 메뉴 — 14개 주제 전체 */}
        <div className="mega" aria-hidden={!megaOpen}>
          <div className="mega-inner">
            <div className="mega-intro">
              <h2>
                폐배터리 활용방안
                <br />
                14개 주제
              </h2>
              <p>무엇을 할 것인가, 무엇이 있어야 가능한가, 좋은지 어떻게 판단하는가, 애초에 어떻게 만들 것인가.</p>
            </div>
            {layers.map((l) => (
              <div className="mega-col" key={l.id}>
                <h3 style={{ borderColor: l.color }}>
                  {l.title}
                  <span>{l.range}</span>
                </h3>
                {topicsByLayer(l.id).map((t) => (
                  <HoverLink key={t.slug} href={`/topics/${t.slug}`} tabIndex={megaOpen ? 0 : -1} onClick={() => setMegaOpen(false)}>
                    <em>{t.no}</em>
                    {t.title}
                  </HoverLink>
                ))}
              </div>
            ))}
          </div>
        </div>
      </header>

      {mobileOpen && (
        <nav className="mobile-nav" aria-label="전체 메뉴">
          <HoverLink href="/about"><em>—</em>소개</HoverLink>
          <HoverLink href="/basics/battery"><em>—</em>배터리 기초</HoverLink>
          <HoverLink href="/anatomy"><em>—</em>배터리팩 해부도</HoverLink>
          <HoverLink href="/topics"><em>—</em>14개 주제 한눈에</HoverLink>
          {layers.map((l) => (
            <div key={l.id}>
              <h3>{l.no}. {l.title}</h3>
              {topicsByLayer(l.id).map((t) => (
                <HoverLink key={t.slug} href={`/topics/${t.slug}`}>
                  <em>{t.no}</em>
                  {t.title}
                </HoverLink>
              ))}
            </div>
          ))}
          <h3>실험실</h3>
          <HoverLink href="/lab/ess-monitoring"><em>01</em>ESS 상태진단 실험</HoverLink>
          <HoverLink href="/lab/virtual-esp32"><em>02</em>가상 ESP32 실험대</HoverLink>
          <HoverLink href="/lab/control-room"><em>03</em>관제실</HoverLink>
          <HoverLink href="/lab/remaining-life"><em>04</em>잔존수명 진단실</HoverLink>
          <HoverLink href="/lab/recovery-value"><em>05</em>회수 가치 계산실</HoverLink>
          <h3>자료</h3>
          <HoverLink href="/references"><em>—</em>참고문헌 {refTotal}편</HoverLink>
        </nav>
      )}
    </>
  );
}
