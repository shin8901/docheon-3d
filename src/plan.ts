// 동천 디이스트 33평 · 전체 세대 평면 데이터
// 출처: 3차 미팅 후 디자인제안서(12/21) 2~3쪽 전열도(A3 1:70)를 픽셀로 읽어 환산.
// 도면에 치수 표기가 없어 축척 환산값이다(오차 ±50mm 수준). 거실만 사용자 실측값과 대조해 축척을 맞췄다.
// 좌표: 아래 px 값은 도면 이미지(300dpi 크롭) 픽셀. X()/Z()가 m로 바꾼다. x=오른쪽, z=거실 창 쪽(+), y=위.
// 평면을 고칠 때는 이 파일만 수정하면 된다. 3d.ts는 이 데이터를 그대로 그린다.

export type MatKey =
  | 'wall' | 'wood' | 'oak' | 'everoak' | 'white' | 'metal' | 'black' | 'cloth' | 'rug' | 'frame'
  | 'tile' | 'stone' | 'glass' | 'fabric' | 'mirror' | 'rattan' | 'weave' | 'frost' | 'led'
  | 'leaf' | 'pot' | 'linen' | 'screen' | 'book' | 'ash' | 'teak' | 'blue' | 'ledbar' | 'shade' | 'fog' | 'sand' | 'film' | 'steel' | 'flute' | 'taupe' | 'basin' | 'vien' | 'vienpt' | 'b2pt' | 'fabglass';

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
const prepLights = [[271, 224], [291, 224], [428, 224], [448, 224]];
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
    bx('TV 77인치 (1,723 × 993)', 590.5, 856, 594.5, 1054, 0.8, 0.993, 'screen'),
    bx('TV 베젤', 590.3, 855.4, 593.7, 1054.6, 0.795, 1.003, 'black'),
    bx('러그', 650, 820, 975, 1130, 0.004, 0.018, 'rug', { round: 0.008 }),
    // 소파: 모듈 4개 (코너 1,020 + 중간 1,000 × 2 일렬, 코너 1개는 카우치처럼 앞으로). 깊이 1,020 · 높이 800
    ...[[800, 917, '코너'], [917, 1032, '중간'], [1032, 1147, '중간']].flatMap(([y0, y1, n]) => [
      bx(`소파 ${n} 모듈 베이스`, 1018, y0 as number, 1135, y1 as number, 0.03, 0.22, 'cloth', { round: 0.06 }),
      bx(`소파 ${n} 모듈 방석`, 1016, (y0 as number) + 1, 1108, (y1 as number) - 1, 0.24, 0.2, 'cloth', { round: 0.09 }),
      bx(`소파 ${n} 모듈 등받이`, 1100, (y0 as number) + 1, 1135, (y1 as number) - 1, 0.3, 0.5, 'cloth', { round: 0.1 }),
    ]),
    bx('소파 코너 팔걸이', 1018, 792, 1135, 818, 0.03, 0.62, 'cloth', { round: 0.09 }),
    bx('소파 코너 모듈 베이스 (카우치)', 901, 800, 1018, 917, 0.03, 0.22, 'cloth', { round: 0.06 }),
    bx('소파 코너 모듈 방석 (카우치)', 903, 802, 1018, 915, 0.24, 0.2, 'cloth', { round: 0.09 }),
    bx('쿠션', 1084, 1095, 1104, 1138, 0.45, 0.32, 'linen', { round: 0.07, rot: [0, 0.3, 0.25] }),
    bx('담요', 915, 835, 975, 900, 0.445, 0.025, 'linen', { round: 0.01 }),
    // 사이드 테이블과 소품
    cy('사이드 테이블 (Ø500 × 442, 하늘색)', 960, 1010, 0.42, 0.25, 0.045, 'blue'),
    cy('사이드 테이블 다리', 960, 1010, 0.2, 0.09, 0.4, 'blue'),
    cy('사이드 테이블 받침', 960, 1010, 0.015, 0.19, 0.03, 'blue'),
    cy('머그', 953, 1004, 0.49, 0.04, 0.09, 'white'),
    // 거실장 · 공기청정기 (위치는 추정)
    bx('거실장 (900 × 370 × 770, 블루)', 1096, 1215, 1138, 1318, 0, 0.77, 'blue'),
    cy('테이블 조명 갓 (Ø270 × 350)', 1117, 1245, 1.02, 0.135, 0.12, 'shade'), cy('테이블 조명 대', 1117, 1245, 0.86, 0.03, 0.2, 'white'),
    cy('공기청정기 (265 × 265 × 1,120)', 620, 1350, 0.56, 0.1325, 1.12, 'cloth'),
    cy('실링팬 모터', 843, 921, H - 0.1, 0.1, 0.17, 'white'),
    ...[0, 1, 2].map(i => {
      const a = (i * Math.PI * 2) / 3;
      return { kind: 'box', name: '실링팬 날개 (52인치)', mat: 'white', p: [X(843) + 0.36 * Math.cos(a), H - 0.15, Z(921) - 0.36 * Math.sin(a)], s: [0.6, 0.02, 0.13], rot: [0, a, 0] } as Part;
    }),
    bx('천장형 에어컨 (거실)', 795, 1240, 930, 1296, H - 0.04, 0.04, 'white'),
    bx('거실 커튼박스 간접등', 590, 1194, 1135, 1198, H - 0.03, 0.02, 'led', { layer: 'led' }),

    // ── 주방 입구 (기둥·패브릭 없음, 2026-12-27 사용자 결정) ──

    // ── 다이닝 · 홈바 ──
    // 식탁 TECTA M21-1 (1,540 × 1,130 × 740): 비대칭 둥근 상판 + 통판 다리 1장 + 원형 타공 ㄷ자 받침(유리 선반). 윤곽은 제품 사진을 보고 잡은 근사
    bx('식탁 상판 (M21-1, 1,540 × 1,130)', 859, 391, 989, 567, 0.69, 0.05, 'ash', { corner: 0.2, outline: [[-0.565, -0.77], [0.565, -0.62], [0.42, 0.77], [-0.2, 0.7]] }),
    bx('식탁 통판 다리', 921, 480, 925, 550, 0, 0.69, 'ash', { rot: [0, -0.22, 0] }),
    bx('식탁 타공 받침', 900, 425, 903, 478, 0, 0.69, 'ash', { holes: [[0, 0.14, 0.085], [0, -0.14, 0.085]] }),
    bx('식탁 타공 받침', 945, 425, 948, 478, 0, 0.69, 'ash', { holes: [[0, 0.14, 0.085], [0, -0.14, 0.085]] }),
    bx('식탁 받침 바닥판', 903, 425, 945, 478, 0, 0.03, 'ash'),
    bx('식탁 유리 선반 (12T)', 903, 423, 945, 480, 0.34, 0.012, 'glass'),

    // 펜던트: Vibia Flamingo 1510 (Ø700 × H800) / Flamingo Mini 1575 (Ø450 × H930). 제조사 규격, 갓은 얇은 원반 두 장 + 아래 검은 원통(시안 기준)
    // 본체가 단단한 봉이라 층고 2,273에서는 천장에 바짝 달아도 하단이 1510 = 1,473 / 1575 = 1,343 (식탁 위 733 / 603)
    ...([['1510', 0.35, 0.8], ['1575', 0.225, 0.93]] as const).flatMap(([v, r, h]) => {
      const opt = { g: 'pendant', v }, y0 = H - h;
      return [
        cy('펜던트 로제트', 924, 479, H - 0.012, 0.08, 0.024, 'black', { opt }),
        cy(`플라멩고 ${v} 봉 (H ${h * 1000})`, 924, 479, y0 + h / 2, 0.008, h, 'black', { opt }),
        cy(`플라멩고 ${v} 갓 (Ø${r * 2000})`, 924, 479, y0 + 0.3, r, 0.012, 'shade', { opt }),
        cy('플라멩고 윗갓', 924, 479, y0 + 0.4, r * 0.92, 0.012, 'shade', { opt }),
        cy('플라멩고 스폿 원통', 924, 479, y0 + 0.09, 0.035, 0.18, 'black', { opt }),
      ];
    }),
    bx('커피 머신 (392 × 373 × 454)', 850, 238, 895, 281, 0.9, 0.454, 'metal', { round: 0.015 }), bx('커피 머신 그룹헤드', 862, 281, 884, 289, 1.08, 0.1, 'black'), cy('원두 호퍼', 862, 255, 1.39, 0.06, 0.08, 'black'),
    bx('탄산수 제조기 (170 × 290 × 510)', 1040, 240, 1060, 273, 0.9, 0.51, 'metal', { round: 0.02 }),
    ...[0, 1, 2].map(i => cy('컵', 808 + i * 9, 262, 1.39, 0.03, 0.07, 'white')),
    ...[0, 1].map(i => cy('접시 더미', 815, 250 + i * 26, 1.71, 0.085, 0.04, 'white')),
    bx('홈바 서랍 이음', 803, 300, 1075, 300.6, 0.43, 0.008, 'frame'),
    ...[894, 985].map(x => bx('홈바 문 이음', x - 0.5, 300, x + 0.5, 300.6, 0, 0.86, 'frame')),
    bx('홈바 하부장', 803, 231, 1075, 300, 0, 0.86, 'everoak', { layer: 'counter' }),
    bx('홈바 스텐 상판', 802, 230, 1076, 302, 0.86, 0.04, 'metal', { layer: 'counter' }),
    bx('홈바 스텐 뒷턱', 803, 229.5, 1075, 231, 0.9, 0.18, 'metal', { layer: 'counter' }),
    bx('홈바 스텐 선반', 802, 236, 838, 302, 1.35, 0.012, 'metal'),
    bx('홈바 스텐 선반', 802, 236, 838, 302, 1.68, 0.012, 'metal'),
    bx('홈바 간접등', 806, 231, 1072, 234, H - 0.06, 0.015, 'ledbar', { layer: 'led' }),
    // 옆 벽체(폭 52)의 2/3만 감싸는 리턴. 뒷벽까지 연장하지 않는다.
    ...[1.35, 1.68].map(h => bx('홈바 선반 옆벽 감쌈', 802 - 52 * 2 / 3, 302, 838, 317, h, 0.012, 'metal')),
    ...upperCabinet('1'), ...upperCabinet('2'),
    // 냉장고 벽 (거실 쪽 → 통로 끝 순서): 3단 수납 · 키큰장 문 2 · 냉장고(위 수납) · 키큰장 문 1. 무손잡이 웜화이트
    bx('키큰장 (냉장고 벽)', 575, 297, 660, 583, 0, H - 0.02, 'film'),
    bx('키큰장 끝장 (100 후퇴)', 575, 235, 648.5, 297, 0, H - 0.02, 'film'),
    bx('냉장고 자리', 659, 298.5, 660.6, 407.5, 0, 1.9, 'frame'),
    // 냉장고 914 × 918 × 1,860 (실버, 위 양문 + 아래 서랍 2단, 왼쪽 문에 디스펜서)
    bx('LG 디오스 STEM 579L · 솔리드 럭스실버', 656, 300.5, 664, 405.5, 0.02, 1.86, 'metal'),
    bx('냉장고 문 세로 이음', 664, 352.6, 664.5, 353.4, 0.87, 1.01, 'black'),
    bx('냉장고 서랍 이음', 664, 300.5, 664.5, 405.5, 0.855, 0.012, 'black'), bx('냉장고 서랍 이음', 664, 300.5, 664.5, 405.5, 0.59, 0.012, 'black'),
    bx('냉장고 디스펜서', 664, 362, 664.7, 390, 1.0, 0.32, 'black'),
    ...[526, 468, 409].map(y => bx('키큰장 문 이음', 660, y - 0.4, 660.5, y + 0.4, 0, H - 0.02, 'frame')),
    bx('키큰장 3단 이음', 660, 526, 660.5, 583, 1.19, 0.006, 'frame'), bx('키큰장 3단 이음', 660, 526, 660.5, 583, 0.52, 0.006, 'frame'),
    // 와인냉장고 500 × 610 × 510: 통로 끝 창 아래에 단독으로 놓음. 주변 마감 없음 (2026-12-28 사용자)
    bx('매직쉐프 MWC-D18SB', 633, 52, 690, 110.5, 0, 0.61, 'black'), bx('와인냉장고 유리문', 636, 110.5, 687, 111.2, 0.04, 0.53, 'screen'),

    // 싱크대 벽 (통로 쪽 → 안쪽 순서): 오븐 키큰장(아래 로봇청소기 자리) · 좁은 패널 · 싱크 · 식기세척기 · 인덕션. 상부장 없음
    bx('오븐 키큰장', 503, 240, 573, 312, 0.84, H - 0.86, 'film'),
    bx('오븐 키큰장 옆판', 503, 240, 505, 312, 0, 0.84, 'film'), bx('오븐 키큰장 옆판', 571, 240, 573, 312, 0, 0.84, 'film'),
    bx('오븐 키큰장 뒷판', 505, 310, 571, 312, 0, 0.84, 'film'), bx('오븐 키큰장 칸막이', 505, 240, 571, 312, 0.32, 0.02, 'film'),
    bx('밥솥 인출 선반', 506, 236, 570, 300, 0.42, 0.02, 'white'),
    bx('밥솥 (262 × 383 × 260)', 527, 250, 550, 283, 0.44, 0.26, 'white', { round: 0.05 }), bx('밥솥 조작부', 530, 249.4, 547, 250.4, 0.56, 0.06, 'black'),
    bx('빌트인 오븐 (595 × 456)', 504.5, 238.6, 572.5, 240, 0.84, 0.456, 'black'), bx('오븐 손잡이', 512, 237.6, 565, 238.6, 1.12, 0.02, 'metal'),
    bx('오븐 키큰장 문 이음', 503, 239.5, 573, 240, 0.835, 0.005, 'frame'), bx('오븐 키큰장 문 이음', 503, 239.5, 573, 240, 1.296, 0.005, 'frame'),
    bx('로봇청소기 스테이션 (409 × 440 × 300)', 514, 255, 561, 305, 0, 0.3, 'white', { round: 0.02 }),
    bx('좁은 패널', 490, 240, 503, 312, 0, H - 0.02, 'film'),
    bx('주방 하부장', 223, 242, 490, 312, 0.09, 0.77, 'film', { layer: 'counter' }),
    bx('주방 하부장 걸레받이', 223, 246, 490, 312, 0, 0.09, 'film', { layer: 'counter' }),
    bx('주방 스텐 상판', 223, 240, 490, 314, 0.86, 0.03, 'metal', { layer: 'counter' }),
    ...[437.5, 387, 318, 245].map(x => bx('하부장 문 이음', x - 0.4, 241.5, x + 0.4, 242, 0.09, 0.77, 'frame', { layer: 'counter' })),
    bx('서랍 이음', 245, 241.5, 318, 242, 0.47, 0.005, 'frame', { layer: 'counter' }),
    bx('밀레 식기세척기 조작부', 318.5, 240.4, 386.5, 242, 0.76, 0.09, 'metal', { layer: 'counter' }),
    bx('표시창', 347, 240, 358, 240.5, 0.794, 0.024, 'black', { layer: 'counter' }),
    ...[323, 328, 333, 372, 377, 382].map(x => cy('조작 버튼', x, 240.2, 0.804, 0.008, 0.005, 'frame', { rot: [Math.PI/2, 0, 0], layer: 'counter' })),
    bx('싱크볼', 399, 252, 477, 298, 0.885, 0.008, 'frame', { layer: 'counter' }),
    cy('거위목 수전', 438, 304, 1.05, 0.012, 0.32, 'metal', { layer: 'counter' }), bx('수전 토수구', 436.6, 290, 439.4, 304, 1.2, 0.022, 'metal', { layer: 'counter' }),
    bx('인덕션 (엘리카 벨벳 72, 720 × 515)', 240, 247, 322.7, 306, 0.89, 0.006, 'black', { layer: 'counter' }),
    bx('인덕션 중앙 흡입구', 275, 252, 288, 301, 0.896, 0.002, 'screen', { layer: 'counter' }),
    bx('콘센트', 350, 313.4, 364, 314.6, 1.02, 0.08, 'metal'),
    // 싱크 위 창 블라인드 (실버 베네시안)
    ...Array.from({ length: 22 }, (_, i) => bx('블라인드', 379, 312.2, 476, 314.2, 1.1 + i * 0.043, 0.004, 'metal', { rot: [0.5, 0, 0] })),
    bx('다용도실 수납', 55, 118, 105, 230, 0, 1.9, 'white'),
    // 워시타워: 세탁실 문을 열면 정면이 보이도록 문 맞은편 벽에 붙이고 문 중심(y 140)에 맞춤 (2026-12-28 사용자)
    bx('워시타워 (700 × 830 × 1,890)', 882, 100, 977, 180, 0, 1.89, 'cloth'),
    cy('세탁기 도어', 881, 140, 0.5, 0.22, 0.02, 'black', { rot: [0, 0, Math.PI / 2] }),
    cy('건조기 도어', 881, 140, 1.4, 0.22, 0.02, 'black', { rot: [0, 0, Math.PI / 2] }),
    bx('워시타워 조작부', 881.4, 108, 882, 172, 0.92, 0.07, 'black'),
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
    // 욕조 약 1,290 × 720: 테두리 4면 + 안쪽 바닥을 낮춰 깊이가 보이게
    bx('욕조 바닥', 63, 243.6, 211.4, 326, 0, .16, 'basin'),
    bx('욕조 테두리 (벽 쪽)', 63, 243.6, 211.4, 249, 0, .56, 'white', { round: .006 }),
    bx('욕조 테두리 (앞)', 63, 320.5, 211.4, 326, 0, .56, 'white', { round: .006 }),
    bx('욕조 테두리 (수전 쪽)', 63, 243.6, 69, 326, 0, .56, 'white', { round: .006 }),
    bx('욕조 테두리 (발 쪽)', 205.5, 243.6, 211.4, 326, 0, .56, 'white', { round: .006 }),
    cy('욕조 배수구', 190, 285, .162, .025, .004, 'metal'),
    bx('욕조 바깥 긴 배수구', 63, 329, 211.4, 334, 0.001, 0.004, 'metal'),
    cy('욕조 수전 몸체', 63.8, 285, .8, .02, .2, 'metal', { rot: [Math.PI / 2, 0, 0] }),
    cy('욕조 수전 토수구', 66.5, 285, .77, .012, .06, 'metal'),
    cy('욕조 핸드샤워 거치', 64.5, 266, .92, .012, .22, 'metal'),
    cy('샤워 슬라이드 바', 47.2, 300, 1.66, .009, .7, 'metal'),
    cy('샤워 헤드 걸이', 48.6, 300, 1.92, .016, .05, 'metal', { rot: [0, 0, Math.PI / 2] }),

    // ── 파우더룸 (12/28 1차 시안: 폭 1,700 띄움 하부장, 서랍 2열 2단(확정), 무광 실버 상판, 한 장 거울, 간접등 3줄) ──
    // 시안처럼 벽에서 벽까지 채움. 도면상 방 폭 약 1,890 (시안 표기 1,700과 차이, 실측 확인 필요)
    bx('파우더룸 하부장 (벽 to 벽, 띄움)', 46, 573, 96, 790, 0.26, 0.56, 'film'),
    bx('서랍 손잡이 홈', 96, 573, 96.3, 790, .26, .56, 'frame'),
    ...[0,1].map(i => 573 + i*217/2).flatMap(z => [.26,.548].map(y =>
      bx('파우더룸 서랍 전면', 96.3, z+.16, 98.5, z+217/2-.16, y, .268, 'film', { round: .0015 }))),
    bx('파우더룸 무광 실버 상판', 46, 573, 100, 790, .82, .014, 'steel'),
    // 정면은 벽 전체가 한 장 거울. 선반은 왼쪽 벽(안방·파우더룸 사이 벽) 매립 니치 안에 회색 얇은 선반 2개
    bx('파우더룸 거울 (한 장, 정면 전체)', 46, 573, 47.5, 790, .834, H-.862, 'mirror', { tag: 'reflect' }),
    bx('파우더룸 니치 뒷판 (깊이 약 100)', 46, 801.5, 76, 805, .834, H - .834 - .05, 'wall'),
    ...[1.28,1.80].map(y => bx('파우더룸 니치 매립 선반', 46, 790, 76, 801.5, y, .01, 'steel')),
    bx('파우더룸 간접등 (상판 아래)', 98.6, 574, 99.5, 789, .813, .007, 'led', { layer: 'led' }),
    bx('파우더룸 간접등 (장 아래)', 86, 574, 88, 789, .252, .008, 'led', { layer: 'led' }),
    bx('파우더룸 장 아래 벽 반사광', 46, 574, 46.3, 789, 0.02, .24, 'shade'),
    bx('파우더룸 간접등 (거울 위)', 48, 573, 49, 790, H-.028, .012, 'led', { layer: 'led' }),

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
    bx('욕실 환풍기', 1380, 600, 1420, 630, H - .012, .012, 'white'), cy('환풍기 그릴', 1400, 615, H - .014, .05, .004, 'frame'),
  ],
  walkStart: { x: X(860), z: Z(1000), yaw: 0 },
  doors: [
    door('현관문', 'swing', 1208, 375, 1112, 375, { to: [1160, 300], mat: 'frame' }),
    // 중문: 한 판짜리 간살 슬라이딩(세로 3칸 + 위·아래 가로살). 프레임·살 한솔 에버오크 내추럴 필름, 유리는 글라스니씨 패브릭 접합유리 누드베이지(6.8T 강화 접합)
    // 홀 쪽 벽면에 붙여 ㄷ자 개구부(양옆 벽 마감 + 천장)를 양쪽 20mm씩 덮고, 다이닝 벽 쪽으로 밀려 열린다
    door('중문', 'slide', 1104, 599.6, 1252, 599.6, { ...FULLH, style: 'glass', handle: 'bar', mat: 'everoak' }),
    door('거실 욕실 문', 'swing', 1300, 712, 1300, 620, { mat: 'everoak', swingSideMat: 'white', to: [1360, 666] }),
    door('입구방 문', 'swing', 1174, 735, 1268, 735, { mat: 'everoak', to: [1220, 800] }),
    door('서재 2 문', 'swing', 548, 575, 455, 575, { mat: 'everoak', to: [500, 500] }),
    door('안방 욕실 문', 'swing', 208, 565, 128, 565, { mat: 'everoak', swingSideMat: 'white', to: [168, 500] }),
    door('안방 슬라이딩 도어', 'slide', 132, 797, 218, 797, { mat: 'everoak' }),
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
      [109, 643], [109, 738], [167, 855], [167, 955], [167, 1055], [328, 1245],
      [1174, 462], [1174, 510], [1347, 490], [1438, 536], [1420, 678],
      [1217, 865], [1435, 865], [1217, 1075], [1435, 1075], [830, 103]] as [number, number][]).map(([x, y]) => P2(x, y)),
    lamps: [
      { x: X(700), z: Z(800) }, { x: X(700), z: Z(1080) }, { x: X(1020), z: Z(800) }, { x: X(1020), z: Z(1080) },
      { x: X(860), z: Z(655) }, { x: X(1175), z: Z(655), power: 0.7 }, { x: X(390), z: Z(660), power: 0.8 },
      { x: X(924), z: Z(479), y: 1.3, power: 1.6, warm: true, group: 'pendant' }, { x: X(705), z: Z(420), power: 0.8 }, { x: X(940), z: Z(262), y: 2.1, power: 1.1, warm: true, group: 'bar' },
      ...prepLights.map(([x,y]) => ({ x: X(x), z: Z(y), power: 0.35 })), { x: X(390), z: Z(455) }, { x: X(125), z: Z(400), power: 0.8 }, { x: X(110), z: Z(690), power: 0.8, warm: true },
      { x: X(280), z: Z(960) }, { x: X(1180), z: Z(490), power: 0.8 }, { x: X(1400), z: Z(580), power: 0.8 }, { x: X(1326), z: Z(970) },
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
    { id: 'pendant', label: '식탁 펜던트 (비비아 플라멩고)', initial: '1510', choices: [
      { v: '1510', label: '1510 · Ø700 × H800' }, { v: '1575', label: '1575 미니 · Ø450 × H930' }, { v: 'none', label: '없음' },
    ] },
  ],
  views: {
    all: { label: '전체', cam: [X(1150), 15, Z(2250)], target: [X(765), 0, Z(760)] },
    cabinet: { label: '상부장 정면', cam: [X(925), 1.59, Z(442)], target: [X(925), 1.59, Z(249)] },
    prep: { label: '조리대', cam: [X(598), 1.46, Z(130)], target: [X(362), 1.17, Z(273)] },
    living: { label: '거실 TV벽', cam: [X(1090), 1.5, Z(960)], target: [X(569), 1.15, Z(955)] },
    kitchen: { label: '주방 쪽', cam: [X(880), 1.5, Z(1130)], target: [X(860), 1.1, Z(300)] },
    dining: { label: '다이닝', cam: [X(914), 1.12, Z(865)], target: [X(924), 1.05, Z(479)] },
    bar: { label: '홈바', cam: [X(925), 1.45, Z(726)], target: [X(925), 1.24, Z(230)] },
    powder: { label: '파우더룸', cam: [X(220), 1.14, Z(690)], target: [X(46), 1.14, Z(690)] },
    master: { label: '안방', cam: [X(90), 1.9, Z(830)], target: [X(480), 0.5, Z(1040)] },
    laundry: { label: '세탁실', cam: [X(600), 1.5, Z(150)], target: [X(930), 0.95, Z(140)] },
    sofa: { label: '소파에 앉아서', cam: [X(1075), 0.98, Z(955)], target: [X(595), 0.98, Z(794)] },
    hall: { label: '복도', cam: [X(535), 1.25, Z(607)], target: [X(60), 1.25, Z(711)] },
    bath: { label: '안방 욕실', cam: [X(210.5), 1.42, Z(405)], target: [X(46), 1.2, Z(405)] },
    bath2: { label: '공용 욕실', cam: [X(1312), 1.5, Z(712)], target: [X(1489), 1.1, Z(575)] },
    jungmun: { label: '중문', cam: [X(1250), 1.5, Z(395)], target: [X(1170), 1.1, Z(600)] },
    entry: { label: '입구방', cam: [X(1185), 1.5, Z(840)], target: [X(1480), 0.9, Z(1160)] },
    top: { label: '평면', cam: [X(765), 27, Z(718)], target: [X(765), 0, Z(717)] },
  },
};
