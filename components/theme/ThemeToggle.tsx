"use client";
/* 헤더의 화면 모드 버튼 — 누를 때마다 자동 → 밝게 → 어둡게 */
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { DARK_OFF, THEME_EVENT, readPref, setPref, type ThemePref } from "./theme";

const NEXT: Record<ThemePref, ThemePref> = { auto: "light", light: "dark", dark: "auto" };
const NAME: Record<ThemePref, string> = { auto: "자동(기기 설정)", light: "밝게", dark: "어둡게" };
const sub = (cb: () => void) => {
  window.addEventListener(THEME_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(THEME_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

function Icon({ p }: { p: ThemePref }) {
  if (p === "light")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" />
      </svg>
    );
  if (p === "dark")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 3.8v16.4A8.2 8.2 0 0 0 12 3.8Z" className="fill" />
    </svg>
  );
}

export function ThemeToggle() {
  const pref = useSyncExternalStore(sub, readPref, () => "auto" as ThemePref);
  const path = usePathname();
  const off = new RegExp(DARK_OFF).test(path);
  const label = `화면 모드: ${NAME[pref]} — 누르면 ${NAME[NEXT[pref]]}${off ? " (이 페이지는 아직 밝게만 보여요)" : ""}`;
  return (
    <button type="button" className="theme-btn" data-pref={pref} onClick={() => setPref(NEXT[pref])} aria-label={label} title={label}>
      <Icon p={pref} />
    </button>
  );
}
