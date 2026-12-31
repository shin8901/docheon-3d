import assert from 'node:assert/strict';
import { build } from 'esbuild';

const {outputFiles} = await build({entryPoints:['src/plan.ts'],bundle:true,write:false,format:'esm'});
const {PLAN} = await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const options = Object.fromEntries(PLAN.options.map(o=>[o.id,o]));
for (const opt of PLAN.options) assert(opt.choices.some(c=>c.v===opt.initial));
assert.deepEqual(options.upper.choices.map(c=>c.v), ['1','2']);
const upper = PLAN.parts.filter(p=>p.opt?.g==='upper');
assert(upper.every(p=>['1','2'].includes(p.opt.v)));
assert(upper.some(p=>p.opt.v==='1' && p.name==='간살'));
assert.equal(upper.filter(p=>p.opt.v==='2' && p.name==='원목 노브').length,2);
assert.equal(PLAN.parts.find(p=>p.name.startsWith('TV 벽 마감')).mat,'white');
assert.equal(PLAN.parts.filter(p=>p.name.includes('사비석') || p.mat==='stone').length,0, 'no stone base under the TV wall');
{ const d = PLAN.doors.filter(d=>d.name.startsWith('중문')); assert.deepEqual(d.map(d=>[d.type,d.style,d.mat,d.handle]), [['slide','glass','everoak','none']]); }
assert.equal(PLAN.parts.filter(p=>p.name.startsWith('중문 옆 벽 마감')).length, 2, '중문 opening closed on both sides');
assert.equal(PLAN.rooms.find(r=>r.name==='현관').floor, 'entry', 'entrance floor is LT IVORY');
for (const n of ['다용도실','발코니 (세탁)','안방 발코니']) assert.equal(PLAN.rooms.find(r=>r.name===n).floor, 'service', n + ' floor is POS IVORY');
assert.equal(options.film.initial,'mikado');
assert.equal(options.floor.initial,'classy'); assert.deepEqual(options.floor.choices.map(c=>c.v), ['classy','elliot']);
for(const view of ['sofa','cabinet','bar','prep']) assert(PLAN.views[view]);
console.log('OK: TV wall without stone base, sliding fabric-glass 중문, upper cabinets, films and camera presets');

assert.equal(PLAN.chairs.length, 2);
const table = PLAN.parts.find(p=>p.name.startsWith('식탁 상판'));
for (const chair of PLAN.chairs) {
  const gap = (table.p[0]-chair.x)*chair.face - table.s[0]/2 - .215;
  assert(gap > .04 && gap < .15);
  assert.equal(chair.z,table.p[2]);
}
const {outputFiles:[model]} = await build({entryPoints:['src/ch24.ts'],bundle:true,write:false,format:'esm'});
const {wishbone} = await import('data:text/javascript;base64,'+Buffer.from(model.contents).toString('base64'));
const parts = wishbone().children;
const legs = parts.filter(p=>p.name.endsWith('다리'));
assert.equal(legs.length,4);
const rim = parts.find(p=>p.name==='등받이와 팔걸이').geometry.parameters.path.points;
for (const leg of legs) {
  leg.geometry.computeBoundingBox();
  assert(Math.abs(leg.geometry.boundingBox.min.y)<.003);
  assert(rim.some(pt=>pt.equals(leg.geometry.parameters.path.points.at(-1))));
}
console.log('OK: CH24 placement, floor contact and rail joints');
assert(upper.filter(p=>p.kind==='box' && p.name!=='도어 중앙 이음').every(p=>p.mat==='everoak'));
assert.equal(PLAN.parts.find(p=>p.name==='홈바 하부장').mat,'everoak');
assert.equal(PLAN.parts.find(p=>p.name==='변기 위 오크 수납장').mat,'oak');
console.log('OK: dedicated home bar film in both variants');
assert.deepEqual(PLAN.doors.filter(d=>d.mat==='everoak' && !d.swingSideMat).map(d=>d.name),
  ['중문','입구방 문','서재 2 문','안방 슬라이딩 도어']);
const bathrooms = PLAN.doors.filter(d=>d.swingSideMat);
assert.deepEqual(bathrooms.map(d=>d.name), ['거실 욕실 문','안방 욕실 문']);
assert(bathrooms.every(d=>d.swingTo && d.mat==='everoak' && d.swingSideMat==='white'));
console.log('OK: room and bathroom doors in Ever Oak');
const named = n => PLAN.parts.filter(p=>p.name===n);
assert.equal(named('파우더룸 서랍 전면').length, 4);  // 2열 2단
assert.equal(named('파우더룸 니치 매립 선반').length, 2);
const mirror = named('파우더룸 거울 (한 장, 정면 전체)')[0], shelf = named('파우더룸 니치 매립 선반')[0];
const room = PLAN.rooms.find(r=>r.name==='파우더룸');
const leftWall = PLAN.walls.find(w=>w.name==='안방·파우더룸 사이 벽');
assert(leftWall.openings.some(o=>o.kind==='niche'), 'left wall has a recessed niche');
// 거울은 정면 벽 전체, 선반은 왼쪽 벽 면 안쪽(벽 속)에만 있음
assert(Math.abs(mirror.s[2] - 1.7) < 1e-6, 'mirror spans the 1,700 between the linings');
const wallFace = (573 + 0.08*114.8 + 1.7*114.8 - 825)/114.8;   // 안방 쪽 덧벽 면
assert(named('파우더룸 니치 매립 선반').every(s=>s.p[2]-s.s[2]/2 >= wallFace-1e-6), 'shelves sit inside the wall');
assert(!PLAN.parts.some(p=>p.name.includes('거울 가벽')));
assert(!PLAN.parts.some(p=>/파우더룸 (선반 칸막이|왼쪽 기둥|니치 세로판)/.test(p.name)));
assert(named('파우더룸 니치 매립 선반').every(s=>s.mat==='steel'));
const cab = PLAN.parts.find(p=>p.name.startsWith('파우더룸 하부장'));
assert(Math.abs(cab.p[2]-cab.s[2]/2 - mirror.p[2]+mirror.s[2]/2) < 1e-6, 'vanity and mirror start at the same wall');
assert(Math.abs(cab.s[2] - 1.7) < 1e-6, 'vanity is 1,700 (designer), filling the linings');
{ const lin = PLAN.parts.filter(p=>p.name.startsWith('파우더룸 덧벽')).map(p=>p.s[2]); assert(lin.some(v=>Math.abs(v-0.08)<1e-6) && lin.some(v=>Math.abs(v-(0.19-0.08))<1e-3), 'linings 80 + 110 make 1,890 → 1,700'); }
{ const l = PLAN.parts.find(p=>p.name.startsWith('복도 덧벽')), c = named('복도 붙박이장 긴 문')[0]; assert(Math.abs((c.p[2]-c.s[2]/2) - (l.p[2]+l.s[2]/2) - 0.95) < 0.003, 'hall passage 950 in front of the closet'); }
assert.equal(named('스타일러 (600 × 605 × 1,960, 샌드베이지)').length, 1);
{ const d = PLAN.doors.find(d=>d.name==='안방 슬라이딩 도어'); 
  const shift = (d.a[0] - d.b[0]) * 0.95, parkedMin = Math.min(d.a[0], d.b[0]) + shift;   // slide 문은 a 쪽으로 폭의 95% 이동
  const nicheX = (76 - 855) / 114.8;   // 파우더룸 니치 동쪽 끝 (도면 px 76)
  assert(parkedMin > nicheX, 'master sliding door does not park inside the powder niche'); }
console.log('OK: powder room 2x2 drawers, wall shelves and hall styler');
const ensuite = n => PLAN.parts.filter(p=>p.name.startsWith(n));
assert.equal(ensuite('욕실 하부 타일 단').length, 2);
assert(ensuite('욕실 거울 기둥')[0].s[1] > 1.1, 'mirror column runs to the ceiling');
assert(ensuite('욕실 거울 (기둥 위)')[0].tag === 'reflect');
assert(PLAN.parts.filter(p=>p.name==='욕실 벽 타일' && p.mat==='vienpt').length > 0, 'VIEN SNOW PT in the recesses');
assert.equal(PLAN.rooms.find(r=>r.name==='안방 욕실').floor, 'vien');
// 공용 욕실은 기존 타일 유지
assert(!PLAN.rooms.filter(r=>r.name!=='안방 욕실').some(r=>r.floor==='vien'));
assert.equal(PLAN.walls.find(w=>w.name==='다용도실 하부 벽').openings.filter(o=>o.kind==='niche').length, 2);
assert(ensuite('세면 수전 출수구 (필로토')[0]);
assert(PLAN.parts.some(p=>p.name.startsWith('욕실 세로 간접등 (거울 기둥 옆 틈)') && p.mat==='led'), 'vertical LED in the gap beside the mirror column');
{ const top = PLAN.parts.find(p=>p.name.startsWith('주방 스텐 상판')); assert(Math.abs(top.s[1]-0.003)<1e-9 && Math.abs(top.p[1]+top.s[1]/2-0.89)<1e-9, 'kitchen counter is 3T stainless, top at 0.89'); }
{ const f = n => PLAN.parts.find(p=>p.name.startsWith(n)), near = (a,b) => Math.abs(a-b) < 0.003;
  // 두오모·hpix 상품 설명서: 1510 Ø700 × H800(봉 위 끝 ~ 위 갓 300, 아래 갓 ~ 스폿 200), 1575 코리아 커스텀 Ø450 × H600(고정 ~ 위 갓 220, 아래 갓 ~ 스폿 210)
  assert(PLAN.parts.some(p=>p.name==='펜던트 캐노피 (Ø160)' && Math.abs(p.r-0.08)<1e-9 && Math.abs(p.h-0.035)<1e-9), '1510 canopy Ø160');
  assert(PLAN.parts.some(p=>p.name==='펜던트 캐노피 (Ø100)' && Math.abs(p.r-0.05)<1e-9), '1575 canopy Ø100');
  for (const [v, body, toShade, r, shadeToSpot] of [['1510', 0.8, 0.3, 0.35, 0.2], ['1575', 0.6, 0.22, 0.225, 0.21]]) {
    const rod = f(`플라멩고 ${v} 봉`), up = f(`플라멩고 ${v} 위 갓`), lo = f(`플라멩고 ${v} 아래 갓`), sp = f(`플라멩고 ${v} 스폿`), top = rod.p[1] + rod.h/2;
    assert(near(rod.h, body) && near(top - (up.p[1] + up.h/2), toShade) && near(up.r, r) && near(lo.r, r), `Flamingo ${v} body / shade position / diameter`);
    assert(near((lo.p[1] - lo.h/2) - (sp.p[1] + sp.h/2), shadeToSpot), `Flamingo ${v} lower shade to spot`);
    const c = f(`펜던트 캐노피 (Ø${v === '1510' ? 160 : 100})`); assert(top <= c.p[1] - c.h/2 + 1e-9 && (c.p[1] + c.h/2) - (rod.p[1] - rod.h/2) <= 2.0, `Flamingo ${v} hangs below its canopy, max 2,000`);
  }
  { const b = f('플라멩고 1575 봉'), gap = (b.p[1]-b.h/2) - 0.74; assert(gap >= 0.7 && gap <= 0.8, '1575 bottom 700-800 above the table'); }
  assert.equal(options.pendant.initial, 'dama'); assert.deepEqual(options.pendant.choices.map(c=>c.v), ['dama','lamina','1510','1575','none']);
  { const bar = f('라미나 85 하단 LED 바'); assert(Math.abs(bar.p[1]-bar.r - 1.54) < 1e-6 && Math.abs(bar.h-0.987)<1e-9, 'Lamina 85 bar Ø19 × 987, 800 above the table'); }
  { const sh = f('다마 3235 갓'), st = f('다마 지지대 기둥'); assert(Math.abs(st.p[1]+st.h/2 - (sh.p[1]-sh.h/2) - 0.27) < 1e-9, 'Dama body 270 (official sketch)'); assert(Math.abs(sh.r-0.225)<1e-9 && Math.abs(sh.h-0.11)<1e-9 && Math.abs(sh.p[1]-sh.h/2-1.5)<1e-9, 'Dama 3235 Ø450 × 110, bottom 1,500'); }
  assert(PLAN.parts.filter(p=>p.opt?.g==='pendant').every(p=>['dama','lamina','1510','1575'].includes(p.opt.v)), 'every pendant part belongs to an option');
  { const b = f('플라멩고 1510 봉'), gap = (b.p[1]-b.h/2) - 0.74; assert(gap >= 0.69, '1510 as close to 700 above the table as the ceiling allows'); }
  const oven = f('빌트인 오븐'), wall = PLAN.walls.find(w=>w.name.startsWith('조리 공간·통로 사이 벽'));
  assert(oven.p[0] - oven.s[0]/2 >= wall.from[0] + wall.t/2 - 1e-6, 'oven sits outside the cooking-space wall, not cut by it');
  assert(!PLAN.parts.some(p=>p.name==='좁은 패널' || p.name.startsWith('키큰장 끝장')), 'one oven tall cabinet'); }
{ const L = p => [p.p[0]-p.s[0]/2, p.p[0]+p.s[0]/2]; const top = PLAN.parts.find(p=>p.name==='홈바 스텐 상판'), up = PLAN.parts.find(p=>p.name.startsWith('홈바 스텐 뒷턱')), wall = PLAN.walls.find(w=>w.name==='다이닝 우측 벽');
  const face = wall.from[0] - wall.t/2; assert(Math.abs(L(top)[1]-face) < 0.002 && Math.abs(L(up)[1]-face) < 0.002, 'home bar top and rolled upstand run to the dining wall'); }
console.log('OK: master bathroom ledge, mirror column, fluted recesses, niches and Pilotto faucet');
assert.deepEqual(options.ensuiteTile.choices.map(c=>c.v), ['vien','luceAsh','luceIvory']);
console.log('OK: master bathroom tile selector with three Shinsung candidates');
const shared = n => PLAN.parts.filter(p=>p.name.startsWith(n));
assert(shared('심리스 세면대 상판').length === 1 && shared('심리스 세면대 볼 바닥').length === 1, 'seamless basin in the shared bath');
assert.equal(PLAN.rooms.find(r=>r.name==='거실 욕실').floor, 'bath2');
{ const w = shared('조적벽 (샤워·변기 사이, 천장까지)'); assert(w.length === 1, 'masonry wall between shower and toilet'); }
assert(PLAN.parts.filter(p=>p.name==='욕실 벽 타일' && p.mat==='b2pt').length >= 4, 'PT tiles on every shared-bath wall');
assert.deepEqual(options.bathTile.choices.map(c=>c.v), ['storm','steel']);
console.log('OK: shared bath seamless basin, oak cabinets and VIEN STORM/STEEL selector');
assert.equal(PLAN.parts.filter(p=>p.mat==='blue').length, 0, 'no sky-blue tables in the living room');
assert(!PLAN.parts.some(p=>p.name.includes('카우치')), 'sofa is one straight row');
assert.equal(PLAN.parts.filter(p=>p.name.endsWith('모듈 베이스')).length, 4);
assert(PLAN.parts.some(p=>p.name.startsWith('커피 머신 브레빌 오라클 터치')) && PLAN.parts.some(p=>p.name.startsWith('아르케 카보네이터 3')));
assert(PLAN.parts.some(p=>p.name.startsWith('LG 워시타워 세탁기') && p.mat==='washer') && PLAN.parts.some(p=>p.name.startsWith('LG 워시타워 건조기') && p.mat==='washerTop'));
assert(!options.washTower, 'WashTower colour is fixed: nature green washer, nature beige dryer');
{ const tv = PLAN.parts.find(p=>p.name.startsWith('TV 77인치')), base = PLAN.parts.filter(p=>p.name.endsWith('모듈 베이스'));
  const zs = base.flatMap(p=>[p.p[2]-p.s[2]/2, p.p[2]+p.s[2]/2]); assert(Math.abs((Math.min(...zs)+Math.max(...zs))/2 - tv.p[2]) < 0.01, 'sofa and TV share a centre line'); }
{ const sws = PLAN.parts.filter(p=>p.name.includes(' 스위치 '));
  const jung = sws.filter(p=>p.name.startsWith('융')).map(p=>p.name), appela = sws.filter(p=>p.name.startsWith('르그랑 아펠라')).map(p=>p.name);
  assert(jung.length >= 3 && jung.every(n=>/거실|복도|홀/.test(n)), 'public-area switches are JUNG white');
  assert(appela.length >= 6 && appela.every(n=>!/거실|복도|홀/.test(n.split('·').slice(-1)[0]) || /욕실/.test(n)), 'room, entrance and kitchen switches are Legrand Appela white');
  for (const n of ['조리 공간 맞은편 창가 간접등','조리 공간 싱크대 쪽 창가 간접등','주방 통로 창가 간접등','거실 창가 간접등','입구방 창가 단내림 간접등']) assert(PLAN.parts.some(p=>p.name.startsWith(n)), n); }
console.log('OK: lighting plan strips and switch brands by area');
console.log('OK: straight sofa, no blue tables, Breville Oracle, Aarke and LG WashTower');
