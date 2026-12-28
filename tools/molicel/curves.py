"""Molicel INR-18650-P28A 사양서의 방전 곡선 → data/basics/p28a.json (배터리 기초 2절)

PDF 안의 벡터 곡선 좌표를 축 눈금으로 환산한다(눈대중 아님). 값은 제조사 그래프를 그대로 읽은 것이고 직접 잰 것이 아니다.
받은 곳: rosebatteries.com/hubfs/INR18650P28A-V2-80093.pdf (E-One Moli Energy 사양서, 판매처 게시본)
실행: python3 -I tools/molicel/curves.py <PDF>
"""
import json
import sys
from pathlib import Path

import numpy as np
import pdfplumber

page = pdfplumber.open(sys.argv[1]).pages[0]
X0, X300 = 370.505, 388.08  # 0 · 300 mAh 눈금
RED, GRN, BLU, MAG, ORG, SKY = (1, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 1), (1, 0.4, 0), (0, 0.8, 1)
PLOTS = {
    "amp": ((254.7, 301.7), (260, 320), {"2.8": GRN, "10": BLU, "20": (0,), "30": MAG}),
    "temp": ((403.65, 450.7), (410, 470), {"23": BLU, "0": MAG, "-20": SKY, "-40": ORG}),
}


def color(c):
    return tuple(round(float(v), 1) for v in (c if isinstance(c, (tuple, list)) else (c,)))


out = {}
for key, ((y5, y3), (a, b), want) in PLOTS.items():
    per_v = (y3 - y5) / 2
    out[key] = {}
    for name, col in want.items():
        hit = [o for o in page.curves if a < o["top"] < b and len(o["pts"]) > 100 and color(o["stroking_color"]) == tuple(float(v) for v in col)]
        assert len(hit) == 1, (key, name, len(hit))
        q = np.array([(x - X0) / (X300 - X0) * 300 for x, _ in hit[0]["pts"]])
        v = np.array([5 - (y - y5) / per_v for _, y in hit[0]["pts"]])
        if q[0] > q[-1]:
            q, v = q[::-1], v[::-1]
        end = float(q.max())
        assert abs(v[-1] - 2.5) < 0.03, (key, name, v[-1])
        g = [*range(50, int(end), 50), end]
        out[key][name] = {"end": round(end), "pts": [[round(x), round(float(np.interp(x, q, v)), 3)] for x in g]}
        print(key, name, "끝", round(end), "| 1500 mAh", round(float(np.interp(1500, q, v)), 2), "V")
(Path(__file__).resolve().parents[2] / "data/basics/p28a.json").write_text(json.dumps(out, separators=(",", ":")))
