"""rc.css의 색 상수(밝은 바탕 전용)를 다크 모드 값으로 옮긴 덮어쓰기 규칙을 만든다.
   python3 scripts/gen-dark-rc.py  →  app/dark.css의 '자동 생성' 구간을 바꿔 쓴다.
   rc.css 색을 바꾸면 다시 돌린다. 값 표(MAP)는 여기서만 고친다."""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "app/rc.css", ROOT / "app/dark.css"

# 글자 · 선(밝은 바탕에 맞춘 진한 색 → 남색 바탕에서 4.5:1 이상인 밝은 색)
INK = {
    "#0f766e": "#5fd4c4", "#b42318": "#ff8f80", "#8a4b00": "#f0b45c", "#3552c8": "#9db4ff",
    "#6b3a00": "#f3c27a", "#1d6f66": "#6fdccf", "#7a4d00": "#f3c56b", "#2b3fa8": "#a9bcff",
    "#172033": "#e8ecf4", "#11544d": "#7fe0d3", "#b4432c": "#ff9a80", "#3b5bdb": "#8fb0ff",
    "#2e3b5c": "#aab6cc", "#c2410c": "#ff7a45", "#c26a00": "#f0a040",
}
# 면(옅은 바탕 → 어두운 바탕). 진한 색 면(#3b5bdb 위 흰 글자 등)은 그대로 둔다
SURF = {
    "#fff": "var(--rc-panel)", "#ffffff": "var(--rc-panel)",
    "#e3f7f4": "#10302c", "#fff4e0": "#33270f", "#fff1d6": "#33270f", "#fff1e0": "#33220f", "#fff6e2": "#2a2410",
    "#fdecc8": "#3a2a0c", "#fdecec": "#3a1a1c", "#eef2ff": "#1a2540", "#e6ecff": "#1e2a4a", "#dfe6ff": "#22305a",
    "#fafbfe": "#111829", "#fbfcff": "#141c2c", "#f7f9ff": "#16203a", "#f3f6fd": "#141c2c", "#eef3fc": "#0f1627",
    "#eef6ff": "#15233d", "#eef1f6": "#1d2638", "#e3e8f1": "#2a3550", "#dde3ee": "#2a3550", "#cdd5e3": "#3a4660",
    "#d4f4ef": "#123a35", "#bfede7": "#1d5a52", "#c4f0ea": "#134640", "#d7eeea": "#1a3a36", "#a9bbfd": "#5b74c8",
    "#e6ebf3": "#263042", "#c9d5fe": "#334a80",
    "rgba(255, 255, 255, 0.92)": "rgba(20, 28, 44, 0.92)", "rgba(255, 255, 255, 0.9)": "rgba(20, 28, 44, 0.9)",
    "rgba(255, 255, 255, 0.72)": "rgba(20, 28, 44, 0.8)", "rgba(255, 255, 255, 0.6)": "rgba(20, 28, 44, 0.7)",
    "rgba(243, 247, 255, 0.94)": "rgba(13, 19, 32, 0.94)", "rgba(243, 247, 255, 0)": "rgba(13, 19, 32, 0)",
    "rgba(23, 32, 51, 0.18)": "rgba(201, 209, 223, 0.25)",
}
# 같은 선택자라도 상황이 다른 것: 마스크(흰색 = 보임)는 건드리지 않는다
SKIP = {".rc-flow-reveal"}
# 밝아진 글자색 · 링크색 면 위의 흰 글자 → 남색 글자
CHIP_BG = ("var(--ism-color-foreground)", "var(--rc-link)")

def sub(v, table):
    out = v
    for k in sorted(table, key=len, reverse=True):
        out = re.sub(re.escape(k) + r"(?![0-9a-fA-F])", table[k], out, flags=re.I)
    return out

css = re.sub(r"/\*.*?\*/", "", SRC.read_text(), flags=re.S)
rules = []
# @media 블록 안 규칙도 평평하게 읽는다(인쇄 · 좁은 화면 규칙은 화면 다크에도 그대로 겹쳐 적용)
for m in re.finditer(r"([^{}@]+)\{([^{}]*)\}", css):
    sel = " ".join(m.group(1).split())
    if not sel or sel.startswith(("from", "to")) or re.match(r"^[\d.]+%", sel) or sel in SKIP:
        continue
    decls, body = [], m.group(2)
    chip = any(b in body for b in CHIP_BG) and re.search(r"(^|;)\s*color:\s*#fff\b", body)
    for d in body.split(";"):
        if ":" not in d:
            continue
        p, v = (x.strip() for x in d.split(":", 1))
        if p.startswith("--"):
            continue
        if p == "color" and chip and v.lower() == "#fff":
            decls.append("color: #0d1320")
            continue
        table = INK if p in ("color", "stroke") else ({**SURF, **INK} if p == "fill" else SURF)
        if p == "fill" and v.lower() in ("#fff", "#ffffff"):
            table = {"#fff": "var(--rc-panel)", "#ffffff": "var(--rc-panel)"}
        if p == "stroke" and v.lower() == "#fff":
            nv = "var(--rc-panel)"
        elif p in ("color", "fill", "stroke", "background", "background-color", "box-shadow") or p.startswith("border"):
            nv = sub(v, table)
        else:
            continue
        if nv != v:
            decls.append(f"{p}: {nv}")
    if decls:
        pre = ", ".join(f'[data-theme="dark"] {s.strip()}' for s in sel.split(","))
        rules.append(f"{pre} {{ {'; '.join(decls)}; }}")

block = "/* ── 자동 생성: scripts/gen-dark-rc.py (rc.css 색 상수 → 다크 값) — 손으로 고치지 말 것 ── */\n" + "\n".join(rules) + "\n/* ── 자동 생성 끝 ── */"
txt = OUT.read_text()
txt = re.sub(r"/\* ── 자동 생성:.*?자동 생성 끝 ── \*/", lambda _: block, txt, flags=re.S) if "자동 생성 끝" in txt else txt.replace("\n/* ── 주제 페이지 · 소개(.rc) ── */", "\n" + block + "\n\n/* ── 주제 페이지 · 소개(.rc) ── */", 1)
OUT.write_text(txt)
print(len(rules), "rules")
