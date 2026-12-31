"""NASA B0005의 충전 한 번 + 이어진 방전 한 번 → data/basics/charge.json (배터리 기초 2절)

받은 곳은 build.py와 같다(github.com/XiuzeZhou/RUL@26f12968 datasets/NASA).
- 2번째 충전을 쓴다: 첫 충전은 반쯤 찬 셀에서 시작해서, 끝 전압까지 비운 뒤 처음 채우는 것이 2번째다.
- 충전의 끝은 전류가 원본 설명서의 기준(20 mA) 아래로 처음 내려간 때. 방전은 부하가 걸린 동안만.
- Ah · Wh는 원본 시간 간격 그대로 적분(사다리꼴)한 뒤 60초 간격으로 줄인다. 전압은 단자 전압, 온도는 셀에서 잰 값.
- 점 = [초, 전압 V, 전류 A, 누적 Ah, 셀 온도 °C, 누적 Wh]
실행: python3 -I tools/nasa/charge.py <NASA .mat 폴더>
"""
import json
import sys
from pathlib import Path

import numpy as np
import scipy.io as sio


def run(d, a, b):
    t, v, i, c = (np.asarray(d[k], float)[a:b] for k in ("Time", "Voltage_measured", "Current_measured", "Temperature_measured"))
    t, i = t - t[0], np.abs(i)
    dt = np.diff(t)
    ah = np.concatenate([[0], np.cumsum((i[1:] + i[:-1]) / 2 * dt)]) / 3600
    p = v * i
    wh = np.concatenate([[0], np.cumsum((p[1:] + p[:-1]) / 2 * dt)]) / 3600
    keep, nxt = [], 0.0
    for k, ti in enumerate(t):
        if ti >= nxt or k == len(t) - 1:
            keep.append(k)
            nxt = ti + 60
    pts = [[round(float(t[k])), round(float(v[k]), 3), round(float(i[k]), 3), round(float(ah[k]), 4), round(float(c[k]), 1), round(float(wh[k]), 3)] for k in keep]
    return t, v, pts, round(float(ah[-1]), 3), round(float(wh[-1]), 2)


cyc = sio.loadmat(Path(sys.argv[1]) / "B0005.mat", simplify_cells=True)["B0005"]["cycle"]
n = [k for k, c in enumerate(cyc) if c["type"] == "charge"][1]
chg, dis = cyc[n]["data"], cyc[n + 1]["data"]
assert cyc[n + 1]["type"] == "discharge"
i, t = np.asarray(chg["Current_measured"], float), np.asarray(chg["Time"], float)
a = int(np.where(i > 1)[0][0])
b = int(np.where((i < 0.02) & (t > 3600))[0][0]) + 1
tc, vc, pc, ac, wc = run(chg, a, b)
on = np.where(np.abs(np.asarray(dis["Current_measured"], float)) > 1)[0]
_, _, pd, ad, wd = run(dis, int(on[0]), int(on[-1]) + 1)
# 전류를 걸기 직전과 직후의 단자 전압 — 겉보기 내부 저항 = 떨어진 전압 ÷ 전류
dv, di, dt_ = (np.asarray(dis[k], float) for k in ("Voltage_measured", "Current_measured", "Time"))
k0, k1 = int(on[0]) - 1, int(on[0])
assert abs(di[k0]) < 0.01
load = {"v0": round(float(dv[k0]), 3), "v1": round(float(dv[k1]), 3), "i": round(float(abs(di[k1])), 3), "s": round(float(dt_[k1] - dt_[k0]))}
cv = float(tc[np.where(vc >= 4.2)[0][0]])
# 실험이 언제부터 언제까지, 방전을 몇 번 했는지와 주변 온도
day = lambda c: "%04d-%02d-%02d" % tuple(int(x) for x in np.asarray(c["time"], float)[:3])
test = {"from": day(cyc[0]), "to": day(cyc[-1]), "discharges": sum(c["type"] == "discharge" for c in cyc), "ambient": int(chg["ambient_temperature"]) if "ambient_temperature" in chg else int(cyc[n]["ambient_temperature"])}
out = {"cell": "B0005", "ratedAh": 2.0, "test": test, "cvAt": round(cv), "load": load, "charge": {"pts": pc, "ah": ac, "wh": wc}, "discharge": {"pts": pd, "ah": ad, "wh": wd, "capacity": round(float(dis["Capacity"]), 4)}}
dst = Path(__file__).resolve().parents[2] / "data/basics/charge.json"
dst.write_text(json.dumps(out, separators=(",", ":")))
k = min(range(len(pc)), key=lambda q: abs(pc[q][0] - cv))
print(load, load["v0"] - load["v1"], (load["v0"] - load["v1"]) / load["i"])
print("CV", cv / 60, "분, 그때", pc[k][3] / ac, "| 충전", pc[-1][0] / 60, ac, wc, "| 방전", pd[-1][0] / 60, ad, out["discharge"]["capacity"], wd, "효율", wd / wc, len(pc), len(pd))
for f in (0.9, 0.8, 0.5, 0.2, 0.1, 0.05):
    q = min(pd, key=lambda r: abs(1 - r[3] / ad - f)); print(f, q)
