"""메인 '네 층위' 패널의 3D 그림 — 칸마다 주인공 물체 하나 (Blender 5 / bpy, 코드로 직접 만듦 · 외부 모델 · AI 이미지 없음).

A 처리 경로: 받침대 위 다 쓴 팩 하나에서 네 갈래 길이 섬 넷으로 갈라져 올라감 (업사이클링 길만 점선)
B 지원 기술: 3단 열린 선반, 칸마다 05 진단기 · 06 방화함 · 07 로봇 팔 · 08 전해액 통 · 09 QR 태그 · 10 인증 도장
C 평가:     계단처럼 올라가는 3D 막대 셋 — 11 탄소 구름 · 12 동전 더미 · 13 화물선 섬, 위로 이어지는 선 끝에 노란 구슬
D 설계:     도면 위에서 위로 분해된 팩 — 받침 트레이 → 큰 셀 여섯 → 버스바 · 띠 → 클립 → 뚜껑, 모서리 점선 안내선
좌표는 03 재활용 지도와 같은 도식 좌표 (u 오른쪽 아래, v 왼쪽 아래, z 위). 재질은 지도와 같은 팔레트에 층위색 하나를 더한다.
"""
import math, sys, os
import bpy, bmesh
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "rc"))
sys.path.insert(0, os.path.join(HERE, "..", "anatomy"))
import plant as PL
import scene as S
from plant import box, cyl, L, hexlin

P = S.P


def mats():
    M = PL.mats()
    M["ni_l"] = P("ni_l", hexlin("#7FE0C6"), rough=0.3, coat=0.4)
    M["rose"] = P("rose", hexlin("#E58AAA"), rough=0.3, coat=0.4)
    M["gold"] = P("gold", hexlin("#E9B95A"), metal=0.35, rough=0.3, coat=0.3)
    M["paper"] = P("paper", hexlin("#F3EAD6"), rough=0.75)
    M["grid"] = P("grid", hexlin("#D8C49A"), rough=0.7)
    M["cloud"] = P("cloud", hexlin("#EEF2F8"), rough=0.6, sss=0.1)
    M["sun"] = P("ysun", hexlin("#F5C400"), rough=0.3, emit=(hexlin("#FFD54A"), 2.0))
    M["led"] = P("led", hexlin("#39C6B6"), rough=0.3, emit=(hexlin("#5CF0DE"), 4.0))
    M["red"] = P("redb", hexlin("#E5484D"), rough=0.35)
    return M


def sphere(r, u, v, z, m, seg=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    me = bpy.data.meshes.new("sph")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return S.obj_from(me, L(u, v, z), m, "sph")


def rbox(du, dv, dz, u, v, z, m, rot, bevel=0.03):
    """회전한 상자 (중심 기준). rot는 Blender (x, y, z) 회전"""
    return S.obj_from(S.box_mesh(dv, du, dz, bevel=bevel, seg=3), L(u, v, z), m, "rbox", rot)


def seg_line(a, b, r, m, dash=0.16, gap=0.12):
    """a → b 점선 (짧은 원통 토막)"""
    a, b = Vector(L(*a)), Vector(L(*b))
    d = b - a
    n = d.length
    k = d.normalized()
    q = k.to_track_quat("Z", "Y").to_euler()
    t = 0.0
    while t < n:
        e = min(n, t + dash)
        c = a + k * ((t + e) / 2)
        S.obj_from(S.cyl_mesh(r, e - t, 10), tuple(c), m, "dash", tuple(q))
        t = e + gap


def rod(a, b, r, m):
    a, b = Vector(L(*a)), Vector(L(*b))
    d = b - a
    q = d.normalized().to_track_quat("Z", "Y").to_euler()
    return S.obj_from(S.cyl_mesh(r, d.length, 16), tuple((a + b) / 2), m, "rod", tuple(q))


# ───────────────────────── A 처리 경로 ─────────────────────────
def build_paths(M):
    # 받침대 + 다 쓴 팩
    cyl(1.05, 0.32, 1.3, 1.3, 0, M["body2"])
    cyl(1.12, 0.05, 1.3, 1.3, 0.32, M["ni"])
    box(1.5, 0.95, 0.36, 1.3, 1.3, 0.37, M["navy"], bevel=0.05)
    box(1.3, 0.12, 0.02, 1.3, 1.3, 0.73, M["teal"], bevel=0)
    for du in (-0.5, 0.5):
        cyl(0.07, 0.06, 1.3 + du, 1.3 - 0.3, 0.73, M["amber"], seg=16)
    root = (1.3, 1.3, 0.78)
    isl = [  # (u, v, z) 섬 중심 — 왼쪽 · 오른쪽을 번갈아 올라감
        (0.05, 1.75, 1.75),
        (1.85, 0.0, 2.75),
        (-0.55, 1.0, 3.75),
        (1.2, -0.75, 4.75),
    ]
    for i, (u, v, z) in enumerate(isl):
        cyl(0.8, 0.16, u, v, z - 0.16, M["body"])
        cyl(0.84, 0.04, u, v, z - 0.2, M["ni"])
        if i < 3:
            rod(root, (u, v, z - 0.2), 0.045, M["teal"])
        else:
            seg_line(root, (u, v, z - 0.2), 0.045, M["teal"])
    # ① 재제조: 팩 + 바꿔 끼우는 모듈(호박색, 위로 들림)
    u, v, z = isl[0]
    box(0.9, 0.62, 0.22, u, v, z, M["navy"], bevel=0.04)
    for k in range(3):
        box(0.24, 0.5, 0.1, u - 0.28 + k * 0.28, v, z + 0.22, M["body2"], bevel=0.02)
    box(0.24, 0.5, 0.16, u + 0.28, v, z + 0.62, M["amber"], bevel=0.03)
    # ② 재사용: ESS 캐비닛 + 초록 등
    u, v, z = isl[1]
    box(0.62, 0.46, 0.95, u, v, z, M["body"], bevel=0.04)
    for k in range(4):
        box(0.5, 0.012, 0.03, u, v + 0.235, z + 0.25 + k * 0.14, M["navy2"], bevel=0)
    box(0.08, 0.012, 0.08, u + 0.18, v + 0.236, z + 0.8, M["led"], bevel=0)
    cyl(0.1, 0.05, u - 0.12, v, z + 0.95, M["ni"], seg=20)
    # ③ 재활용: 깔때기 + 결정 더미 (니켈 · 코발트 · 망간 · 리튬)
    u, v, z = isl[2]
    cyl(0.34, 0.36, u - 0.12, v - 0.1, z + 0.18, M["steel"], r2=0.13)
    cyl(0.12, 0.18, u - 0.12, v - 0.1, z, M["steel"])
    for (du, dv, s, m, rz) in [(0.28, 0.22, 0.17, "ni", 0.4), (0.42, 0.0, 0.13, "co", 1.1), (0.15, 0.4, 0.12, "mn", 0.2),
                               (0.4, 0.38, 0.1, "li", 0.8), (0.05, 0.25, 0.1, "ni", 1.6)]:
        rbox(s, s, s * 1.3, u + du, v + dv, z + s * 0.65, M[m], (0.3, 0.2, rz), bevel=0.015)
    # ④ 업사이클링: 플라스크(청록 액체) + 양극 분말 더미
    u, v, z = isl[3]
    cyl(0.2, 0.42, u - 0.12, v, z, M["body"], seg=32)
    cyl(0.17, 0.22, u - 0.12, v, z + 0.02, M["liquid"], seg=32)
    cyl(0.08, 0.2, u - 0.12, v, z + 0.42, M["body"], seg=24)
    cyl(0.3, 0.16, u + 0.28, v + 0.18, z, M["blue_l"], r2=0.05)


# ───────────────────────── B 지원 기술 ─────────────────────────
def build_support(M):
    """앞에서 뒤로 높아지는 3단 진열대 — 칸마다 물체 둘 (가리는 것 없이 모두 보임)"""
    W, D = 2.9, 1.12
    steps = []
    for k in range(3):
        v = 1.15 - k * D
        top = 0.34 + k * 0.92
        box(W, D, top, 0, v, 0, M["body"] if k % 2 == 0 else M["body2"], bevel=0.03)
        box(W + 0.02, 0.05, 0.05, 0, v + D / 2 - 0.02, top - 0.05, M["blue"], bevel=0.01)
        steps.append((v, top))
    a, b = -0.7, 0.7
    v, z = steps[2]  # 맨 뒤 · 맨 위: 05 진단기 · 06 방화함
    box(0.62, 0.42, 0.42, a - 0.1, v, z, M["body"], bevel=0.04)
    box(0.012, 0.3, 0.24, a + 0.212, v, z + 0.1, M["screen"], bevel=0)
    box(0.44, 0.012, 0.24, a - 0.1, v + 0.212, z + 0.1, M["screen"], bevel=0)
    cyl(0.12, 0.46, a + 0.38, v + 0.12, z, M["navy"], seg=24)
    cyl(0.125, 0.06, a + 0.38, v + 0.12, z + 0.3, M["teal"], seg=24)
    PL.poly_pipe([(a + 0.1, v + 0.15, z + 0.36), (a + 0.3, v + 0.15, z + 0.62), (a + 0.38, v + 0.12, z + 0.46)], 0.018, M["amber"])
    box(0.7, 0.5, 0.46, b - 0.08, v, z, M["navy"], bevel=0.04)
    box(0.72, 0.52, 0.07, b - 0.08, v, z + 0.2, M["amber"], bevel=0.01)
    cyl(0.035, 0.5, b + 0.42, v + 0.2, z + 0.08, M["body"], seg=12)
    sphere(0.065, b + 0.42, v + 0.2, z + 0.08, M["red"])
    v, z = steps[1]  # 가운데: 07 로봇 팔 · 08 전해액 통
    cyl(0.2, 0.1, a, v, z, M["navy"])
    cyl(0.08, 0.42, a, v, z + 0.1, M["body"], seg=20)
    sphere(0.1, a, v, z + 0.55, M["blue"])
    rod((a, v, z + 0.55), (a + 0.36, v + 0.02, z + 0.86), 0.05, M["body"])
    sphere(0.07, a + 0.36, v + 0.02, z + 0.86, M["blue"])
    rod((a + 0.36, v + 0.02, z + 0.86), (a + 0.52, v + 0.04, z + 0.64), 0.04, M["body"])
    box(0.14, 0.05, 0.12, a + 0.53, v, z + 0.52, M["amber"], bevel=0.01)
    box(0.14, 0.05, 0.12, a + 0.53, v + 0.09, z + 0.52, M["amber"], bevel=0.01)
    cyl(0.25, 0.52, b - 0.12, v, z, M["blue"])
    cyl(0.26, 0.04, b - 0.12, v, z + 0.16, M["navy2"])
    cyl(0.26, 0.04, b - 0.12, v, z + 0.38, M["navy2"])
    cyl(0.07, 0.05, b - 0.05, v + 0.1, z + 0.52, M["navy2"], seg=16)
    cyl(0.26, 0.18, b + 0.38, v + 0.2, z, M["bm"], r2=0.04)
    v, z = steps[0]  # 맨 앞 · 아래: 09 QR 태그 · 10 인증 도장
    box(0.56, 0.05, 0.56, a - 0.05, v + 0.1, z, M["body"], bevel=0.02)
    pat = [0b1110111, 0b1010101, 0b1110111, 0b0001000, 0b1101011, 0b0110110, 0b1011101]
    for r_, row in enumerate(pat):
        for c_ in range(7):
            if row >> (6 - c_) & 1:
                box(0.055, 0.012, 0.055, a - 0.05 - 0.18 + c_ * 0.06, v + 0.13, z + 0.1 + (6 - r_) * 0.06, M["navy"], bevel=0)
    box(0.26, 0.26, 0.05, a + 0.38, v - 0.1, z, M["navy"], bevel=0.01)
    for k in range(4):
        box(0.03, 0.06, 0.012, a + 0.29 + k * 0.06, v + 0.05, z, M["gold"], bevel=0)
        box(0.03, 0.06, 0.012, a + 0.29 + k * 0.06, v - 0.25, z, M["gold"], bevel=0)
    rbox(0.5, 0.64, 0.02, b - 0.05, v - 0.05, z + 0.01, M["body2"], (0, 0, math.radians(8)), bevel=0.005)
    for k in range(4):
        box(0.3, 0.02, 0.005, b - 0.1, v - 0.2 + k * 0.1, z + 0.025, M["steel"], bevel=0)
    cyl(0.18, 0.05, b + 0.12, v + 0.18, z + 0.02, M["gold"], seg=40)
    cyl(0.12, 0.012, b + 0.12, v + 0.18, z + 0.07, M["amber"], seg=40)


# ───────────────────────── C 평가 ─────────────────────────
def build_eval(M):
    box(3.7, 1.5, 0.12, 0, 0, 0, M["body2"], bevel=0.04)
    cols = [(-1.15, 1.25), (0.0, 2.15), (1.15, 3.2)]
    for u, h in cols:
        box(0.78, 0.78, h, u, 0, 0.12, M["body"], bevel=0.04)
        box(0.8, 0.8, 0.05, u, 0, 0.12 + h, M["rose"], bevel=0.015)
    tops = [(u, 0.17 + h) for u, h in cols]
    # 11 탄소 구름 + 잎
    u, z = tops[0]
    for (du, dv, dz, r) in [(0, 0, 0.18, 0.2), (-0.17, 0.08, 0.14, 0.15), (0.17, -0.05, 0.13, 0.15), (0.05, 0.12, 0.3, 0.13), (-0.06, -0.14, 0.12, 0.12)]:
        sphere(r, u + du, dv, z + dz, M["cloud"])
    rbox(0.22, 0.12, 0.03, u + 0.24, 0.24, z + 0.05, M["ni"], (0.3, 0.1, 0.6), bevel=0.01)
    # 12 동전 더미 둘
    u, z = tops[1]
    for k in range(6):
        cyl(0.17, 0.055, u - 0.1 + (k % 2) * 0.012, -0.08, z + k * 0.058, M["gold"], seg=40)
    for k in range(3):
        cyl(0.17, 0.055, u + 0.2, 0.18, z + k * 0.058, M["gold"], seg=40)
    # 13 화물선이 뜬 섬
    u, z = tops[2]
    cyl(0.36, 0.06, u, 0, z, M["blue_l"], seg=48)
    box(0.5, 0.18, 0.1, u - 0.02, 0.02, z + 0.06, M["navy"], bevel=0.03)
    for k, m in enumerate(["amber", "teal", "rose"]):
        box(0.11, 0.13, 0.09, u - 0.15 + k * 0.12, 0.02, z + 0.16, M[m], bevel=0.01)
    box(0.08, 0.12, 0.16, u + 0.2, 0.02, z + 0.16, M["body"], bevel=0.01)
    # 위로 이어지는 선 + 노란 구슬
    pts = [(-1.75, 0.55, 0.5), (-1.15, 0.55, 1.75), (0.0, 0.55, 2.7), (1.15, 0.55, 3.85), (1.6, 0.55, 4.4)]
    PL.poly_pipe(pts, 0.03, M["teal"])
    sphere(0.13, 1.6, 0.55, 4.4, M["sun"])


# ───────────────────────── D 설계 ─────────────────────────
def build_design(M):
    PW, PD = 3.3, 2.1
    box(4.4, 3.2, 0.03, 0, 0, 0, M["paper"], bevel=0.005)
    for k in range(-5, 6):
        box(0.012, 3.1, 0.004, k * 0.4, 0, 0.03, M["grid"], bevel=0)
    for k in range(-3, 4):
        box(4.3, 0.012, 0.004, 0, k * 0.44, 0.03, M["grid"], bevel=0)
    # 받침 트레이
    PL.open_box(PW, PD, 0.42, 0, 0, 0.06, M["navy"], wall=0.09)
    # 큰 셀 여섯 (모듈 없이)
    zc = 1.45
    for k in range(6):
        u = -PW / 2 + 0.36 + k * 0.52
        box(0.44, PD - 0.36, 0.5, u, 0, zc, M["body"], bevel=0.04)
        cyl(0.06, 0.05, u, -PD / 2 + 0.38, zc + 0.5, M["amber"], seg=16)
        cyl(0.06, 0.05, u, PD / 2 - 0.38, zc + 0.5, M["navy2"], seg=16)
    # 버스바 한 묶음 + 띠 둘
    zb = 2.75
    box(PW - 0.3, 0.16, 0.05, 0, -PD / 2 + 0.38, zb, M["teal"], bevel=0.01)
    for dv in (-0.25, 0.35):
        box(PW - 0.2, 0.1, 0.03, 0, dv, zb + 0.02, M["steel"], bevel=0.01)
    # 클립 여섯 (떠 있음)
    zk = 3.35
    for (u, v) in [(-1.3, -PD / 2), (0, -PD / 2), (1.3, -PD / 2), (-1.3, PD / 2), (0, PD / 2), (1.3, PD / 2)]:
        box(0.28, 0.06, 0.16, u, v, zk, M["gold"], bevel=0.015)
    # 뚜껑
    zl = 4.05
    box(PW + 0.04, PD + 0.04, 0.12, 0, 0, zl, M["body"], bevel=0.04)
    box(PW - 0.5, PD - 0.5, 0.012, 0, 0, zl + 0.12, M["body2"], bevel=0)
    box(0.34, 0.34, 0.014, PW / 2 - 0.45, PD / 2 - 0.45, zl + 0.12, M["navy"], bevel=0)
    # 모서리 점선 안내선
    for (u, v) in [(-PW / 2, -PD / 2), (PW / 2, -PD / 2), (-PW / 2, PD / 2), (PW / 2, PD / 2)]:
        seg_line((u, v, 0.5), (u, v, zl), 0.014, M["grid"], dash=0.12, gap=0.1)


# ───────────────────────── 메인 WHY NOW · ARCHIVE ─────────────────────────
def pack(M, u, v, z, body="navy", rot=0.0):
    """작은 배터리 팩 하나 (0.86 × 0.58 × 0.22)"""
    box(0.86, 0.58, 0.22, u, v, z, M[body], bevel=0.035, seg=3, rotz=rot)
    box(0.7, 0.07, 0.012, u, v, z + 0.22, M["teal"] if body == "navy" else M["body"], bevel=0)
    for du in (-0.27, 0.27):
        cyl(0.04, 0.035, u + du, v - 0.2, z + 0.22, M["amber"] if body == "navy" else M["navy2"], seg=12)


WHY_ANCHORS = {}


def build_why(M):
    """2023년 사용후 배터리 2,355개 = 팩 하나, 2030년 전망 107,500개 = 팩 46개 (6 × 4 칸 두 층 = 48칸에서 둘 비움)"""
    cu, cv = 1.2, -0.6
    nu, nv, nz = 6, 4, 2
    pu, pv, pz = 0.98, 0.7, 0.24
    box(nu * pu + 0.4, nv * pv + 0.4, 0.16, cu, cv, 0, M["body2"], bevel=0.04)
    k = 0
    for l in range(nz):
        for j in range(nv):
            for i in range(nu):
                if l == nz - 1 and j == nv - 1 and i >= nu - 2:
                    continue  # 46개 = 48칸 중 맨 위 앞 모서리 둘 비움
                pack(M, cu - (nu - 1) * pu / 2 + i * pu, cv - (nv - 1) * pv / 2 + j * pv, 0.16 + l * pz)
                k += 1
    assert k == 46
    # 2023: 작은 받침 위 하나 (호박색) + 바닥 고리
    su, sv = -2.5, 3.0
    cyl(0.95, 0.03, su, sv, 0, M["amber"], seg=64)
    cyl(0.88, 0.05, su, sv, 0, M["body"], seg=64)
    pack(M, su, sv, 0.05, body="amber")
    WHY_ANCHORS["y2023"] = (su + 0.4, sv + 1.2, 0.0)
    WHY_ANCHORS["y2030"] = (cu + 1.6, cv + nv * pv / 2 + 1.0, 0.0)


def build_archive(M):
    """모든 수치에는 출처가 — 서 있는 자료 판(막대 그래프 · 출처 줄) + 책 더미(층위 넷의 색) + 돋보기"""
    # 자료 판
    rbox(0.08, 2.2, 2.8, 0.0, 0.2, 1.5, M["body"], (0, 0, 0), bevel=0.04)
    box(0.5, 2.0, 0.1, 0.12, 0.2, 0, M["body2"], bevel=0.03)
    for k, (h, m) in enumerate([(0.55, "blue_l"), (0.85, "blue_l"), (1.25, "blue")]):
        box(0.06, 0.34, h, 0.06, -0.45 + k * 0.48, 0.95, M[m], bevel=0.01)
    for k in range(3):
        box(0.02, 1.6 - k * 0.35, 0.05, 0.05, 0.2 - k * 0.17, 2.55 - k * 0.16, M["navy2"], bevel=0)
    for k in range(2):
        box(0.02, 1.5 - k * 0.4, 0.04, 0.05, 0.15 - k * 0.2, 0.55 - k * 0.14, M["steel"], bevel=0)
    sphere(0.09, 0.08, 0.95, 2.28, M["sun"])
    # 책 더미 (층위 넷의 색)
    for k, m in enumerate(["ni", "blue", "rose", "gold"]):
        rz = [0.08, -0.12, 0.18, -0.05][k]
        box(1.3, 0.95, 0.2, 1.55, 1.25, k * 0.21, M[m], bevel=0.03, rotz=rz)
        box(1.24, 0.9, 0.16, 1.57, 1.25, k * 0.21 + 0.02, M["paper"], bevel=0.01, rotz=rz)
    # 돋보기
    PL.ring(0.42, 0.08, 1.4, -1.3, 0.04, M["navy"], t=0.08)
    cyl(0.4, 0.02, 1.4, -1.3, 0.06, M["cloud"], seg=48)
    rod((1.7, -0.98, 0.08), (2.25, -0.45, 0.08), 0.07, M["navy"])


# ───────────────────────── 메인 ARCHIVE 카드 아이콘 ─────────────────────────
def build_ic_topics(M):
    box(1.9, 1.9, 0.1, 0, 0, 0, M["body2"], bevel=0.04)
    for (u, v, m, h) in [(-0.45, -0.45, "ni", 0.5), (0.45, -0.45, "blue", 0.75), (-0.45, 0.45, "rose", 0.6), (0.45, 0.45, "gold", 0.4)]:
        box(0.78, 0.78, h, u, v, 0.1, M["body"], bevel=0.04)
        box(0.8, 0.8, 0.06, u, v, 0.1 + h, M[m], bevel=0.02)


def build_ic_about(M):
    box(1.6, 1.2, 0.08, 0, 0, 0, M["body2"], bevel=0.03)
    rbox(0.08, 1.3, 1.5, 0.0, 0.0, 0.85, M["body"], (0, 0, 0), bevel=0.04)
    sphere(0.16, 0.06, -0.38, 1.3, M["blue"])
    for k in range(3):
        box(0.02, 0.8 - k * 0.2, 0.06, 0.05, 0.05 + k * 0.1, 0.95 - k * 0.22, M["navy2"], bevel=0)
    box(0.5, 0.36, 0.3, 0.55, 0.38, 0.08, M["teal"], bevel=0.03)


def build_ic_refs(M):
    for k, m in enumerate(["navy", "blue", "teal"]):
        rz = [0.0, 0.12, -0.08][k]
        box(1.4, 1.0, 0.24, 0, 0, k * 0.25, M[m], bevel=0.03, rotz=rz)
        box(1.34, 0.94, 0.2, 0.02, 0, k * 0.25 + 0.02, M["paper"], bevel=0.01, rotz=rz)
    rbox(1.2, 0.85, 0.03, 0.0, 0.0, 0.83, M["body"], (0.0, 0.25, 0.1), bevel=0.01)


def build_ic_lab(M):
    box(1.7, 1.0, 0.08, 0, 0, 0, M["navy"], bevel=0.02)
    box(0.5, 0.5, 0.12, -0.2, 0, 0.08, M["steel"], bevel=0.02)
    for k in range(8):
        for v in (-0.42, 0.42):
            box(0.05, 0.05, 0.1, -0.7 + k * 0.2, v, 0.08, M["gold"], bevel=0)
    cyl(0.12, 0.34, 0.55, -0.15, 0.08, M["body"], seg=24)
    sphere(0.08, 0.55, 0.25, 0.16, M["led"])
    PL.poly_pipe([(0.55, -0.15, 0.42), (0.55, -0.15, 0.6), (0.2, 0.1, 0.6), (-0.2, 0.0, 0.2)], 0.02, M["amber"])


# ───────────────────────── 하위 페이지 머리 배너 (소개 · 참고문헌 · 404) ─────────────────────────
def cube_tile(M, u, v, z, top, s=0.36, h=0.3):
    box(s, s, h, u, v, z, M["body"], bevel=0.03)
    box(s + 0.02, s + 0.02, 0.05, u, v, z + h, M[top], bevel=0.015)


def sx(x, y=0.0):
    """화면 기준 자리 → 도식 좌표. x 화면 오른쪽, y 화면 아래(바닥 위 깊이)"""
    k = 1 / math.sqrt(2)
    return ((x + y) * k, (y - x) * k)


def build_sv_about(M):
    """보고서 한 권 → 네 층위 판 위의 주제 14개 (4 · 6 · 3 · 1). 이 사이트가 보고서를 웹으로 다시 짠 것이라는 뜻.
    화면 가로 한 줄로 늘어놓음 (sx)"""
    # 보고서 (남색 표지 · 종이 · 노란 책갈피)
    ru, rv = sx(-4.3)
    box(1.5, 1.9, 0.34, ru, rv, 0, M["paper"], bevel=0.02)
    box(1.56, 1.96, 0.06, ru, rv, 0.34, M["navy"], bevel=0.02)
    box(0.12, 1.96, 0.4, ru - 0.78, rv, 0, M["navy"], bevel=0.02)
    for k in range(3):
        box(0.9 - k * 0.22, 0.05, 0.012, ru + 0.15, rv - 0.45 + k * 0.18, 0.4, M["body2"], bevel=0)
    box(0.5, 0.06, 0.012, ru + 0.05, rv + 0.5, 0.4, M["amber"], bevel=0)
    box(0.12, 0.05, 0.5, ru + 0.45, rv + 0.98, -0.12, M["gold"], bevel=0.005)
    # 네 층위 판 (층위색) + 주제 칸 — 칸 배치 (u 칸, v 칸)
    plan = [("ni", -1.75, [(0, 0), (1, 0), (0, 1), (1, 1)]),
            ("blue", 0.35, [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1)]),
            ("rose", 2.55, [(0, 0), (1, 0), (0, 1)]),
            ("gold", 4.25, [(0, 0)])]
    prev = (ru + 0.95, rv - 0.2)
    for k, (col, x, cells) in enumerate(plan):
        cu, cv = sx(x)
        nu = max(c[0] for c in cells) + 1
        nv = max(c[1] for c in cells) + 1
        wu, wv = nu * 0.48 + 0.26, nv * 0.48 + 0.26
        h = 0.12 + k * 0.12
        box(wu, wv, h, cu, cv, 0, M["body2"], bevel=0.03)
        box(wu + 0.02, wv + 0.02, 0.04, cu, cv, h, M[col], bevel=0.01)
        for (i, j) in cells:
            cube_tile(M, cu - (nu - 1) * 0.24 + i * 0.48, cv - (nv - 1) * 0.24 + j * 0.48, h + 0.04, col)
        # 앞 판에서 이 판으로 점선
        seg_line((prev[0], prev[1], 0.06), (cu - wu / 2 - 0.08, cv + wv / 2 + 0.08, 0.06), 0.02, M["blue_l"], dash=0.14, gap=0.11)
        prev = (cu + wu / 2 + 0.08, cv - wv / 2 - 0.08)


def book(M, u, v, z, th, dp, ht, m, lean=0.0):
    """세워 둔 책 (u 두께 · v 깊이 · z 높이), lean은 v축 기울기(라디안)"""
    rbox(th, dp, ht, u, v, z + ht / 2, M[m], (lean, 0, 0), bevel=0.02)
    rbox(th - 0.03, 0.02, ht * 0.5, u, v - dp / 2 - 0.005, z + ht * 0.55, M["paper"], (lean, 0, 0), bevel=0)


def build_sv_refs(M):
    """검증한 문헌 — 책꽂이(층위 넷의 색 + 남색 · 흰색) + 한 권을 꺼내 펼쳐 놓고 돋보기 · 확인 도장"""
    # 책꽂이 판 + 북엔드
    box(4.2, 1.1, 0.12, 0, 0, 0, M["body2"], bevel=0.03)
    box(0.1, 0.9, 0.9, -2.0, 0, 0.12, M["steel"], bevel=0.02)
    box(0.1, 0.9, 0.9, 2.0, 0, 0.12, M["steel"], bevel=0.02)
    spec = [(0.22, 1.35, "navy"), (0.16, 1.1, "body"), (0.26, 1.5, "blue"), (0.14, 1.2, "ni"), (0.2, 1.25, "body"),
            (0.3, 1.55, "navy2"), (0.16, 1.05, "rose"), (0.22, 1.4, "body"), (0.18, 1.3, "gold"), (0.24, 1.45, "teal")]
    u = -1.85
    for th, ht, m in spec:
        book(M, u + th / 2, 0, 0.12, th, 0.8, ht, m)
        u += th + 0.04
    # 마지막 한 권은 비스듬히 기댐
    rbox(0.2, 0.8, 1.2, u + 0.32, 0, 0.12 + 0.58, M["blue"], (0, 0.38, 0), bevel=0.02)
    # 펼친 책 (앞쪽 바닥)
    ou, ov = sx(3.3, 1.3)
    for s in (-1, 1):
        rbox(0.95, 1.25, 0.08, ou + s * 0.5, ov, 0.08, M["paper"], (0, s * 0.1, 0), bevel=0.02)
        rbox(1.0, 1.3, 0.04, ou + s * 0.51, ov, 0.02, M["navy"], (0, s * 0.1, 0), bevel=0.01)
        for k in range(4):
            rbox(0.6 - (k % 2) * 0.2, 0.04, 0.01, ou + s * 0.5, ov - 0.35 + k * 0.22, 0.14 + 0.0, M["body2"], (0, s * 0.1, 0), bevel=0)
    # 돋보기 (펼친 책 위에 떠 있음)
    PL.ring(0.42, 0.08, ou + 0.45, ov - 0.1, 0.75, M["navy"], t=0.08)
    cyl(0.4, 0.02, ou + 0.45, ov - 0.1, 0.78, M["cloud"], seg=48)
    rod((ou + 0.75, ov + 0.22, 0.79), (ou + 1.25, ov + 0.75, 0.79), 0.07, M["navy"])
    # 확인 도장 (금색 원판 + 체크)
    du, dv = sx(-2.5, 0.9)
    cyl(0.5, 0.12, du, dv, 0, M["gold"], seg=48)
    cyl(0.4, 0.03, du, dv, 0.12, M["paper"], seg=48)
    # 체크: 화면에서 ↘ 짧게, ↗ 길게 (바닥 위 깊이는 원근만큼 늘림)
    def at(x, y):
        a, b = sx(x, y * 1.7)
        return (du + a, dv + b, 0.17)
    rod(at(-0.2, -0.02), at(-0.06, 0.1), 0.045, M["teal"])
    rod(at(-0.06, 0.1), at(0.22, -0.14), 0.045, M["teal"])


def build_sv_404(M):
    """없는 주소 — 칸 하나가 빈 팩(앞 모서리 칸), 빠진 셀은 점선을 따라 오른쪽으로 나가 쓰러져 있고, 왼쪽엔 길 안내 표지판.
    화면 가로 한 줄 (sx)"""
    PL.open_box(2.6, 1.5, 0.4, 0, 0, 0, M["navy"], wall=0.08)
    slots = [(-0.93 + i * 0.62, -0.36 + j * 0.72) for j in range(2) for i in range(4)]
    empty = slots[7]  # 화면에서 가장 앞(u + v 최대) — 뒤 셀에 가리지 않음
    for (u, v) in slots:
        if (u, v) == empty:
            # 빈 칸: 빠진 셀 자리를 노란 선 틀로 (모서리 기둥 넷 + 윗면 테두리)
            for (du, dv) in [(-0.25, -0.3), (0.25, -0.3), (-0.25, 0.3), (0.25, 0.3)]:
                box(0.035, 0.035, 0.78, u + du, v + dv, 0.08, M["sun"], bevel=0)
            for (du, dv, a, b) in [(0, -0.3, 0.535, 0.035), (0, 0.3, 0.535, 0.035), (-0.25, 0, 0.035, 0.635), (0.25, 0, 0.035, 0.635)]:
                box(a, b, 0.035, u + du, v + dv, 0.86, M["sun"], bevel=0)
            continue
        box(0.5, 0.6, 0.78, u, v, 0.08, M["body"], bevel=0.04)
        cyl(0.05, 0.04, u, v - 0.18, 0.86, M["amber"], seg=16)
        cyl(0.05, 0.04, u, v + 0.18, 0.86, M["navy2"], seg=16)
    # 빠진 셀 — 옆으로 누움 (긴 쪽이 바닥에), 단자도 보이게
    lu, lv = sx(3.6, 0.5)
    box(0.78, 0.6, 0.5, lu, lv, 0, M["body"], bevel=0.04, rotz=0.35)
    rot = 0.35  # 윗면 한쪽 끝에 단자 둘 (서 있던 셀의 위가 옆으로 감)
    for d, m in ((-0.17, "amber"), (0.17, "navy2")):
        cyl(0.05, 0.04, lu + 0.3 * math.cos(rot) - d * math.sin(rot), lv + 0.3 * math.sin(rot) + d * math.cos(rot), 0.5, M[m], seg=16)
    # 점선: 빈 칸 → 셀
    p0 = (empty[0] + 0.3, empty[1] + 0.2)
    m1 = sx(2.2, 0.9)
    p2 = (lu - 0.45, lv + 0.1)
    seg_line((p0[0], p0[1], 0.03), (m1[0], m1[1], 0.03), 0.02, M["amber"], dash=0.14, gap=0.12)
    seg_line((m1[0], m1[1], 0.03), (p2[0], p2[1], 0.03), 0.02, M["amber"], dash=0.14, gap=0.12)
    # 길 안내 표지판 (왼쪽)
    su, sv = sx(-3.0, 0.2)
    cyl(0.32, 0.06, su, sv, 0, M["body2"], seg=32)
    cyl(0.05, 1.9, su, sv, 0.06, M["steel"], seg=16)
    rbox(0.06, 1.0, 0.32, su, sv + 0.3, 1.65, M["blue"], (0, 0, 0), bevel=0.03)
    rbox(0.07, 0.6, 0.03, su + 0.0, sv + 0.3, 1.65, M["body"], (0, 0, 0), bevel=0)
    rbox(0.06, 0.9, 0.3, su, sv - 0.25, 1.2, M["body"], (0, 0, 0.35), bevel=0.03)


BUILD = {"paths": build_paths, "support": build_support, "evaluation": build_eval, "design": build_design,
         "why": build_why, "archive": build_archive,
         "sv_about": build_sv_about, "sv_refs": build_sv_refs, "sv_404": build_sv_404,
         "ic_topics": build_ic_topics, "ic_about": build_ic_about, "ic_refs": build_ic_refs, "ic_lab": build_ic_lab}


def build(name):
    S.reset()
    M = mats()
    BUILD[name](M)
    bpy.context.view_layer.update()
    if name == "paths":
        # 떠 있는 섬 · 길이 먼 바닥에 떨어뜨리는 그림자는 어두운 구멍처럼 보이므로 받침대만 그림자를 남김
        for o in bpy.context.scene.objects:
            if o.type in ("MESH", "CURVE") and min((o.matrix_world @ Vector(c)).z for c in o.bound_box) > 0.5:
                o.visible_shadow = False
    PL.lights()
