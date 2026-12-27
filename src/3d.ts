// three.js 렌더러: plan.ts의 데이터(방 · 벽 · 개구부 · 가구)를 그대로 3D로 만든다.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PLAN, type MatKey, type Layer, type Wall, type Room, type Door } from './plan';

const H = PLAN.ceilingHeight;

// ── 재질 ─────────────────────────────────────────────────────
function std(color: string, roughness = 0.8, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}
const MATS: Record<MatKey, THREE.MeshStandardMaterial> = {
  wall: std('#f5f3ec'), wood: std('#b98f5c'), oak: std('#d9bd92', 0.7), white: std('#f1efe8', 0.6),
  metal: std('#c2c7c6', 0.3, 0.75), black: std('#22262a', 0.4), cloth: std('#e4dccb', 0.95), rug: std('#eeeae0', 1),
  frame: std('#8d8a7e', 0.5), tile: std('#dedcd2', 0.6), stone: std('#cfc9bb', 0.85),
  glass: std('#bfd8d4', 0.1, 0, { transparent: true, opacity: 0.22, depthWrite: false }),
  fabric: std('#f6f1e4', 0.9, 0, { transparent: true, opacity: 0.62, depthWrite: false }),
  frost: std('#f4f1e8', 0.4, 0, { transparent: true, opacity: 0.85 }),
  mirror: std('#eef3f4', 0.04, 1),
  rattan: std('#cfc3a6', 1), weave: std('#b9a67f', 1),
  led: std('#fff1cc', 0.5, 0, { emissive: new THREE.Color('#ffd98a'), emissiveIntensity: 2.2 }),
};

/** 바닥 패턴: 원목 마루(세로 이음) / 600각 타일 줄눈 — 박스 수백 개 대신 캔버스 텍스처 */
function floorMaterial(kind: Room['floor'], w: number, d: number): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  if (kind === 'wood') {
    g.fillStyle = '#d6b98f'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#bb9c70'; g.fillRect(0, 0, 3, 256); g.fillRect(0, 0, 256, 2);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,115,70,${Math.random() * 0.08})`; g.fillRect(Math.random() * 256, 0, 1 + Math.random() * 3, 256); }
  } else {
    g.fillStyle = '#e1dfd4'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, 4, 256); g.fillRect(0, 0, 256, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (kind === 'wood') tex.repeat.set(w / 0.19, d / 1.12); else tex.repeat.set(w / 0.6, d / 0.6);
  return new THREE.MeshStandardMaterial({ map: tex, roughness: kind === 'wood' ? 0.7 : 0.55 });
}

// ── 씬 ───────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9e6df');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.body.appendChild(renderer.domElement);
// 실내에서도 벽이 어둡게 죽지 않고 스텐·거울이 반사되도록 환경광을 깐다
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
labelRenderer.domElement.className = 'labels';
document.body.appendChild(labelRenderer.domElement);

const camera = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, 0.02, 120);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 0.7;
controls.maxDistance = 28;

const groups = {
  floor: new THREE.Group(), walls: new THREE.Group(), ceiling: new THREE.Group(),
  labels: new THREE.Group(),
} as const;
const layers: Record<Layer, THREE.Group> = { base: new THREE.Group(), counter: new THREE.Group(), led: new THREE.Group() };
const people = new THREE.Group();
scene.add(people);
/** 옵션 그룹: 'livingDoor:4' 같은 키마다 Group 하나 */
const optGroups = new Map<string, THREE.Group>();
function optGroup(g: string, v: string) {
  const key = `${g}:${v}`;
  let grp = optGroups.get(key);
  if (!grp) { grp = new THREE.Group(); grp.name = key; optGroups.set(key, grp); scene.add(grp); }
  return grp;
}
function setOption(g: string, v: string) {
  for (const [key, grp] of optGroups) if (key.startsWith(g + ':')) grp.visible = key === `${g}:${v}`;
}
Object.values(groups).forEach(g => scene.add(g));
Object.values(layers).forEach(g => scene.add(g));

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, name: string, parent: THREE.Object3D) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = !(mat as THREE.MeshStandardMaterial).transparent;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ── 방: 바닥 + 천장 + 라벨 ───────────────────────────────────
for (const r of PLAN.rooms) {
  const w = r.x[1] - r.x[0], d = r.z[1] - r.z[0];
  const cx = (r.x[0] + r.x[1]) / 2, cz = (r.z[0] + r.z[1]) / 2;
  mesh(new THREE.BoxGeometry(w, 0.18, d), floorMaterial(r.floor, w, d), `${r.name} 바닥`, groups.floor).position.set(cx, -0.09, cz);
  mesh(new THREE.BoxGeometry(w, 0.08, d), MATS.wall, `${r.name} 천장`, groups.ceiling).position.set(cx, H + 0.04, cz);
  if (r.label) {
    const el = document.createElement('div');
    el.className = 'room-label';
    const r50 = (v: number) => (Math.round(v * 20) * 50).toLocaleString();
    el.innerHTML = `${r.name}<small>${r.dim ?? `약 ${r50(w)} × ${r50(d)}`}</small>`;
    const lbl = new CSS2DObject(el);
    lbl.position.set(cx, 0.05, cz);
    groups.labels.add(lbl);
  }
}

// ── 벽: 개구부(창/문) 기준으로 자동 분할 ─────────────────────
function buildWall(w: Wall) {
  const [x1, z1] = w.from, [x2, z2] = w.to;
  const len = Math.hypot(x2 - x1, z2 - z1);
  const ux = (x2 - x1) / len, uz = (z2 - z1) / len;
  const rotY = -Math.atan2(uz, ux);
  const seg = (s0: number, s1: number, y0: number, y1: number, mat: THREE.Material, name: string, depth = w.t) => {
    if (s1 - s0 < 1e-3 || y1 - y0 < 1e-3) return;
    const s = (s0 + s1) / 2;
    const m = mesh(new THREE.BoxGeometry(s1 - s0, y1 - y0, depth), mat, name, groups.walls);
    m.position.set(x1 + ux * s, (y0 + y1) / 2, z1 + uz * s);
    m.rotation.y = rotY;
  };
  const ops = [...(w.openings ?? [])].sort((a, b) => a.at - b.at);
  let cursor = 0;
  for (const o of ops) {
    const a = o.at - o.width / 2, b = o.at + o.width / 2;
    seg(cursor, a, 0, H, MATS.wall, w.name);
    seg(a, b, 0, o.sill, MATS.wall, `${w.name} 하부`);
    seg(a, b, o.sill + o.height, H, MATS.wall, `${w.name} 상부`);
    if (o.kind === 'window') {
      seg(a, b, o.sill, o.sill + o.height, MATS.glass, `${w.name} 유리`, 0.03);
      const n = o.mullions ?? 1;
      for (let i = 0; i <= n; i++) {
        const s = a + (o.width * i) / n;
        seg(s - 0.022, s + 0.022, o.sill, o.sill + o.height, MATS.frame, `${w.name} 창틀`, 0.06);
      }
      seg(a, b, o.sill - 0.025, o.sill + 0.025, MATS.frame, `${w.name} 창틀`, 0.06);
      seg(a, b, o.sill + o.height - 0.025, o.sill + o.height + 0.025, MATS.frame, `${w.name} 창틀`, 0.06);
    }
    cursor = b;
  }
  seg(cursor, len, 0, H, MATS.wall, w.name);
}
PLAN.walls.forEach(buildWall);

// ── 가구/설비 ────────────────────────────────────────────────
let artwall: THREE.Mesh | undefined;
for (const p of PLAN.parts) {
  const parent = p.opt ? optGroup(p.opt.g, p.opt.v) : layers[p.layer ?? 'base'];
  const geo = p.kind === 'box' ? new THREE.BoxGeometry(...p.s) : new THREE.CylinderGeometry(p.r, p.r, p.h, 48);
  const m = mesh(geo, MATS[p.mat], p.name, parent);
  m.position.set(...p.p);
  if (p.rot) m.rotation.set(...p.rot);
  if (p.kind === 'box' && p.tag === 'artwall') artwall = m;
}

// ── 문 (클릭하거나 E 키로 여닫음) ────────────────────────────
interface DoorState { def: Door; pivot: THREE.Group; mover: THREE.Group; width: number; openAngle: number; t: number; target: number }
const doorStates: DoorState[] = [];
const doorsGroup = new THREE.Group();
scene.add(doorsGroup);
function buildDoor(def: Door) {
  const dx = def.b[0] - def.a[0], dz = def.b[1] - def.a[1];
  const w = Math.hypot(dx, dz), h = def.height, th = 0.04;
  const pivot = new THREE.Group();
  pivot.position.set(def.a[0], 0, def.a[1]);
  pivot.rotation.y = -Math.atan2(dz, dx);          // 로컬 +x가 a→b
  const mover = new THREE.Group();
  pivot.add(mover);
  const add = (x0: number, x1: number, y0: number, y1: number, depth: number, mat: THREE.Material, zc = 0) => {
    const m = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, depth), mat, def.name, mover);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, zc);
    return m;
  };
  if (def.style === 'slab') {
    add(0, w, 0, h, th, MATS[def.mat ?? 'white']);
  } else {
    const f = 0.045, oak = MATS.oak;
    add(f, w - f, f, h - f, 0.012, MATS.fabric);
    add(0, f, 0, h, th, oak); add(w - f, w, 0, h, th, oak); add(0, w, 0, f, th, oak); add(0, w, h - f, h, th, oak);
    if (def.bars === 'v') for (const k of [1 / 3, 2 / 3]) add(w * k - 0.013, w * k + 0.013, f, h - f, th * 0.8, oak);
    for (const y of [0.42, h - 0.45]) add(f, w - f, y, y + 0.03, th * 0.8, oak);
  }
  const hx = w - 0.09;                               // 손잡이는 경첩 반대쪽
  for (const side of [-1, 1]) {
    if (def.handle === 'lever') { add(hx - 0.11, hx + 0.01, 0.99, 1.01, 0.02, MATS.metal, side * (th / 2 + 0.04)); add(hx - 0.01, hx + 0.01, 0.99, 1.01, 0.05, MATS.metal, side * (th / 2 + 0.02)); }
    if (def.handle === 'bar') add(hx - 0.018, hx + 0.018, 0.93, 1.1, 0.02, MATS.metal, side * (th / 2 + 0.01));
    if (def.handle === 'recess') add(hx - 0.011, hx + 0.011, 0.95, 1.05, 0.006, MATS.metal, side * (th / 2 + 0.002));
  }
  (def.opt ? optGroup(def.opt.g, def.opt.v) : doorsGroup).add(pivot);
  let openAngle = Math.PI / 2 * 1.02;
  if (def.type === 'swing' && def.swingTo) {
    pivot.updateMatrixWorld(true);
    const local = pivot.worldToLocal(new THREE.Vector3(def.swingTo[0], 0, def.swingTo[1]));
    openAngle *= local.z > 0 ? -1 : 1;
  }
  const st: DoorState = { def, pivot, mover, width: w, openAngle, t: 0, target: 0 };
  mover.traverse(o => { o.userData.door = st; });
  if (def.type !== 'fixed') doorStates.push(st);
}
PLAN.doors.forEach(buildDoor);
function applyDoor(st: DoorState) {
  const e = st.t * st.t * (3 - 2 * st.t);
  if (st.def.type === 'swing') st.mover.rotation.y = st.openAngle * e;
  else st.mover.position.x = -st.width * 0.95 * e;
}
const isShown = (o: THREE.Object3D | null): boolean => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const toggleDoor = (st: DoorState) => { st.target = st.target ? 0 : 1; };
function setAllDoors(open: boolean) { for (const st of doorStates) st.target = open ? 1 : 0; }

// ── 인물 (키 비교용) ─────────────────────────────────────────
for (const who of PLAN.people) {
  const g = new THREE.Group();
  const h = who.height, head = h * 0.068, leg = h * 0.47, torso = h * 0.33;
  const skin = std('#e3b99a', 0.8), top = std(who.top, 0.9), bottom = std(who.bottom, 0.9);
  for (const sx of [-1, 1]) {
    mesh(new THREE.CapsuleGeometry(h * 0.045, leg - h * 0.09, 6, 16), bottom, who.name, g).position.set(sx * h * 0.055, leg / 2, 0);
    const arm = mesh(new THREE.CapsuleGeometry(h * 0.03, h * 0.3, 6, 12), top, who.name, g);
    arm.position.set(sx * h * 0.13, leg + torso - h * 0.17, 0);
  }
  const body = mesh(new THREE.CapsuleGeometry(h * 0.095, torso - h * 0.19, 6, 16), top, who.name, g);
  body.position.y = leg + torso / 2 - h * 0.01; body.scale.z = 0.62;
  mesh(new THREE.CylinderGeometry(h * 0.025, h * 0.028, h * 0.05, 12), skin, who.name, g).position.y = leg + torso + h * 0.01;
  const hd = mesh(new THREE.SphereGeometry(head, 24, 16), skin, who.name, g);
  hd.position.y = h - head; hd.scale.y = 1.12;
  mesh(new THREE.BoxGeometry(head * 0.5, head * 0.25, head * 0.5), skin, `${who.name} 코`, g).position.set(0, h - head, head * 0.95);
  g.position.set(who.x, 0, who.z);
  g.rotation.y = who.face;
  const el = document.createElement('div');
  el.className = 'room-label person';
  el.textContent = `${who.name} cm`;
  const lbl = new CSS2DObject(el);
  lbl.position.set(0, h + 0.18, 0);
  g.add(lbl);
  people.add(g);
}

// ── 조명 ─────────────────────────────────────────────────────
scene.add(new THREE.HemisphereLight('#fff9e8', '#b5ad9c', 0.9));
const sun = new THREE.DirectionalLight('#fff5df', 1.9);
sun.position.set(-1, 12, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 50 });
sun.shadow.bias = -0.0004;
scene.add(sun);
const fill = new THREE.DirectionalLight('#e5efff', 0.9);
fill.position.set(-5, 6, -6);
scene.add(fill);

// ── 초기 표시 상태 ───────────────────────────────────────────
groups.ceiling.visible = false;

// ── UI ───────────────────────────────────────────────────────
function view(key: string) {
  const v = PLAN.views[key];
  camera.position.set(...v.cam);
  controls.target.set(...v.target);
  controls.update();
}
const nav = document.getElementById('views')!;
for (const [key, v] of Object.entries(PLAN.views)) {
  const b = document.createElement('button');
  b.textContent = v.label;
  b.onclick = () => view(key);
  nav.appendChild(b);
}
const startView = location.hash.slice(1).split('&')[0];
view(startView in PLAN.views ? startView : 'all');

const bind = (id: string, fn: (el: HTMLInputElement & HTMLSelectElement) => void) => {
  const el = document.getElementById(id) as HTMLInputElement & HTMLSelectElement;
  el.addEventListener('change', () => fn(el));
  fn(el);
};
bind('walls', e => (groups.walls.visible = e.checked));
bind('ceiling', e => (groups.ceiling.visible = e.checked));
bind('led', e => (layers.led.visible = e.checked));
bind('labels', e => (groups.labels.visible = e.checked));
bind('people', e => { people.visible = e.checked; people.traverse(o => { if (o instanceof CSS2DObject) o.visible = e.checked; }); });
bind('finish', e => { if (artwall) artwall.material = e.value === 'stone' ? MATS.stone : MATS.white; });
bind('height', e => (layers.counter.position.y = +e.value - 0.9));
// 주방 입구: 기둥을 끄면 패브릭도 같이 사라진다
const pillarEl = document.getElementById('pillar') as HTMLInputElement, fabricEl = document.getElementById('fabric') as HTMLInputElement;
const syncEntry = () => {
  fabricEl.disabled = !pillarEl.checked;
  setOption('pillar', pillarEl.checked ? 'on' : 'off');
  setOption('fabric', pillarEl.checked && fabricEl.checked ? 'on' : 'off');
};
pillarEl.addEventListener('change', syncEntry); fabricEl.addEventListener('change', syncEntry); syncEntry();
// 선택 옵션 (plan.ts의 options에서 자동 생성). URL 예: index.html#kitchen&upper=2&livingDoor=5
const hashArgs = new Map(location.hash.slice(1).split('&').map(kv => kv.split('=') as [string, string]));
const optBox = document.getElementById('options')!;
for (const def of PLAN.options) {
  const label = document.createElement('label');
  label.textContent = def.label + ' ';
  const sel = document.createElement('select');
  for (const c of def.choices) sel.add(new Option(c.label, c.v));
  sel.value = def.choices.some(c => c.v === hashArgs.get(def.id)) ? hashArgs.get(def.id)! : def.initial;
  sel.onchange = () => setOption(def.id, sel.value);
  setOption(def.id, sel.value);
  label.appendChild(sel);
  optBox.appendChild(label);
}

const download = (data: unknown, filename: string) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
document.getElementById('savePlan')!.onclick = () => download(PLAN, 'dongcheon-plan.json');
document.getElementById('saveScene')!.onclick = () => download(scene.toJSON(), 'dongcheon-three-scene.json');
document.getElementById('shot')!.onclick = () => {
  const a = document.createElement('a');
  a.href = renderer.domElement.toDataURL('image/png');
  a.download = 'dongcheon-3d.png';
  a.click();
};

// ── 걸어다니기 (1인칭) ───────────────────────────────────────
// 포인터 락 없이 동작: 드래그 = 둘러보기, WASD/방향키 = 이동, 문 클릭 또는 E = 여닫기
const walk = { on: false, yaw: 0, pitch: 0, eye: 1.51, keys: new Set<string>() };
const RADIUS = 0.2;
let wallBoxes: THREE.Box3[] = [];
function collectWallBoxes() {
  scene.updateMatrixWorld(true);
  wallBoxes = [];
  groups.walls.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const box = new THREE.Box3().setFromObject(o);
    if (box.min.y < 1.5 && box.max.y > 0.3) wallBoxes.push(box);   // 몸 높이에 걸리는 벽·창만
  });
  for (const g of [layers.base, layers.counter]) g.traverse(o => {    // 키 큰 가구도 막는다
    if (!(o instanceof THREE.Mesh)) return;
    const box = new THREE.Box3().setFromObject(o);
    if (box.max.y > 0.6 && box.min.y < 1.2 && box.max.y - box.min.y > 0.5) wallBoxes.push(box);
  });
}
const tmpBox = new THREE.Box3();
function blocked(x: number, z: number) {
  const hit = (b: THREE.Box3) => x > b.min.x - RADIUS && x < b.max.x + RADIUS && z > b.min.z - RADIUS && z < b.max.z + RADIUS;
  if (groups.walls.visible && wallBoxes.some(hit)) return true;
  for (const st of doorStates) {
    if (st.t > 0.6 || !isShown(st.pivot)) continue;                  // 열린 문은 지나갈 수 있다
    if (hit(tmpBox.setFromObject(st.mover))) return true;
  }
  return false;
}
const walkBtn = document.getElementById('walk') as HTMLButtonElement;
const hint = document.getElementById('hint')!;
const ceilEl = document.getElementById('ceiling') as HTMLInputElement;
function setWalk(on: boolean, at = PLAN.walkStart) {
  walk.on = on;
  controls.enabled = !on;
  walkBtn.textContent = on ? '걸어다니기 끝내기' : '걸어다니기';
  walkBtn.classList.toggle('on', on);
  hint.textContent = on ? '드래그: 둘러보기 · W A S D / 방향키: 이동 · Shift: 빠르게 · 문 클릭 또는 E: 여닫기 · Esc: 끝내기' : '드래그: 회전 · 스크롤: 확대 · 우클릭 드래그: 이동 · 문 클릭: 여닫기';
  ceilEl.checked = on; ceilEl.dispatchEvent(new Event('change'));
  if (on) {
    collectWallBoxes();
    walk.yaw = at.yaw; walk.pitch = 0;
    camera.position.set(at.x, walk.eye, at.z);
    renderer.domElement.focus();
  } else { walk.keys.clear(); camera.rotation.set(0, 0, 0); view('all'); }
}
walkBtn.onclick = () => setWalk(!walk.on);
bind('eye', e => { walk.eye = +e.value; });
document.getElementById('doorsOpen')!.onclick = () => setAllDoors(true);
document.getElementById('doorsClose')!.onclick = () => setAllDoors(false);
// 뷰 버튼을 누르면 걷기 모드에서 빠져나온다
nav.addEventListener('click', () => { if (walk.on) { walk.on = false; controls.enabled = true; walkBtn.textContent = '걸어다니기'; walkBtn.classList.remove('on'); } }, true);

const raycaster = new THREE.Raycaster();
function doorAt(clientX: number, clientY: number): DoorState | undefined {
  const r = renderer.domElement.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), camera);
  for (const hit of raycaster.intersectObjects(scene.children, true)) {
    if (!isShown(hit.object) || (hit.object as THREE.Mesh).material === MATS.glass) continue;
    const st = hit.object.userData.door as DoorState | undefined;
    return st && st.def.type !== 'fixed' ? st : undefined;      // 맨 앞에 보이는 것이 문일 때만
  }
}
function nearestDoor(): DoorState | undefined {
  let best: DoorState | undefined, bestD = 1.8;
  for (const st of doorStates) {
    if (!isShown(st.pivot)) continue;
    const cx = (st.def.a[0] + st.def.b[0]) / 2, cz = (st.def.a[1] + st.def.b[1]) / 2;
    const d = Math.hypot(cx - camera.position.x, cz - camera.position.z);
    if (d < bestD) { bestD = d; best = st; }
  }
  return best;
}
const el = renderer.domElement;
el.tabIndex = 0;
let drag: { x: number; y: number; moved: number } | null = null;
el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
  if (walk.on) { walk.yaw -= dx * 0.004; walk.pitch = Math.max(-1.2, Math.min(1.2, walk.pitch - dy * 0.004)); }
});
addEventListener('pointerup', e => {
  if (drag && drag.moved < 6) { const st = doorAt(e.clientX, e.clientY); if (st) toggleDoor(st); }
  drag = null;
});
el.addEventListener('pointermove', e => { if (!drag) el.style.cursor = doorAt(e.clientX, e.clientY) ? 'pointer' : ''; });
addEventListener('keydown', e => {
  if ((e.target as HTMLElement).tagName === 'SELECT' || (e.target as HTMLElement).tagName === 'INPUT') return;
  if (!walk.on) return;
  if (e.code === 'Escape') return setWalk(false);
  if (e.code === 'KeyE') { const st = nearestDoor(); if (st) toggleDoor(st); return; }
  walk.keys.add(e.code);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => walk.keys.delete(e.code));
addEventListener('blur', () => walk.keys.clear());

function stepWalk(dt: number) {
  const k = walk.keys, f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  const r = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
  if (k.has('ArrowLeft')) walk.yaw += 1.8 * dt;
  if (k.has('ArrowRight')) walk.yaw -= 1.8 * dt;
  if (f || r) {
    const sp = (k.has('ShiftLeft') || k.has('ShiftRight') ? 2.8 : 1.4) * dt / Math.hypot(f, r);
    const sin = Math.sin(walk.yaw), cos = Math.cos(walk.yaw);
    const mx = (-sin * f + cos * r) * sp, mz = (-cos * f - sin * r) * sp;
    const p = camera.position;
    if (!blocked(p.x + mx, p.z)) p.x += mx;      // 축을 나눠 시도해서 벽을 타고 미끄러지게
    if (!blocked(p.x, p.z + mz)) p.z += mz;
  }
  camera.position.y += (walk.eye - camera.position.y) * Math.min(1, dt * 8);
  camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  labelRenderer.setSize(innerWidth, innerHeight);
});
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  for (const st of doorStates) if (st.t !== st.target) { st.t = st.target > st.t ? Math.min(1, st.t + dt * 1.8) : Math.max(0, st.t - dt * 1.8); applyDoor(st); }
  if (walk.on) stepWalk(dt); else controls.update();
  // 실내 시점에서는 다른 방 라벨이 벽을 뚫고 보이므로 공간 라벨을 숨긴다
  const overhead = camera.position.y > 3.5;
  for (const l of groups.labels.children) l.visible = overhead && groups.labels.visible;
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});
document.getElementById('status')!.textContent = `공간 ${PLAN.rooms.length} · 벽 ${PLAN.walls.length} · 부재 ${PLAN.parts.length}개 · 층고 ${Math.round(H * 1000).toLocaleString()} mm`;
if (hashArgs.get('doors') === 'open') for (const st of doorStates) { st.target = st.t = 1; applyDoor(st); }
const w0 = hashArgs.get('walk')?.split('_').map(Number);
if (w0?.length === 3) setWalk(true, { x: w0[0], z: w0[1], yaw: (w0[2] * Math.PI) / 180 });
if (hashArgs.has('selftest')) {
  // 충돌 자가 점검: 거실 한가운데는 비어 있고, TV 벽 속과 닫힌 입구방 문은 막혀 있어야 한다
  collectWallBoxes();
  const d = doorStates.find(st => st.def.name === '입구방 문')!;
  const mid: [number, number] = [(d.def.a[0] + d.def.b[0]) / 2, (d.def.a[1] + d.def.b[1]) / 2];
  const closed = blocked(...mid); d.t = 1; applyDoor(d); scene.updateMatrixWorld(true);
  document.title = `selftest free=${!blocked(PLAN.walkStart.x, PLAN.walkStart.z)} wall=${blocked(-2.5, 1)} doorClosed=${closed} doorOpen=${!blocked(...mid)} boxes=${wallBoxes.length}`;
}
(window as unknown as { __ready: boolean }).__ready = true;
