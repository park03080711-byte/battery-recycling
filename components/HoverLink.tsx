"use client";

/* 화면에 보이기만 해도 미리 받지 않고, 마우스를 올리거나 · 초점을 주거나 · 손가락을 댔을 때만 미리 받는 링크.
   메뉴 · 푸터 · 카드처럼 링크가 많이 모인 곳에 쓴다(Next 기본 Link는 보이는 링크의 페이지를 모두 미리 받아,
   메인 하나를 열 때 14개 주제 페이지 데이터 약 1.5 MB를 받았다). */
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<typeof Link>, "prefetch" | "href"> & { href: string };

export default function HoverLink({ href, onMouseEnter, onFocus, onTouchStart, ...rest }: Props) {
  const router = useRouter();
  const warm = () => router.prefetch(href);
  return (
    <Link
      {...rest}
      href={href}
      prefetch={false}
      onMouseEnter={(e) => {
        warm();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
    />
  );
}
