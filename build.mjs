import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const out = process.argv[2];
const r = await build({ entryPoints: ['src/3d.ts'], bundle: true, minify: true, format: 'esm', write: false, loader: { '.jpg': 'dataurl' }, target: 'es2022' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
writeFileSync(out, readFileSync('template.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('built', out, (js.length/1024).toFixed(0)+'KB js');
