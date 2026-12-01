"""NASA 배터리 노화 데이터(B0005 · B0006 · B0007 · B0018) → data/lab/nasa-soh.json

원본: NASA Ames Prognostics Data Repository, "Battery Data Set" (Saha & Goebel, 2007)
받은 곳: github.com/XiuzeZhou/RUL  datasets/NASA  (원본 .mat 그대로 담긴 사본, 커밋 26f12968)

실행: python3 tools/nasa/build.py <NASA .mat 폴더>
- 용량은 원본 discharge.Capacity(Ah) 그대로. SOH = 용량 / 정격 2.0 Ah (원본의 수명 끝 기준이 정격의 70%).
- 임피던스(Re · Rct)는 방전 k번째 뒤에 잰 값을 그 방전 회차에 붙인다(같은 회차에 두 번 잰 것은 평균).
- 방전 곡선은 첫 회 · 가운데 · 마지막 회만, 부하가 걸린 동안을 30초 간격으로 줄인다.
"""
import datetime as dt
import json
import sys
from pathlib import Path

import numpy as np
import scipy.io as sio

CELLS = {"B0005": 2.7, "B0006": 2.5, "B0007": 2.2, "B0018": 2.5}  # 방전 끝 전압(V), 원본 README
RATED = 2.0


def when(v):
    y, mo, d, h, mi, s = v
    return dt.datetime(int(y), int(mo), int(d), int(h), int(mi)) + dt.timedelta(seconds=float(s))


def curve(c, step=30.0):
    """부하(2 A)가 걸린 동안만 — 끝 전압에 닿아 부하를 뗀 뒤 전압이 되돌아오는 구간은 뺀다"""
    t = np.asarray(c["data"]["Time"], float)
    v = np.asarray(c["data"]["Voltage_measured"], float)
    on = np.where(np.abs(np.asarray(c["data"]["Current_measured"], float)) > 1.0)[0]
    t, v = t[: on[-1] + 1], v[: on[-1] + 1]
    out, nxt = [], 0.0
    for ti, vi in zip(t, v):
        if ti >= nxt:
            out.append([round(float(ti)), round(float(vi), 3)])
            nxt = ti + step
    if out[-1][0] != round(float(t[-1])):
        out.append([round(float(t[-1])), round(float(v[-1]), 3)])
    return out


def build(src: Path):
    cells = []
    for cid, cutoff in CELLS.items():
        cyc = sio.loadmat(src / f"{cid}.mat", simplify_cells=True)[cid]["cycle"]
        dis, imp, k = [], {}, 0
        for c in cyc:
            if c["type"] == "discharge":
                k += 1
                dis.append(c)
            elif c["type"] == "impedance" and k >= 1:
                imp.setdefault(k, []).append((float(np.real(c["data"]["Re"])), float(np.real(c["data"]["Rct"]))))
        cap = [round(float(np.atleast_1d(c["data"]["Capacity"])[0]), 4) for c in dis]
        ts = [when(c["time"]) for c in dis]
        rest = [0.0] + [round((ts[i] - ts[i - 1]).total_seconds() / 3600, 1) for i in range(1, len(ts))]
        amb = sorted({int(c["ambient_temperature"]) for c in cyc})
        eol = next((i + 1 for i, a in enumerate(cap) if a < RATED * 0.7), None)
        mid = len(dis) // 2
        cells.append(
            {
                "id": cid,
                "cutoffV": cutoff,
                "ambientC": amb,
                "start": ts[0].date().isoformat(),
                "end": ts[-1].date().isoformat(),
                "cap": cap,
                "restH": rest,
                "eol": eol,
                "imp": [[kk, round(np.mean([r[0] for r in v]) * 1000, 2), round(np.mean([r[1] for r in v]) * 1000, 2)] for kk, v in sorted(imp.items())],
                "curves": [{"cycle": i + 1, "pts": curve(dis[i])} for i in (0, mid, len(dis) - 1)],
            }
        )
    return {
        "source": "NASA Ames Prognostics Data Repository — Battery Data Set (B. Saha, K. Goebel, 2007)",
        "mirror": "github.com/XiuzeZhou/RUL@26f12968 datasets/NASA",
        "ratedAh": RATED,
        "eolFrac": 0.7,
        "chargeA": 1.5,
        "dischargeA": 2.0,
        "cells": cells,
    }


if __name__ == "__main__":
    out = build(Path(sys.argv[1]))
    dst = Path(__file__).resolve().parents[2] / "data" / "lab" / "nasa-soh.json"
    dst.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    for c in out["cells"]:
        print(c["id"], len(c["cap"]), "cycles · first", c["cap"][0], "· last", c["cap"][-1], "· EOL", c["eol"], "· imp", len(c["imp"]))
    print(dst, dst.stat().st_size, "bytes")
