import { createServer } from 'node:http';
import { readFileSync, watch, existsSync } from 'node:fs';
import { spawnSync, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const host = '127.0.0.1';
let port = 5173;
let version = Date.now();
let page;
function buildPage() {
  if (!existsSync('node_modules/esbuild') || !existsSync('node_modules/three')) {
    console.warn('저장된 3D를 표시합니다. 소스 편집은 Ctrl+C 후 npm ci를 실행하고 다시 시작하세요.');
  } else {
    const result = spawnSync(process.execPath, ['build.mjs', 'index.html'], {stdio:'inherit'});
    if (result.status !== 0) {
      console.error('빌드 실패 · 오류를 고치고 저장하면 다시 시도합니다.');
      if (page) return;
    }
  }
  page = readFileSync('index.html', 'utf8');
  version++;
}
buildPage();
let timer;
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(buildPage, 200);
}
watch('src', { recursive: true }, schedule);
watch('.', (_,name) => { if (name === 'template.html') schedule(); });

const server = createServer((req,res) => {
  res.setHeader('Cache-Control','no-store');
  if (req.headers.host !== host + ':' + port && req.headers.host !== 'localhost:' + port) {
    res.writeHead(403).end(); return;
  }
  const path = req.url.split('?')[0];
  if (path === '/version') { res.end(String(version)); return; }
  if (path === '/guide.html') { res.setHeader('Content-Type','text/html; charset=utf-8'); res.end(readFileSync('guide.html')); return; }
  if (path !== '/' && path !== '/index.html') { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type','text/html; charset=utf-8');
  const reload = `<script>setInterval(async()=>{try{const r=await fetch('/version'); if(r.ok && await r.text()!=='${version}') location.reload()}catch{}},1200)</script>`;
  res.end(page.replace('</body>', reload + '</body>'));
});
server.on('error', err => {
  if (err.code === 'EADDRINUSE' && port < 5190) server.listen(++port, host);
  else throw err;
});
server.on('listening', () => {
  const url = 'http://' + host + ':' + port + '/';
  console.log('\n동천 3D  ' + url + '\n터미널을 열어 두세요. 종료는 Ctrl+C입니다.\n');
  if (process.platform === 'darwin' && process.env.BROWSER !== 'none') {
    execFile('open',[url],err => { if (err) console.warn('브라우저에서 위 주소를 열어 주세요.'); });
  }
});
server.listen(port,host);
