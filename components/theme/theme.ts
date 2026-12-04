/* 화면 모드 — 자동(기기 설정) · 밝게 · 어둡게. 고른 값은 이 브라우저에 기억한다.
   아직 어두운 색을 다 맞추지 않은 페이지(DARK_OFF)는 어떤 설정이어도 밝게 둔다 — 반쯤 어두운 화면을 보이지 않기 위해. */
export type ThemePref = "auto" | "light" | "dark";
export const THEME_KEY = "rc-theme";
export const THEME_EVENT = "rc-theme";
/** 다크 모드 2 · 3부 전까지 밝게 고정: 홈, 실험실 */
export const DARK_OFF = "^/$|^/lab(/|$)";

/** 첫 페인트 전에 <head>에서 실행 — 번쩍임 방지 */
export const THEME_INIT = `(function(){try{var d=document.documentElement,p=localStorage.getItem('${THEME_KEY}');if(p!=='light'&&p!=='dark')p='auto';var dk=p==='dark'||(p==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);var off=new RegExp('${DARK_OFF}').test(location.pathname);d.setAttribute('data-theme-pref',p);d.setAttribute('data-theme',dk&&!off?'dark':'light');}catch(e){}})();`;

export function readPref(): ThemePref {
  try {
    const p = localStorage.getItem(THEME_KEY);
    return p === "light" || p === "dark" ? p : "auto";
  } catch {
    return "auto";
  }
}

export function applyTheme(pathname: string) {
  const d = document.documentElement;
  const p = readPref();
  const dk = p === "dark" || (p === "auto" && typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches);
  const off = new RegExp(DARK_OFF).test(pathname);
  d.setAttribute("data-theme-pref", p);
  d.setAttribute("data-theme", dk && !off ? "dark" : "light");
}

export function setPref(p: ThemePref) {
  try {
    if (p === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, p);
  } catch {
    /* 기억 못 해도 이번 화면에는 적용 */
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}
