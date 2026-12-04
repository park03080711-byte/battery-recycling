"use client";
/* 기기 설정이 바뀌거나, 버튼을 누르거나, 다른 탭에서 바꾸면 화면 모드를 다시 적용한다 */
import { useEffect } from "react";
import { THEME_EVENT, applyTheme } from "./theme";

export function ThemeSync() {
  useEffect(() => {
    applyTheme();
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", applyTheme);
    window.addEventListener(THEME_EVENT, applyTheme);
    window.addEventListener("storage", applyTheme);
    return () => {
      mq.removeEventListener("change", applyTheme);
      window.removeEventListener(THEME_EVENT, applyTheme);
      window.removeEventListener("storage", applyTheme);
    };
  }, []);
  return null;
}
