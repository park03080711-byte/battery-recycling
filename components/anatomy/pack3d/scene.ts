/* 배터리팩 3D 장면 (Three.js) — public/anatomy/pack.glb(그림 해부도와 같은 Blender 모델)를 띄우고,
   부품을 고르고 · 층층이 띄우고(분해) · 번호 표식과 치수선 자리를 화면 좌표로 알려 준다.
   좌표는 m, Y가 위. 이 파일은 3D를 열 때만 불러온다(동적 import). */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type PartId = "lid" | "bms" | "module" | "cell" | "case";
export const PART_IDS: PartId[] = ["cell", "module", "bms", "case", "lid"];

export type Mark = { id: string; x: number; y: number; hidden: boolean };
export type PackHandle = {
  setExplode: (t: number) => void;
  select: (p: PartId | null) => void;
  hover: (p: PartId | null) => void;
  home: () => void;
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

const HOME = { pos: new THREE.Vector3(2.15, 2.05, 2.4), target: new THREE.Vector3(0.07, 0.02, -0.02) };
const ACCENT = new THREE.Color(0x4f8cff);

export async function createPack(canvas: HTMLCanvasElement, url: string, opts: { reduced?: boolean } = {}): Promise<PackHandle> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const small = Math.min(canvas.clientWidth, canvas.clientHeight) < 520;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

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
  Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.2, bottom: -1.2, near: 0.5, far: 8 });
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
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.0), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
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

  type Node = { obj: THREE.Object3D; part: PartId; group: string; base: THREE.Vector3; mats: THREE.MeshStandardMaterial[]; box: THREE.Box3 };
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
    nodes.push({ obj, part, group, base: obj.position.clone(), mats, box: new THREE.Box3().setFromObject(obj) });
  });

  const fineNodes = nodes.filter((n) => isFine(n.obj.name));
  let fineOn: boolean | null = null;
  const updateFine = () => {
    const on = camera.position.distanceTo(controls.target) < FINE_D;
    if (on === fineOn) return;
    fineOn = on;
    fineNodes.forEach((n) => (n.obj.visible = on));
    needs = true;
  };

  const packBox = new THREE.Box3();
  nodes.forEach((n) => packBox.union(n.box));
  const sizeV = packBox.getSize(new THREE.Vector3());

  /* 상태 */
  let ex = 0,
    exTarget = 0;
  let sel: PartId | null = null;
  let hov: PartId | null = null;
  const camGoal = { pos: HOME.pos.clone(), target: HOME.target.clone(), on: false };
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
    const lidOp = lidOpacity();
    const ghostLid = lidOp < 0.99;
    for (const n of nodes) {
      const on = n.part === sel,
        hv = n.part === hov && !on;
      for (const m of n.mats) {
        m.emissive.copy(on ? ACCENT : hv ? ACCENT : new THREE.Color(0));
        m.emissiveIntensity = on ? 0.32 : hv ? 0.16 : 0;
        const ghost = n.part === "lid" && ghostLid;
        m.transparent = ghost || m.userData.tr;
        m.opacity = ghost ? lidOp * m.userData.op : m.userData.op;
        m.depthWrite = !ghost;
      }
      n.obj.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = !(n.part === "lid" && ghostLid)) : null));
    }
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

  const focus = (p: PartId | null, keepDir = false) => {
    if (!p) {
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
    if (e.pointerType !== "mouse" || down) return;
    const p = pickAt(e.clientX, e.clientY);
    if (p !== hov) {
      hov = p;
      canvas.style.cursor = p ? "pointer" : "grab";
      applyLook();
      hoverCb(p);
    }
  };
  const onUp = (e: PointerEvent) => {
    if (down && !dragging) pickCb(pickAt(e.clientX, e.clientY));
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
    const out: Mark[] = PART_IDS.map((p) => ({ id: p, ...proj(ANCHOR[p](partBox(p))) }));
    const y0 = 0.002,
      m = 0.09;
    const { min, max } = packBox;
    out.push({ id: "dimL-a", ...proj(new THREE.Vector3(min.x, y0, max.z + m)) });
    out.push({ id: "dimL-b", ...proj(new THREE.Vector3(max.x, y0, max.z + m)) });
    out.push({ id: "dimW-a", ...proj(new THREE.Vector3(max.x + m, y0, max.z)) });
    out.push({ id: "dimW-b", ...proj(new THREE.Vector3(max.x + m, y0, min.z)) });
    return out;
  };

  /* 돌리기 */
  let raf = 0;
  let alive = true;
  const loop = () => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    let moving = controls.update();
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
      updateFine();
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
