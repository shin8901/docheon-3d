// 동천 디이스트 33평 · 전체 세대 평면 데이터
// 출처: 3차 미팅 후 디자인제안서(12/21) 2~3쪽 전열도(A3 1:70)를 픽셀로 읽어 환산.
// 도면에 치수 표기가 없어 축척 환산값이다(오차 ±50mm 수준). 거실만 사용자 실측값과 대조해 축척을 맞췄다.
// 좌표: 아래 px 값은 도면 이미지(300dpi 크롭) 픽셀. X()/Z()가 m로 바꾼다. x=오른쪽, z=거실 창 쪽(+), y=위.
// 평면을 고칠 때는 이 파일만 수정하면 된다. 3d.ts는 이 데이터를 그대로 그린다.

export type MatKey =
  | 'wall' | 'wood' | 'oak' | 'everoak' | 'white' | 'metal' | 'black' | 'cloth' | 'rug' | 'frame'
  | 'tile' | 'stone' | 'glass' | 'fabric' | 'mirror' | 'rattan' | 'weave' | 'frost' | 'led'
  | 'leaf' | 'pot' | 'linen' | 'screen' | 'book' | 'ash' | 'teak' | 'blue' | 'ledbar' | 'shade' | 'fog' | 'sand' | 'film' | 'steel' | 'flute' | 'taupe' | 'basin' | 'vien' | 'vienpt' | 'b2pt' | 'fabglass' | 'washer' | 'washerTop' | 'softbeige';

export type Layer = 'base' | 'counter' | 'led';

export interface Room {
  name: string;
  x: [number, number];
  z: [number, number];
  floor: 'wood' | 'tile' | 'vien' | 'bath2' | 'entry' | 'service';
  label?: boolean;
  /** 라벨 치수를 직접 지정 (실측값 등). 없으면 도면 환산값을 "약"으로 표시 */
  dim?: string;
}

export interface Opening {
  kind: 'window' | 'door' | 'niche';
  /** wall 시작점(from)에서 개구부 중심까지 거리 */
  at: number;
  width: number;
  sill: number;
  height: number;
  mullions?: number;
}

export interface Wall {
  name: string;
  from: [number, number];
  to: [number, number];
  t: number;
  openings?: Opening[];
}

/** 선택 옵션: g = 옵션 그룹, v = 그 그룹에서 이 부재가 보이는 값 */
export interface Opt { g: string; v: string }

export type Part =
  | { kind: 'box'; name: string; p: [number, number, number]; s: [number, number, number]; mat: MatKey; rot?: [number, number, number]; layer?: Layer; tag?: string; opt?: Opt; /** 모서리 라운드 반경(m) */ round?: number; /** 평면상 모서리 반경(m): 위에서 봤을 때 둥근 상판 */ corner?: number; /** 평면 윤곽(중심 기준 [x, z] m). corner로 모서리를 둥글린다 */ outline?: [number, number][]; /** 세로 판재의 원형 타공: [판 길이 방향 위치, 높이, 반지름] (중심 기준 m) */ holes?: [number, number, number][] }
  | { kind: 'sph'; name: string; p: [number, number, number]; r: number; mat: MatKey; scale?: [number, number, number]; layer?: Layer; opt?: Opt }
  | { kind: 'cyl'; name: string; p: [number, number, number]; r: number; /** 윗면 반지름(원뿔대). 생략하면 r */ r2?: number; h: number; mat: MatKey; rot?: [number, number, number]; layer?: Layer; opt?: Opt };

export interface OptionDef { id: string; label: string; choices: { v: string; label: string }[]; initial: string }

/** 문짝. a = 경첩(또는 포켓) 쪽 끝, b = 반대쪽 끝. swing은 swingTo 쪽으로 열리고, slide는 a 쪽 벽 속으로 밀려 들어간다 */
export interface Door {
  name: string;
  a: [number, number];
  b: [number, number];
  height: number;
  type: 'swing' | 'slide' | 'fixed';
  swingTo?: [number, number];
  swingSideMat?: MatKey;
  /** glass = 얇은 프레임 + 통유리(패브릭 접합유리) */
  style: 'slab' | 'gansal' | 'glass';
  handle?: 'lever' | 'bar' | 'recess' | 'none';
  /** 간살 패턴: v = 세로 살, h = 가로 살 */
  bars?: 'v' | 'h';
  mat?: MatKey;
  opt?: Opt;
}

/** 천장 조명. fixtures = 보이는 매입등 위치, lamps = 실제로 빛을 내는 광원(성능 때문에 방마다 1~2개로 묶음) */
export interface Lighting {
  fixtures: [number, number][];
  lamps: { x: number; z: number; y?: number; power?: number; warm?: boolean; group?: 'pendant' | 'bar' | 'down' }[];
}
/** 속커튼: from→to 선을 따라 주름진 천 */
export interface Curtain { from: [number, number]; to: [number, number] }

export interface Person { name: string; height: number; x: number; z: number; face: number; top: string; bottom: string }

export interface Plan {
  people: Person[];
  doors: Door[];
  lighting: Lighting;
  curtains: Curtain[];
  /** 걸어다니기 시작 위치와 바라보는 방향(라디안, 0 = 주방 쪽) */
  walkStart: { x: number; z: number; yaw: number };
  title: string;
  ceilingHeight: number;
  rooms: Room[];
  walls: Wall[];
  chairs: { x: number; z: number; face: number }[];
  parts: Part[];
  options: OptionDef[];
  views: Record<string, { cam: [number, number, number]; target: [number, number, number]; label: string }>;
}

// ── 축척 ─────────────────────────────────────────────────────
export const H = 2.273;            // 층고 2,273 (사용자 확정값)
const S = 114.8;                   // px / m  (거실 폭 4,792 · 깊이 1,900+3,175 실측과 대조)
const X0 = 855, Y0 = 825;          // 원점 = 거실 상단 중앙
const X = (px: number) => (px - X0) / S;
const Z = (py: number) => (py - Y0) / S;
const L = (px: number) => px / S;
/** 안방 욕실 오른쪽 벽(다용도실 하부 벽) 매립 니치: 욕조 위 세로 니치 · 욕조 옆 작은 니치 (시안 비율 추정) */
const ENSUITE_NICHES = [{ a: 70, b: 100, y0: 1.16, h: .77 }, { a: 178, b: 204, y0: .62, h: .16 }];

// ── 빌더 (모두 도면 px 입력) ─────────────────────────────────
type BoxExtra = Partial<Extract<Part, { kind: 'box' }>>;
/** 평면상 사각형(px) + 바닥 높이 y0(m) + 높이 h(m) */
const bx = (name: string, x0: number, y0: number, x1: number, y1: number, bottom: number, h: number, mat: MatKey, extra: BoxExtra = {}): Part => ({
  kind: 'box', name, mat,
  p: [X((x0 + x1) / 2), bottom + h / 2, Z((y0 + y1) / 2)],
  s: [L(Math.abs(x1 - x0)), h, L(Math.abs(y1 - y0))], ...extra,
});
const cy = (name: string, x: number, y: number, yc: number, r: number, h: number, mat: MatKey, extra: Partial<Extract<Part, { kind: 'cyl' }>> = {}): Part =>
  ({ kind: 'cyl', name, p: [X(x), yc, Z(y)], r, h, mat, ...extra });

const sp = (name: string, x: number, y: number, yc: number, r: number, mat: MatKey, scale?: [number, number, number]): Part =>
  ({ kind: 'sph', name, p: [X(x), yc, Z(y)], r, mat, scale });
const P2 = (x: number, y: number): [number, number] => [X(x), Z(y)];

const room = (name: string, x0: number, y0: number, x1: number, y1: number, floor: Room['floor'], label = true, dim?: string): Room =>
  ({ name, x: [X(x0), X(x1)], z: [Z(y0), Z(y1)], floor, label, dim });

interface OpPx { kind: 'window' | 'door' | 'niche'; a: number; b: number; sill?: number; height?: number; mullions?: number }
/** 벽 사각형(px). 긴 변이 벽 방향, 짧은 변이 두께. ops의 a~b는 긴 변 방향 px 범위 */
function wr(name: string, x0: number, y0: number, x1: number, y1: number, ops: OpPx[] = [], axis?: 'x' | 'z'): Wall {
  const horiz = axis ? axis === 'x' : (x1 - x0) >= (y1 - y0);
  const start = horiz ? x0 : y0;
  const openings = ops.map(o => ({
    kind: o.kind, at: L((o.a + o.b) / 2 - start), width: L(o.b - o.a),
    sill: o.sill ?? (o.kind === 'door' ? 0 : 0.9), height: o.height ?? (o.kind === 'door' ? 2.1 : 1.2), mullions: o.mullions,
  }));
  return horiz
    ? { name, from: [X(x0), Z((y0 + y1) / 2)], to: [X(x1), Z((y0 + y1) / 2)], t: L(y1 - y0), openings }
    : { name, from: [X((x0 + x1) / 2), Z(y0)], to: [X((x0 + x1) / 2), Z(y1)], t: L(x1 - x0), openings };
}
const FULL = { sill: 0.09, height: 2.1 };   // 바닥~천장 가까이 오는 큰 창
const GAP = { sill: 0, height: H };         // 문 없이 트인 개구부

// ── 가구 묶음 ────────────────────────────────────────────────
function officeChair(cx: number, cy_: number, face: 1 | -1 = -1): Part[] {
  // 검은 메쉬 사무용 의자: 5발 받침 · 좌판 · 등받이 · 팔걸이. face = 책상 쪽 x 방향
  const back = cx - face * 25;
  return [
    cy('의자 받침', cx, cy_, 0.04, 0.3, 0.03, 'black'),
    cy('의자 기둥', cx, cy_, 0.25, 0.028, 0.4, 'black'),
    bx('의자 시트', cx - 25, cy_ - 25, cx + 25, cy_ + 25, 0.44, 0.06, 'black', { round: 0.025 }),
    bx('의자 등받이 (메쉬)', back - 2, cy_ - 23, back + 2, cy_ + 23, 0.56, 0.52, 'black', { round: 0.015, rot: [0, 0, face * 0.1] }),
    bx('의자 등받이 지지대', back - 1, cy_ - 3, back + 3, cy_ + 3, 0.4, 0.2, 'black'),
    ...[-1, 1].flatMap(sy => [
      bx('의자 팔걸이', cx - 12, cy_ + sy * 27 - 2, cx + 14, cy_ + sy * 27 + 2, 0.66, 0.025, 'black', { round: 0.01 }),
      bx('의자 팔걸이 기둥', cx - 2, cy_ + sy * 27 - 1, cx + 2, cy_ + sy * 27 + 1, 0.47, 0.19, 'black'),
    ]),
  ];
}

/** 욕실 타일 마감: 벽 안쪽 면에 얇은 타일 판. gap = 문 개구부 [변, 시작, 끝] */
type Side = 'n' | 's' | 'e' | 'w';
/** 니치: 벽 개구부와 같은 자리의 타일을 비운다. a·b는 변 방향 px, y0·h는 m */
interface TileHole { side: Side; a: number; b: number; y0: number; h: number }
function tileWalls(x0: number, y0: number, x1: number, y1: number, gap: [Side, number, number],
  mats: Partial<Record<Side, MatKey>> = {}, holes: TileHole[] = []): Part[] {
  const t = 0.6, out: Part[] = [];
  const put = (side: Side, a: number, b: number, bottom: number, h: number) => {
    if (b - a < 1 || h < 1e-3) return;
    const m = mats[side] ?? 'tile';
    if (side === 'n') out.push(bx('욕실 벽 타일', a, y0, b, y0 + t, bottom, h, m));
    if (side === 's') out.push(bx('욕실 벽 타일', a, y1 - t, b, y1, bottom, h, m));
    if (side === 'w') out.push(bx('욕실 벽 타일', x0, a, x0 + t, b, bottom, h, m));
    if (side === 'e') out.push(bx('욕실 벽 타일', x1 - t, a, x1, b, bottom, h, m));
  };
  const seg = (side: Side, a: number, b: number, bottom = 0, h = H) => {
    let cur = a;
    for (const o of holes.filter(o => o.side === side && o.b > a && o.a < b).sort((p, q) => p.a - q.a)) {
      put(side, cur, o.a, bottom, h);
      put(side, o.a, o.b, bottom, o.y0 - bottom);
      put(side, o.a, o.b, o.y0 + o.h, bottom + h - o.y0 - o.h);
      cur = o.b;
    }
    put(side, cur, b, bottom, h);
  };
  for (const side of ['n', 's', 'e', 'w'] as const) {
    const [a, b] = side === 'n' || side === 's' ? [x0, x1] : [y0, y1];
    if (side === gap[0]) { seg(side, a, gap[1] - 4); seg(side, gap[2] + 4, b); seg(side, gap[1] - 4, gap[2] + 4, 2.14, H - 2.14); }
    else seg(side, a, b);
  }
  return out;
}

function toilet(x0: number, y0: number, x1: number, y1: number): Part[] {
  return [bx('양변기 (탱크리스)', x0, y0, x1, y1, 0, 0.4, 'white')];
}

/** 홈바 상부장 두 안은 동일한 위치와 외곽 치수를 공유한다. */
function upperCabinet(v: '1' | '2'): Part[] {
  const opt = { g: 'upper', v };
  const x0 = 839, x1 = 1011, y0 = 230, y1 = 268, bottom = 1.45, h = 0.38;
  const mid = (x0 + x1) / 2;
  const body: MatKey = 'everoak';
  const out: Part[] = [bx(`상부장 ${v} 몸통`, x0, y0, x1, y1 - 2, bottom, h, body, { opt })];
  out.push(bx('도어 중앙 이음', mid - 0.32, y1 - 2, mid + 0.32, y1, bottom + 0.02, h - 0.04, 'teak', { opt }));
  const door = (a: number, b: number, mat: MatKey, name: string) => out.push(bx(name, a, y1 - 2, b, y1, bottom + 0.02, h - 0.04, mat, { opt }));
  if (v === '1') {            // 간살 도어 2짝
    door(x0 + 2, mid - 1, 'everoak', '간살 도어 바탕'); door(mid + 1, x1 - 2, 'everoak', '간살 도어 바탕');
    for (let x = x0 + 5; x < x1 - 3; x += 7) if (Math.abs(x - mid) > 3) out.push(bx('간살', x, y1, x + 3, y1 + 1.5, bottom + 0.03, h - 0.06, 'everoak', { opt }));
  } else if (v === '2') {     // 우드 플랩 2짝 + 노브
    door(x0 + 1, mid - 0.7, 'everoak', '우드 도어'); door(mid + 0.7, x1 - 1, 'everoak', '우드 도어');
    for (const x of [mid - 7, mid + 7]) {
      const axis: [number, number, number] = [Math.PI / 2, 0, 0];
      out.push(cy('노브 목', x, y1 + 1, bottom + 0.065, 0.009, 0.018, 'everoak', { opt, rot: axis }),
        cy('원목 노브', x, y1 + 2.8, bottom + 0.065, 0.021, 0.015, 'teak', { opt, rot: axis }));
    }
  }
  return out;
}

// ── 문 ───────────────────────────────────────────────────────
type DoorExtra = Partial<Omit<Door, 'name' | 'a' | 'b' | 'type'>>;
const door = (name: string, type: Door['type'], ax: number, ay: number, bx_: number, by: number, extra: DoorExtra & { to?: [number, number] } = {}): Door => {
  const { to, ...rest } = extra;
  return { name, type, a: [X(ax), Z(ay)], b: [X(bx_), Z(by)], height: 2.1, style: 'slab', handle: type === 'swing' ? 'lever' : 'recess', swingTo: to ? [X(to[0]), Z(to[1])] : undefined, ...rest };
};
const FULLH = { height: H - 0.01 };
const LD = (v: string) => ({ height: H, opt: { g: 'livingDoor', v } });   // 천장까지 꽉 채움
// 문 앞면을 TV 벽 거실 쪽 면(px 590)에 맞춘다: 문 두께 40mm → 중심 587.4 (3mm 안쪽, 단차 없음)
const LDX = 587.4;
// 거실 TV 벽 도어. 좌 = 창 쪽(안방 발코니로), 우 = 복도 쪽
const livingL = (v: string, type: Door['type'], extra: DoorExtra = {}) =>
  door('거실 좌측 도어 (안방 발코니)', type, LDX, 1190, LDX, 1290, { ...LD(v), to: [480, 1240], ...extra });
const livingR = (v: string, type: Door['type'], extra: DoorExtra = {}) =>
  door('거실 우측 도어 (복도)', type, LDX, 715, LDX, 583, { ...LD(v), to: [500, 660], ...extra });

// ── 평면 ─────────────────────────────────────────────────────

// 조리대 2인치 호른 8W 확산형, 각 기구와 광원의 중심을 일치시킨다.
const prepLights = [[288, 224], [308, 224], [483.5, 224], [503.5, 224]];

/** 스위치 (최종 조명회로도 S1~S5 위치). 공용부(거실·복도·홀) = 융(JUNG) LS 990 화이트 81 × 81 각진 플레이트,
 *  방·현관·주방 = 르그랑 아펠라 화이트 86 × 86 둥근 모서리(치수 추정). face = 벽면 px 좌표와 바라보는 방향, at = 벽 따라 중심 px, gangs = 구 수 */
function sw(name: string, face: { x: number; dir: 1 | -1 } | { z: number; dir: 1 | -1 }, at: number, gangs: number, brand: 'jung' | 'appela'): Part[] {
  const w = (brand === 'jung' ? 0.081 : 0.086) * S, d = 0.01 * S, h = brand === 'jung' ? 0.081 : 0.086, y0 = 1.2 - h / 2;
  const label = `${brand === 'jung' ? '융 LS 990 화이트' : '르그랑 아펠라 화이트'} 스위치 ${gangs}구 · ${name}`;
  const round = brand === 'jung' ? 0.0015 : 0.008;
  const seams = Array.from({ length: gangs - 1 }, (_, i) => at - w / 2 + (w * (i + 1)) / gangs);
  if ('x' in face) {
    const x1 = face.x + face.dir * d, xs = face.x + face.dir * (d + 0.06);
    return [bx(label, face.x, at - w / 2, x1, at + w / 2, y0, h, 'white', { round }),
      ...seams.map(s => bx('스위치 버튼 이음', x1, s - 0.04, xs, s + 0.04, y0 + 0.008, h - 0.016, 'fog'))];
  }
  const z1 = face.z + face.dir * d, zs = face.z + face.dir * (d + 0.06);
  return [bx(label, at - w / 2, face.z, at + w / 2, z1, y0, h, 'white', { round }),
    ...seams.map(s => bx('스위치 버튼 이음', s - 0.04, z1, s + 0.04, zs, y0 + 0.008, h - 0.016, 'fog'))];
}
export const PLAN: Plan = {
  title: '동천 디이스트 33평 · 전체',
  ceilingHeight: H,
  rooms: [
    room('거실', 569, 583, 1139, 1382, 'wood', true, '4,792 × 5,075 (실측)'),
    room('다이닝 · 홈바', 573, 229, 1082, 583, 'wood', true, '폭 3,660 + 장 590 (실측)'),
    room('주방 통로', 573, 52, 750, 229, 'wood', false),
    room('조리 공간', 223, 113, 573, 315, 'wood'),
    room('다용도실', 45, 113, 223, 233, 'service'),   // 베란다·세탁실 바닥: 신성그룹 POS IVORY 600×600 (4450723)
    room('발코니 (세탁)', 775, 79, 977, 199, 'service'),
    room('서재 2', 223, 325, 555, 567, 'wood'),
    room('안방 욕실', 45, 243, 212, 558, 'vien'),
    room('파우더룸', 45, 573, 215, 790, 'wood'),
    room('복도', 215, 583, 569, 790, 'wood'),
    room('안방', 45, 805, 546, 1126, 'wood', true, '복도 포함 깊이 4,605 (실측)'),
    room('안방 발코니', 45, 1143, 546, 1382, 'service'),
    room('입구방 (서재 1)', 1163, 744, 1489, 1257, 'wood'),
    room('현관', 1106, 390, 1291, 597, 'entry'),   // 신성그룹 LT IVORY 600×1200 (4412130), 긴 변을 가로로
    room('홀', 1139, 597, 1291, 726, 'wood', false),
    room('거실 욕실', 1308, 441, 1489, 726, 'bath2'),
  ],
  walls: [
    // 외곽
    wr('좌측 외벽', 21, 84, 45, 1410),
    wr('다용도실·조리 공간 창벽', 21, 84, 555, 113, [{ kind: 'window', a: 240, b: 553, sill: 1.0, height: 1.1, mullions: 3 }]),
    wr('주방 통로 창벽', 573, 24, 755, 52, [{ kind: 'window', a: 578, b: 750, sill: 1.0, height: 1.1, mullions: 2 }]),
    wr('발코니 창벽', 802, 51, 977, 79, [{ kind: 'window', a: 806, b: 950, sill: 1.0, height: 1.1, mullions: 2 }]),
    wr('발코니 우측 벽체', 977, 51, 1085, 229, [], 'z'),
    wr('거실 창벽', 569, 1382, 1163, 1410, [{ kind: 'window', a: 578, b: 1135, ...FULL, mullions: 4 }]),
    wr('안방 발코니 창벽', 21, 1382, 569, 1410, [{ kind: 'window', a: 146, b: 542, ...FULL, mullions: 3 }]),
    wr('입구방 창벽', 1163, 1257, 1507, 1284, [{ kind: 'window', a: 1206, b: 1380, sill: 0.9, height: 1.2, mullions: 2 }]),
    wr('우측 외벽', 1489, 441, 1507, 1284),
    wr('거실 욕실 상부 벽체', 1284, 358, 1507, 441, [], 'x'),
    // 주방 쪽
    wr('조리 공간·통로 사이 벽', 555, 24, 573, 583, [{ kind: 'door', a: 79, b: 233, ...GAP }]),
    wr('통로·발코니 사이 벽', 750, 24, 775, 192, [{ kind: 'door', a: 95, b: 185 }]),
    wr('홈바 옆 기둥', 750, 192, 802, 302, [], 'z'),
    wr('홈바 뒤 벽', 802, 199, 977, 229),
    wr('다이닝 우측 벽', 1082, 229, 1106, 583),
    wr('다용도실 문벽', 212, 113, 223, 233, [{ kind: 'door', a: 150, b: 215 }]),
    wr('다용도실 하부 벽', 21, 233, 223, 243, ENSUITE_NICHES.map(n => ({ kind: 'niche' as const, a: n.a, b: n.b, sill: n.y0, height: n.h }))),
    wr('주방·서재 2 사이 벽 (중창)', 222, 315, 555, 325, [{ kind: 'window', a: 380, b: 475, sill: 1.1, height: 0.95, mullions: 1 }]),
    // 안방 존
    wr('안방 욕실 우측 벽', 212, 243, 223, 567),
    wr('안방 욕실 문벽', 45, 558, 212, 573, [{ kind: 'door', a: 128, b: 208 }]),
    wr('서재 2 문벽', 212, 567, 555, 583, [{ kind: 'door', a: 455, b: 548 }]),
    wr('안방·파우더룸 사이 벽', 45, 790, 546, 805, [
      // 파우더룸 왼쪽 벽 매립 니치 (상판 위~천장 아래, 뒷벽 모서리부터 폭 약 260). 안쪽 뒷판은 parts에서 막음
      { kind: 'niche', a: 46, b: 76, sill: .834, height: H - .834 - .05 },
      { kind: 'door', a: 132, b: 218 },
    ]),
    wr('안방 창벽', 45, 1126, 546, 1143, [{ kind: 'window', a: 146, b: 492, sill: 0.9, height: 1.2, mullions: 3 }]),
    wr('TV 벽', 546, 715, 590, 1410, [{ kind: 'door', a: 1190, b: 1290, ...GAP }]),
    // 현관·욕실·입구방
    wr('현관문 벽', 1106, 359, 1284, 390, [{ kind: 'door', a: 1112, b: 1208 }]),
    wr('현관·욕실 사이 벽', 1291, 441, 1308, 726, [{ kind: 'door', a: 620, b: 712 }]),
    wr('입구방 문벽', 1139, 726, 1507, 744, [{ kind: 'door', a: 1174, b: 1268 }]),
    wr('거실·입구방 사이 벽', 1139, 744, 1163, 1410),
  ],
  chairs: [{ x: X(825), z: Z(479), face: 1 }, { x: X(1023), z: Z(479), face: -1 }],
  parts: [
    // ── 거실 ──
    bx('TV 벽 마감 (벽면과 같은 평면, 단차 없음)', 590, 715, 590.25, 1190, 0, H, 'white'),
    // 최종 결정안: 벽과 같은 마감의 평면 도어, 얇은 어두운 테두리만 보임
    ...[715, 1190, 1290].map(y => bx('평면 도어 테두리', 590, y - 0.35, 590.3, y + 0.35, 0, H, 'frame', { opt: { g: 'livingDoor', v: 'final' } })),
    bx('TV 77인치 (1,723 × 993, 소파 중심선 z 990)', 590.5, 891, 594.5, 1089, 0.8, 0.993, 'screen'),
    bx('TV 베젤', 590.3, 890.4, 593.7, 1089.6, 0.795, 1.003, 'black'),
    bx('러그', 650, 835, 975, 1145, 0.004, 0.018, 'rug', { round: 0.008 }),
    // 소파: 모듈 4개를 가로로 길게 일렬 배치(코너 · 중간 · 중간 · 코너, 각 약 1,000, 합 약 4,000). 깊이 1,020 · 높이 800
    // 중문 쪽 벽 끝(z 744)에서 띄우고, TV와 소파 중심을 같은 선(z 990)에 맞춤
    ...[[760, 875, '코너'], [875, 990, '중간'], [990, 1105, '중간'], [1105, 1220, '코너']].flatMap(([y0, y1, n]) => [
      bx(`소파 ${n} 모듈 베이스`, 1018, y0 as number, 1135, y1 as number, 0.03, 0.22, 'cloth', { round: 0.06 }),
      bx(`소파 ${n} 모듈 방석`, 1016, (y0 as number) + 1, 1108, (y1 as number) - 1, 0.24, 0.2, 'cloth', { round: 0.09 }),
      bx(`소파 ${n} 모듈 등받이`, 1100, (y0 as number) + 1, 1135, (y1 as number) - 1, 0.3, 0.5, 'cloth', { round: 0.1 }),
    ]),
    ...[[752, 778], [1202, 1228]].map(([a, b]) => bx('소파 코너 팔걸이', 1018, a, 1135, b, 0.03, 0.62, 'cloth', { round: 0.09 })),
    bx('쿠션', 1084, 1165, 1104, 1208, 0.45, 0.32, 'linen', { round: 0.07, rot: [0, 0.3, 0.25] }),
    bx('담요', 1030, 790, 1090, 855, 0.445, 0.025, 'linen', { round: 0.01 }),
    // 하늘색 사이드 테이블·거실장·창가 공기청정기는 뺌 (2026-12-30 사용자)
    cy('실링팬 모터', 843, 921, H - 0.1, 0.1, 0.17, 'white'),
    ...[0, 1, 2].map(i => {
      const a = (i * Math.PI * 2) / 3;
      return { kind: 'box', name: '실링팬 날개 (52인치)', mat: 'white', p: [X(843) + 0.36 * Math.cos(a), H - 0.15, Z(921) - 0.36 * Math.sin(a)], s: [0.6, 0.02, 0.13], rot: [0, a, 0] } as Part;
    }),
    bx('천장형 에어컨 (거실)', 795, 1240, 930, 1296, H - 0.04, 0.04, 'white'),
    bx('거실 커튼박스 간접등', 590, 1194, 1135, 1198, H - 0.03, 0.02, 'led', { layer: 'led' }),
    // 최종 조명회로도(디자인제안서 PDF 2쪽) 기준 추가 간접등: 거실 창가, 조리 공간 창가, 주방 통로 창가, 입구방 창가
    bx('거실 창가 간접등 (S5-4)', 590, 1336, 1135, 1339, H - 0.03, 0.015, 'led', { layer: 'led' }),
    bx('조리 공간 맞은편 창가 간접등 (S5-3)', 226, 147, 554, 149.5, H - 0.03, 0.015, 'led', { layer: 'led' }),
    bx('조리 공간 싱크대 쪽 창가 간접등 (S5-2, 싱크 위)', 384, 290, 556, 292.5, H - 0.03, 0.015, 'led', { layer: 'led' }),
    bx('조리 공간 싱크대 쪽 창가 간접등 (S5-2, 중창 따라)', 224, 326, 554, 328.5, H - 0.03, 0.015, 'led', { layer: 'led' }),
    bx('주방 통로 창가 간접등', 575, 95, 748, 97.5, H - 0.03, 0.015, 'led', { layer: 'led' }),
    bx('입구방 창가 단내림 간접등', 1165, 1186, 1487, 1189, 2.035, 0.012, 'led', { layer: 'led' }),

    // ── 주방 입구 (기둥·패브릭 없음, 2026-12-27 사용자 결정) ──

    // ── 다이닝 · 홈바 ──
    // 식탁 TECTA M21-1 (W 1,540 × D 1,130 × H 740, 우리는 애쉬 색상). 제품 사진(hpix) 기준:
    //  · 비대칭 상판: 긴 직선 변 + 짧은 변 + 크게 둥근 모서리. 앞 모서리는 약 25 mm로 보이고 아래 면이 안으로 물러나 얇아 보임
    //  · 다리: 무타공 통판 1장(약 600 × 40)이 타공 박스의 한쪽 모서리에서 비스듬히 뻗음
    //  · 타공 박스: 나란한 옆판 2장(각 원형 타공 2개, 위·아래) + 바닥판, 앞뒤는 열림. 그 사이 12T 크리스탈 유리 선반이 한쪽으로 살짝 튀어나옴
    bx('식탁 상판 (M21-1, 1,540 × 1,130, 애쉬)', 859, 391, 989, 567, 0.715, 0.025, 'ash', { corner: 0.2, outline: [[-0.589, -0.786], [0.589, -0.633], [0.438, 0.786], [-0.209, 0.714]] }),
    bx('식탁 상판 아래 면 (모서리 경사)', 859, 391, 989, 567, 0.7, 0.016, 'ash', { corner: 0.18, outline: [[-0.558, -0.750], [0.558, -0.602], [0.417, 0.750], [-0.198, 0.679]] }),
    bx('식탁 통판 다리 (무타공, 약 600 × 40)', 936, 477, 940.5, 549, 0, 0.7, 'ash', { rot: [0, -0.22, 0] }),
    bx('식탁 타공 옆판 (원형 타공 2개)', 900, 425, 903, 478, 0, 0.7, 'ash', { holes: [[0, 0.14, 0.095], [0, -0.13, 0.095]] }),
    bx('식탁 타공 옆판 (원형 타공 2개)', 945, 425, 948, 478, 0, 0.7, 'ash', { holes: [[0, 0.14, 0.095], [0, -0.13, 0.095]] }),
    bx('식탁 받침 바닥판', 903, 425, 945, 478, 0, 0.025, 'ash'),
    bx('식탁 유리 선반 (크리스탈 12T)', 903, 416, 945, 478, 0.33, 0.012, 'glass'),

    // 펜던트 Vibia Flamingo — 두오모(수입사)·hpix 상품 설명서 기준 (2026-12-30 확인)
    //  · 1510 (hpix: Ø70 × H 80-200 cm, 규격도): 캐노피 Ø160(두께 약 35), 본체 800(봉 위 끝 ~ 아래 끝), 갓 Ø700 두 장,
    //    봉 위 끝 기준 위 갓 꼭지 300 · 테두리 365, 아래 갓 꼭지 368 · 테두리 423, 아래 갓 ~ 스폿 위 끝 200, 스폿 623-772, 천장 ~ 하단 최대 2,000.
    //    층고 2,273에서 캐노피에 바로 달면(H 80 최소) 하단 1,438 → 식탁 위 698
    //  · 1575 Flamingo Mini Korea Custom (hpix: Ø10-45 × H 21-60 cm, 두오모 규격도): 캐노피 Ø100, 고정 위치 ~ 하단 600,
    //    고정 위치 ~ 위 갓 220('ORIGINAL vs KOREA CUSTOM'의 오리지널은 1575 원형 930 / 550), 갓 Ø450, 아래 갓 ~ 스폿 위 끝 210.
    //    설치 안내(층고 2,400 기준): 바닥 ~ 하단 약 1,500, 식탁 위 약 700-800 → 하단 1,500 (식탁 위 760)
    ...([
      { v: '1510', r: 0.35, canopy: 0.08, canopyH: 0.035, body: 0.8, bottom: H - 0.035 - 0.8, shades: [[0.3, 0.065], [0.368, 0.055]], spot: [0.623, 0.772] },
      { v: '1575', r: 0.225, canopy: 0.05, canopyH: 0.025, body: 0.6, bottom: 1.5, shades: [[0.22, 0.025], [0.25, 0.022]], spot: [0.482, 0.6] },
    ] as const).flatMap(({ v, r, canopy, canopyH, body, bottom, shades, spot }) => {
      const opt = { g: 'pendant', v }, top = bottom + body, at = (d: number) => top - d, x = 924, z = 479, ceil = H - canopyH;
      return [
        cy(`펜던트 캐노피 (Ø${canopy * 2000})`, x, z, H - canopyH / 2, canopy, canopyH, 'black', { opt }),
        ...[-1, 1].map(k => cy(`플라멩고 ${v} 매달기 와이어`, x + k * 0.035 * S, z, (ceil + at(shades[0][0])) / 2, 0.0008, ceil - at(shades[0][0]), 'frame', { opt })),
        ...(ceil - top > 0.005 ? [cy(`플라멩고 ${v} 전원선`, x + 0.012 * S, z, (ceil + top) / 2, 0.002, ceil - top, 'black', { opt })] : []),
        cy(`플라멩고 ${v} 고정 클립`, x, z, at(0.008), 0.009, 0.016, 'black', { opt }),
        cy(`플라멩고 ${v} 봉 (본체 H ${body * 1000})`, x, z, at(body / 2), 0.005, body, 'black', { opt }),
        cy(`플라멩고 ${v} 위 갓 (Ø${r * 2000}, 원뿔)`, x, z, at(shades[0][0] + shades[0][1] / 2), r, shades[0][1], 'shade', { opt, r2: 0.03 }),
        cy(`플라멩고 ${v} 아래 갓 (Ø${r * 2000}, 원뿔)`, x, z, at(shades[1][0] + shades[1][1] / 2), r, shades[1][1], 'shade', { opt, r2: 0.03 }),
        cy(`플라멩고 ${v} 스폿`, x + 0.012 * S, z, at((spot[0] + spot[1]) / 2), 0.0225, spot[1] - spot[0], 'black', { opt }),
      ];
    }),
    // 펜던트 Santa & Cole Lámina 85 (LAMPC01, 공식 데이터시트 4쪽): 천장 고정대 480 × 35 × 55, 와이어 간격 861, 반사판(곡면) 875 × 300,
    //  하단 바 Ø19 × 987, 반사판 위 ~ 하단 바 밑 143. 하단은 상판 위 800(가이드) → 바닥에서 1,540. 바는 식탁 짧은 쪽(1,130, 동서)과 평행
    ...(() => {
      const opt = { g: 'pendant', v: 'lamina' }, x = 924, z = 479, bot = 0.74 + 0.8, crown = bot + 0.143, sag = 0.04, R = (0.15 ** 2 + sag ** 2) / (2 * sag);
      const half = 0.861 / 2 * S, n = 7, phi = Math.asin(0.15 / R);
      return [
        bx('라미나 85 천장 고정대 (480 × 55)', x - 0.24 * S, z - 0.0175 * S, x + 0.24 * S, z + 0.0175 * S, H - 0.055, 0.055, 'black', { opt, round: 0.004 }),
        bx('라미나 85 천장 연결선', x - half, z - 0.002 * S, x + half, z + 0.002 * S, H - 0.012, 0.004, 'black', { opt }),
        ...[-1, 1].map(k => bx('라미나 85 와이어 고정 블록', x + k * half - 0.007 * S, z - 0.007 * S, x + k * half + 0.007 * S, z + 0.007 * S, H - 0.016, 0.016, 'black', { opt })),
        ...[-1, 1].map(k => cy('라미나 85 매달기 와이어', x + k * half, z, (H - 0.016 + crown) / 2, 0.0008, H - 0.016 - crown, 'frame', { opt })),
        // 곡면 반사판: 옆에서 보면 ⌒ (현 300, 처짐 약 40). 얇은 판 7장으로 근사, 아랫면이 빛을 받는다
        ...Array.from({ length: n }, (_, i) => {
          const t = -phi + (2 * phi) * (i + 0.5) / n, w = 2 * R * Math.sin(phi / n) + 0.002;
          const zc = z + R * Math.sin(t) * S, yc = crown - R * (1 - Math.cos(t));
          return bx('라미나 85 곡면 반사판 (875 × 300)', x - 0.4375 * S, zc - w / 2 * S, x + 0.4375 * S, zc + w / 2 * S, yc - 0.002, 0.004, 'shade', { opt, rot: [t, 0, 0] });
        }),
        cy('라미나 85 반사판 ~ 바 연결대', x, z, (crown - 0.004 + bot + 0.019) / 2, 0.004, crown - 0.004 - bot - 0.019, 'black', { opt }),
        cy('라미나 85 하단 LED 바 (Ø19 × 987)', x, z, bot + 0.0095, 0.0095, 0.987, 'black', { opt, rot: [0, 0, Math.PI / 2] }),
      ];
    })(),
    // 펜던트 Vibia Dama 3235 — 비비아 공식 페이지(모델 3235 스케치·기술 정보): 갓 아래 Ø450 × 높이 110(위가 살짝 좁은 원통, 양피지),
    //  갓 밑 ~ 지지대 꼭대기 270, 천장 ~ 하단 최대 2,000, 표면형 캐노피 Ø173. 갓 위 알루미늄 링을 세 갈래 검은 지지대가 잡는다.
    //  지지대 갈래 폭·높이는 스케치 비율(갈래 끝 반경 약 95, 갓 위 ~ 갈래 모임 약 85). 하단은 식탁 위 약 760(설치 권장 700-800) → 1,500
    ...(() => {
      const opt = { g: 'pendant', v: 'dama' }, x = 924, z = 479, bot = 1.5, shadeH = 0.11, shadeTop = bot + shadeH, armTop = shadeTop + 0.085, stemTop = bot + 0.27;
      const reach = 0.095, drop = armTop - shadeTop, L = Math.hypot(reach, drop), tilt = Math.atan2(drop, reach), canH = 0.03;
      return [
        cy('다마 표면형 캐노피 (Ø173)', x, z, H - canH / 2, 0.0865, canH, 'black', { opt }),
        cy('다마 전원 케이블 (초극세)', x, z, (H - canH + stemTop) / 2, 0.0012, H - canH - stemTop, 'black', { opt }),
        cy('다마 지지대 기둥', x, z, (stemTop + armTop) / 2, 0.007, stemTop - armTop, 'black', { opt, r2: 0.0035 }),
        ...[0, 1, 2].map(i => {
          const a = Math.PI / 2 + i * 2 * Math.PI / 3, mx = x + Math.cos(a) * reach / 2 * S, mz = z - Math.sin(a) * reach / 2 * S;
          return bx('다마 지지대 팔 (세 갈래)', mx - L / 2 * S, mz - 0.004 * S, mx + L / 2 * S, mz + 0.004 * S, armTop - drop / 2 - 0.004, 0.008, 'black', { opt, rot: [0, a, -tilt] });
        }),
        cy('다마 3235 갓 (아래 Ø450 · 위 Ø420 × 110, 양피지)', x, z, bot + shadeH / 2, 0.225, shadeH, 'shade', { opt, r2: 0.21 }),
        cy('다마 갓 위 알루미늄 링', x, z, shadeTop - 0.001, 0.211, 0.002, 'black', { opt }),
      ];
    })(),
    // 브레빌 오라클 터치 BES990 (공식 홈페이지 41.2 × 38.7 × 36.5 cm, 브러시드 스테인리스). 정면 사진 기준 구성:
    // 아래 받침·드립 트레이, 위 헤드(가운데 터치스크린 · 왼쪽 전원 노브), 사이 열린 추출부(왼쪽 그라인딩·탬핑 거치대, 가운데 그룹헤드, 오른쪽 자동 스팀 완드), 위 원두 호퍼
    bx('커피 머신 브레빌 오라클 터치 BES990 받침 (412 × 387 × 365)', 849, 238, 896, 282.4, 0.9, 0.07, 'steel', { round: 0.008 }),
    bx('오라클 드립 트레이 그릴', 851, 262, 894, 282.6, 0.97, 0.004, 'frame'),
    bx('오라클 뒤판', 849, 238, 896, 254, 0.97, 0.165, 'steel'),
    ...[[849, 852], [893, 896]].map(([a, b]) => bx('오라클 옆 기둥', a, 238, b, 282.4, 0.97, 0.165, 'steel')),
    bx('오라클 위 헤드', 849, 238, 896, 282.4, 1.135, 0.13, 'steel', { round: 0.012 }),
    bx('오라클 터치스크린', 865, 282.3, 880, 282.8, 1.17, 0.065, 'screen'),
    cy('오라클 전원 노브', 856, 282.8, 1.2, 0.012, 0.008, 'metal', { rot: [Math.PI / 2, 0, 0] }),
    cy('오라클 그라인딩·탬핑 거치대', 857, 272, 1.07, 0.028, 0.08, 'steel'), cy('오라클 탬핑 포터필터', 857, 272, 1.0, 0.026, 0.05, 'metal'),
    cy('오라클 그룹헤드', 872.5, 270, 1.115, 0.036, 0.035, 'metal'), cy('오라클 포터필터', 872.5, 270, 1.08, 0.031, 0.03, 'metal'),
    bx('오라클 포터필터 손잡이', 871, 270, 874, 286, 1.07, 0.022, 'black', { round: 0.008, rot: [0.35, 0, 0] }),
    cy('오라클 자동 스팀 완드', 889, 276, 1.04, 0.006, 0.16, 'metal'), cy('오라클 스팀 온도 센서', 889, 276, 1.125, 0.012, 0.03, 'black'),
    cy('오라클 원두 호퍼 (투명)', 870, 252, 1.315, 0.065, 0.1, 'glass'), cy('오라클 원두', 870, 252, 1.3, 0.058, 0.06, 'teak'), cy('오라클 호퍼 뚜껑', 870, 252, 1.372, 0.067, 0.014, 'black'),
    // 아르케 카보네이터 3 (약 140 × 265 × 440, 스테인리스): 뒤 기둥(가스 실린더) + 위 헤드 · 레버, 앞 드립 트레이 위 PET 보틀
    bx('아르케 카보네이터 3 기둥 (약 140 × 265 × 440)', 1045, 240, 1061, 254, 0.9, 0.37, 'steel', { round: 0.02 }),
    bx('아르케 헤드', 1045, 240, 1061, 268, 1.27, 0.07, 'steel', { round: 0.02 }),
    bx('아르케 레버', 1051, 246, 1055, 268, 1.34, 0.014, 'steel', { round: 0.005, rot: [-0.25, 0, 0] }),
    bx('아르케 드립 트레이', 1045, 252, 1061, 271, 0.9, 0.02, 'steel', { round: 0.005 }),
    cy('아르케 보틀', 1053, 261, 1.07, 0.04, 0.3, 'glass'), cy('아르케 보틀 뚜껑', 1053, 261, 1.235, 0.026, 0.03, 'steel'),
    ...[0, 1, 2].map(i => cy('컵', 808 + i * 9, 262, 1.39, 0.03, 0.07, 'white')),
    ...[0, 1].map(i => cy('접시 더미', 815, 250 + i * 26, 1.71, 0.085, 0.04, 'white')),
    bx('홈바 서랍 이음', 803, 300, 1082, 300.6, 0.43, 0.008, 'frame'),
    ...[894, 985].map(x => bx('홈바 문 이음', x - 0.5, 300, x + 0.5, 300.6, 0, 0.86, 'frame')),
    bx('홈바 하부장', 803, 231, 1082, 300, 0, 0.86, 'everoak', { layer: 'counter' }),
    // 홈바 스텐 상판·말아 올린 뒷턱은 왼쪽 기둥(802)부터 오른쪽 다이닝 벽(1082)까지 끊김 없이
    bx('홈바 스텐 상판', 802, 230, 1082, 302, 0.86, 0.04, 'metal', { layer: 'counter' }),
    bx('홈바 스텐 뒷턱 (말아 올림)', 802, 229, 1082, 231, 0.9, 0.18, 'metal', { layer: 'counter', round: 0.004 }),
    bx('홈바 스텐 선반', 802, 236, 838, 302, 1.35, 0.012, 'metal'),
    bx('홈바 스텐 선반', 802, 236, 838, 302, 1.68, 0.012, 'metal'),
    bx('홈바 간접등', 806, 231, 1072, 234, H - 0.06, 0.015, 'ledbar', { layer: 'led' }),
    // 옆 벽체(폭 52)의 2/3만 감싸는 리턴. 뒷벽까지 연장하지 않는다.
    ...[1.35, 1.68].map(h => bx('홈바 선반 옆벽 감쌈', 802 - 52 * 2 / 3, 302, 838, 317, h, 0.012, 'metal')),
    ...upperCabinet('1'), ...upperCabinet('2'),
    // 냉장고 벽 (거실 쪽 → 통로 끝 순서): 3단 수납 · 키큰장 문 2 · 냉장고(위 수납) · 키큰장 문 1. 무손잡이 웜화이트
    bx('키큰장 (냉장고 벽)', 575, 297, 660, 583, 0, H - 0.02, 'film'),
    // 오븐·밥솥·로봇청소기 키큰장 = 냉장고장 끝장 하나 (콘센트 배치도 '로봇청소기' 자리, 03 주방 최종 시안).
    // 조리 공간·통로 사이 벽 바로 옆, 앞면은 주방 통로(북쪽)를 보고 싱크대와 같은 방향. 다이닝 쪽 옆면은 냉장고장보다 100 mm 들어간 민판
    // 위에서부터: 여닫이 문 · 빌트인 오븐(문 면과 같은 선) · 아래 문(안에 밥솥 인출 서랍) · 맨 아래 높이 약 140 열린 로봇청소기 자리
    bx('오븐 키큰장 옆판 (벽 쪽)', 573, 235, 577, 297, 0, H - 0.02, 'film'),
    bx('오븐 키큰장 옆판 (다이닝 쪽, 100 후퇴 민판)', 646.5, 235, 648.5, 297, 0, H - 0.02, 'film'),
    bx('오븐 키큰장 뒷판', 577, 295, 646.5, 297, 0, H - 0.02, 'film'),
    bx('오븐 키큰장 바닥판 (로봇청소기 자리 위)', 577, 236, 646.5, 295, 0.14, 0.02, 'film'),
    bx('오븐 키큰장 오븐 받침', 577, 236, 646.5, 295, 0.815, 0.02, 'film'),
    bx('오븐 키큰장 아래 문 (안에 밥솥 인출 서랍)', 573, 234, 648.5, 235, 0.16, 0.645, 'film'),
    bx('오븐 키큰장 위 문', 573, 234, 648.5, 235, 1.3, H - 0.02 - 1.3, 'film'),
    bx('오븐 키큰장 문 이음', 573, 233.6, 648.5, 234, 0.805, 0.006, 'frame'), bx('오븐 키큰장 문 이음', 573, 233.6, 648.5, 234, 1.294, 0.006, 'frame'),
    bx('밥솥 인출 서랍 (문 안쪽)', 578, 237, 645.5, 292, 0.42, 0.02, 'white'),
    bx('밥솥 (262 × 383 × 260)', 600, 245, 623, 278, 0.44, 0.26, 'white', { round: 0.05 }),
    // 빌트인 오븐 (595 × 456 콤팩트): 위 조작부 띠 + 스테인리스 가로 손잡이 + 검은 유리 문
    bx('빌트인 오븐 (595 × 456)', 577, 234, 646.5, 240, 0.811, 0.483, 'black'),
    bx('오븐 조작부 띠', 577.5, 233.7, 646, 234, 1.215, 0.072, 'black'),
    bx('오븐 표시창', 603, 233.5, 621, 233.7, 1.24, 0.022, 'screen'),
    bx('오븐 손잡이', 580, 232.4, 643.5, 233.6, 1.19, 0.016, 'metal'),
    bx('오븐 유리창', 590, 233.7, 634, 234, 0.87, 0.26, 'glass'),
    bx('로봇청소기 충전 패드', 584, 244, 640, 294, 0, 0.008, 'black', { round: 0.004 }),
    cy('로봇청소기 (원형, 높이 약 100)', 612, 266, 0.057, 0.175, 0.095, 'white'),
    bx('냉장고 자리', 659, 298.5, 660.6, 407.5, 0, 1.9, 'frame'),
    // 냉장고 914 × 918 × 1,860 (실버, 위 양문 + 아래 서랍 2단, 왼쪽 문에 디스펜서)
    bx('LG 디오스 STEM 579L · 솔리드 럭스실버', 656, 300.5, 664, 405.5, 0.02, 1.86, 'metal'),
    bx('냉장고 문 세로 이음', 664, 352.6, 664.5, 353.4, 0.87, 1.01, 'black'),
    bx('냉장고 서랍 이음', 664, 300.5, 664.5, 405.5, 0.855, 0.012, 'black'), bx('냉장고 서랍 이음', 664, 300.5, 664.5, 405.5, 0.59, 0.012, 'black'),
    bx('냉장고 디스펜서', 664, 362, 664.7, 390, 1.0, 0.32, 'black'),
    ...[526, 468, 409].map(y => bx('키큰장 문 이음', 660, y - 0.4, 660.5, y + 0.4, 0, H - 0.02, 'frame')),
    bx('키큰장 3단 이음', 660, 526, 660.5, 583, 1.19, 0.006, 'frame'), bx('키큰장 3단 이음', 660, 526, 660.5, 583, 0.52, 0.006, 'frame'),
    // 와인냉장고 500 × 610 × 510: 통로 끝 창 아래에 단독으로 놓음. 주변 마감 없음 (2026-12-28 사용자)
    // 매직쉐프 MWC-D18SB (공식 상세 이미지: W 500 × H 610 × D 510, 18병 60L 컴프레서). 블랙 캐비닛 + 헤어라인 스테인리스 도어 프레임,
    // 위 프레임 안 블랙 터치 패널, 왼쪽 프레임 안 히든 핸들, 스모크 Low-E 유리, 원목 서랍형 선반 3단 + 아래 눕힘 칸, 수평 조절 다리. 앞면은 통로(남쪽)
    ...(() => {
      const x0 = 633, x1 = 690, z0 = 52, zf = 106, y0 = 0.015, top = 0.61, dz = (110.5 - zf);
      return [
        ...[[x0 + 2, 54], [x1 - 2, 54], [x0 + 2, zf - 2], [x1 - 2, zf - 2]].map(([x, z]) => cy('와인냉장고 수평 조절 다리', x, z, y0 / 2, 0.012, y0, 'black')),
        bx('와인냉장고 캐비닛 왼쪽 (블랙)', x0, z0, x0 + 2, zf, y0, top - y0, 'black'), bx('와인냉장고 캐비닛 오른쪽 (블랙)', x1 - 2, z0, x1, zf, y0, top - y0, 'black'),
        bx('와인냉장고 캐비닛 위', x0, z0, x1, zf, top - 0.025, 0.025, 'black'), bx('와인냉장고 캐비닛 바닥', x0, z0, x1, zf, y0, 0.045, 'black'),
        bx('와인냉장고 캐비닛 뒤 (팬)', x0, z0, x1, z0 + 3, y0, top - y0, 'black'),
        ...[0.24, 0.33, 0.42].map(y => bx('와인냉장고 원목 선반 (서랍형)', x0 + 2.5, z0 + 4, x1 - 2.5, zf - 1, y, 0.012, 'oak')),
        ...[0.24, 0.33, 0.42].flatMap(y => [0, 1, 2, 3, 4].map(i => cy('와인병 (눕힘)', x0 + 8 + i * 10.2, (z0 + zf) / 2 + 3, y + 0.05, 0.037, 0.3, 'black', { rot: [Math.PI / 2, 0, 0] }))),
        ...[0.085, 0.16].map(y => cy('와인병 (아래 칸 눕힘)', 655, (z0 + zf) / 2 + 3, y, 0.037, 0.3, 'black', { rot: [Math.PI / 2, 0, 0] })),
        // 도어 (두께 약 40): 헤어라인 스테인리스 프레임 · 스모크 유리 · 위 터치 패널 · 왼쪽 히든 핸들
        bx('와인냉장고 도어 프레임 왼쪽 (히든 핸들 쪽)', x0, zf, x0 + 9, zf + dz, y0, top - y0, 'steel'),
        bx('와인냉장고 도어 프레임 오른쪽', x1 - 5, zf, x1, zf + dz, y0, top - y0, 'steel'),
        bx('와인냉장고 도어 프레임 위 (터치 패널 띠)', x0 + 9, zf, x1 - 5, zf + dz, top - 0.068, 0.068, 'steel'),
        bx('와인냉장고 도어 프레임 아래', x0 + 9, zf, x1 - 5, zf + dz, y0, 0.072, 'steel'),
        bx('와인냉장고 스모크 Low-E 유리', x0 + 9, zf + dz / 2, x1 - 5, zf + dz / 2 + 0.6, y0 + 0.072, top - 0.068 - y0 - 0.072, 'glass'),
        bx('와인냉장고 터치 컨트롤 패널 (블랙 글라스)', x0 + 12, zf + dz, x1 - 8, zf + dz + 0.3, top - 0.058, 0.04, 'black'),
        bx('와인냉장고 온도 표시창', 655, zf + dz + 0.3, 666, zf + dz + 0.5, top - 0.048, 0.02, 'screen'),
        bx('와인냉장고 히든 핸들 (프레임 안쪽 세로 홈)', x0 + 2, zf + dz, x0 + 4, zf + dz + 0.3, 0.3, 0.2, 'black'),
      ];
    })(),

    // 싱크대 벽 (콘센트 배치도 기준, 벽 쪽 → 안쪽): 싱크 · 식기세척기 · 인덕션, 조리대는 통로 사이 벽까지. 오븐장은 벽 건너 통로 쪽 끝장. 상부장 없음
    bx('주방 하부장', 223, 242, 555, 312, 0.09, 0.797, 'film', { layer: 'counter' }),
    bx('주방 하부장 걸레받이', 223, 246, 555, 312, 0, 0.09, 'film', { layer: 'counter' }),
    // 조리대 상판은 스테인리스 3T(3 mm) 판. 윗면 높이(0.89)는 그대로, 하부장이 판 아래까지 올라옴
    bx('주방 스텐 상판 (3T)', 223, 240, 555, 314, 0.887, 0.003, 'metal', { layer: 'counter' }),
    // 하부장 (통로 쪽 → 안쪽): 싱크 아래 문 2짝 · 식기세척기 · 인덕션 아래 서랍 2단 · 끝 채움
    ...[494, 433, 363, 249].map(x => bx('하부장 문 이음', x - 0.4, 241.5, x + 0.4, 242, 0.09, 0.797, 'frame', { layer: 'counter' })),
    bx('서랍 이음', 249, 241.5, 363, 242, 0.47, 0.005, 'frame', { layer: 'counter' }),
    bx('밀레 식기세척기 조작부', 363.5, 240.4, 432.5, 242, 0.76, 0.09, 'metal', { layer: 'counter' }),
    bx('표시창', 392.5, 240, 403.5, 240.5, 0.794, 0.024, 'black', { layer: 'counter' }),
    ...[368, 373, 378, 418, 423, 428].map(x => cy('조작 버튼', x, 240.2, 0.804, 0.008, 0.005, 'frame', { rot: [Math.PI/2, 0, 0], layer: 'counter' })),
    bx('싱크볼', 454.5, 252, 532.5, 298, 0.885, 0.008, 'frame', { layer: 'counter' }),
    cy('거위목 수전', 493.5, 304, 1.05, 0.012, 0.32, 'metal', { layer: 'counter' }), bx('수전 토수구', 492.1, 290, 494.9, 304, 1.2, 0.022, 'metal', { layer: 'counter' }),
    bx('인덕션 (엘리카 벨벳 72, 720 × 515)', 256.6, 247, 339.3, 306, 0.89, 0.006, 'black', { layer: 'counter' }),
    bx('인덕션 중앙 흡입구', 291.5, 252, 304.5, 301, 0.896, 0.002, 'screen', { layer: 'counter' }),
    bx('콘센트', 350, 313.4, 364, 314.6, 1.02, 0.08, 'metal'),
    // 싱크 위 창 블라인드 (실버 베네시안)
    ...Array.from({ length: 22 }, (_, i) => bx('블라인드', 379, 312.2, 476, 314.2, 1.1 + i * 0.043, 0.004, 'metal', { rot: [0.5, 0, 0] })),
    bx('다용도실 수납', 55, 118, 105, 230, 0, 1.9, 'white'),
    // 쓰레기통 브라반티아 보 터치빈 11 + 23 L 소프트 베이지 (W 540 × D 312 × H 680): 조리 공간 창 쪽 벽, 싱크 정면 맞은편. 창턱(1,000)보다 낮음
    bx('브라반티아 보 터치빈 11+23L 받침', 463.5, 114, 523.5, 148, 0, 0.012, 'black', { round: 0.004 }),
    bx('브라반티아 보 터치빈 11+23L 소프트 베이지 (540 × 312 × 680)', 462.5, 113, 524.5, 149, 0.012, 0.628, 'softbeige', { round: 0.018 }),
    bx('보 터치빈 뚜껑 (터치 오픈)', 462.5, 113, 524.5, 149, 0.645, 0.035, 'softbeige', { round: 0.015 }),
    bx('보 터치빈 뚜껑 이음', 463, 148.6, 524, 149.2, 0.64, 0.005, 'frame'),
    // 워시타워: 세탁실 문을 열면 정면이 보이도록 문 맞은편 벽에 붙이고 문 중심(y 140)에 맞춤 (2026-12-28 사용자)
    // LG 트롬 오브제컬렉션 워시타워 (약 700 × 830 × 1,890): 아래 세탁기(네이처 그린) · 가운데 조작부(블랙 글라스 띠 + 표시창) · 위 건조기(밝은 베이지 화이트) 투톤
    bx('LG 워시타워 세탁기 (아래, 네이처 그린, 약 700 × 830 × 1,890 중)', 882, 100, 977, 180, 0, 0.86, 'washer', { round: 0.01 }),
    bx('LG 워시타워 건조기 (위, 네이처 베이지)', 882, 100, 977, 180, 0.98, 0.91, 'washerTop', { round: 0.01 }),
    bx('워시타워 조작부 뒤 몸체', 883, 100, 977, 180, 0.86, 0.12, 'black'),
    bx('워시타워 조작부 (블랙 글라스)', 881.3, 101, 882, 179, 0.86, 0.12, 'black'),
    bx('워시타워 표시창', 881, 128, 881.4, 152, 0.9, 0.04, 'screen'),
    ...[[0.45, 0.25], [1.38, 0.24]].flatMap(([y, r]) => [
      cy('워시타워 도어 링', 881.2, 140, y, r, 0.012, 'metal', { rot: [0, 0, Math.PI / 2] }),
      cy('워시타워 도어 유리 (틴티드)', 880.8, 140, y, r - 0.025, 0.02, 'black', { rot: [0, 0, Math.PI / 2] }),
    ]),
    bx('워시타워 세제함', 881.4, 104, 882, 124, 1.83, 0.035, 'frame'),
    bx('음식물 처리기 (315 × 348 × 522)', 782, 160, 818, 197, 0, 0.522, 'white', { round: 0.03 }),

    // ── 서재 2 ──
    bx('아내 책상 (1,600 × 830 × 750)', 228, 372, 323, 556, 0.72, 0.03, 'white'),
    ...[[240, 384], [311, 384], [240, 544], [311, 544]].map(([x, y]) => cy('책상 프레임', x, y, 0.36, 0.012, 0.72, 'metal')),
    bx('책상 프레임 가로대', 240, 463, 311, 465, 0.3, 0.02, 'metal'),
    ...officeChair(352, 464),
    bx('모니터', 236, 430, 240, 500, 0.86, 0.34, 'screen'), bx('모니터 받침', 236, 458, 252, 472, 0.74, 0.12, 'black'), bx('키보드', 262, 440, 280, 490, 0.74, 0.015, 'white'),
    bx('천장형 에어컨 (서재 2, 책상 위)', 228, 400, 330, 528, H - 0.04, 0.04, 'white'), bx('에어컨 그릴', 245, 420, 313, 508, H - 0.045, 0.006, 'black'),

    // ── 안방 욕실 (HTML 11 정면 시안·정면도·평면도) ──
    // 타일: 신성그룹 VIEN SNOW(바탕) · VIEN SNOW PT(포인트, 들어간 윗벽과 욕조 쪽 벽). 바닥은 VIEN SNOW 600×600
    // 왼쪽 긴 벽(x 45) 기준: 하부 타일 단(높이 1,155, 깊이 150) 위로 가운데 거울 기둥만 천장까지, 양옆 윗부분은 들어간 리브 타일 벽 + 위쪽 토프 띠와 간접등.
    // 변기 · 기둥 앞 블록 세면대(필로토 5506 벽매립) · 천장까지 조적벽 · 욕조(오른쪽 벽에 매립 니치 2개). 치수는 시안 비율을 실측 방 1,450 × 2,740에 맞춘 추정
    ...tileWalls(45, 243, 212, 558, ['s', 128, 208], { n: 'vienpt', w: 'vienpt', s: 'vien', e: 'vien' },
      ENSUITE_NICHES.map(n => ({ side: 'n' as const, a: n.a, b: n.b, y0: n.y0, h: n.h }))),
    ...ENSUITE_NICHES.map(n => bx('욕실 매립 니치 뒷판', n.a, 233, n.b, 234.5, n.y0, n.h, 'vien')),
    bx('욕실 니치 선반', 70, 234.5, 100, 243.6, 1.55, .012, 'vien'),
    // 하부 단 · 거울 기둥 · 윗부분 토프 띠
    bx('욕실 하부 타일 단 (세면 쪽)', 45.6, 375, 63, 557.4, 0, 1.155, 'vien'),
    bx('욕실 하부 타일 단 (욕조 쪽)', 45.6, 243.6, 63, 362, 0, 1.155, 'vien'),
    bx('욕실 거울 기둥 (천장까지)', 45.6, 375, 63, 465, 1.155, H - 1.155, 'vien'),
    bx('욕실 윗부분 토프 띠 (변기 쪽)', 45.6, 465, 63, 557.4, 2.06, H - 2.06, 'taupe'),
    bx('욕실 윗부분 토프 띠 (욕조 쪽)', 45.6, 243.6, 63, 362, 2.06, H - 2.06, 'taupe'),
    bx('욕실 간접등 (변기 쪽 띠 아래)', 46.5, 465.5, 62, 557, 2.048, .01, 'led', { layer: 'led' }),
    // 시안 11: 거울 기둥 변기 쪽 옆면과 들어간 리브 타일 벽 사이 틈의 세로 간접등 (하부 단 위 ~ 토프 띠 아래), 선반 쪽 벽을 비춤
    bx('욕실 세로 간접등 (거울 기둥 옆 틈)', 46.2, 465, 49.5, 466.4, 1.155, 2.06 - 1.155, 'led', { layer: 'led' }),
    bx('욕실 간접등 (욕조 쪽 띠 아래)', 46.5, 244, 62, 361.5, 2.048, .01, 'led', { layer: 'led' }),
    bx('욕실 간접등 (오른쪽 벽 위)', 63, 244, 211, 246.5, H - 0.05, 0.015, 'led', { layer: 'led' }),
    // 변기와 위쪽 엇갈린 얇은 선반 2개
    bx('양변기 하부 (탱크리스)', 63, 503, 122, 537, 0, .22, 'white', { corner: .12 }),
    bx('양변기 몸체', 63, 499, 128, 541, .2, .19, 'white', { corner: .16 }),
    bx('양변기 시트 커버', 63.5, 499.5, 129, 540.5, .39, .025, 'white', { corner: .165 }),
    bx('변기 위 얇은 선반 (위)', 45.6, 488, 59, 557.4, 1.55, .008, 'steel'),
    bx('변기 위 얇은 선반 (아래)', 45.6, 474, 59, 543, 1.39, .008, 'steel'),
    // 세면대: 기둥 앞 블록형 심리스 + 아래 띄운 선반. 거울은 기둥 위
    bx('블록 세면대 (심리스)', 63, 384, 115, 452, .45, .4, 'vien', { round: .012 }),
    bx('세면볼', 69, 393, 104, 443, .848, .004, 'basin'),
    bx('세면대 아래 띄운 선반', 63, 386, 113, 450, .16, .05, 'vien', { round: .006 }),
    bx('욕실 거울 (기둥 위)', 63, 392, 64.2, 444, 1.23, .74, 'mirror', { tag: 'reflect' }),
    cy('세면 수전 로제트', 63.6, 423, 1.02, .028, .012, 'metal', { rot: [0, 0, Math.PI / 2] }),
    cy('세면 수전 출수구 (필로토 하프 벽매립 5506 니켈)', 73, 423, 1.02, .011, .19, 'metal', { rot: [0, 0, Math.PI / 2] }),
    cy('세면 수전 끝 (아래로 굽음)', 82.6, 423, .99, .011, .06, 'metal'),
    cy('세면 레버 로제트', 63.6, 402, 1.02, .028, .012, 'metal', { rot: [0, 0, Math.PI / 2] }),
    cy('세면 레버 몸체', 66, 402, 1.02, .022, .05, 'metal', { rot: [0, 0, Math.PI / 2] }),
    cy('세면 레버', 68, 402, .975, .004, .08, 'metal'),
    // 조적벽(천장까지) · 욕조 · 욕조 수전과 핸드샤워 · 긴 배수구
    bx('조적벽 (천장까지, 길이 약 750)', 45.6, 362, 131, 375, 0, H, 'vien'),
    // 욕조 (시안 11): 조적벽 끝에서 타일 턱이 틈 없이 이어진다. 앞 턱 바깥면은 조적벽 세면 쪽 면과 한 면.
    // 상단과 바깥면은 바탕 타일로 감싸고 흰색은 욕조 안쪽에만. 안쪽 약 1,240 × 940, 높이 560
    ...(() => {
      const zIn0 = 249, zIn1 = 357, xIn0 = 69, xIn1 = 205.5, top = .56, liner = .5;
      return [
        bx('욕조 바닥', xIn0, zIn0, xIn1, zIn1, 0, .16, 'basin'),
        bx('욕조 타일 턱 (벽 쪽)', 63, 243.6, 211.4, zIn0, 0, top, 'vien'),
        bx('욕조 타일 턱 (앞, 조적벽 사이)', 63, zIn1, 131, 362, 0, top, 'vien'),
        bx('욕조 타일 턱 (앞, 조적벽 끝에서 이어짐)', 131, zIn1, 211.4, 375, 0, top, 'vien'),
        bx('욕조 타일 턱 (수전 쪽)', 63, zIn0, xIn0, zIn1, 0, top, 'vien'),
        bx('욕조 타일 턱 (발 쪽)', xIn1, zIn0, 211.4, zIn1, 0, top, 'vien'),
        // 흰 욕조 안쪽 면 (턱 안쪽에만)
        bx('욕조 안쪽 (벽 쪽)', xIn0, zIn0, xIn1, zIn0 + liner, .16, top - .16 - .004, 'white'),
        bx('욕조 안쪽 (앞)', xIn0, zIn1 - liner, xIn1, zIn1, .16, top - .16 - .004, 'white'),
        bx('욕조 안쪽 (수전 쪽)', xIn0, zIn0, xIn0 + liner, zIn1, .16, top - .16 - .004, 'white'),
        bx('욕조 안쪽 (발 쪽)', xIn1 - liner, zIn0, xIn1, zIn1, .16, top - .16 - .004, 'white'),
        cy('욕조 배수구', 190, 303, .162, .025, .004, 'metal'),
        // 긴 배수구는 세면대 쪽 바닥, 조적벽 끝에서 욕조 턱을 따라
        bx('욕조 바깥 긴 배수구', 131, 376.5, 211.4, 381.5, 0.001, 0.004, 'metal'),
      ];
    })(),
    cy('욕조 수전 몸체', 63.8, 303, .8, .02, .2, 'metal', { rot: [Math.PI / 2, 0, 0] }),
    cy('욕조 수전 토수구', 66.5, 303, .77, .012, .06, 'metal'),
    cy('욕조 핸드샤워 거치', 64.5, 284, .92, .012, .22, 'metal'),
    cy('샤워 슬라이드 바', 47.2, 300, 1.66, .009, .7, 'metal'),
    cy('샤워 헤드 걸이', 48.6, 300, 1.92, .016, .05, 'metal', { rot: [0, 0, Math.PI / 2] }),

    // ── 파우더룸 (12/28 1차 시안: 폭 1,700 띄움 하부장, 서랍 2열 2단(확정), 무광 실버 상판, 한 장 거울, 간접등 3줄) ──
    // 디자인 도면(전열도2)은 욕실 벽 쪽(약 80)과 안방 벽 쪽(약 110)에 덧벽(빗금)을 세워 안쪽을 1,700으로 맞춘다.
    // 3D 평면의 벽 사이는 1,890이라 같은 덧벽을 넣어 하부장 1,700이 덧벽 사이를 꽉 채운다 (띄움 없음)
    ...(() => {
      const z0 = 573 + 0.08 * S, z1 = z0 + 1.7 * S, w = z1 - z0, nTop = .834, nBot = .834 + 1.389;
      return [
        bx('파우더룸 덧벽 (욕실 벽 쪽, 약 80)', 45, 573, 128, z0, 0, H, 'wall'),
        bx('파우더룸 덧벽 (안방 벽 쪽, 약 110)', 76, z1, 132, 790, 0, H, 'wall'),
        bx('파우더룸 덧벽 (안방 벽 쪽, 니치 아래)', 45, z1, 76, 790, 0, nTop, 'wall'),
        bx('파우더룸 덧벽 (안방 벽 쪽, 니치 위)', 45, z1, 76, 790, nBot, H - nBot, 'wall'),
        bx('파우더룸 하부장 (1,700, 덧벽 사이)', 46, z0, 96, z1, 0.26, 0.56, 'film'),
        bx('서랍 손잡이 홈', 96, z0, 96.3, z1, .26, .56, 'frame'),
        ...[0, 1].map(i => z0 + i * w / 2).flatMap(z => [.26, .548].map(y =>
          bx('파우더룸 서랍 전면', 96.3, z + .16, 98.5, z + w / 2 - .16, y, .268, 'film', { round: .0015 }))),
        bx('파우더룸 무광 실버 상판', 46, z0, 100, z1, .82, .014, 'steel'),
        // 정면은 덧벽 사이 전체가 한 장 거울. 선반은 왼쪽(안방 쪽) 덧벽과 벽을 관통한 매립 니치 안에 회색 얇은 선반 2개
        bx('파우더룸 거울 (한 장, 정면 전체)', 46, z0, 47.5, z1, nTop, H - .862, 'mirror', { tag: 'reflect' }),
        bx('파우더룸 니치 뒷판', 46, 801.5, 76, 805, nTop, H - nTop - .05, 'wall'),
        ...[1.28, 1.80].map(y => bx('파우더룸 니치 매립 선반', 46, z1, 76, 801.5, y, .01, 'steel')),
        bx('파우더룸 간접등 (상판 아래)', 98.6, z0 + 1, 99.5, z1 - 1, .813, .007, 'led', { layer: 'led' }),
        bx('파우더룸 간접등 (장 아래)', 86, z0 + 1, 88, z1 - 1, .252, .008, 'led', { layer: 'led' }),
        bx('파우더룸 장 아래 벽 반사광', 46, z0 + 1, 46.3, z1 - 1, 0.02, .24, 'shade'),
        bx('파우더룸 간접등 (거울 위)', 48, z0, 49, z1, H - .028, .012, 'led', { layer: 'led' }),
        // 복도: 도면은 서재 2 벽 복도 쪽에 덧벽(빗금)을 세워 붙박이장 문 앞 통로를 950으로 맞춘다
        bx('복도 덧벽 (서재 2 벽 쪽, 통로 950)', 212, 583, 455, 712 - 0.95 * S, 0, H, 'wall'),
      ];
    })(),

    // 도면상 통로 약 1,120 mm 유지. HTML의 950 mm는 실측 확인 전 계획치.
    ...[222,395.5].flatMap(x => [
      bx('복도 붙박이장', x, 714.2, x+104.5, 790, 0, H, 'film'),
      bx('복도 도어 틈', x, 714, x+104.5, 714.2, 0, H, 'frame'),
      ...[x,x+52.25].map(left => bx('복도 붙박이장 긴 문', left+.18, 712, left+52.07, 714, .009, H-.014, 'film', { round: .0015 })),
    ]),
    bx('스타일러 (600 × 605 × 1,960, 샌드베이지)', 326.5, 712, 395.5, 781.45, 0, 1.96, 'black'),
    bx('스타일러 샌드베이지 전면', 334, 711.6, 395.1, 712, .023, 1.931, 'sand'),
    bx('스타일러 조작부 띠', 326.8, 711.55, 334, 712, .023, 1.931, 'black'),
    bx('스타일러 표시등', 329, 711.45, 332, 711.55, 1.895, .006, 'metal'),
    bx('스타일러 상부 마감', 326.5, 712, 395.5, 790, 1.96, H - 1.96, 'film'),
    // 안방 붙박이장 (12/28 ALT 2): 웜 화이트 무손잡이 5짝. 창가 2짝은 낮은 천장(에어컨), 3짝은 천장까지. 위치·깊이 600은 시안 기준 추정
    bx('안방 붙박이장 (3짝, 천장까지)', 46, 806, 115, 998, 0, H - 0.02, 'film'),
    bx('안방 붙박이장 (창가 2짝, 낮은 천장)', 46, 998, 115, 1126, 0, 2.05, 'film'),
    bx('안방 낮은 천장 (에어컨 단내림)', 46, 998, 545, 1126, 2.05, H - 2.05, 'wall'),
    bx('시스템 에어컨 그릴', 200, 1040, 400, 1062, 2.045, 0.006, 'black'),
    ...[870, 934, 998, 1062].map(y => bx('붙박이장 문 이음', 115, y - 0.4, 115.5, y + 0.4, 0, 2.05, 'frame')),
    // 침대 2,020 × 2,100: 헤드 높이 1,100 · 발치 높이 550
    bx('침대 프레임', 302, 853, 543, 1085, 0.08, 0.27, 'cloth', { round: 0.05 }),
    bx('침대 헤드 (H 1,100)', 531, 853, 543, 1085, 0, 1.1, 'cloth', { round: 0.05 }),
    bx('침대 풋보드 (H 550)', 302, 853, 309, 1085, 0, 0.55, 'cloth', { round: 0.03 }),
    bx('매트리스', 310, 860, 530, 1078, 0.33, 0.22, 'white', { round: 0.07 }),
    bx('이불', 308, 857, 468, 1081, 0.42, 0.16, 'linen', { round: 0.07 }),
    
    bx('베개', 480, 880, 524, 955, 0.55, 0.13, 'white', { round: 0.06 }), bx('베개', 480, 983, 524, 1058, 0.55, 0.13, 'white', { round: 0.06 }),
    bx('안방 커튼박스 간접등', 48, 1088, 544, 1091, H - 0.03, 0.015, 'led', { layer: 'led' }),
    bx('발코니 수납장', 46, 1152, 140, 1279, 0, 2.0, 'white'), bx('발코니 수납장', 46, 1294, 140, 1381, 0, 2.0, 'white'),

    // ── 입구방 (서재 1) ──
    // 문틀 바깥선(x 1272)에 붙여 오른쪽 벽까지 채움: 도면 환산 폭 약 1,880, 문 3짝 균등
    bx('입구방 붙박이장 (문틀부터 벽까지, W 약 1,880)', 1272, 745, 1488, 812, 0, H - 0.02, 'film'),
    ...[1344, 1416].map(x => bx('붙박이장 문 이음', x - 0.6, 812, x + 0.6, 813.5, 0, H - 0.02, 'frame')),
    bx('남편 책상 (1,600 × 800, 높이 조절)', 1396, 1068, 1488, 1252, 0.71, 0.03, 'white'),
    bx('책상 다리', 1420, 1082, 1464, 1090, 0, 0.71, 'white'), bx('책상 다리', 1420, 1230, 1464, 1238, 0, 0.71, 'white'),
    bx('컴퓨터 본체 (400 × 200 × 500)', 1440, 1042, 1486, 1065, 0, 0.5, 'black'),
    ...officeChair(1368, 1160, 1),
    bx('모니터', 1478, 1125, 1482, 1195, 0.86, 0.34, 'screen'), bx('모니터 받침', 1466, 1153, 1482, 1167, 0.74, 0.12, 'black'), bx('키보드', 1438, 1135, 1456, 1185, 0.74, 0.015, 'white'),
    bx('입구방 단내림 (창 따라 에어컨)', 1163, 1190, 1489, 1257, 2.05, H - 2.05, 'wall'), bx('천장형 에어컨 그릴 (입구방)', 1230, 1212, 1400, 1234, 2.045, 0.006, 'black'),

    // ── 현관 ──
    bx('신발장', 1250, 392, 1290, 583, 0, H - 0.02, 'white'),
    // 중문 개구부 ㄷ자: 다이닝 벽 끝과 신발장 끝(z 583)에서 현관 바닥 끝 중문 선(z 597)까지 벽 마감을 이어 틈을 막는다
    bx('중문 옆 벽 마감 (다이닝 벽 끝)', 1082, 583, 1106, 597, 0, H, 'wall'),
    bx('중문 옆 벽 마감 (신발장 끝)', 1250, 583, 1291, 597, 0, H, 'wall'),
    bx('신발장 간접등', 1247, 395, 1249, 580, 0.25, 0.012, 'led', { layer: 'led' }),
    // ── 스위치 (최종 조명회로도 위치, 높이 중심 1,200). 공용부(거실·복도·홀) = 융 화이트, 방·현관·주방 = 르그랑 아펠라 화이트 ──
    ...sw('주방 (조리 공간 입구)', { x: 573, dir: 1 }, 66, 3, 'appela'),
    ...sw('주방·다이닝 S4', { x: 1082, dir: -1 }, 513, 4, 'appela'),
    ...sw('현관 S2', { x: 1106, dir: 1 }, 405, 2, 'appela'),
    ...sw('홀 · 거실 욕실 S4', { x: 1291, dir: -1 }, 602, 4, 'jung'),
    ...sw('복도·거실 S1', { x: 573, dir: 1 }, 570, 1, 'jung'),   // 회로도 S1 자리: 서재 2 문 쪽은 문틀과 겹쳐 조리 공간 벽 끝면에 둠
    ...sw('거실 S5', { x: 1139, dir: -1 }, 768, 5, 'jung'),
    ...sw('파우더룸·안방 욕실 S5', { z: 573 + 0.08 * S + 0.5, dir: 1 }, 74, 5, 'appela'),
    ...sw('서재 2 S2', { z: 567, dir: -1 }, 438, 2, 'appela'),
    ...sw('안방 S2', { z: 805.5, dir: 1 }, 236, 2, 'appela'),
    ...sw('입구방 S2', { x: 1163, dir: 1 }, 765, 2, 'appela'),
    

    // ── 거실(공용) 욕실 ALT 2 (HTML 10 시안): 문 쪽에서 보면 왼쪽(북쪽 벽) 심리스 세면대 + 띄운 오크 하부장 + 큰 거울·아래 간접등,
    // 그 옆 조적벽 뒤로 샤워 공간(유리문 없음), 오른쪽(동쪽 벽) 변기 뒤 하부 단과 위 오크 상부장. 타일: 벽 전체 VIEN PT, 바닥 VIEN 기본.
    // 조적벽 두께·길이, 수전 위치, 하부 단 높이 1,150과 상부장 높이는 시안 비율 추정
    ...tileWalls(1308, 441, 1489, 726, ['w', 620, 712], { n: 'b2pt', s: 'b2pt', e: 'b2pt', w: 'b2pt' }),
    // 심리스 세면대 (솔리드 서피스 일체형, 긴 얕은 볼) · 띄운 오크 2도어 하부장
    bx('심리스 세면대 상판', 1308.6, 441.6, 1388, 497, .74, .05, 'white', { round: .006 }),
    bx('심리스 세면대 볼 테두리 (벽 쪽)', 1308.6, 441.6, 1388, 449, .79, .07, 'white', { round: .004 }),
    bx('심리스 세면대 볼 테두리 (앞)', 1308.6, 489, 1388, 497, .79, .07, 'white', { round: .004 }),
    bx('심리스 세면대 볼 테두리 (문 쪽)', 1308.6, 449, 1318, 489, .79, .07, 'white', { round: .004 }),
    bx('심리스 세면대 볼 테두리 (조적벽 쪽)', 1374, 449, 1388, 489, .79, .07, 'white', { round: .004 }),
    bx('심리스 세면대 볼 바닥', 1318, 449, 1374, 489, .79, .004, 'basin'),
    cy('세면대 배수구', 1346, 469, .795, .018, .003, 'metal'),
    cy('세면 수전 (원홀 레버)', 1380, 456, .91, .014, .2, 'metal'), cy('세면 수전 토수구', 1380, 462, 1.0, .009, .09, 'metal', { rot: [Math.PI / 2, 0, 0] }),
    cy('세면 수전 레버', 1380, 450, 1.02, .004, .05, 'metal', { rot: [Math.PI / 2, 0, 0] }),
    bx('띄움 오크 하부장 (2도어)', 1311, 441.6, 1385, 492, .42, .32, 'oak'),
    bx('하부장 도어 이음', 1347.7, 492, 1348.3, 492.3, .42, .32, 'frame'),
    bx('세면대 뒤 선반 턱', 1308.6, 441.6, 1388, 452, 1.03, .03, 'white', { round: .004 }),
    bx('욕실 거울 (세면대 벽 전체, 천장까지)', 1308.6, 441.6, 1388, 443, 1.2, H - 1.2, 'mirror', { tag: 'reflect-z' }),
    bx('거울 아래 간접등', 1310, 443, 1386, 445, 1.185, .01, 'led', { layer: 'led' }),
    // 조명회로도: 변기 쪽(동쪽 벽) LED와 샤워 쪽 천장 간접등
    bx('변기 위 수납장 하부 간접등 (뒤 벽 쪽 LED, S4-3)', 1484, 630, 1487.5, 724, 1.388, .01, 'led', { layer: 'led' }),
    bx('샤워 쪽 천장 간접등 (동쪽 벽)', 1484, 444, 1487.5, 616, H - 0.03, .015, 'led', { layer: 'led' }),
    // 조적벽(천장까지)과 뒤쪽 샤워 공간
    bx('조적벽 (샤워 가림, 천장까지)', 1388, 441.6, 1400, 560, 0, H, 'b2pt'),
    cy('샤워 수전 (조적벽 뒤)', 1402, 500, 1.1, 0.012, 0.9, 'metal'), cy('샤워 헤드', 1412, 500, 2.0, 0.09, 0.015, 'metal'),
    bx('샤워 배수구', 1420, 590, 1475, 595, 0.001, 0.004, 'metal'),
    // 변기 구역: 샤워와 변기 사이 조적벽(동쪽 벽에서 세면대 조적벽 끝선까지, 천장까지), 변기 뒤 하부 단(약 1,150), 위 오크 상부장 2도어(천장까지)
    // 샤워실 입구는 세면대 조적벽 끝(z 560)과 이 벽 사이. 시안 18페이지 배치 개념도 기준, 두께·위치는 추정
    bx('조적벽 (샤워·변기 사이, 천장까지)', 1400, 618, 1488.4, 628, 0, H, 'b2pt'),
    bx('변기 뒤 하부 단', 1468, 628, 1488.4, 725.4, 0, 1.15, 'b2pt'),
    bx('변기 위 오크 수납장', 1462, 628, 1488.4, 725.4, 1.4, H - 1.4, 'oak'),
    bx('오크 수납장 도어 이음', 1461.7, 676.5, 1462, 677.1, 1.4, H - 1.4, 'frame'),
    bx('양변기 하부 (탱크리스)', 1418, 658, 1468, 694, 0, .22, 'white', { corner: .12 }),
    bx('양변기 몸체', 1411, 655, 1468, 697, .2, .19, 'white', { corner: .16 }),
    bx('양변기 시트 커버', 1410, 655.5, 1467.5, 696.5, .39, .025, 'white', { corner: .165 }),
    // 천장 환풍기
    bx('욕실 환풍기 (휴젠트, 회로도 S4-4)', 1324, 578, 1364, 608, H - .012, .012, 'white'), cy('환풍기 그릴', 1344, 593, H - .014, .05, .004, 'frame'),
  ],
  walkStart: { x: X(860), z: Z(1000), yaw: 0 },
  doors: [
    door('현관문', 'swing', 1208, 375, 1112, 375, { to: [1160, 300], mat: 'frame' }),
    // 중문: 한 판짜리 간살 슬라이딩(세로 3칸 + 위·아래 가로살). 프레임·살 한솔 에버오크 내추럴 필름, 유리는 글라스니씨 패브릭 접합유리 누드베이지(6.8T 강화 접합)
    // 홀 쪽 벽면에 붙여 ㄷ자 개구부(양옆 벽 마감 + 천장)를 양쪽 20mm씩 덮고, 다이닝 벽 쪽으로 밀려 열린다
    door('중문', 'slide', 1104, 599.6, 1252, 599.6, { ...FULLH, style: 'glass', handle: 'none', mat: 'everoak' }), // 간살 프레임을 잡고 여는 한판 슬라이드, 별도 손잡이 없음
    door('거실 욕실 문', 'swing', 1300, 712, 1300, 620, { mat: 'everoak', swingSideMat: 'white', to: [1360, 666] }),
    door('입구방 문', 'swing', 1174, 735, 1268, 735, { mat: 'everoak', to: [1220, 800] }),
    door('서재 2 문', 'swing', 548, 575, 455, 575, { mat: 'everoak', to: [500, 500] }),
    door('안방 욕실 문', 'swing', 208, 565, 128, 565, { mat: 'everoak', swingSideMat: 'white', to: [168, 500] }),
    // 서쪽 벽 속에는 파우더룸 매립 니치가 있어 문이 들어갈 수 없다 → 동쪽(복도 쪽) 벽 속으로 밀려 열린다
    door('안방 슬라이딩 도어', 'slide', 218, 797, 132, 797, { mat: 'everoak' }),
    door('다용도실 문', 'swing', 217, 150, 217, 215, { to: [150, 182] }),
    door('발코니 문', 'swing', 762, 185, 762, 95, { to: [700, 140] }),
    // 거실 도어 ALT 1~5
    livingL('final', 'swing', { handle: 'none', mat: 'white' }), livingR('final', 'swing', { handle: 'none', mat: 'white' }),
    livingL('1', 'slide', { handle: 'bar' }), livingR('1', 'slide', { handle: 'bar' }),
    livingL('2', 'swing', { handle: 'none' }), livingR('2', 'swing', { handle: 'none' }),
    livingL('3', 'slide', { handle: 'recess' }), livingR('3', 'swing', { handle: 'none' }),
    livingL('4', 'slide', { handle: 'recess' }), livingR('4', 'slide', { style: 'gansal', bars: 'v', handle: 'bar' }),
    livingL('5', 'slide', { handle: 'recess' }), livingR('5', 'swing', { style: 'gansal', bars: 'h', handle: 'recess' }),
  ],
  lighting: {
    fixtures: ([[643, 735], [643, 757], [643, 1090], [643, 1112], [1040, 735], [1040, 757], [1040, 1090], [1040, 1112],
      [643, 658], [840, 658], [1040, 658], [1175, 658], [267, 658], [387, 658], [507, 658],
      [705, 352], [705, 546], [848, 352], [1028, 352], [848, 546], [1028, 546], [705, 160],
      ...prepLights, [145, 172], [145, 192],
      [270, 400], [507, 400], [270, 518], [507, 518], [131, 320], [100, 415], [100, 515],
      [89, 652], [89, 673], [167, 855], [167, 955], [167, 1055], [328, 1245],
      [1174, 462], [1174, 510], [1331, 534], [1438, 536], [1420, 678],
      [1216, 856], [1216, 876], [1434, 856], [1434, 876], [1216, 1044], [1216, 1063], [1434, 1044], [1434, 1063], [830, 103]] as [number, number][]).map(([x, y]) => P2(x, y)),
    lamps: [
      { x: X(700), z: Z(800) }, { x: X(700), z: Z(1080) }, { x: X(1020), z: Z(800) }, { x: X(1020), z: Z(1080) },
      { x: X(860), z: Z(655) }, { x: X(1175), z: Z(655), power: 0.7 }, { x: X(390), z: Z(660), power: 0.8 },
      { x: X(924), z: Z(479), y: 1.3, power: 1.6, warm: true, group: 'pendant' }, { x: X(705), z: Z(420), power: 0.8 }, { x: X(940), z: Z(262), y: 2.1, power: 1.1, warm: true, group: 'bar' },
      ...prepLights.map(([x,y]) => ({ x: X(x), z: Z(y), power: 0.35 })), { x: X(390), z: Z(455) }, { x: X(125), z: Z(400), power: 0.8 }, { x: X(110), z: Z(690), power: 0.8, warm: true },
      { x: X(280), z: Z(960) }, { x: X(1180), z: Z(490), power: 0.8 }, { x: X(1400), z: Z(580), power: 0.8 }, { x: X(1470), z: Z(677), y: 1.25, power: 0.25, warm: true }, { x: X(70), z: Z(680), y: 0.12, power: 0.22, warm: true }, { x: X(52), z: Z(478), y: 1.6, power: 0.3, warm: true }, { x: X(110), z: Z(252), y: 2.12, power: 0.35, warm: true }, { x: X(185), z: Z(252), y: 2.12, power: 0.35, warm: true }, { x: X(1326), z: Z(970) },
    ],
  },
  curtains: [
    { from: P2(596, 1374), to: P2(740, 1374) }, { from: P2(985, 1374), to: P2(1133, 1374) },
    { from: P2(52, 1118), to: P2(190, 1118) }, { from: P2(430, 1118), to: P2(540, 1118) },
    { from: P2(1170, 1249), to: P2(1255, 1249) },
  ],
  people: [
    { name: '아내 162', height: 1.62, x: X(1040), z: Z(350), face: -Math.PI / 4, top: '#7d9471', bottom: '#4a4f5c' },
    { name: '남편 181', height: 1.81, x: X(690), z: Z(1105), face: Math.PI / 2, top: '#5f7a8c', bottom: '#33373f' },
  ],
  options: [
    { id: 'livingDoor', label: '거실 도어', initial: 'final', choices: [
      { v: 'final', label: '최종 결정안 · 양쪽 벽색 평면 도어' },
      { v: '1', label: 'ALT 1 · 좌우 포켓 슬라이딩' },
      { v: '2', label: 'ALT 2 · 좌 도장도어 / 우 양방향 스윙' },
      { v: '3', label: 'ALT 3 · 좌 매립 손잡이 / 우 양방향 스윙' },
      { v: '4', label: 'ALT 4 · 좌 매립 손잡이 / 우 슬라이딩 간살' },
      { v: '5', label: 'ALT 5 · 좌 매립 손잡이 / 우 양방향 간살' },
    ] },
    { id: 'floor', label: '마루', initial: 'classy', choices: [
      { v: 'classy', label: '지복득 바람 18 A18001 클래시 오크 (190 × 1,900)' },
      { v: 'elliot', label: '구정 블론테 엘리엇 오크 (230 × 2,420)' },
    ] },
    { id: 'upper', label: '홈바 상부장', initial: '1', choices: [
      { v: '1', label: '간살 도어' }, { v: '2', label: '우드 + 노브' },
    ] },
    { id: 'film', label: '주방 · 붙박이장 필름', initial: 'mikado', choices: [
      { v: 'mikado', label: '미카도 화이트' },
      { v: 'cream', label: '안도 크림' }, { v: 'fog', label: '포그 그레이' },
    ] },
    { id: 'ensuiteTile', label: '안방 욕실 타일 (신성그룹)', initial: 'vien', choices: [
      { v: 'vien', label: 'VIEN SNOW + PT' },
      { v: 'luceAsh', label: 'LUCE ASH + GV' },
      { v: 'luceIvory', label: 'LUCE IVORY + GV' },
    ] },
    { id: 'bathTile', label: '공용 욕실 타일 (신성그룹, 벽 PT · 바닥 기본)', initial: 'storm', choices: [
      { v: 'storm', label: 'VIEN STORM' }, { v: 'steel', label: 'VIEN STEEL' },
    ] },
    { id: 'pendant', label: '식탁 펜던트', initial: 'dama', choices: [
      { v: 'dama', label: '비비아 다마 3235 · Ø450 × 갓 110 · 본체 270 (하단 1,500)' },
      { v: 'lamina', label: '산타앤콜 라미나 85 · 875 × 300 (하단 1,540, 식탁 위 800)' },
      { v: '1510', label: '비비아 플라멩고 1510 · Ø700 × H800 (하단 1,438)' }, { v: '1575', label: '비비아 플라멩고 1575 미니 코리아 커스텀 · Ø450 × H600 (하단 1,500)' }, { v: 'none', label: '없음' },
    ] },

  ],
  views: {
    all: { label: '전체', cam: [X(1150), 15, Z(2250)], target: [X(765), 0, Z(760)] },
    cabinet: { label: '상부장 정면', cam: [X(925), 1.59, Z(442)], target: [X(925), 1.59, Z(249)] },
    prep: { label: '조리대', cam: [X(598), 1.46, Z(130)], target: [X(362), 1.17, Z(273)] },
    living: { label: '거실 TV벽', cam: [X(1090), 1.5, Z(995)], target: [X(569), 1.15, Z(990)] },
    kitchen: { label: '주방 쪽', cam: [X(880), 1.5, Z(1130)], target: [X(860), 1.1, Z(300)] },
    dining: { label: '다이닝', cam: [X(914), 1.12, Z(865)], target: [X(924), 1.05, Z(479)] },
    bar: { label: '홈바', cam: [X(925), 1.45, Z(726)], target: [X(925), 1.24, Z(230)] },
    powder: { label: '파우더룸', cam: [X(220), 1.14, Z(690)], target: [X(46), 1.14, Z(690)] },
    master: { label: '안방', cam: [X(90), 1.9, Z(830)], target: [X(480), 0.5, Z(1040)] },
    laundry: { label: '세탁실', cam: [X(600), 1.5, Z(150)], target: [X(930), 0.95, Z(140)] },
    sofa: { label: '소파에 앉아서', cam: [X(1075), 0.98, Z(990)], target: [X(595), 0.98, Z(829)] },
    hall: { label: '복도', cam: [X(535), 1.25, Z(607)], target: [X(60), 1.25, Z(711)] },
    bath: { label: '안방 욕실', cam: [X(210.5), 1.42, Z(405)], target: [X(46), 1.2, Z(405)] },
    bath2: { label: '공용 욕실', cam: [X(1312), 1.5, Z(712)], target: [X(1489), 1.1, Z(575)] },
    jungmun: { label: '중문', cam: [X(1250), 1.5, Z(395)], target: [X(1170), 1.1, Z(600)] },
    entry: { label: '입구방', cam: [X(1185), 1.5, Z(840)], target: [X(1480), 0.9, Z(1160)] },
    top: { label: '평면', cam: [X(765), 27, Z(718)], target: [X(765), 0, Z(717)] },
  },
};
