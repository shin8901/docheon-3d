// 동천 디이스트 33평 · 전체 세대 평면 데이터
// 출처: 3차 미팅 후 디자인제안서(12/21) 2~3쪽 전열도(A3 1:70)를 픽셀로 읽어 환산.
// 도면에 치수 표기가 없어 축척 환산값이다(오차 ±50mm 수준). 거실만 사용자 실측값과 대조해 축척을 맞췄다.
// 좌표: 아래 px 값은 도면 이미지(300dpi 크롭) 픽셀. X()/Z()가 m로 바꾼다. x=오른쪽, z=거실 창 쪽(+), y=위.
// 평면을 고칠 때는 이 파일만 수정하면 된다. 3d.ts는 이 데이터를 그대로 그린다.

export type MatKey =
  | 'wall' | 'wood' | 'oak' | 'white' | 'metal' | 'black' | 'cloth' | 'rug' | 'frame'
  | 'tile' | 'stone' | 'glass' | 'fabric' | 'mirror' | 'rattan' | 'weave' | 'frost' | 'led';

export type Layer = 'base' | 'counter' | 'led';

export interface Room {
  name: string;
  x: [number, number];
  z: [number, number];
  floor: 'wood' | 'tile';
  label?: boolean;
  /** 라벨 치수를 직접 지정 (실측값 등). 없으면 도면 환산값을 "약"으로 표시 */
  dim?: string;
}

export interface Opening {
  kind: 'window' | 'door';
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
  | { kind: 'box'; name: string; p: [number, number, number]; s: [number, number, number]; mat: MatKey; rot?: [number, number, number]; layer?: Layer; tag?: string; opt?: Opt }
  | { kind: 'cyl'; name: string; p: [number, number, number]; r: number; h: number; mat: MatKey; rot?: [number, number, number]; layer?: Layer; opt?: Opt };

export interface OptionDef { id: string; label: string; choices: { v: string; label: string }[]; initial: string }

/** 문짝. a = 경첩(또는 포켓) 쪽 끝, b = 반대쪽 끝. swing은 swingTo 쪽으로 열리고, slide는 a 쪽 벽 속으로 밀려 들어간다 */
export interface Door {
  name: string;
  a: [number, number];
  b: [number, number];
  height: number;
  type: 'swing' | 'slide' | 'fixed';
  swingTo?: [number, number];
  style: 'slab' | 'gansal';
  handle?: 'lever' | 'bar' | 'recess' | 'none';
  /** 간살 패턴: v = 세로 살, h = 가로 살 */
  bars?: 'v' | 'h';
  mat?: MatKey;
  opt?: Opt;
}

export interface Person { name: string; height: number; x: number; z: number; face: number; top: string; bottom: string }

export interface Plan {
  people: Person[];
  doors: Door[];
  /** 걸어다니기 시작 위치와 바라보는 방향(라디안, 0 = 주방 쪽) */
  walkStart: { x: number; z: number; yaw: number };
  title: string;
  ceilingHeight: number;
  rooms: Room[];
  walls: Wall[];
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

const room = (name: string, x0: number, y0: number, x1: number, y1: number, floor: Room['floor'], label = true, dim?: string): Room =>
  ({ name, x: [X(x0), X(x1)], z: [Z(y0), Z(y1)], floor, label, dim });

interface OpPx { kind: 'window' | 'door'; a: number; b: number; sill?: number; height?: number; mullions?: number }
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
function chair(cx: number, cy_: number, face: 1 | -1): Part[] {
  // 캔틸레버 체어 (검정 시트 + 스틸 프레임), face = 테이블 쪽 x 방향
  return [
    bx('식탁 의자 시트', cx - 24, cy_ - 24, cx + 24, cy_ + 24, 0.43, 0.05, 'black'),
    bx('식탁 의자 등받이', cx - face * 26 - 3, cy_ - 24, cx - face * 26 + 3, cy_ + 24, 0.45, 0.42, 'black'),
    bx('식탁 의자 프레임', cx - 24, cy_ - 24, cx + 24, cy_ + 24, 0.0, 0.02, 'metal'),
    bx('식탁 의자 프레임', cx + face * 22 - 1.5, cy_ - 24, cx + face * 22 + 1.5, cy_ - 21, 0.02, 0.41, 'metal'),
    bx('식탁 의자 프레임', cx + face * 22 - 1.5, cy_ + 21, cx + face * 22 + 1.5, cy_ + 24, 0.02, 0.41, 'metal'),
  ];
}

function officeChair(cx: number, cy_: number): Part[] {
  return [
    cy('의자 받침', cx, cy_, 0.03, 0.28, 0.04, 'black'),
    cy('의자 기둥', cx, cy_, 0.24, 0.03, 0.4, 'metal'),
    bx('의자 시트', cx - 26, cy_ - 26, cx + 26, cy_ + 26, 0.44, 0.07, 'black'),
  ];
}

function toilet(x0: number, y0: number, x1: number, y1: number): Part[] {
  return [bx('양변기 (탱크리스)', x0, y0, x1, y1, 0, 0.4, 'white')];
}

/** 홈바 상부장 1~5 (12/23 제안서). 벽 y=229 기준, 중심 x=925, 폭 약 1.5m */
function upperCabinet(v: string): Part[] {
  const opt = { g: 'upper', v };
  const x0 = 839, x1 = 1011, y0 = 230, y1 = 268, bottom = 1.45, h = 0.38;
  const mid = (x0 + x1) / 2;
  const body: MatKey = v === '3' ? 'black' : v === '4' ? 'white' : 'oak';
  const out: Part[] = [bx(`상부장 ${v} 몸통`, x0, y0, x1, y1 - 2, bottom, h, body, { opt })];
  const door = (a: number, b: number, mat: MatKey, name: string) => out.push(bx(name, a, y1 - 2, b, y1, bottom + 0.02, h - 0.04, mat, { opt }));
  if (v === '1') {            // 간살 도어 2짝
    door(x0 + 2, mid - 1, 'wood', '간살 도어 바탕'); door(mid + 1, x1 - 2, 'wood', '간살 도어 바탕');
    for (let x = x0 + 5; x < x1 - 3; x += 7) if (Math.abs(x - mid) > 3) out.push(bx('간살', x, y1, x + 3, y1 + 1.5, bottom + 0.03, h - 0.06, 'oak', { opt }));
  } else if (v === '2') {     // 우드 플랩 2짝 + 노브
    door(x0 + 1, mid - 0.7, 'oak', '우드 도어'); door(mid + 0.7, x1 - 1, 'oak', '우드 도어');
    for (const x of [mid - 12, mid + 12]) out.push(bx('노브 (BOO knob)', x - 2.5, y1, x + 2.5, y1 + 2, bottom + 0.04, 0.02, 'metal', { opt }));
  } else if (v === '3') {     // 블랙 프레임 + 한솔 로맨토누아(라탄 무늬)
    door(x0 + 4, mid - 2, 'rattan', '라탄 패턴 도어'); door(mid + 2, x1 - 4, 'rattan', '라탄 패턴 도어');
    for (const x of [mid - 22, mid + 22]) out.push(bx('바 손잡이', x - 12, y1, x + 12, y1 + 1.5, bottom + 0.05, 0.012, 'black', { opt }));
  } else if (v === '4') {     // 화이트 프레임 + 불투명유리 슬라이딩
    door(x0 + 5, mid - 1, 'frost', '불투명유리 슬라이딩 도어'); door(mid + 1, x1 - 5, 'frost', '불투명유리 슬라이딩 도어');
    for (const x of [x0 + 10, x1 - 10]) out.push(bx('알루미늄 노브 (Piece.002)', x - 2, y1, x + 2, y1 + 2, bottom + h / 2 - 0.018, 0.036, 'metal', { opt }));
  } else {                    // 5: 우드 + 우측 1/3 직조 패턴
    const split = x0 + (x1 - x0) * 0.68;
    door(x0 + 1, split - 0.5, 'oak', '우드 도어'); door(split + 0.5, x1 - 1, 'weave', '직조 패턴 도어');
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
const LD = (v: string) => ({ ...FULLH, opt: { g: 'livingDoor', v } });
// 거실 TV 벽 도어. 좌 = 창 쪽(안방 발코니로), 우 = 복도 쪽
const livingL = (v: string, type: Door['type'], extra: DoorExtra = {}) =>
  door('거실 좌측 도어 (안방 발코니)', type, 582, 1190, 582, 1290, { ...LD(v), to: [480, 1240], ...extra });
const livingR = (v: string, type: Door['type'], extra: DoorExtra = {}) =>
  door('거실 우측 도어 (복도)', type, 557, 715, 557, 600, { ...LD(v), to: [500, 660], ...extra });

// ── 평면 ─────────────────────────────────────────────────────
const optPillar = { g: 'pillar', v: 'on' }, optFabric = { g: 'fabric', v: 'on' };

export const PLAN: Plan = {
  title: '동천 디이스트 33평 · 전체',
  ceilingHeight: H,
  rooms: [
    room('거실', 569, 583, 1139, 1382, 'wood', true, '4,792 × 5,075 (실측)'),
    room('다이닝 · 홈바', 573, 229, 1082, 583, 'wood', true, '폭 3,660 + 장 590 (실측)'),
    room('주방 통로', 573, 52, 750, 229, 'wood', false),
    room('조리 공간', 223, 113, 573, 315, 'wood'),
    room('다용도실', 45, 113, 223, 233, 'tile'),
    room('발코니 (세탁)', 775, 79, 977, 199, 'tile'),
    room('서재 2', 223, 325, 555, 567, 'wood'),
    room('안방 욕실', 45, 243, 212, 558, 'tile'),
    room('파우더룸', 45, 573, 215, 790, 'wood'),
    room('복도', 215, 583, 569, 790, 'wood'),
    room('안방', 45, 805, 546, 1126, 'wood', true, '복도 포함 깊이 4,605 (실측)'),
    room('안방 발코니', 45, 1143, 546, 1382, 'tile'),
    room('입구방 (서재 1)', 1163, 744, 1489, 1257, 'wood'),
    room('현관', 1106, 390, 1291, 597, 'tile'),
    room('홀', 1139, 597, 1291, 726, 'wood', false),
    room('거실 욕실', 1308, 441, 1489, 726, 'tile'),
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
    wr('입구방 창벽', 1163, 1257, 1507, 1284, [{ kind: 'window', a: 1168, b: 1419, sill: 0.3, height: 1.85, mullions: 2 }]),
    wr('우측 외벽', 1489, 441, 1507, 1284),
    wr('거실 욕실 상부 벽체', 1284, 358, 1507, 441, [], 'x'),
    // 주방 쪽
    wr('조리 공간·통로 사이 벽', 555, 24, 573, 583, [{ kind: 'door', a: 79, b: 233, ...GAP }]),
    wr('통로·발코니 사이 벽', 750, 24, 775, 192, [{ kind: 'door', a: 95, b: 185 }]),
    wr('홈바 옆 기둥', 750, 192, 802, 302, [], 'z'),
    wr('홈바 뒤 벽', 802, 199, 977, 229),
    wr('다이닝 우측 벽', 1082, 229, 1106, 583),
    wr('다용도실 문벽', 212, 113, 223, 233, [{ kind: 'door', a: 150, b: 215 }]),
    wr('다용도실 하부 벽', 21, 233, 223, 243),
    wr('주방·서재 2 사이 벽 (중창)', 222, 315, 555, 325, [{ kind: 'window', a: 250, b: 530, sill: 1.1, height: 0.75, mullions: 3 }]),
    // 안방 존
    wr('안방 욕실 우측 벽', 212, 243, 223, 567),
    wr('안방 욕실 문벽', 45, 558, 212, 573, [{ kind: 'door', a: 128, b: 208 }]),
    wr('서재 2 문벽', 212, 567, 555, 583, [{ kind: 'door', a: 455, b: 548 }]),
    wr('안방·파우더룸 사이 벽', 45, 790, 546, 805, [{ kind: 'door', a: 132, b: 218 }]),
    wr('안방 창벽', 45, 1126, 546, 1143, [{ kind: 'window', a: 146, b: 492, sill: 0.09, height: 2.1, mullions: 3 }]),
    wr('TV 벽', 546, 715, 590, 1410, [{ kind: 'door', a: 1190, b: 1290, ...GAP }]),
    // 현관·욕실·입구방
    wr('현관문 벽', 1106, 359, 1284, 390, [{ kind: 'door', a: 1112, b: 1208 }]),
    wr('현관·욕실 사이 벽', 1291, 441, 1308, 726, [{ kind: 'door', a: 620, b: 712 }]),
    wr('입구방 문벽', 1139, 726, 1507, 744, [{ kind: 'door', a: 1174, b: 1268 }]),
    wr('거실·입구방 사이 벽', 1139, 744, 1163, 1410),
  ],
  parts: [
    // ── 거실 ──
    bx('TV 벽 마감', 590, 770, 593, 1186, 0, H, 'white', { tag: 'artwall' }),
    bx('TV', 593, 890, 597, 1050, 0.95, 0.8, 'black'),
    bx('사비석 느낌 하부 단', 593, 760, 635, 1150, 0, 0.12, 'stone'),
    bx('러그', 640, 830, 900, 1110, 0.005, 0.015, 'rug'),
    bx('소파 본체', 985, 790, 1105, 1170, 0, 0.4, 'cloth'),
    bx('소파 등받이', 1075, 790, 1105, 1170, 0.4, 0.4, 'cloth'),
    bx('소파 카우치', 925, 805, 985, 945, 0, 0.4, 'cloth'),
    cy('실링팬 모터', 843, 921, H - 0.1, 0.1, 0.17, 'white'),
    ...[0, 1, 2].map(i => {
      const a = (i * Math.PI * 2) / 3;
      return { kind: 'box', name: '실링팬 날개 (52인치)', mat: 'oak', p: [X(843) + 0.36 * Math.cos(a), H - 0.15, Z(921) - 0.36 * Math.sin(a)], s: [0.6, 0.02, 0.13], rot: [0, a, 0] } as Part;
    }),
    bx('천장형 에어컨 (거실)', 795, 1240, 930, 1296, H - 0.04, 0.04, 'white'),
    bx('거실 커튼박스 간접등', 590, 1194, 1135, 1198, H - 0.03, 0.02, 'led', { layer: 'led' }),

    // ── 주방 입구: 우드 기둥 + 패브릭 (각각 끌 수 있음) ──
    bx('주방 입구 우드 기둥', 650, 574, 668, 592, 0, H, 'oak', { opt: optPillar }),
    bx('주방 입구 우드 기둥', 742, 574, 760, 592, 0, H, 'oak', { opt: optPillar }),
    bx('주방 입구 우드 상부 보', 668, 577, 742, 589, H - 0.2, 0.09, 'oak', { opt: optPillar }),
    bx('주방 입구 패브릭', 669, 582, 741, 584, 0.85, H - 0.2 - 0.85, 'fabric', { opt: optFabric }),

    // ── 다이닝 · 홈바 ──
    bx('다이닝 테이블 상판', 858, 388, 990, 570, 0.7, 0.05, 'oak'),
    bx('다이닝 테이블 다리', 895, 440, 953, 518, 0, 0.7, 'oak'),
    ...chair(822, 479, 1), ...chair(1026, 479, -1),
    cy('펜던트 케이블', 924, 479, H - 0.3, 0.006, 0.6, 'black'),
    cy('펜던트 (개념 형상)', 924, 479, 1.6, 0.3, 0.16, 'fabric'),
    bx('홈바 하부장', 803, 231, 1075, 300, 0, 0.86, 'oak', { layer: 'counter' }),
    bx('홈바 스텐 상판', 802, 230, 1076, 302, 0.86, 0.04, 'metal', { layer: 'counter' }),
    bx('홈바 스텐 뒷턱', 803, 229.5, 1075, 231, 0.9, 0.18, 'metal', { layer: 'counter' }),
    bx('홈바 스텐 선반', 802, 236, 838, 296, 1.35, 0.012, 'metal'),
    bx('홈바 스텐 선반', 802, 236, 838, 296, 1.68, 0.012, 'metal'),
    bx('홈바 간접등', 806, 231, 1072, 234, H - 0.06, 0.015, 'led', { layer: 'led' }),
    ...['1', '2', '3', '4', '5'].flatMap(upperCabinet),
    // 냉장고장
    bx('키큰장 (냉장고·김치냉장고)', 575, 235, 660, 583, 0, H - 0.02, 'white'),
    bx('빌트인 냉장고', 660, 300, 662, 385, 0.05, 1.9, 'metal'),
    bx('김치냉장고', 660, 395, 662, 470, 0.05, 1.9, 'metal'),
    ...[300, 385, 470].map(y => bx('키큰장 문 이음', 660, y - 0.6, 661.5, y + 0.6, 0, H - 0.02, 'frame')),

    // ── 조리 공간 ──
    bx('주방 하부장', 223, 240, 555, 312, 0, 0.86, 'white', { layer: 'counter' }),
    bx('주방 스텐 상판', 223, 238, 555, 314, 0.86, 0.04, 'metal', { layer: 'counter' }),
    bx('인덕션', 258, 250, 320, 300, 0.9, 0.008, 'black', { layer: 'counter' }),
    bx('식기세척기', 362, 238, 432, 240, 0.08, 0.74, 'metal', { layer: 'counter' }),
    bx('싱크볼', 445, 250, 540, 300, 0.895, 0.008, 'frame', { layer: 'counter' }),
    cy('폭포 수전', 492, 304, 1.02, 0.015, 0.24, 'metal', { layer: 'counter' }),
    bx('싱크대 간접등', 230, 312, 550, 314, 1.08, 0.012, 'led', { layer: 'led' }),
    bx('다용도실 수납', 55, 118, 105, 230, 0, 1.9, 'white'),
    bx('세탁기 · 건조기 (직렬)', 868, 95, 972, 172, 0, 1.75, 'white'),
    cy('세탁기 도어', 920, 173, 0.45, 0.2, 0.02, 'black', { rot: [Math.PI / 2, 0, 0] }),
    cy('건조기 도어', 920, 173, 1.3, 0.2, 0.02, 'black', { rot: [Math.PI / 2, 0, 0] }),

    // ── 서재 2 ──
    bx('서재 2 책상', 230, 375, 320, 553, 0.7, 0.04, 'oak'),
    bx('서재 2 책상 다리', 232, 377, 318, 383, 0, 0.7, 'oak'), bx('서재 2 책상 다리', 232, 545, 318, 551, 0, 0.7, 'oak'),
    ...officeChair(352, 464),
    bx('천장형 에어컨 (서재 2)', 318, 372, 455, 420, H - 0.04, 0.04, 'white'),

    // ── 안방 욕실 ──
    bx('샤워부스 유리', 53, 362, 205, 364, 0, 2.0, 'glass'),
    bx('샤워부스 간접등', 55, 286, 205, 289, H - 0.05, 0.015, 'led', { layer: 'led' }),
    bx('세면대 하부장 (언더카운터)', 47, 380, 110, 455, 0.5, 0.35, 'white'),
    bx('세면대 상판', 47, 378, 112, 457, 0.85, 0.03, 'stone'),
    bx('욕실 거울장', 46, 382, 56, 453, 1.1, 0.8, 'mirror'),
    ...toilet(47, 492, 105, 550),

    // ── 파우더룸 (요청 시안: 스텐 상판 + 큰 거울 + 깊이 300 단) ──
    bx('파우더룸 하부 단 (깊이 300)', 46, 600, 80, 788, 0, 0.3, 'metal'),
    bx('파우더룸 하부장', 46, 600, 98, 788, 0.3, 0.52, 'white'),
    ...[663, 725].map(y => bx('서랍 세로 이음', 98, y - 0.5, 98.6, y + 0.5, 0.3, 0.52, 'frame')),
    bx('서랍 가로 이음', 98, 600, 98.6, 788, 0.555, 0.008, 'frame'),
    bx('파우더룸 스텐 상판', 46, 599, 100, 789, 0.82, 0.025, 'metal'),
    bx('파우더룸 거울', 46, 618, 47.5, 788, 0.86, H - 0.92, 'mirror'),
    bx('파우더룸 측면 선반장', 46, 600, 64, 617, 0.845, H - 0.85, 'white'),
    bx('파우더룸 스텐 선반', 46, 617, 62, 636, 1.2, 0.01, 'metal'), bx('파우더룸 스텐 선반', 46, 617, 62, 636, 1.6, 0.01, 'metal'),
    bx('파우더룸 간접등 (상)', 48, 620, 50, 786, H - 0.06, 0.012, 'led', { layer: 'led' }),

    // ── 안방 ──
    bx('안방 붙박이장 (W 2,420)', 264, 712, 545, 790, 0, H - 0.02, 'white'),
    ...[334, 404, 474].map(x => bx('붙박이장 문 이음', x - 0.6, 710.5, x + 0.6, 712, 0, H - 0.02, 'frame')),
    bx('침대 프레임', 290, 862, 535, 1075, 0, 0.3, 'oak'),
    bx('매트리스', 300, 868, 532, 1069, 0.3, 0.22, 'white'),
    bx('침대 헤드', 535, 862, 545, 1075, 0, 0.95, 'oak'),
    bx('베개', 485, 885, 525, 955, 0.52, 0.1, 'cloth'), bx('베개', 485, 982, 525, 1052, 0.52, 0.1, 'cloth'),
    bx('천장형 에어컨 (안방)', 262, 1018, 402, 1072, H - 0.04, 0.04, 'white'),
    bx('안방 커튼박스 간접등', 48, 1088, 544, 1091, H - 0.03, 0.015, 'led', { layer: 'led' }),
    bx('발코니 수납장', 46, 1152, 140, 1279, 0, 2.0, 'white'), bx('발코니 수납장', 46, 1294, 140, 1381, 0, 2.0, 'white'),

    // ── 입구방 (서재 1) ──
    bx('입구방 붙박이장 (W 1,800)', 1282, 745, 1488, 812, 0, H - 0.02, 'white'),
    ...[1350, 1420].map(x => bx('붙박이장 문 이음', x - 0.6, 812, x + 0.6, 813.5, 0, H - 0.02, 'frame')),
    bx('입구방 책상', 1400, 962, 1488, 1140, 0.7, 0.04, 'oak'),
    bx('입구방 책상 다리', 1402, 964, 1486, 970, 0, 0.7, 'oak'), bx('입구방 책상 다리', 1402, 1132, 1486, 1138, 0, 0.7, 'oak'),
    ...officeChair(1368, 1050),
    bx('천장형 에어컨 (입구방)', 1258, 1148, 1398, 1205, H - 0.04, 0.04, 'white'),

    // ── 현관 ──
    bx('신발장', 1250, 392, 1290, 583, 0, H - 0.02, 'white'),
    bx('신발장 간접등', 1247, 395, 1249, 580, 0.25, 0.012, 'led', { layer: 'led' }),
    bx('중문 상부 프레임', 1108, 594, 1249, 600, H - 0.06, 0.05, 'oak'),

    // ── 거실 욕실 ──
    bx('커브 세면대', 1312, 462, 1382, 520, 0.55, 0.32, 'white'),
    bx('욕실 거울장', 1312, 442, 1385, 450, 1.1, 0.8, 'mirror'),
    bx('샤워 파티션', 1388, 455, 1392, 535, 0, 2.0, 'glass'),
    bx('샤워부스 간접등', 1480, 446, 1483, 600, H - 0.05, 0.015, 'led', { layer: 'led' }),
    ...toilet(1425, 652, 1487, 704),
  ],
  walkStart: { x: X(860), z: Z(1000), yaw: 0 },
  doors: [
    door('현관문', 'swing', 1208, 375, 1112, 375, { to: [1160, 300], mat: 'frame' }),
    door('중문 (고정 쪽)', 'fixed', 1108, 597, 1180, 597, { ...FULLH, style: 'gansal', bars: 'h', handle: 'none' }),
    door('중문 (슬라이딩)', 'slide', 1176, 601, 1248, 601, { ...FULLH, style: 'gansal', bars: 'h', handle: 'bar' }),
    door('거실 욕실 문', 'swing', 1300, 712, 1300, 620, { to: [1360, 666] }),
    door('입구방 문', 'swing', 1174, 735, 1268, 735, { to: [1220, 800] }),
    door('서재 2 문', 'swing', 548, 575, 455, 575, { to: [500, 500] }),
    door('안방 욕실 문', 'swing', 208, 565, 128, 565, { to: [168, 500] }),
    door('안방 슬라이딩 도어', 'slide', 132, 797, 218, 797),
    door('다용도실 문', 'swing', 217, 150, 217, 215, { to: [150, 182] }),
    door('발코니 문', 'swing', 762, 185, 762, 95, { to: [700, 140] }),
    // 거실 도어 ALT 1~5
    livingL('1', 'slide', { handle: 'bar' }), livingR('1', 'slide', { handle: 'bar' }),
    livingL('2', 'swing', { handle: 'none' }), livingR('2', 'swing', { handle: 'none' }),
    livingL('3', 'slide', { handle: 'recess' }), livingR('3', 'swing', { handle: 'none' }),
    livingL('4', 'slide', { handle: 'recess' }), livingR('4', 'slide', { style: 'gansal', bars: 'v', handle: 'bar' }),
    livingL('5', 'slide', { handle: 'recess' }), livingR('5', 'swing', { style: 'gansal', bars: 'h', handle: 'recess' }),
  ],
  people: [
    { name: '아내 162', height: 1.62, x: X(1040), z: Z(350), face: -Math.PI / 4, top: '#7d9471', bottom: '#4a4f5c' },
    { name: '남편 181', height: 1.81, x: X(690), z: Z(1105), face: Math.PI / 2, top: '#5f7a8c', bottom: '#33373f' },
  ],
  options: [
    { id: 'livingDoor', label: '거실 도어', initial: '4', choices: [
      { v: '1', label: 'ALT 1 · 좌우 포켓 슬라이딩' },
      { v: '2', label: 'ALT 2 · 좌 도장도어 / 우 양방향 스윙' },
      { v: '3', label: 'ALT 3 · 좌 매립 손잡이 / 우 양방향 스윙' },
      { v: '4', label: 'ALT 4 · 좌 매립 손잡이 / 우 슬라이딩 간살' },
      { v: '5', label: 'ALT 5 · 좌 매립 손잡이 / 우 양방향 간살' },
    ] },
    { id: 'upper', label: '주방 상부장', initial: '4', choices: [
      { v: 'none', label: '없음' },
      { v: '1', label: '1 · 간살 도어' },
      { v: '2', label: '2 · 우드 + 노브' },
      { v: '3', label: '3 · 블랙 프레임 + 라탄 패턴' },
      { v: '4', label: '4 · 불투명유리 슬라이딩' },
      { v: '5', label: '5 · 우드 + 직조 패턴' },
    ] },
  ],
  views: {
    all: { label: '전체', cam: [X(1150), 15, Z(2250)], target: [X(765), 0, Z(760)] },
    living: { label: '거실 TV벽', cam: [X(1090), 1.5, Z(960)], target: [X(569), 1.15, Z(955)] },
    kitchen: { label: '주방 쪽', cam: [X(880), 1.5, Z(1130)], target: [X(860), 1.1, Z(300)] },
    bar: { label: '홈바', cam: [X(925), 1.45, Z(620)], target: [X(925), 1.2, Z(230)] },
    powder: { label: '파우더룸', cam: [X(420), 1.4, Z(650)], target: [X(46), 1.1, Z(700)] },
    master: { label: '안방', cam: [X(90), 1.9, Z(830)], target: [X(480), 0.5, Z(1040)] },
    top: { label: '평면', cam: [X(765), 27, Z(718)], target: [X(765), 0, Z(717)] },
  },
};
