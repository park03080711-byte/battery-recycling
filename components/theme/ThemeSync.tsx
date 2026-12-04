"use client";
/* 페이지를 옮기거나(클라이언트 이동), 기기 설정이 바뀌거나, 버튼을 누르면 화면 모드를 다시 적용한다 */
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { THEME_EVENT, applyTheme } from "./theme";

export function ThemeSync() {
  const path = usePathname();
  useEffect(() => {
    applyTheme(path);
    const on = () => applyTheme(location.pathname);
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", on);
    window.addEventListener(THEME_EVENT, on);
    window.addEventListener("storage", on);
    return () => {
      mq.removeEventListener("change", on);
      window.removeEventListener(THEME_EVENT, on);
      window.removeEventListener("storage", on);
    };
  }, [path]);
  return null;
}
