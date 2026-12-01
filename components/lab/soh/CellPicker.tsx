"use client";

/* 셀 고르기 — 분절 버튼(라디오 묶음). 색만이 아니라 이름과 눌림 상태로 구분 */
import { CELLS, CELL_COLOR, type CellId } from "./data";

export function CellPicker({ value, onChange, label, note }: { value: CellId; onChange: (id: CellId) => void; label: string; note?: (id: CellId) => string | null }) {
  return (
    <div className="soh-pick" role="radiogroup" aria-label={label}>
      {CELLS.map((c) => {
        const on = c.id === value;
        const n = note?.(c.id);
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={on}
            className={on ? "on" : undefined}
            style={{ ["--c" as string]: CELL_COLOR[c.id] }}
            onClick={() => onChange(c.id)}
            onKeyDown={(e) => {
              const i = CELLS.findIndex((x) => x.id === value);
              const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const nx = CELLS[(i + d + CELLS.length) % CELLS.length].id;
              onChange(nx);
              (e.currentTarget.parentElement?.querySelectorAll("button")[CELLS.findIndex((x) => x.id === nx)] as HTMLButtonElement | undefined)?.focus();
            }}
            tabIndex={on ? 0 : -1}
          >
            <i aria-hidden="true" />
            {c.id}
            {n && <small>{n}</small>}
          </button>
        );
      })}
    </div>
  );
}
