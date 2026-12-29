/* 막대 — 채운 쪽과 남은 쪽의 색을 직접 정한다. 브라우저 기본 막대는 다크 테마에서 남은 쪽이 갈색으로 떠 보인다 */
import type { CSSProperties, InputHTMLAttributes } from "react";

export function Range({ className = "", min = 0, max = 100, value, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  const a = Number(min),
    b = Number(max);
  const k = b > a ? (Number(value) - a) / (b - a) : 0;
  return <input type="range" className={`bs-rg ${className}`.trim()} min={min} max={max} value={value} style={{ "--k": k } as CSSProperties} {...p} />;
}
