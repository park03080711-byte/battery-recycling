import type { Metadata } from "next";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "페이지를 찾을 수 없습니다",
};

const links = [
  { href: "/", label: "홈", sub: "첫 화면에서 다시 시작" },
  { href: "/topics", label: "주제 한눈에", sub: "14개 주제를 네 갈래로" },
  { href: "/lab", label: "실험실", sub: "LAB 01 실측 · LAB 02 모의실험 · LAB 03 관제실" },
  { href: "/references", label: "참고문헌", sub: "검증한 문헌 목록" },
];

export default function NotFound() {
  return (
    <>
      <main id="main">
        <PageHead
          crumbs={[{ href: "/", label: "홈" }, { label: "없는 주소" }]}
          en="404"
          name="없는 주소"
          title="페이지를 찾을 수 없습니다"
          tag="주소가 바뀌었거나 잘못 입력된 것 같아요. 아래에서 가려던 곳을 골라 주세요."
          art={{ src: "/sub/404.webp", w: 1126, h: 400 }}
          no="404"
          rows={[{ k: "상태", v: "없는 주소" }]}
        />
        <div className="container">
          <ul className="nf-links">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>
                  <b>{l.label}</b>
                  <span>{l.sub}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </>
  );
}
