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
