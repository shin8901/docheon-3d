import { finishes, floorSize, classySize, ensuiteTiles, bathTiles, entryTile, serviceTile } from './finishes';
import { wishbone } from './ch24';
import lightingCircuit from './drawings/lighting-circuit.jpg';
import outletPlan from './drawings/outlet-plan.jpg';
// three.js 렌더러: plan.ts의 데이터(방 · 벽 · 개구부 · 가구)를 그대로 3D로 만든다.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { PLAN, type MatKey, type Layer, type Wall, type Room, type Door } from './plan';

const H = PLAN.ceilingHeight;

// ── 재질 (텍스처는 전부 캔버스로 그려서 파일 하나로 동작) ───
type Draw = (g: CanvasRenderingContext2D, n: number) => void;
function tex(n: number, draw: Draw, repeat: [number, number] = [1, 1], color = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  draw(c.getContext('2d')!, n);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  return t;
}
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** 잔 노이즈: 회색 점을 뿌려 bump/roughness용 질감을 만든다 */
const speckle = (lo: number, hi: number, cell = 2): Draw => (g, n) => {
  for (let y = 0; y < n; y += cell) for (let x = 0; x < n; x += cell) {
    const v = Math.round(lo + (hi - lo) * rnd());
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, cell, cell);
  }
};
/** 나뭇결: 세로로 흐르는 결 + 옹이 느낌의 짙은 줄 */
const grain = (base: [number, number, number], depth = 22, lines = 140): Draw => (g, n) => {
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, n, n);
  for (let i = 0; i < lines; i++) {
    const x = rnd() * n, w = 0.6 + rnd() * 2.4, d = (rnd() - 0.55) * depth;
    g.strokeStyle = `rgba(${base.map(c => Math.max(0, Math.min(255, c + d * 2))).join(',')},${0.25 + rnd() * 0.45})`;
    g.lineWidth = w; g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= n; y += n / 8) g.lineTo(x + Math.sin(y * 0.02 + i) * 3, y);
    g.stroke();
  }
};
const tiles: Draw = (g, n) => {
  g.fillStyle = '#e4dccb'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '150,146,134'},${rnd() * 0.07})`; g.fillRect(rnd() * n, rnd() * n, 2 + rnd() * 14, 2 + rnd() * 6); }
  g.fillStyle = '#b9b6aa'; g.fillRect(0, 0, n, 3); g.fillRect(0, 0, 3, n);
};
/** 사비석(트래버틴) 느낌: 가로로 흐르는 층 + 작은 기공 */
const travertine: Draw = (g, n) => {
  g.fillStyle = '#d5cdbc'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) {
    const y = rnd() * n;
    g.strokeStyle = `rgba(${rnd() > 0.5 ? '236,229,214' : '176,164,142'},${0.12 + rnd() * 0.3})`;
    g.lineWidth = 0.5 + rnd() * 3.5; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= n; x += n / 6) g.lineTo(x, y + (rnd() - 0.5) * 7);
    g.stroke();
  }
  for (let i = 0; i < 380; i++) { g.fillStyle = `rgba(120,108,88,${0.15 + rnd() * 0.3})`; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, 1 + rnd() * 4, 0.6 + rnd() * 1.4, 0, 0, 7); g.fill(); }
};
const weaveDraw = (a: string, b: string, cell: number): Draw => (g, n) => {
  g.fillStyle = a; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += cell) for (let x = 0; x < n; x += cell) {
    g.fillStyle = ((x + y) / cell) % 2 ? b : a;
    g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y, cell, 1);
  }
};
const brushed: Draw = (g, n) => {
  g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 1400; i++) { const v = 90 + rnd() * 110; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rnd() * n, rnd() * n, 30 + rnd() * 120, 1); }
};

const T = {
  potBump: tex(256, speckle(100, 210, 2), [10, 10], false),
  clothBump: tex(256, speckle(70, 190, 2), [5, 5], false),
  oak: tex(512, grain([194,164,131],15)),
  walnut: tex(512, grain([176, 138, 92], 26)),
  ash: tex(512, grain([232, 214, 186], 12, 90)),
  teak: tex(512, grain([176, 118, 70], 24)),
  stone: tex(512, travertine, [1.5, 1]),
  /** 패브릭 접합유리 누드베이지: 베이지 바탕에 굵기가 고르지 않은 가로·세로 실이 성글게 엮인 망사 (제품 사진 기준) */
  fabglass: tex(512, (g, n) => {
    g.fillStyle = '#cdb99c'; g.fillRect(0, 0, n, n);
    const cells = 32, c = n / cells;
    for (let i = 0; i < cells; i++) for (const vert of [false, true]) {
      const p = i * c + (rnd() - .5) * 1.5, w = 2 + rnd() * 2.2;
      g.fillStyle = `rgba(${236 + rnd() * 12},${228 + rnd() * 10},${210 + rnd() * 10},${.55 + rnd() * .3})`;
      if (vert) g.fillRect(p, 0, w, n); else g.fillRect(0, p, n, w);
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(150,128,100,${rnd() * .12})`; g.fillRect(rnd() * n, rnd() * n, 4 + rnd() * 30, 2 + rnd() * 6); }
  }, [4.5, 13]),
  stoneBump: tex(512, travertine, [1.5, 1], false),
  rattan: tex(128, weaveDraw('#cdbf9f', '#b29f78', 8), [6, 3]),
  weave: tex(1024, (g,n) => {
    // Four triangular fields of wrapped natural paper cord.
    g.translate(n/2,n/2);
    for (let side=0; side<4; side++) {
      g.save();
      g.beginPath(); g.moveTo(0,2); g.lineTo(-514,-512); g.lineTo(514,-512); g.closePath(); g.clip();
      for (let x=-512; x<512; x+=8) {
        g.fillStyle = '#91734f'; g.fillRect(x,-512,8,514);
        g.fillStyle = rnd()>.5 ? '#d8bd91' : '#ceb488'; g.fillRect(x,-512,7,514);
        g.fillStyle = '#ead4ae'; g.fillRect(x+1,-512,2,514);
      }
      g.restore(); g.rotate(Math.PI/2);
    }
  }),
  brushed: tex(256, brushed, [1, 1], false),
  // 세로 리브 타일: 1장 = 0.2 m 폭에 리브 8줄 (월드 m 단위 UV)
  flute: tex(256, (g, n) => { g.fillStyle = '#ece3d4'; g.fillRect(0, 0, n, n); for (let x = 0; x < n; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#d9cfbf'); gr.addColorStop(.25, '#f1e9db'); gr.addColorStop(.7, '#ece3d4'); gr.addColorStop(1, '#d2c8b8'); g.fillStyle = gr; g.fillRect(x, 0, 32, n); } }, [5, 5]),
  rug: tex(256, speckle(225, 245, 3), [4, 4]),
};
function std(color: string, roughness = 0.8, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}
const MATS: Record<MatKey, THREE.MeshStandardMaterial> = {
  wall: std('#ffffff', .92, 0, { map: finishes.wall, bumpMap: finishes.wall, bumpScale: .12 }),
  wood: std('#ffffff', 0.6, 0, { map: T.walnut }),
  everoak: std('#ffffff', .68, 0, { map: finishes.film, bumpMap: finishes.film, bumpScale: .025 }),
  oak: std('#ffffff', .68, 0, { map: T.oak }),
  white: std('#f3efe6', 0.5),
  metal: std('#dcdedd', 0.4, 0.55, { roughnessMap: T.brushed }),
  black: std('#1f2225', 0.45),
  cloth: std('#e6dfd0', 0.98, 0, { bumpMap: T.clothBump, bumpScale: 0.6 }),
  linen: std('#c9bfae', 0.98, 0, { bumpMap: T.clothBump, bumpScale: 0.5 }),
  rug: std('#ffffff', 1, 0, { map: T.rug, bumpMap: T.clothBump, bumpScale: 1 }),
  frame: std('#8d8a7e', 0.5),
  tile: std('#e9e1d2', 0.4),   // 욕실 밝은 베이지 타일 (시안 기준 추정색)
  stone: std('#ffffff', 0.78, 0, { map: T.stone, bumpMap: T.stoneBump, bumpScale: 0.5 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#dfeeee', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.6 }),
  fabric: std('#f6f1e4', 0.95, 0, { transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide, bumpMap: T.clothBump, bumpScale: 0.3 }),
  fabglass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: T.fabglass, roughness: .22, metalness: 0, transparent: true, opacity: .74, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.2 }),
  frost: std('#f4f1e8', 0.35, 0, { transparent: true, opacity: 0.86 }),
  mirror: std('#dfe6e8', 0.08, 0.85, { envMapIntensity: 2.2 }),   // 실제 반사는 아님: 환경맵만 비치는 근사 거울
  rattan: std('#ffffff', 1, 0, { map: T.rattan }),
  weave: std('#ffffff', 1, 0, { map: T.weave, bumpMap: T.weave, bumpScale: 0.09 }),
  led: std('#fff1cc', 0.5, 0, { emissive: new THREE.Color('#ffd28a'), emissiveIntensity: 3 }),
  leaf: std('#4f6b45', 0.85),
  pot: std('#b9a48c', 0.9, 0, { bumpMap: T.potBump, bumpScale: 0.4 }),
  screen: std('#0b0d10', 0.42, 0.05),
  book: std('#8a6f5a', 0.9),
  fog: std('#E4DAD0', 0.6),
  film: std('#F1E9D6', 0.55),
  sand: std('#e3d9c7', 0.45),
  flute: std('#ffffff', .5, 0, { map: T.flute, bumpMap: T.flute, bumpScale: .6 }),
  taupe: std('#a59c90', .75),
  basin: std('#f7f5f0', .2),
  vien: std('#ffffff', .82, 0, { map: ensuiteTiles.vien.base, bumpMap: ensuiteTiles.vien.base, bumpScale: .35 }),
  vienpt: std('#ffffff', .82, 0, { map: ensuiteTiles.vien.point, bumpMap: ensuiteTiles.vien.point, bumpScale: .9 }),
  b2pt: std('#ffffff', .82, 0, { map: bathTiles.storm.point, bumpMap: bathTiles.storm.point, bumpScale: .9 }),   // LG 스타일러 샌드베이지
  steel: std('#b8b5ae', 0.5, 0.6, { roughnessMap: T.brushed }),   // 무광 실버(스텐) 상판
  ash: std('#ffffff', 0.55, 0, { map: T.ash }),
  teak: std('#ffffff', 0.5, 0, { map: T.teak }),
  blue: std('#a9c4dc', 0.35),
  washer: std('#7d8b74', 0.45),      // 워시타워 아래 세탁기 (네이처 그린, 색상 옵션으로 교체)
  softbeige: std('#d8ccb8', 0.55),   // 브라반티아 소프트 베이지
  washerTop: std('#e2d8c7', 0.45),   // 워시타워 위 건조기 (네이처 베이지)
  ledbar: std('#fff1cc', 0.5, 0, { emissive: new THREE.Color('#ffd28a'), emissiveIntensity: 3 }),
  shade: std('#f3ead8', 0.7, 0, { emissive: new THREE.Color('#ffdca8'), emissiveIntensity: 0.25 }),
};

/** 바닥: 방 크기에 맞춰 실제 판 폭(마루 190mm, 타일 600각)으로 반복 */
const tileTex = tex(512, tiles);
// 마루: 지복득 A18001 클래시 오크(기본) / 구정 블론테 엘리엇 오크(선택). 판 크기가 달라 반복을 다시 잡는다
const woodFloors: { m: THREE.MeshStandardMaterial; w: number; d: number; x: number; z: number }[] = [];
function woodMap(v: string, w: number, d: number, x: number, z: number) {
  const [src, size] = v === 'elliot' ? [finishes.floor, floorSize] : [finishes.classy, classySize];
  const t = src.clone(); t.needsUpdate = true;
  t.repeat.set(w / size[0], d / size[1]); t.offset.set(x * t.repeat.x / w, -z * t.repeat.y / d);
  return t;
}
const ensuiteFloor: THREE.MeshStandardMaterial[] = [], bathFloor: THREE.MeshStandardMaterial[] = [];
const ensuiteFloorMat = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .3, roughness: .85 });
function floorMaterial(kind: Room['floor'], w: number, d: number, x: number, z: number): THREE.MeshStandardMaterial {
  if (kind === 'wood') { const m = new THREE.MeshStandardMaterial({ map: woodMap('classy', w, d, x, z), roughness: .62 }); woodFloors.push({ m, w, d, x, z }); return m; }
  const t = (kind === 'vien' ? ensuiteTiles.vien.floor : kind === 'bath2' ? bathTiles.storm.floor : kind === 'entry' ? entryTile : kind === 'service' ? serviceTile : tileTex).clone();
  t.needsUpdate = true;
  if (kind === 'entry') t.repeat.set(w / 1.2, d / 0.6); else t.repeat.set(w / 0.6, d / 0.6);
  t.offset.set(x * t.repeat.x / w, -z * t.repeat.y / d);
  if (kind === 'vien') { const m = ensuiteFloorMat(t); ensuiteFloor.push(m); return m; }
  if (kind === 'bath2') { const m = ensuiteFloorMat(t); bathFloor.push(m); return m; }
  if (kind === 'entry' || kind === 'service') return ensuiteFloorMat(t);   // 무광 석재 질감, 옵션으로 교체
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 });
}

// ── 씬 ───────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9e6df');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;
document.body.appendChild(renderer.domElement);
// 실내에서도 벽이 어둡게 죽지 않고 스텐·거울이 반사되도록 환경광을 깐다
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;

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
/** 실내 시점은 제자리 둘러보기: 회전 중심을 카메라 바로 앞에 두고, 화면을 잡아 끄는 방향(오른쪽으로 끌면 왼쪽을 봄)으로 돈다.
 *  휠은 시선 방향으로 앞뒤 이동. 전체·평면처럼 위에서 보는 시점만 기존 궤도 회전·줌을 쓴다 */
let lookAround = false;
function setLookAround(on: boolean) {
  lookAround = on;
  controls.rotateSpeed = on ? -0.45 : 1;
  controls.enableZoom = !on;
  controls.panSpeed = on ? 250 : 1;   // 팬 이동량은 회전 중심 거리에 비례하므로 0.01 m 거리를 보정
  controls.minDistance = on ? 0.001 : 0.7;
  controls.minPolarAngle = on ? Math.PI * 0.08 : 0;
  controls.maxPolarAngle = on ? Math.PI * 0.92 : Math.PI * 0.495;
  if (on) {
    const dir = controls.target.clone().sub(camera.position).normalize();
    controls.target.copy(camera.position).addScaledVector(dir, 0.01);
  }
}
renderer.domElement.addEventListener('wheel', e => {
  if (!lookAround || !controls.enabled) return;
  e.preventDefault();
  const dir = controls.target.clone().sub(camera.position).normalize();
  const step = THREE.MathUtils.clamp(-e.deltaY * 0.0025, -0.4, 0.4);
  camera.position.addScaledVector(dir, step); controls.target.addScaledVector(dir, step);
}, { passive: false });

const groups = {
  floor: new THREE.Group(), walls: new THREE.Group(), ceiling: new THREE.Group(),
  labels: new THREE.Group(),
} as const;
const layers: Record<Layer, THREE.Group> = { base: new THREE.Group(), counter: new THREE.Group(), led: new THREE.Group() };
const people = new THREE.Group();
scene.add(people);
/** 옵션 그룹: 'livingDoor:4' 같은 키마다 Group 하나 */
const optGroups = new Map<string, THREE.Group>();
let pendantOn = true;
function optGroup(g: string, v: string) {
  const key = `${g}:${v}`;
  let grp = optGroups.get(key);
  if (!grp) { grp = new THREE.Group(); grp.name = key; optGroups.set(key, grp); scene.add(grp); }
  return grp;
}
/** 바닥 재질의 텍스처만 바꾸고 방 크기에 맞춘 반복·오프셋은 유지 */
function swapFloor(mats: THREE.MeshStandardMaterial[], src: THREE.Texture) {
  for (const m of mats) {
    const t = src.clone(); t.repeat.copy(m.map!.repeat); t.offset.copy(m.map!.offset); t.needsUpdate = true;
    m.map = m.bumpMap = t; m.needsUpdate = true;
  }
}
function setOption(g: string, v: string) {
  if (g === 'pendant') pendantOn = v !== 'none';
  // 수납장 필름: 미카도는 실물 관찰을 토대로 포그 그레이보다 살짝 밝게 잡은 비교색
  if (g === 'ensuiteTile') {
    // 바탕(벽·바닥)과 포인트 텍스처를 후보별로 교체. 바닥은 방 크기에 맞춘 반복을 유지
    const set = ensuiteTiles[v as keyof typeof ensuiteTiles];
    MATS.vien.map = MATS.vien.bumpMap = set.base; MATS.vienpt.map = MATS.vienpt.bumpMap = set.point;
    MATS.vien.needsUpdate = MATS.vienpt.needsUpdate = true;
    swapFloor(ensuiteFloor, set.floor);
  }
  if (g === 'bathTile') {
    const set = bathTiles[v as keyof typeof bathTiles];
    MATS.b2pt.map = MATS.b2pt.bumpMap = set.point; MATS.b2pt.needsUpdate = true;
    swapFloor(bathFloor, set.floor);
  }
  if (g === 'floor') for (const f of woodFloors) { f.m.map = woodMap(v, f.w, f.d, f.x, f.z); f.m.needsUpdate = true; }
  if (g === 'film') MATS.film.color.set(v === 'mikado' ? '#EAE0D6' : v === 'fog' ? '#E4DAD0' : '#F1E9D6');
  for (const [key, grp] of optGroups) if (key.startsWith(g + ':')) grp.visible = key === `${g}:${v}`;
}
Object.values(groups).forEach(g => scene.add(g));
Object.values(layers).forEach(g => scene.add(g));

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, name: string, parent: THREE.Object3D) {
  if (geo instanceof THREE.BoxGeometry && (mat === MATS.wall || mat === MATS.oak || mat === MATS.everoak)) {
    const { width, height, depth } = geo.parameters;
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const side = i < 8, top = i >= 8 && i < 16;
      uv.setXY(i, uv.getX(i) * (side ? depth : width), uv.getY(i) * (top ? depth : height));
    }
  }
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
  mesh(new THREE.BoxGeometry(w, 0.18, d), floorMaterial(r.floor, w, d, r.x[0], r.z[1]), `${r.name} 바닥`, groups.floor).position.set(cx, -0.09, cz);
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
/** 위에서 봤을 때 모서리가 둥근 상판 (식탁 등) */
function slabGeometry(w: number, h: number, d: number, r: number) {
  const rr = Math.min(r, w / 2 - 0.001, d / 2 - 0.001), x = -w / 2, y = -d / 2, sh = new THREE.Shape();
  sh.moveTo(x + rr, y); sh.lineTo(x + w - rr, y); sh.quadraticCurveTo(x + w, y, x + w, y + rr);
  sh.lineTo(x + w, y + d - rr); sh.quadraticCurveTo(x + w, y + d, x + w - rr, y + d);
  sh.lineTo(x + rr, y + d); sh.quadraticCurveTo(x, y + d, x, y + d - rr); sh.lineTo(x, y + rr); sh.quadraticCurveTo(x, y, x + rr, y);
  const g = new THREE.ExtrudeGeometry(sh, { depth: h - 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 16 });
  g.rotateX(Math.PI / 2); g.translate(0, h / 2 - 0.006, 0);
  return g;
}
const reflectors: Reflector[] = [];
/** 임의 다각형 윤곽의 상판. 각 꼭짓점을 r만큼 둥글린다 */
function outlineGeometry(pts: [number, number][], h: number, r: number) {
  const sh = new THREE.Shape(), n = pts.length, v = pts.map(([x, z]) => new THREE.Vector2(x, z));
  for (let i = 0; i < n; i++) {
    const a = v[(i + n - 1) % n], b = v[i], c = v[(i + 1) % n];
    const p1 = b.clone().add(a.clone().sub(b).setLength(Math.min(r, a.distanceTo(b) / 2)));
    const p2 = b.clone().add(c.clone().sub(b).setLength(Math.min(r, c.distanceTo(b) / 2)));
    if (i === 0) sh.moveTo(p1.x, p1.y); else sh.lineTo(p1.x, p1.y);
    sh.quadraticCurveTo(b.x, b.y, p2.x, p2.y);
  }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: h - 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 20 });
  g.rotateX(Math.PI / 2); g.translate(0, h / 2 - 0.006, 0);
  return g;
}
/** 원형 타공이 있는 세로 판재. 얇은 쪽이 두께, 나머지 수평 축이 길이 */
function holePanelGeometry(s: [number, number, number], holes: [number, number, number][]) {
  const alongZ = s[2] > s[0], len = alongZ ? s[2] : s[0], t = alongZ ? s[0] : s[2], h = s[1];
  const sh = new THREE.Shape(); sh.moveTo(-len / 2, -h / 2); sh.lineTo(len / 2, -h / 2); sh.lineTo(len / 2, h / 2); sh.lineTo(-len / 2, h / 2); sh.closePath();
  for (const [u, y, r] of holes) { const c = new THREE.Path(); c.absarc(u, y, r, 0, Math.PI * 2, true); sh.holes.push(c); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 24 });
  g.translate(0, 0, -t / 2);
  if (alongZ) g.rotateY(Math.PI / 2);
  return g;
}
for (const {x,z,face} of PLAN.chairs) {
  const chair = wishbone(MATS.black, MATS.weave);
  chair.position.set(x,0,z);
  chair.rotation.y = face === 1 ? 0 : Math.PI;
  layers.base.add(chair);
}
// Approximate contact shading behind the slats even in performance mode.
const recessedFilm = MATS.everoak.clone();
recessedFilm.color.multiplyScalar(.68);
for (const p of PLAN.parts) {
  const parent = p.opt ? optGroup(p.opt.g, p.opt.v) : layers[p.layer ?? 'base'];
  const geo = p.kind === 'box'
    ? p.outline ? outlineGeometry(p.outline, p.s[1], p.corner ?? 0.05)
    : p.holes ? holePanelGeometry(p.s, p.holes)
    : p.corner ? slabGeometry(p.s[0], p.s[1], p.s[2], p.corner)
    : (p.round ? new RoundedBoxGeometry(...p.s, 4, Math.min(p.round, Math.min(...p.s) / 2 - 0.001)) : new THREE.BoxGeometry(...p.s))
    : p.kind === 'cyl' ? new THREE.CylinderGeometry(p.r2 ?? p.r, p.r, p.h, 48) : new THREE.IcosahedronGeometry(p.r, 2);
  // Match adjacent film strips in elevation, including narrow cabinet slats.
  const m = mesh(geo, MATS[p.mat], p.name, parent);
  if (p.kind === 'box' && (p.mat === 'flute' || p.mat === 'vien' || p.mat === 'vienpt' || p.mat === 'b2pt')) {
    // 축 정렬 판: 면 방향에 맞춰 월드 좌표(m)로 UV를 다시 깐다 → 리브 간격이 판 크기와 무관
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const wx = pos.getX(i) + p.p[0], wy = pos.getY(i) + p.p[1], wz = pos.getZ(i) + p.p[2];
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      uv.setXY(i, ny > nx && ny > nz ? wx : nx > nz ? wz : wx, ny > nx && ny > nz ? wz : wy);   // 윗면·밑면은 x·z
    }
  }
  if (p.kind === 'box' && p.mat === 'everoak') {
    if (p.name === '간살 도어 바탕') m.material = recessedFilm;
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) + p.p[0] - p.s[0]/2, uv.getY(i) + p.p[1] - p.s[1]/2);
    }
  }
  m.position.set(...p.p);
  if (p.kind !== 'sph' && p.rot) m.rotation.set(...p.rot);
  if (p.kind === 'sph' && p.scale) m.scale.set(...p.scale);
  if (p.kind === 'box' && p.tag === 'reflect') {
    // 실제 반사 거울: 얇은 쪽이 x인 판의 +x 면 바로 앞에 반사면을 둔다
    const r = new Reflector(new THREE.PlaneGeometry(p.s[2], p.s[1]), { textureWidth: 1024, textureHeight: 1024, color: 0xdfe4e4 });
    r.position.set(p.p[0] + p.s[0] / 2 + 0.002, p.p[1], p.p[2]); r.rotation.y = Math.PI / 2; r.name = p.name;
    parent.add(r); reflectors.push(r);
  }
  if (p.kind === 'box' && p.tag === 'reflect-z') {
    // 얇은 쪽이 z인 판(+z를 바라보는 거울)
    const r = new Reflector(new THREE.PlaneGeometry(p.s[0], p.s[1]), { textureWidth: 1024, textureHeight: 1024, color: 0xdfe4e4 });
    r.position.set(p.p[0], p.p[1], p.p[2] + p.s[2] / 2 + 0.002); r.name = p.name;
    parent.add(r); reflectors.push(r);
  }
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
    const outer = MATS[def.mat ?? 'white'];
    const panel: THREE.Mesh = add(0, w, 0, h, th, outer);
    if (def.swingSideMat && def.swingTo) {
      // BoxGeometry의 마지막 두 면은 로컬 +Z와 -Z. 문이 열리는 쪽이 욕실 내부다.
      const [x,z] = def.swingTo;
      const inward = dx * (z - def.a[1]) - dz * (x - def.a[0]);
      const faces = Array<THREE.Material>(6).fill(outer);
      faces[inward > 0 ? 4 : 5] = MATS[def.swingSideMat];
      panel.material = faces;
    }
  } else if (def.style === 'glass') {
    // 간살 유리 중문: 프레임(폭 50) + 세로살 2개(3칸) + 위·아래 가로살, 칸마다 접합유리
    const f = 0.05, b = 0.028, fr = MATS[def.mat ?? 'everoak'];
    add(f, w - f, f, h - f, 0.012, MATS.fabglass);
    add(0, f, 0, h, th, fr); add(w - f, w, 0, h, th, fr); add(0, w, 0, f + 0.02, th, fr); add(0, w, h - f, h, th, fr);
    for (const k of [1 / 3, 2 / 3]) add(f + (w - 2 * f) * k - b / 2, f + (w - 2 * f) * k + b / 2, f, h - f, th * 0.75, fr);
    for (const y of [0.4, h - 0.4]) add(f, w - f, y - b / 2, y + b / 2, th * 0.75, fr);
  } else {
    const f = 0.045, oak = MATS[def.mat ?? 'oak'];
    add(f, w - f, f, h - f, 0.012, MATS.fabric);
    add(0, f, 0, h, th, oak); add(w - f, w, 0, h, th, oak); add(0, w, 0, f, th, oak); add(0, w, h - f, h, th, oak);
    if (def.bars === 'v') for (const k of [1 / 3, 2 / 3]) add(w * k - 0.013, w * k + 0.013, f, h - f, th * 0.8, oak);
    for (const y of [0.42, h - 0.45]) add(f, w - f, y, y + 0.03, th * 0.8, oak);
  }
  const hx = w - 0.09;                               // 손잡이는 경첩 반대쪽
  for (const side of [-1, 1]) {
    if (def.handle === 'lever') { add(hx - 0.125, hx + 0.012, 0.988, 1.012, 0.014, MATS.metal, side * (th / 2 + 0.04)); add(hx - 0.01, hx + 0.01, 0.99, 1.01, 0.05, MATS.metal, side * (th / 2 + 0.02)); }
    if (def.handle === 'bar') def.style === 'glass' ? add(w - 0.03, w - 0.012, 0.75, 1.35, 0.02, MATS[def.mat ?? 'oak'], side * (th / 2 + 0.01)) : add(hx - 0.018, hx + 0.018, 0.93, 1.1, 0.02, MATS.metal, side * (th / 2 + 0.01));
    if (def.handle === 'recess') add(hx - 0.011, hx + 0.011, 0.95, 1.05, 0.006, MATS.metal, side * (th / 2 + 0.002));
  }
  if (h < H - 0.05) {
    // 문틀: 양쪽 선틀과 윗틀 (천장까지 오는 문은 문틀 없이 벽에 맞춘다)
    const cas = (x0: number, x1: number, y0: number, y1: number) => {
      const m = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.2), MATS.white, `${def.name} 문틀`, pivot);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
    };
    cas(-0.035, -0.003, 0, h + 0.035); cas(w + 0.003, w + 0.035, 0, h + 0.035); cas(-0.035, w + 0.035, h + 0.003, h + 0.035);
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

// ── 속커튼 ───────────────────────────────────────────────────
for (const c of PLAN.curtains) {
  const dx = c.to[0] - c.from[0], dz = c.to[1] - c.from[1], len = Math.hypot(dx, dz), h = H - 0.06;
  const geo = new THREE.PlaneGeometry(len, h, Math.max(8, Math.round(len * 40)), 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 34) * 0.035 + Math.sin(pos.getX(i) * 11) * 0.012);
  geo.computeVertexNormals();
  const m = mesh(geo, MATS.fabric, '속커튼', layers.base);
  m.position.set((c.from[0] + c.to[0]) / 2, h / 2 + 0.02, (c.from[1] + c.to[1]) / 2);
  m.rotation.y = -Math.atan2(dz, dx);
}

// ── 조명 ─────────────────────────────────────────────────────
// 낮: 창으로 드는 햇빛이 주광, 매입등은 약하게. 저녁: 햇빛을 끄고 매입등·펜던트·간접등이 주광.
const hemi = new THREE.HemisphereLight('#fff9e8', '#b5ad9c', 0.7);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3dc', 2.4);
sun.position.set(-1, 12, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 50 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 3;
scene.add(sun);
const fill = new THREE.DirectionalLight('#e5efff', 0.6);
fill.position.set(-5, 6, -6);
scene.add(fill);

const fixtureMat = new THREE.MeshStandardMaterial({ color: '#fffaf0', emissive: new THREE.Color('#ffe2b0'), emissiveIntensity: 1 });
const ringMat = std('#f7f5ef', 0.4);
for (const [x, z] of PLAN.lighting.fixtures) {
  // 매입등은 전부 호른 2인치 확산형 8W: 바깥 지름 약 68, 평평한 오팔 확산 렌즈 (외경은 2인치 매입등 일반 치수로 추정)
  const ring = mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 24), ringMat, '매입등 테두리 (호른 2인치)', groups.ceiling);
  ring.position.set(x, H - 0.003, z); ring.castShadow = false;
  const lens = mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.008, 24), fixtureMat, '매입등 (호른 2인치 확산형 8W)', groups.ceiling);
  lens.position.set(x, H - 0.004, z); lens.castShadow = false;
}
const lamps = PLAN.lighting.lamps.map(l => {
  const light = new THREE.PointLight(l.warm ? '#ffcf96' : '#fff1dd', 1, 6.5, 1.7);
  light.position.set(l.x, l.y ?? H - 0.25, l.z);
  scene.add(light);
  return { light, power: l.power ?? 1, group: l.group ?? 'down' };
});
/** day = 낮, pendant = 저녁·펜던트만, bar = 저녁·펜던트+홈바 간접등, evening = 저녁·전체 */
function setTime(mode: string) {
  const eve = mode !== 'day';
  const on = { pendant: mode !== 'indirect', bar: mode !== 'pendant', down: mode === 'day' || mode === 'evening' };
  sun.intensity = eve ? 0 : 2.6;
  sun.color.set('#fff6eb');
  fill.intensity = eve ? 0.04 : 0.6;
  hemi.intensity = eve ? 0.08 : 0.7;
  hemi.color.set(eve ? '#8fa0c8' : '#fffaf3');
  scene.environmentIntensity = eve ? (mode === 'evening' ? 0.1 : 0.05) : 0.5;
  (scene.background as THREE.Color).set(eve ? '#23262d' : '#e9e6df');
  document.body.classList.toggle('evening', eve);
  for (const l of lamps) l.light.intensity = on[l.group] && (l.group !== 'pendant' || pendantOn) ? l.power * (eve ? 7 : 0.9) : 0;
  fixtureMat.emissiveIntensity = on.down ? (eve ? 4 : 1.2) : 0.02;
  MATS.led.emissiveIntensity = on.down ? (eve ? 6 : 3) : 0.02;
  MATS.ledbar.emissiveIntensity = on.bar ? (eve ? 7 : 3) : 0.02;
  MATS.shade.emissiveIntensity = on.pendant ? (eve ? 2.2 : 0.25) : 0;
  MATS.screen.emissive.set(mode === 'evening' ? '#1a2a44' : '#000000');
}

// ── 초기 표시 상태 ───────────────────────────────────────────
groups.ceiling.visible = false;

// ── UI ───────────────────────────────────────────────────────
// Reserve space for the panel without skewing the lens or moving any walls.
function frameView() {
  const compact = innerWidth <= 700;
  if (document.body.classList.contains('walking')) { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); return; }
  const panel = !document.body.classList.contains('clean');
  const side = panel && !compact ? 290 : 0;
  const lift = panel && compact ? Math.round(innerHeight * 0.31) : 0;
  camera.aspect = innerWidth / innerHeight;
  camera.clearViewOffset();
  const focus = document.querySelector<HTMLElement>('[data-view].on')?.dataset.view;
  const closeup = focus === 'sofa' || focus === 'cabinet';
  camera.fov = closeup ? THREE.MathUtils.clamp(2 * Math.atan((focus === 'sofa' ? .78 : .56) * innerHeight / (innerWidth-side)) * 180 / Math.PI, 44, 107) : 43;
  if (focus === 'powder' || focus === 'hall' || focus === 'bath' || focus === 'bath2' || focus === 'jungmun') camera.fov = focus === 'jungmun' ? 70 : focus === 'powder' ? 89 : focus === 'bath' ? 92 : focus === 'bath2' ? 92 : 64;
  if (side || lift) camera.setViewOffset(innerWidth + side, innerHeight, side, lift / 2, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}
const togglePanel = document.getElementById('togglePanel')!;
togglePanel.onclick = () => {
  const clean = document.body.classList.toggle('clean');
  togglePanel.textContent = clean ? '설정 열기' : '접기';
  togglePanel.setAttribute('aria-expanded', String(!clean));
  frameView();
};
function view(key: string) {
  const v = PLAN.views[key];
  document.querySelectorAll<HTMLElement>('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === key));
  frameView();
  const ceiling = document.querySelector<HTMLInputElement>('#ceiling')!;
  ceiling.checked = groups.ceiling.visible = !['all','top'].includes(key);
  camera.position.set(...v.cam);
  controls.target.set(...v.target);
  setLookAround(!['all', 'top'].includes(key));
  controls.update();
}
const nav = document.getElementById('views')!;
for (const [key, v] of Object.entries(PLAN.views)) {
  const b = document.createElement('button');
  b.dataset.view = key;
  b.textContent = v.label;
  b.onclick = () => { if (walk.on) setWalk(false); view(key); };
  nav.appendChild(b);
}
const startView = location.hash.slice(1).split('&')[0];
view(Object.hasOwnProperty.call(PLAN.views, startView) ? startView : 'sofa');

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
bind('height', e => (layers.counter.position.y = +e.value - 0.9));
// 선택 옵션 (plan.ts의 options에서 자동 생성). URL 예: index.html#kitchen&upper=2&livingDoor=5
const hashArgs = new Map(location.hash.slice(1).split('&').map(kv => kv.split('=') as [string, string]));
const optBox = document.getElementById('options')!;
for (const def of PLAN.options) {
  const label = document.createElement('label');
  label.textContent = def.label + ' ';
  const sel = document.createElement('select');
  for (const c of def.choices) sel.add(new Option(c.label, c.v));
  sel.value = def.choices.some(c => c.v === hashArgs.get(def.id)) ? hashArgs.get(def.id)! : def.initial;
  sel.id = def.id;
  sel.onchange = () => {
    setOption(def.id, sel.value);
    if (def.id === 'pendant') setTime((document.getElementById('time') as HTMLSelectElement).value);
  };
  setOption(def.id, sel.value);
  label.appendChild(sel);
  if (def.id === 'upper') {
    sel.hidden = true;
    optBox.prepend(sel);
    const buttons = document.querySelectorAll<HTMLButtonElement>('[data-upper]');
    const sync = () => buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.upper === sel.value)));
    buttons.forEach(b => b.onclick = () => {
      sel.value = b.dataset.upper!;
      sel.dispatchEvent(new Event('change'));
      if (!document.body.classList.contains('walking') && !document.querySelector('[data-view="cabinet"].on,[data-view="bar"].on,[data-view="kitchen"].on')) view('cabinet');
    });
    sel.addEventListener('change', sync);
    sync();
  } else optBox.appendChild(label);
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
  if (on) { camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.fov = 56; camera.updateProjectionMatrix(); }
  controls.enabled = !on;
  walkBtn.textContent = on ? '걸어다니기 끝내기' : '걸어다니기';
  walkBtn.classList.toggle('on', on);
  hint.textContent = on ? '드래그: 둘러보기 · W A S D / 방향키: 이동 · Shift: 빠르게 · 문 클릭 또는 E: 여닫기 · Esc: 끝내기' : '드래그: 회전 · 스크롤: 확대 · 우클릭 드래그: 이동 · 문 클릭: 여닫기';
  ceilEl.checked = on; ceilEl.dispatchEvent(new Event('change'));
  document.body.classList.toggle('walking', on);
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
nav.addEventListener('click', () => { if (walk.on) { walk.on = false; controls.enabled = true; document.body.classList.remove('walking'); walkBtn.textContent = '걸어다니기'; walkBtn.classList.remove('on'); } }, true);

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
  // 화면을 잡아 끄는 방식(궤도 보기·로드뷰와 같은 방향): 오른쪽으로 끌면 왼쪽을, 아래로 끌면 위를 본다
  if (walk.on) { walk.yaw += dx * 0.004; walk.pitch = Math.max(-1.2, Math.min(1.2, walk.pitch + dy * 0.004)); }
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
  frameView();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  labelRenderer.setSize(innerWidth, innerHeight);
});
// ── 후처리: 앰비언트 오클루전(구석·가구 밑의 접촉 음영) + 안티에일리어싱 ──
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.6, thickness: 0.8, scale: 1.1, samples: 16 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
gtao.blendIntensity = 0.8;
composer.addPass(gtao);
composer.addPass(new OutputPass());
composer.addPass(new SMAAPass());
let hq = true;
bind('hq', e => { hq = e.checked; });
bind('mirror', e => { for (const r of reflectors) r.visible = e.checked; });
bind('time', e => setTime(e.value));
if (hashArgs.get('time')) { (document.getElementById('time') as HTMLSelectElement).value = hashArgs.get('time')!; setTime(hashArgs.get('time')!); }
if (hashArgs.get('hq') === '0') { hq = false; (document.getElementById('hq') as HTMLInputElement).checked = false; }
const clock = new THREE.Timer();
renderer.setAnimationLoop(() => {
  clock.update();
  const dt = Math.min(clock.getDelta(), 0.1);
  for (const st of doorStates) if (st.t !== st.target) { st.t = st.target > st.t ? Math.min(1, st.t + dt * 1.8) : Math.max(0, st.t - dt * 1.8); applyDoor(st); }
  if (walk.on) stepWalk(dt); else controls.update();
  // 실내 시점에서는 다른 방 라벨이 벽을 뚫고 보이므로 공간 라벨을 숨긴다
  const overhead = camera.position.y > 3.5;
  for (const l of groups.labels.children) l.visible = overhead && groups.labels.visible;
  if (hq) composer.render(); else renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});
document.getElementById('status')!.textContent = `공간 ${PLAN.rooms.length} · 벽 ${PLAN.walls.length} · 부재 ${PLAN.parts.length}개 · 층고 ${Math.round(H * 1000).toLocaleString()} mm`;
if (hashArgs.get('doors') === 'open') for (const st of doorStates) { st.target = st.t = 1; applyDoor(st); }
const w0 = hashArgs.get('walk')?.split('_').map(Number);
if (w0?.length === 3) setWalk(true, { x: w0[0], z: w0[1], yaw: (w0[2] * Math.PI) / 180 });
// 기본은 걸어다니기. 주소에 시점(#bath2 등)이나 walk=를 주면 그대로 따른다
else if (!Object.hasOwnProperty.call(PLAN.views, startView) && !hashArgs.has('selftest')) { setWalk(true); document.querySelectorAll('[data-view].on').forEach(b => b.classList.remove('on')); }
if (hashArgs.get('fov')) { camera.fov = +hashArgs.get('fov')!; camera.updateProjectionMatrix(); }
if (hashArgs.get('people') === '0') { const e = document.getElementById('people') as HTMLInputElement; e.checked = false; e.dispatchEvent(new Event('change')); }
if (hashArgs.has('selftest')) {
  // 충돌 자가 점검: 거실 한가운데는 비어 있고, TV 벽 속과 닫힌 입구방 문은 막혀 있어야 한다
  collectWallBoxes();
  const d = doorStates.find(st => st.def.name === '입구방 문')!;
  const mid: [number, number] = [(d.def.a[0] + d.def.b[0]) / 2, (d.def.a[1] + d.def.b[1]) / 2];
  const closed = blocked(...mid); d.t = 1; applyDoor(d); scene.updateMatrixWorld(true);
  document.title = `selftest free=${!blocked(PLAN.walkStart.x, PLAN.walkStart.z)} wall=${blocked(-2.5, 1)} doorClosed=${closed} doorOpen=${!blocked(...mid)} boxes=${wallBoxes.length}`;
}
// ── 2D 도면 보기 (디자인제안서 PDF 2쪽 조명회로도 · 3쪽 콘센트 배치도) ──────────
{
  const box = document.getElementById('drawing')!, img = document.getElementById('drawingImg') as HTMLImageElement;
  const src: Record<string, [string, string]> = { lighting: [lightingCircuit, '조명회로도'], outlet: [outletPlan, '콘센트 배치도'] };
  let k = 1, tx = 0, ty = 0;
  const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${k})`; };
  const fit = () => {
    const w = img.naturalWidth || 2694, h = img.naturalHeight || 1905;
    k = Math.min(innerWidth / w, (innerHeight - 60) / h); tx = (innerWidth - w * k) / 2; ty = 60 + (innerHeight - 60 - h * k) / 2; apply();
  };
  const zoomAt = (f: number, cx: number, cy: number) => { const nk = THREE.MathUtils.clamp(k * f, 0.1, 6); tx = cx - (cx - tx) * nk / k; ty = cy - (cy - ty) * nk / k; k = nk; apply(); };
  const open = (key: string) => {
    const [url, label] = src[key];
    img.alt = label; box.classList.add('on');
    document.querySelectorAll<HTMLButtonElement>('#drawing [data-drawing]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.drawing === key)));
    if (img.src !== url) { img.onload = fit; img.src = url; } else fit();
    walk.keys.clear();
  };
  const close = () => box.classList.remove('on');
  document.querySelectorAll<HTMLButtonElement>('[data-drawing]').forEach(b => b.addEventListener('click', () => open(b.dataset.drawing!)));
  document.getElementById('drawingClose')!.onclick = close;
  document.getElementById('drawingFit')!.onclick = fit;
  document.getElementById('drawingIn')!.onclick = () => zoomAt(1.4, innerWidth / 2, innerHeight / 2);
  document.getElementById('drawingOut')!.onclick = () => zoomAt(1 / 1.4, innerWidth / 2, innerHeight / 2);
  box.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  const pts = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  img.addEventListener('pointerdown', e => { img.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); img.style.cursor = 'grabbing'; });
  img.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.clientX; p.y = e.clientY;
      const [c, d] = [...pts.values()], d1 = Math.hypot(c.x - d.x, c.y - d.y);
      if (pinch && d0) zoomAt(d1 / d0, (c.x + d.x) / 2, (c.y + d.y) / 2); pinch = 1; return;
    }
    tx += e.clientX - p.x; ty += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; apply();
  });
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; img.style.cursor = ''; };
  img.addEventListener('pointerup', up); img.addEventListener('pointercancel', up);
  addEventListener('keydown', e => {
    if (!box.classList.contains('on')) return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape') close();
  }, true);
  addEventListener('resize', () => { if (box.classList.contains('on')) fit(); });
  if (hashArgs.get('drawing') && src[hashArgs.get('drawing')!]) open(hashArgs.get('drawing')!);
}
(window as unknown as { __ready: boolean }).__ready = true;
