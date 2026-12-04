"""밝은 바탕 전용 색 상수를 다크 모드 값으로 옮긴 덮어쓰기 규칙을 만든다.
   python3 scripts/gen-dark.py  →  app/dark.css의 '자동 생성' 구간을 바꿔 쓴다. 원본 CSS 색을 바꾸면 다시 돌린다.

   값 정하는 순서
   1) 손으로 고른 표(INK · SURF) — 자주 쓰는 색은 여기서 정한다
   2) 표에 없으면 계산(OKLab) — 글자 · 선은 남색 면(#141c2c) 위 5:1이 될 때까지 밝게,
      옅은 면은 같은 색상(hue)으로 어둡게, 이미 진하거나 이미 밝은 글자색은 그대로
   선택자에 [data-theme="dark"]만 붙여 원본보다 한 단계 세게 만든다. @media(화면 폭)는 그대로 감싸고, 인쇄 규칙은 뺀다."""
import math, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "app/dark.css"
SOURCES = ["app/globals.css", "app/hero.css", "app/rc.css", "app/lab/lab.css", "app/lab/sim.css", "app/lab/control-room/control.css", "app/lab/recovery-value/value.css", "app/lab/remaining-life/soh.css"]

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
}
# 같은 선택자라도 상황이 다른 것: 마스크(흰색 = 보임)는 건드리지 않는다
SKIP = {".rc-flow-reveal", ".pl-board", ".pl-esp .pl-t, .pl-esp .pl-v", ".pl-esp .pl-s", ".pl-esp .pl-s.dim"}  # 관제실 ESP32 보드: 어두운 판 + 밝은 글자 그대로
# 밝아진 글자색 · 링크색 면 위의 흰 글자 → 남색 글자
CHIP_BG = ("var(--cta)", "var(--ink)", "var(--ism-color-foreground)", "var(--rc-link)", "var(--soh-ink)", "var(--cr-ink)", "var(--rv-ink)")
# 큰 남색 면(흰 글자)은 뒤집지 않고 dark.css에서 한 단계 밝은 남색 면으로 둔다
CHIP_SKIP = {".rv-chems button.on .rv-chem-top"}
PANEL = (20, 28, 44)
INK_REF = (38, 46, 62)  # 글자 기준 바탕: 남색 면보다 한 단계 밝은 옅은 색 바탕(단계 알약 등)까지 여유 있게


# ── 색 계산 ──
def hex2rgb(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def lin(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def delin(c):
    c = max(0.0, min(1.0, c))
    return round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))


def to_oklab(rgb):
    r, g, b = (lin(x) for x in rgb)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


def from_oklab(L, a, b):
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return tuple(delin(x) for x in (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s))


def lum(rgb):
    r, g, b = (lin(x) for x in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    x, y = lum(a), lum(b)
    return (max(x, y) + 0.05) / (min(x, y) + 0.05)


def hexs(rgb):
    return "#" + "".join(f"{v:02x}" for v in rgb)


def ink(rgb):
    """글자 · 선: 남색 면 위 5:1이 될 때까지 같은 색상으로 밝게"""
    if ratio(rgb, INK_REF) >= 5.0:
        return None
    L, a, b = to_oklab(rgb)
    while L < 0.98:
        L += 0.01
        out = from_oklab(L, a * 0.92, b * 0.92)
        if ratio(out, INK_REF) >= 5.0:
            return hexs(out)
    return "#e8ecf4"


NAV = to_oklab(PANEL)


def surf(rgb):
    """옅은 면 → 같은 색상의 어두운 면(무채색이면 남색 기운). 진한 면은 그대로"""
    L, a, b = to_oklab(rgb)
    c = math.hypot(a, b)
    if L < 0.8 or c > 0.075:  # 진하거나 채도 높은 색(그래프 채움 · 강조)은 그대로
        return None
    w = max(0.0, 1 - c / 0.04)
    Ld = 0.225 + (1 - L) * 0.9
    return hexs(from_oklab(Ld, a * 0.9 + NAV[1] * w, b * 0.9 + NAV[2] * w))


def line(rgb):
    """옅은 테두리 · 구분선 → 어두운 선"""
    L, a, b = to_oklab(rgb)
    c = math.hypot(a, b)
    if L < 0.7 or c > 0.06:
        return None
    w = max(0.0, 1 - c / 0.04)
    return hexs(from_oklab(0.33 + (1 - L) * 0.5, a * 0.8 + NAV[1] * w, b * 0.8 + NAV[2] * w))


def map_color(tok, role):
    t = tok.lower()
    m = re.match(r"rgba?\(([^)]*)\)", t)
    if m:
        v = [float(x) for x in re.split(r"[\s,/]+", m.group(1).strip()) if x]
        rgb, al = tuple(int(x) for x in v[:3]), (v[3] if len(v) > 3 else 1)
        if role == "shadow":
            return None
        if rgb == (255, 255, 255) and role in ("surf", "line"):
            return f"rgba(20, 28, 44, {al:g})" if role == "surf" else f"rgba(201, 209, 223, {min(1, al * 0.6):g})"
        if rgb in ((23, 32, 51), (15, 23, 42)) and role in ("line", "surf", "ink") and al < 0.45:  # 옅은 잉크(구분선 · 그늘)만. 진한 덮개는 그대로
            return f"rgba(201, 209, 223, {min(1, al * 1.6):g})"
        if rgb == (243, 247, 255):
            return f"rgba(13, 19, 32, {al:g})"
        if al >= 0.99:
            out = map_color(hexs(rgb), role)
            return out
        return None
    if role == "ink":
        return INK.get(t) or ink(hex2rgb(t))
    if role == "surf":
        return SURF.get(t) or surf(hex2rgb(t))
    if role == "line":
        return SURF.get(t) if t in ("#e6ebf3", "#c9d5fe") else line(hex2rgb(t))
    if role == "shadow":
        return SURF.get(t) if t == "#c9d5fe" else None
    return None


def sub(v, role):
    def rep(m):
        out = map_color(m.group(0), role)
        return out or m.group(0)

    return re.sub(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)", rep, v)


# ── CSS 읽기(중첩 @media 유지) ──
def parse(css):
    """[(media 또는 None, 선택자, 본문)] — @media print · @keyframes · @supports 밖 규칙만"""
    out, i, media = [], 0, None
    stack = []
    buf = ""
    while i < len(css):
        ch = css[i]
        if ch == "{":
            head = buf.strip()
            buf = ""
            if head.startswith("@"):
                stack.append(head)
            else:
                j = css.index("}", i)
                body = css[i + 1 : j]
                ctx = [s for s in stack]
                if not any(s.startswith(("@keyframes", "@media print", "@font-face")) for s in ctx):
                    med = next((s for s in reversed(ctx) if s.startswith("@media")), None)
                    out.append((med, head, body))
                i = j
        elif ch == "}":
            if stack:
                stack.pop()
            buf = ""
        else:
            buf += ch
        i += 1
    return out


def role_of(p):
    if p == "color":
        return "ink"
    if p in ("stroke", "outline-color", "text-decoration-color", "caret-color", "accent-color"):
        return "ink"
    if p in ("background", "background-color"):
        return "surf"
    if p.startswith("border") or p.startswith("outline"):
        return "line"
    if p == "box-shadow":
        return "shadow"
    return None


def gen_rules(path):
    css = re.sub(r"/\*.*?\*/", "", (ROOT / path).read_text(), flags=re.S)
    rules = []
    for med, sel, body in parse(css):
        sel = " ".join(sel.split())
        if not sel or sel in SKIP or re.match(r"^(from|to|[\d.]+%)", sel):
            continue
        chip = sel not in CHIP_SKIP and any(b in body for b in CHIP_BG) and re.search(r"(^|;)\s*color:\s*#fff\b", body)
        decls = []
        for d in body.split(";"):
            if ":" not in d:
                continue
            p, v = (x.strip() for x in d.split(":", 1))
            if p.startswith("--"):
                continue
            lv = v.lower()
            if p == "color" and chip and lv == "#fff":
                decls.append("color: #0d1320")
                continue
            if p == "fill":
                # 채움: 흰 채움은 면(점 표식 속), 옅은 색은 면, 진한 색은 글자로 본다
                if lv in ("#fff", "#ffffff"):
                    nv = "var(--rc-panel)"
                elif re.fullmatch(r"#[0-9a-f]{3,6}", lv) and (lv in SURF or surf(hex2rgb(lv))):
                    nv = sub(v, "surf")
                else:
                    nv = sub(v, "ink")
            elif p == "stroke" and lv in ("#fff", "#ffffff"):
                nv = "var(--rc-panel)"
            elif p == "color" and lv in ("#fff", "#ffffff"):
                continue
            else:
                r = role_of(p)
                if not r:
                    continue
                nv = sub(v, r)
            if nv != v:
                decls.append(f"{p}: {nv}")
        if decls:
            pre = ", ".join(f'[data-theme="dark"] {s.strip()}' for s in sel.split(","))
            rule = f"{pre} {{ {'; '.join(decls)}; }}"
            rules.append(f"{med} {{ {rule} }}" if med else rule)
    return rules



# ── 실험실 그림(SVG)의 인라인 색 ── 컴포넌트가 fill="#…" · stroke="#…"로 직접 칠한 색을 속성 선택자로 바꾼다
#    (JS 상수로 넘겨도 결국 속성으로 그려지므로 잡힌다. style={{ fill }}은 못 잡으므로 CSS 변수를 쓴다)
SVG_SRC = ROOT / "components/lab"
SVG_SKIP_DIRS = {"rig3d"}  # 3D(WebGL)는 따로


def svg_rules():
    cols = set()
    for f in SVG_SRC.rglob("*.ts*"):
        if SVG_SKIP_DIRS & set(f.parts):
            continue
        cols |= {c.lower() for c in re.findall(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])", f.read_text())}
    rules = []
    scope = '[data-theme="dark"] .rc.lab svg'
    for c in sorted(cols):
        rgb = hex2rgb(c)
        if c in ("#fff", "#ffffff"):
            rules.append(f'{scope} [fill="{c}" i]:not(text):not(tspan) {{ fill: var(--rc-panel); }}')
            rules.append(f'{scope} [stroke="{c}" i] {{ stroke: var(--rc-panel); }}')
            continue
        s, k, l = SURF.get(c) or surf(rgb), INK.get(c) or ink(rgb), line(rgb) if to_oklab(rgb)[0] >= 0.7 else None
        if s:
            rules.append(f'{scope} [fill="{c}" i]:not(text):not(tspan), {scope} [stop-color="{c}" i] {{ fill: {s}; stop-color: {s}; }}')
        if k:
            rules.append(f'{scope} text[fill="{c}" i], {scope} tspan[fill="{c}" i] {{ fill: {k}; }}')
            if not s:
                rules.append(f'{scope} [fill="{c}" i]:not(text):not(tspan) {{ fill: {k}; }}')
        if l or k:
            rules.append(f'{scope} [stroke="{c}" i] {{ stroke: {l or k}; }}')
    return rules

parts = []
total = 0
for src in SOURCES:
    rs = gen_rules(src)
    total += len(rs)
    parts.append(f"/* {src} — {len(rs)}곳 */\n" + "\n".join(rs))
sv = svg_rules()
total += len(sv)
parts.append(f"/* components/lab SVG 인라인 색 — {len(sv)}곳 */\n" + "\n".join(sv))
block = "/* ── 자동 생성: scripts/gen-dark.py (밝은 바탕 색 상수 → 다크 값) — 손으로 고치지 말 것 ── */\n" + "\n".join(parts) + "\n/* ── 자동 생성 끝 ── */"
txt = OUT.read_text()
txt = re.sub(r"/\* ── 자동 생성:.*?자동 생성 끝 ── \*/", lambda _: block, txt, flags=re.S)
OUT.write_text(txt)
print(total, "rules")
