"""해부도 팩을 웹용 3D(glTF 바이너리 .glb)로 내보낸다.

render_all.py와 같은 scene.py 모델을 쓰므로 그림 해부도와 같은 팩이다.
- 부품 묶음별로 메시를 합쳐 이름을 붙인다(웹에서 이 이름으로 고르고 띄운다).
    lid · lid_bolt          덮개 · 덮개 볼트
    bms · bms_bolt          BMS · 차단 장치 · 고전압 배선
    cool                    냉각판 · 방열 패드
    tray · tray_bolt        트레이(케이스) · 볼트 자리
    mod_<열><행>             모듈 하우징 · 버스바 · CMU   (+ _bolt 체결부, _weld 레이저 용접)
    cell_<열><행>            그 모듈의 파우치 셀 24장   (+ _fine 탭 · 실링 날개 · 셀 사이 폼)
    link                    모듈 사이 버스바 · 단자 커버
- 각 묶음의 extras에 { part, slot } 을 남긴다.
- 볼트(_bolt, 트레이 볼트 빼고) · 용접(_weld)은 합치지 않고 묶음 아래에 하나씩 둔다 — 웹의 해체 순서에서 하나씩 풀고 끊는다.
  같은 자리에 겹친 조각을 하나로 센 체결부 수를 fast= 파일(JSON)로 남긴다.
- 절차적 질감(브러시드 범프 등)은 glTF로 옮겨지지 않아 기본 색 · 금속성 · 거칠기만 남는다.

실행 (textures.py를 먼저 돌려 tex/ 를 만든 폴더에서):
    pip install bpy==5.3.0 pillow
    python textures.py
    python export_glb.py out=pack.glb draco=0 fast=../../data/anatomy-fasteners.json
    npx @gltf-transform/cli meshopt pack.glb ../../public/anatomy/pack.glb   # optimize는 부품을 합쳐 이름이 사라져 쓰지 않음
(이 bpy 휠에는 Draco가 없어 압축은 gltf-transform의 meshopt로 한다)
"""
import sys
import os

sys.path.insert(0, ".")
import bpy  # noqa: E402
import scene as S  # noqa: E402

args = dict(a.split("=") for a in sys.argv[1:] if "=" in a)
OUT = args.get("out", "pack.glb")

S.reset()
M = S.mats()


def new_objs(fn, *a):
    before = set(bpy.data.objects)
    r = fn(*a)
    return r, [o for o in bpy.data.objects if o not in before and o.type == "MESH"]


bolts, tray = new_objs(S.build_tray, M)
_, cool = new_objs(S.build_cooling, M)
ports, mods = new_objs(S.build_modules, M)
_, bms = new_objs(S.build_bay, M, ports)
_, lid = new_objs(S.build_lid, M, bolts)
_, holes = new_objs(lambda: [S.cyl(0.0045, 0.002, (x, y, S.H_TRAY + 0.0005), M["plastic"], "case", seg=16) for (x, y) in bolts])


def slot_of(o):
    """모듈 자리(열, 행) — 자리 상자 안이면 그 자리, 아니면 None"""
    x, y = o.location.x, o.location.y
    for ci, xc in enumerate(S.MOD_X):
        for ri, yc in enumerate(S.MOD_Y):
            if abs(x - xc) < 0.155 and abs(y - yc) < 0.265:
                return f"{ci}{ri}"
    return None


def mat_name(o):
    return o.active_material.name if o.active_material else ""


keys = {}


def put(o, key, part, slot=None):
    keys.setdefault(key, {"objs": [], "part": part, "slot": slot})["objs"].append(o)


for o in tray + holes:
    put(o, "tray_bolt" if mat_name(o).startswith("zinc") else "tray", "case")
for o in cool:
    put(o, "cool", "cool")
for o in mods:
    s = slot_of(o)
    g = o.get("grp")
    if g == "cell" and s:
        # 탭 · 실링 날개 · 셀 사이 폼은 1~2 mm라 멀리서 보면 화면 노이즈가 된다 — 따로 묶어 가까이서만 보인다
        fine = mat_name(o).split(".")[0] in ("pouch_edge", "al_tab", "nickel", "foam")
        put(o, f"cell_{s}_fine" if fine else f"cell_{s}", "cell", s)
    elif s and abs(o.location.y - S.MOD_Y[int(s[1])]) < 0.24:
        m = mat_name(o)
        suf = "_bolt" if m.startswith("zinc") else "_weld" if m.startswith("weld") else ""
        put(o, f"mod_{s}{suf}", "module", s)
    else:
        put(o, "link", "module")
for o in bms:
    put(o, "bms_bolt" if mat_name(o).startswith("zinc") else "bms", "bms")
for o in lid:
    put(o, "lid_bolt" if mat_name(o).startswith("zinc") else "lid", "lid")


def is_fast(key):
    """해체 순서에서 하나씩 풀고 끊는 체결부 — 합치지 않는다(트레이 볼트는 차체 고정이라 뺀다)"""
    return (key.endswith("_bolt") and key != "tray_bolt") or key.endswith("_weld")


def clusters(objs, tol=0.003):
    """같은 자리(위에서 본 x, y)에 겹친 조각(볼트 머리 · 와셔 · 축)을 체결부 하나로 센다"""
    pts = []
    for o in objs:
        p = (o.location.x, o.location.y)
        if not any(abs(p[0] - q[0]) < tol and abs(p[1] - q[1]) < tol for q in pts):
            pts.append(p)
    return len(pts)


FAST = {"lid": 0, "bms": 0, "module": 0, "weld": 0}
for key, v in keys.items():
    if is_fast(key):
        FAST["weld" if key.endswith("_weld") else v["part"]] += clusters(v["objs"])

# 메시 합치기 — 같은 메시를 나눠 쓰는 것(캐시)은 먼저 따로 떼어 낸다
# 체결부는 합치지 않고 빈 묶음 아래에 그대로 둔다: 같은 메시를 나눠 쓰므로 웹에서 한 번에 그릴 수 있다(인스턴싱)
bpy.ops.object.select_all(action="DESELECT")
for key, v in keys.items():
    objs = v["objs"]
    if is_fast(key):
        e = bpy.data.objects.new(key, None)
        bpy.context.scene.collection.objects.link(e)
        e["part"] = v["part"]
        if v["slot"]:
            e["slot"] = v["slot"]
        for o in objs:
            mw = o.matrix_world.copy()
            o.parent = e
            o.matrix_world = mw
            o.name = key + "_p"
            for k in list(o.keys()):
                del o[k]  # 조각마다 붙은 표시는 지운다(묶음에만 남긴다) — 파일이 가벼워진다
        continue
    for o in objs:
        if o.data.users > 1:
            o.data = o.data.copy()
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs):
        if len(objs) > 1:
            bpy.ops.object.join()
    j = objs[0]
    j.name = key
    j.data.name = key
    j["part"] = v["part"]
    if v["slot"]:
        j["slot"] = v["slot"]
    j.parent = None

# 관(배선 · 냉각수 호스)은 곡선 물체라 위에서 빠졌다 — 이름으로 묶음을 정한다
for o in bpy.data.objects:
    if o.type == "CURVE":
        o["part"] = "cool" if o.name.startswith("coolant") else "bms"

left = [o for o in bpy.data.objects if o.type == "MESH" and o.name not in keys and not (o.parent and o.parent.name in keys)]
for o in left:
    bpy.data.objects.remove(o)

counts = {k: len(v["objs"]) for k, v in keys.items()}
print("[G] groups", len(keys), "objects", sum(counts.values()))
print("[G] fasteners", FAST)
fp = args.get("fast")
if fp:
    import json

    with open(fp, "w") as f:
        json.dump({"note": "export_glb.py가 모델에서 센 체결부 수 — 같은 자리에 겹친 머리 · 와셔 · 축은 하나로 셌다", **FAST}, f, ensure_ascii=False, indent=2)
        f.write("\n")

bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(OUT),
    export_format="GLB",
    export_extras=True,
    export_apply=True,
    export_yup=True,
    export_draco_mesh_compression_enable=args.get("draco", "1") == "1",
    export_draco_mesh_compression_level=6,
    export_image_format="WEBP" if args.get("webp", "1") == "1" else "AUTO",
    export_cameras=False,
    export_lights=False,
)
print("[G] wrote", OUT, os.path.getsize(OUT), "bytes")
