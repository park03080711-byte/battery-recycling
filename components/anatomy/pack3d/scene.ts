/* 배터리팩 3D 장면 (Three.js) — public/anatomy/pack.glb(그림 해부도와 같은 Blender 모델)를 띄우고,
   부품을 고르고 · 층층이 띄우고(분해) · 번호 표식과 치수선 자리를 화면 좌표로 알려 준다.
   좌표는 m, Y가 위. 이 파일은 3D를 열 때만 불러온다(동적 import). */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CUT_COLOR, CUT_OTHER, FAST_DUR, type CutAxis, type SectionId } from "./tour";

export type PartId = "lid" | "bms" | "module" | "cell" | "case";
export const PART_IDS: PartId[] = ["cell", "module", "bms", "case", "lid"];

export type Mark = { id: string; x: number; y: number; hidden: boolean };
/** 체결부 묶음: 덮개 볼트 · BMS 볼트 · 모듈 볼트 · 셀 탭 용접 */
export type FastKind = "lid" | "bms" | "module" | "weld";
/** 0 그대로 · 1 강조 · 2 풀림(볼트) / 끊김(용접) */
export type FastState = Record<FastKind, 0 | 1 | 2>;
/** 접합 보기: 나머지를 비추고 볼트 · 용접만 드러낸다 */
export type Xray = null | "bolt" | "weld" | "all";
export type Aim = PartId | "home" | "near-module";
export type PackHandle = {
  setExplode: (t: number) => void;
  select: (p: PartId | null) => void;
  hover: (p: PartId | null) => void;
  home: () => void;
  /** 체결부 상태. play로 고른 묶음만 하나씩 풀리는 움직임을 보이고, 나머지는 바로 그 상태가 된다 */
  setFast: (s: FastState, play: FastKind | null) => void;
  xray: (x: Xray) => void;
  /** 미리 고른 단면으로 자르고 그 자리를 비춘다. null이면 자르지 않는다 */
  section: (id: SectionId | null) => void;
  /** 고르지 않고 카메라만 옮긴다 */
  aim: (a: Aim) => void;
  /** 눌러 고르기 · 마우스 올림 강조를 켜고 끈다 */
  interactive: (on: boolean) => void;
  fastCount: () => Record<FastKind, number>;
  /** 묶음이 얼마나 풀렸나(0~1) — 화면 숫자 · 다음 동작을 실제 움직임에 맞춘다 */
  progress: (k: FastKind) => number;
  marks: () => Mark[];
  onChange: (cb: () => void) => void;
  onPick: (cb: (p: PartId | null) => void) => void;
  onHover: (cb: (p: PartId | null) => void) => void;
  size: () => { L: number; W: number; H: number };
  dispose: () => void;
};

/** 이름 → 부품. 볼트 · 용접 · 배선도 그 부품에 딸린 것으로 본다 */
export function partOf(name: string): PartId {
  if (name.startsWith("lid")) return "lid";
  if (name.startsWith("cell_")) return "cell";
  if (name.startsWith("mod_") || name === "link") return "module";
  if (name.startsWith("bms") || name.startsWith("harness") || name.startsWith("hv_")) return "bms";
  return "case"; // tray · cool · coolant
}

/* 분해 순서: 덮개 → BMS → 모듈(셀째) → 셀만 → 냉각판. [시작, 끝, 높이 m] */
const EXPLODE: Record<string, [number, number, number]> = {
  lid: [0.0, 0.32, 0.62],
  bms: [0.18, 0.5, 0.34],
  module: [0.38, 0.72, 0.2],
  cell: [0.62, 1.0, 0.17],
  cool: [0.55, 0.9, 0.07],
};
const ease = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/* 거의 겹쳐 붙은 얇은 면(방열 패드 · 라벨 · 기판 · 용접 자국)은 살짝 앞으로 그려 깜빡임을 없앤다 */
const THIN = /^(gap_filler|weld|hv_label|id_plate|pcb_cmu|pcb_bms)/;
/* 1~3 mm 부품(용접 자국 · 셀 탭 · 셀 사이 폼)은 멀리서 화면 노이즈가 되므로 이 거리 안에서만 보인다 */
const FINE_D = 1.8;
const isFine = (name: string) => name.endsWith("_weld") || name.endsWith("_fine");

const HOME = {
  pos: new THREE.Vector3(2.15, 2.05, 2.4),
  target: new THREE.Vector3(0.07, 0.02, -0.02),
};
const ACCENT = new THREE.Color(0x4f8cff);
const BLACK = new THREE.Color(0);

/* 체결부: GLB에서 볼트 · 용접은 합치지 않은 묶음(lid_bolt · bms_bolt · mod_XX_bolt · mod_XX_weld)으로 온다.
   같은 모양끼리 인스턴스 하나로 모아 그리고(그리기 횟수를 늘리지 않음), 체결부 하나 = 같은 자리에 겹친 조각(머리 · 와셔 · 축)으로 센다 */
const FAST_GROUP = /^(lid|bms|mod_\d\d)_(bolt|weld)$/;
const FAST_KINDS: FastKind[] = ["lid", "bms", "module", "weld"];
const BOLT_C = new THREE.Color(0x2fc4ff);
const WELD_C = new THREE.Color(0xff4f9a);
const WELD_HOT = new THREE.Color(5, 2.6, 0.9);
const WELD_CUT = new THREE.Color(0.1, 0.1, 0.11);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};

export async function createPack(canvas: HTMLCanvasElement, url: string, opts: { reduced?: boolean } = {}): Promise<PackHandle> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const small = Math.min(canvas.clientWidth, canvas.clientHeight) < 520;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.85;

  // 가까운 면을 너무 가까이 잡으면 앞뒤 판정 정밀도가 떨어져 얇은 면이 깜빡인다 — 가장 가까이 가도 0.9 m라 0.15 m로 둔다
  const camera = new THREE.PerspectiveCamera(24, 16 / 9, 0.15, 20);
  camera.position.copy(HOME.pos);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(HOME.target);
  controls.enableDamping = !opts.reduced;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.minDistance = 0.9;
  controls.maxDistance = 6.5;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.update();

  /* 빛: 주변 반사(방 환경) + 위쪽 주광 그림자 */
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-1.6, 3.2, 1.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -1.4,
    right: 1.4,
    top: 1.2,
    bottom: -1.2,
    near: 0.5,
    far: 8,
  });
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.01;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9db8ff, 0.9);
  rim.position.set(2.5, 1.2, -2.2);
  scene.add(rim);

  /* 바닥 그림자 — 어두운 무대 위에서도 보이게 부드러운 접지 그림자 + 주광 그림자 */
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, "rgba(0,0,0,0.55)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const blobTex = new THREE.CanvasTexture(cv);
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.0),
    new THREE.MeshBasicMaterial({
      map: blobTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = -0.001;
  scene.add(blob);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* 모델 */
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  const root = gltf.scene;
  scene.add(root);

  /* 체결부 → 인스턴스 */
  root.updateMatrixWorld(true);
  type Ref = { mesh: THREE.InstancedMesh; i: number; base: THREE.Matrix4 };
  type Fast = { pos: THREE.Vector3; refs: Ref[] };
  const fasts: Record<FastKind, Fast[]> = {
    lid: [],
    bms: [],
    module: [],
    weld: [],
  };
  const holders: Record<FastKind, THREE.Object3D> = {
    lid: Object.assign(new THREE.Object3D(), { name: "lid_fast" }),
    bms: Object.assign(new THREE.Object3D(), { name: "bms_fast" }),
    module: Object.assign(new THREE.Object3D(), { name: "mod_fast_bolt" }),
    weld: Object.assign(new THREE.Object3D(), { name: "mod_fast_weld" }),
  };
  {
    const buckets = new Map<
      string,
      {
        kind: FastKind;
        geo: THREE.BufferGeometry;
        mat: THREE.Material;
        ms: THREE.Matrix4[];
      }
    >();
    root.children
      .filter((o) => FAST_GROUP.test(o.name))
      .forEach((grp) => {
        const kind: FastKind = grp.name.endsWith("_weld") ? "weld" : (partOf(grp.name) as FastKind);
        grp.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const mat = Array.isArray(m.material) ? m.material[0] : m.material;
          const k = `${kind}|${m.geometry.uuid}|${mat.uuid}`;
          if (!buckets.has(k)) buckets.set(k, { kind, geo: m.geometry, mat, ms: [] });
          buckets.get(k)!.ms.push(m.matrixWorld.clone());
        });
        root.remove(grp);
      });
    for (const b of buckets.values()) {
      const im = new THREE.InstancedMesh(b.geo, b.mat, b.ms.length);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      b.ms.forEach((m, i) => {
        im.setMatrixAt(i, m);
        if (b.kind === "weld") im.setColorAt(i, new THREE.Color(1, 1, 1));
        const p = new THREE.Vector3().setFromMatrixPosition(m);
        let f = fasts[b.kind].find((q) => Math.abs(q.pos.x - p.x) < 0.003 && Math.abs(q.pos.z - p.z) < 0.003);
        if (!f) fasts[b.kind].push((f = { pos: p, refs: [] }));
        f.refs.push({ mesh: im, i, base: m.clone() });
      });
      im.computeBoundingBox();
      im.computeBoundingSphere();
      holders[b.kind].add(im);
    }
    // 풀리는 순서: 덮개는 둘레를 한 바퀴, 나머지는 줄을 따라
    const c = new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3());
    fasts.lid.sort((a, b) => Math.atan2(a.pos.z - c.z, a.pos.x - c.x) - Math.atan2(b.pos.z - c.z, b.pos.x - c.x));
    for (const k of ["bms", "module", "weld"] as const) fasts[k].sort((a, b) => Math.round(a.pos.z * 25) - Math.round(b.pos.z * 25) || a.pos.x - b.pos.x);
    FAST_KINDS.forEach((k) => fasts[k].length && root.add(holders[k]));
  }
  const fastOf = (o: THREE.Object3D) => FAST_KINDS.find((k) => holders[k] === o);

  type Node = {
    obj: THREE.Object3D;
    part: PartId;
    group: string;
    base: THREE.Vector3;
    mats: THREE.MeshStandardMaterial[];
    box: THREE.Box3;
    fast?: FastKind;
  };
  const nodes: Node[] = [];
  const ownMats: THREE.Material[] = [];
  root.children.slice().forEach((obj) => {
    const part = partOf(obj.name);
    const group = obj.name.startsWith("cool") ? "cool" : part;
    const mats: THREE.MeshStandardMaterial[] = [];
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      // 고르기 · 비침 표시를 부품마다 따로 하려고 재질을 복제
      const arr = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => {
        const c = (x as THREE.MeshStandardMaterial).clone();
        if (THIN.test(c.name)) {
          c.polygonOffset = true;
          c.polygonOffsetFactor = -1;
          c.polygonOffsetUnits = -2;
        }
        // 브러시드 알루미늄의 이방성 반사는 메시에 접선(tangent)이 없어 얇은 띠에서 흑백 반점이 난다 — 끈다
        if ((c as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) (c as THREE.MeshPhysicalMaterial).anisotropy = 0;
        c.userData.op = c.opacity;
        c.userData.tr = c.transparent;
        ownMats.push(c);
        mats.push(c);
        return c;
      });
      m.material = Array.isArray(m.material) ? arr : arr[0];
    });
    nodes.push({
      obj,
      part,
      group,
      base: obj.position.clone(),
      mats,
      box: new THREE.Box3().setFromObject(obj),
      fast: fastOf(obj),
    });
  });

  /* 체결부 상태 · 접합 보기 */
  const fstate: FastState = { lid: 0, bms: 0, module: 0, weld: 0 };
  const prog: Record<FastKind, number> = { lid: 0, bms: 0, module: 0, weld: 0 };
  const playing = new Set<FastKind>();
  let xr: Xray = null;
  let canPick = true;
  const xrayHas = (k: FastKind) => xr === "all" || (xr === "weld") === (k === "weld");

  const _m = new THREE.Matrix4(),
    _t = new THREE.Matrix4(),
    _r = new THREE.Matrix4(),
    _s = new THREE.Matrix4(),
    _c = new THREE.Color();
  /** 묶음 k를 진행도 prog[k]에 맞춰 놓는다 — 하나씩 차례로(겹쳐서) 풀린다 */
  const poseFast = (k: FastKind) => {
    const list = fasts[k],
      W = 0.3,
      N = list.length,
      t = prog[k];
    list.forEach((f, i) => {
      const s = N > 1 ? (i / (N - 1)) * (1 - W) : 0;
      const q = clamp01((t - s) / W);
      for (const r of f.refs) {
        if (k === "weld") {
          // 용접: 달아올랐다가(끊는 순간) 검게 남는다
          if (q < 0.4) _c.set(1, 1, 1).lerp(WELD_HOT, smooth(q / 0.4));
          else _c.copy(WELD_HOT).lerp(WELD_CUT, smooth((q - 0.4) / 0.6));
          r.mesh.setColorAt(r.i, _c);
          continue;
        }
        // 볼트: 돌면서 올라오고 사라진다
        const lift = (1 - (1 - q) * (1 - q)) * 0.06;
        const sc = Math.max(1e-4, 1 - smooth((q - 0.55) / 0.45));
        _m.copy(_t.makeTranslation(0, lift, 0))
          .multiply(r.base)
          .multiply(_r.makeRotationY(q * Math.PI * 3))
          .multiply(_s.makeScale(sc, sc, sc));
        r.mesh.setMatrixAt(r.i, _m);
      }
    });
    holders[k].children.forEach((o) => {
      const im = o as THREE.InstancedMesh;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    });
    needs = true;
  };

  /* 보이기: 가는 부품은 가까이서만 — 다만 접합 보기 · 해체 순서에서 다루는 용접은 늘 보인다 */
  const visKey = new Map<Node, boolean>();
  const updateVis = () => {
    const near = camera.position.distanceTo(controls.target) < FINE_D;
    for (const n of nodes) {
      let v = true;
      if (n.fast && xr && !xrayHas(n.fast)) v = false;
      else if (isFine(n.obj.name)) v = near || (n.fast === "weld" && (!!xr || fstate.weld > 0)) || (cutOn && !n.fast);
      if (visKey.get(n) !== v) {
        visKey.set(n, v);
        n.obj.visible = v;
        needs = true;
      }
    }
  };

  const packBox = new THREE.Box3();
  nodes.forEach((n) => packBox.union(n.box));
  const sizeV = packBox.getSize(new THREE.Vector3());

  /* 단면: 자르는 면 하나로 모든 부품을 자르고, 잘린 부품의 안쪽 면을 재질별 색 + 빗금으로 칠해 잘린 면처럼 보인다.
     안쪽 면 칠하기는 단면을 처음 켤 때 만든다(켜지 않으면 비용이 없다). 볼트 · 용접(인스턴스)은 작아서 칠하지 않는다 */
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  let cutOn = false;
  const caps = new Map<Node, THREE.Mesh[]>();
  const capMats = new Map<string, THREE.MeshBasicMaterial>();
  const capMat = (src: THREE.Material) => {
    const name = src.name.split(".")[0];
    const key = CUT_COLOR[name] ?? CUT_OTHER;
    let m = capMats.get(key);
    if (!m) {
      // 바로 맞닿은 다른 부품 면(예: 냉각판 바닥 = 트레이 바닥 윗면)과 깊이가 같으면 그 면이 이겨 단면이 비어 보인다 — 아주 조금 앞으로 당긴다
      m = new THREE.MeshBasicMaterial({ color: new THREE.Color(key), side: THREE.BackSide, clippingPlanes: [plane], polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -4 });
      m.onBeforeCompile = (sh) => {
        // 도면의 단면 빗금(45°)
        sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  if (mod(gl_FragCoord.x + gl_FragCoord.y, 9.0) < 1.6) gl_FragColor.rgb *= 0.62;");
      };
      capMats.set(key, m);
    }
    return m;
  };
  const buildCaps = () => {
    if (caps.size) return;
    for (const n of nodes) {
      if (n.fast) continue;
      const list: THREE.Mesh[] = [];
      n.obj.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.userData.cap) return;
        const src = Array.isArray(m.material) ? m.material[0] : m.material;
        const c = new THREE.Mesh(m.geometry, capMat(src));
        c.userData.cap = true;
        c.raycast = () => {};
        c.visible = false;
        list.push(c);
      });
      // 순회가 끝난 뒤에 붙인다(순회 중에 붙이면 새로 붙인 것까지 돈다)
      let i = 0;
      n.obj.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.userData.cap) return;
        m.add(list[i++]);
      });
      caps.set(n, list);
    }
  };
  /* 미리 고른 단면 네 곳 — 자리와 카메라를 모델(셀 묶음) 좌표에서 계산한다.
     아무 데나 자르면 부품 경계나 빈 틈이 잘려 이상해 보여서, 뜻이 있는 자리만 고른다 */
  type Sec = { axis: CutAxis; at: number; target: THREE.Vector3; dir: THREE.Vector3; dist: number | "fit" };
  let secGeo: { frontZ: number; colX: number; cellX: number } | null = null;
  const geo = () => {
    if (secGeo) return secGeo;
    const cs = nodes.filter((n) => /^cell_\d\d$/.test(n.obj.name)).map((n) => n.box.getCenter(new THREE.Vector3()));
    const cols: number[][] = [];
    for (const x of cs.map((c) => c.x).sort((p, q) => p - q)) {
      const col = cols.find((g) => Math.abs(g[0] - x) < 0.02);
      if (col) col.push(x);
      else cols.push([x]);
    }
    const mid = cols.map((g) => g.reduce((p, q) => p + q, 0) / g.length);
    const colX = mid[1] ?? mid[0] ?? 0;
    // 앞줄 모듈의 셀 가운데(길이 방향) · 왼쪽 두 번째 열에서 셀 한 장의 가운데(열 가운데는 셀 사이 폼이라 반 칸 5.6 mm 옮김)
    secGeo = { frontZ: cs.length ? Math.max(...cs.map((c) => c.z)) : 0, colX, cellX: colX - 0.0056 };
    return secGeo;
  };
  const SEC_OF = (id: SectionId): Sec => {
    const g = geo();
    const pc = packBox.getCenter(new THREE.Vector3());
    switch (id) {
      case "stack":
        return { axis: "z", at: g.frontZ, target: new THREE.Vector3(pc.x, 0.1, g.frontZ), dir: new THREE.Vector3(0.24, 0.36, 1), dist: "fit" };
      case "cell":
        return { axis: "x", at: g.cellX, target: new THREE.Vector3(g.cellX, 0.1, pc.z), dir: new THREE.Vector3(1, 0.36, 0.24), dist: "fit" };
      case "tab":
        // 셀 끝(카메라 쪽): 탭 → 셀 연결 기판 → 버스바 · 용접
        return { axis: "x", at: g.cellX, target: new THREE.Vector3(g.cellX, 0.078, g.frontZ + 0.21), dir: new THREE.Vector3(1, 0.3, 0.3), dist: 0.46 };
      case "heat":
        // 모듈 바닥: 셀 → 갭필러 → 냉각판 → 트레이 바닥
        return { axis: "z", at: g.frontZ, target: new THREE.Vector3(g.colX, 0.03, g.frontZ), dir: new THREE.Vector3(0.2, 0.24, 1), dist: 0.5 };
    }
  };
  let secNow: Sec | null = null;
  /* 상태 */
  let ex = 0,
    exTarget = 0;
  let sel: PartId | null = null;
  let hov: PartId | null = null;
  const camGoal = {
    pos: HOME.pos.clone(),
    target: HOME.target.clone(),
    on: false,
  };
  let needs = true;
  const changeCbs: (() => void)[] = [];
  let pickCb: (p: PartId | null) => void = () => {};
  let hoverCb: (p: PartId | null) => void = () => {};

  const offsetOf = (n: Node, t: number) => {
    const key = n.group === "cool" ? "cool" : n.part;
    if (n.part === "case" && key !== "cool") return 0;
    const [a, b, h] = EXPLODE[key];
    let y = ease(a, b, t) * h;
    // 셀은 모듈과 함께 오르고, 그다음 모듈에서 빠져나온다
    if (n.part === "cell") y += ease(...(EXPLODE.module.slice(0, 2) as [number, number]), t) * EXPLODE.module[2];
    return y;
  };

  const lidOpacity = () => {
    if (sel !== null && sel !== "lid" && ex < 0.3) return 0.12;
    return sel === "lid" ? 1 : 1 - 0.82 * ease(0.22, 0.4, ex);
  };

  const applyLook = () => {
    // 덮개 안쪽 부품을 고르면 덮개를 비춘다(그림 해부도의 투시와 같은 뜻). 분해가 덮개 단계를 넘으면 덮개는 윤곽만 남긴다
    // 접합 보기에서는 체결부 말고는 모두 유리처럼 비춘다
    const lidOp = lidOpacity();
    const ghostLid = lidOp < 0.99;
    for (const n of nodes) {
      const on = n.part === sel,
        hv = n.part === hov && !on;
      const f = n.fast;
      const glow = !!f && ((!!xr && xrayHas(f)) || fstate[f] === 1 || playing.has(f));
      const ghost = xr ? !f : n.part === "lid" && ghostLid;
      const op = xr ? 0.09 : lidOp;
      for (const m of n.mats) {
        if (glow) {
          m.emissive.copy(f === "weld" ? WELD_C : BOLT_C);
          m.emissiveIntensity = 0.9;
        } else {
          m.emissive.copy(on || hv ? ACCENT : BLACK);
          m.emissiveIntensity = on ? 0.32 : hv ? 0.16 : 0;
        }
        m.transparent = ghost || m.userData.tr;
        m.opacity = ghost ? op * m.userData.op : m.userData.op;
        m.depthWrite = !ghost;
      }
      n.obj.traverse((o) => ((o as THREE.Mesh).isMesh && !o.userData.cap ? ((o as THREE.Mesh).castShadow = !ghost) : null));
      caps.get(n)?.forEach((c) => (c.visible = cutOn && !ghost));
    }
    updateVis();
    needs = true;
  };

  const place = () => {
    for (const n of nodes) n.obj.position.set(n.base.x, n.base.y + offsetOf(n, ex), n.base.z);
  };

  const partBox = (p: PartId) => {
    const b = new THREE.Box3();
    nodes.filter((n) => n.part === p).forEach((n) => b.union(n.box.clone().translate(new THREE.Vector3(0, offsetOf(n, ex), 0))));
    return b;
  };

  const focus = (p: PartId | null | "near-module" | "cut", keepDir = false) => {
    if (p === "cut") {
      // 잘린 면을 비스듬히 마주 본다. "fit"이면 잘린 면 전체가 화면 폭에 들어오게 물러난다
      if (!secNow) return;
      const sc = secNow;
      let d = sc.dist;
      if (d === "fit") {
        const span = sc.axis === "z" ? sizeV.x : sizeV.z;
        const hh = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
        d = Math.min(controls.maxDistance, Math.max(1.2, ((span / 2) * 1.12) / Math.tan(hh) + 0.4));
      } else if (camera.aspect < 1) d *= 1.5; // 세로 화면은 폭이 좁아 조금 물러난다
      camGoal.target.copy(sc.target);
      camGoal.pos.copy(sc.target).add(sc.dir.clone().normalize().multiplyScalar(d));
    } else if (p === "near-module") {
      // 정면 쪽 모듈 하나에 다가가 셀 탭 용접 줄이 보이게
      const dir = HOME.pos.clone().sub(HOME.target).normalize();
      const mods = nodes.filter((n) => /^mod_\d\d$/.test(n.obj.name)).map((n) => n.box.clone().translate(new THREE.Vector3(0, offsetOf(n, exTarget), 0)));
      const front = mods.sort((a, b) => b.getCenter(new THREE.Vector3()).dot(dir) - a.getCenter(new THREE.Vector3()).dot(dir))[0];
      if (front) {
        const c = front.getCenter(new THREE.Vector3());
        camGoal.target.copy(c);
        camGoal.pos.copy(c).add(dir.multiplyScalar(Math.max(1.05, front.getSize(new THREE.Vector3()).length() * 1.7)));
      }
    } else if (!p) {
      // 분해할수록 위로 쌓이니 조금 물러나 위를 본다
      const k = exTarget;
      camGoal.target.copy(HOME.target).add(new THREE.Vector3(0, 0.3 * k, 0));
      const d = HOME.pos.distanceTo(HOME.target) * (1 + 0.28 * k);
      const dir = keepDir ? camera.position.clone().sub(controls.target).normalize() : HOME.pos.clone().sub(HOME.target).normalize();
      camGoal.pos.copy(camGoal.target).add(dir.multiplyScalar(d));
    } else {
      const b = partBox(p);
      const c = b.getCenter(new THREE.Vector3());
      const r = Math.max(0.35, b.getSize(new THREE.Vector3()).length() * 0.5);
      const dir = camera.position.clone().sub(controls.target).normalize();
      camGoal.target.copy(c);
      camGoal.pos.copy(c).add(dir.multiplyScalar(Math.min(4.2, r * 3.6 + 0.6)));
    }
    camGoal.on = true;
    if (opts.reduced) {
      camera.position.copy(camGoal.pos);
      controls.target.copy(camGoal.target);
      camGoal.on = false;
    }
    needs = true;
  };

  /* 고르기 (광선) */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickAt = (cx: number, cy: number): PartId | null => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(root.children, true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && o.parent !== root) o = o.parent;
      if (!o) continue;
      const p = partOf(o.name);
      // 비친 덮개는 통과
      if (p === "lid" && lidOpacity() < 0.5) continue;
      return p;
    }
    return null;
  };
  let down: { x: number; y: number } | null = null;
  let dragging = false;
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY };
    dragging = false;
  };
  const onMove = (e: PointerEvent) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) dragging = true;
    if (e.pointerType !== "mouse" || down || !canPick) return;
    const p = pickAt(e.clientX, e.clientY);
    if (p !== hov) {
      hov = p;
      canvas.style.cursor = p ? "pointer" : "grab";
      applyLook();
      hoverCb(p);
    }
  };
  const onUp = (e: PointerEvent) => {
    if (down && !dragging && canPick) pickCb(pickAt(e.clientX, e.clientY));
    down = null;
  };
  const onLeave = () => {
    if (hov) {
      hov = null;
      applyLook();
      hoverCb(null);
    }
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.style.cursor = "grab";
  controls.addEventListener("change", () => (needs = true));

  /* 크기 */
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 좁은 화면에서는 팩이 잘리지 않게 시야를 넓힌다
    camera.fov = w / h < 1 ? 38 : w / h < 1.4 ? 30 : 24;
    camera.updateProjectionMatrix();
    needs = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  /* 표식 자리: 부품 번호(위쪽 가운데) + 치수선 양 끝 */
  const proj = (v: THREE.Vector3) => {
    const p = v.clone().project(camera);
    return { x: (p.x + 1) / 2, y: (1 - p.y) / 2, hidden: p.z > 1 };
  };
  const ANCHOR: Record<PartId, (b: THREE.Box3) => THREE.Vector3> = {
    lid: (b) => new THREE.Vector3(b.min.x + 0.3, b.max.y, b.max.z - 0.12),
    bms: (b) => new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2),
    module: (b) => new THREE.Vector3(b.min.x + 0.15, b.max.y, b.max.z - 0.25),
    cell: (b) => new THREE.Vector3(b.min.x + 0.45, b.max.y, b.min.z + 0.3),
    case: (b) => new THREE.Vector3(b.min.x + 0.2, b.min.y + 0.09, b.max.z),
  };
  const marks = (): Mark[] => {
    const out: Mark[] = PART_IDS.map((p) => ({
      id: p,
      ...proj(ANCHOR[p](partBox(p))),
    }));
    const y0 = 0.002,
      m = 0.09;
    const { min, max } = packBox;
    out.push({
      id: "dimL-a",
      ...proj(new THREE.Vector3(min.x, y0, max.z + m)),
    });
    out.push({
      id: "dimL-b",
      ...proj(new THREE.Vector3(max.x, y0, max.z + m)),
    });
    out.push({
      id: "dimW-a",
      ...proj(new THREE.Vector3(max.x + m, y0, max.z)),
    });
    out.push({
      id: "dimW-b",
      ...proj(new THREE.Vector3(max.x + m, y0, min.z)),
    });
    return out;
  };

  /* 돌리기 */
  let raf = 0;
  let alive = true;
  let last = performance.now();
  const loop = () => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const now = performance.now(),
      dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    let moving = controls.update();
    for (const k of playing) {
      prog[k] = Math.min(1, prog[k] + dt / FAST_DUR[k]);
      poseFast(k);
      if (prog[k] >= 1) {
        playing.delete(k);
        applyLook();
      }
      moving = true;
    }
    if (Math.abs(exTarget - ex) > 1e-4) {
      ex = opts.reduced ? exTarget : ex + (exTarget - ex) * 0.14;
      if (Math.abs(exTarget - ex) < 1e-3) ex = exTarget;
      place();
      applyLook();
      moving = true;
    }
    if (camGoal.on) {
      camera.position.lerp(camGoal.pos, 0.1);
      controls.target.lerp(camGoal.target, 0.1);
      if (camera.position.distanceTo(camGoal.pos) < 0.003) camGoal.on = false;
      moving = true;
    }
    if (needs || moving) {
      updateVis();
      renderer.render(scene, camera);
      needs = false;
      changeCbs.forEach((f) => f());
    }
  };
  // 손으로 돌리기 시작하면 카메라 이동 목표를 버린다
  controls.addEventListener("start", () => (camGoal.on = false));
  place();
  applyLook();
  loop();

  return {
    setExplode(t) {
      exTarget = Math.min(1, Math.max(0, t));
      if (!sel) focus(null, true);
      needs = true;
    },
    select(p) {
      sel = p;
      applyLook();
      focus(p);
    },
    hover(p) {
      hov = p;
      applyLook();
    },
    home() {
      sel = null;
      applyLook();
      focus(null);
    },
    setFast(s, play) {
      for (const k of FAST_KINDS) {
        const was = fstate[k];
        fstate[k] = s[k];
        if (s[k] === 2) {
          if (k === play && !opts.reduced && prog[k] < 1) playing.add(k);
          else if (was !== 2 || prog[k] < 1) {
            playing.delete(k);
            prog[k] = 1;
            poseFast(k);
          }
        } else if (prog[k] !== 0) {
          playing.delete(k);
          prog[k] = 0;
          poseFast(k);
        }
      }
      applyLook();
    },
    section(id) {
      const was = cutOn;
      cutOn = !!id;
      secNow = id ? SEC_OF(id) : null;
      if (secNow) {
        buildCaps();
        plane.normal.set(secNow.axis === "x" ? -1 : 0, 0, secNow.axis === "z" ? -1 : 0); // 카메라 쪽(+x · +z)을 걷어 낸다
        plane.constant = secNow.at;
      }
      // 가까운 단면(탭 · 열 통로)은 평소보다 더 다가가야 보인다
      controls.minDistance = cutOn ? 0.25 : 0.9;
      if (was !== cutOn) {
        // 자르는 면을 붙이고 떼면 재질을 다시 만든다(한 번만)
        for (const n of nodes)
          for (const m of n.mats) {
            m.clippingPlanes = cutOn ? [plane] : null;
            m.clipShadows = true;
            // Blender에서 온 재질은 양면이라 잘린 부품의 안쪽이 원래 재질로 칠해져 단면 색과 겹친다 — 자르는 동안은 앞면만
            if (m.userData.side === undefined) m.userData.side = m.side;
            m.side = cutOn ? THREE.FrontSide : m.userData.side;
            m.needsUpdate = true;
          }
      }
      applyLook();
      if (secNow) focus("cut");
    },
    xray(x) {
      xr = x;
      applyLook();
    },
    aim(a) {
      focus(a === "home" ? null : a);
    },
    interactive(on) {
      canPick = on;
      if (!on && hov) {
        hov = null;
        hoverCb(null);
      }
      canvas.style.cursor = "grab";
      applyLook();
    },
    progress: (k) => prog[k],
    fastCount: () => ({
      lid: fasts.lid.length,
      bms: fasts.bms.length,
      module: fasts.module.length,
      weld: fasts.weld.length,
    }),
    marks,
    onChange: (cb) => void changeCbs.push(cb),
    onPick: (cb) => void (pickCb = cb),
    onHover: (cb) => void (hoverCb = cb),
    size: () => ({ L: sizeV.x, W: sizeV.z, H: sizeV.y }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      controls.dispose();
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
      capMats.forEach((m) => m.dispose());
      ownMats.forEach((m) => {
        const sm = m as THREE.MeshStandardMaterial;
        [sm.map, sm.normalMap, sm.roughnessMap, sm.metalnessMap, sm.emissiveMap].forEach((t) => t?.dispose());
        m.dispose();
      });
      blobTex.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
