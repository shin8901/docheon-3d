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
assert.equal(PLAN.parts.filter(p=>p.name.includes('사비석') && p.mat==='stone').length,2);
assert.equal(options.film.initial,'mikado');
for(const view of ['sofa','cabinet','bar','prep']) assert(PLAN.views[view]);
console.log('OK: TV wall, stone base, upper cabinets, films and camera presets');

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
  ['입구방 문','서재 2 문','안방 슬라이딩 도어']);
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
assert(Math.abs(mirror.s[2] - (790-573)/114.8) < 1e-6, 'mirror spans the whole front wall');
const wallFace = leftWall.from[1] - leftWall.t/2;
assert(named('파우더룸 니치 매립 선반').every(s=>s.p[2]-s.s[2]/2 >= wallFace-1e-6), 'shelves sit inside the wall');
assert(!PLAN.parts.some(p=>p.name.includes('거울 가벽')));
assert(!PLAN.parts.some(p=>/파우더룸 (선반 칸막이|왼쪽 기둥|니치 세로판)/.test(p.name)));
assert(named('파우더룸 니치 매립 선반').every(s=>s.mat==='steel'));
const cab = PLAN.parts.find(p=>p.name.startsWith('파우더룸 하부장'));
assert(Math.abs(cab.p[2]-cab.s[2]/2 - mirror.p[2]+mirror.s[2]/2) < 1e-6, 'vanity and mirror start at the same wall');
assert.equal(named('스타일러 (600 × 605 × 1,960, 샌드베이지)').length, 1);
console.log('OK: powder room 2x2 drawers, wall shelves and hall styler');
