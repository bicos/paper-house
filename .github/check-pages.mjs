// dist를 두 방식으로 띄워, 페이지와 페이지가 부르는 파일, 모델, 그림이 모두 열리는지 확인합니다.
// - Cloudflare: wrangler dev, 주소는 /
// - GitHub Pages: 하위 경로 /paper-house/
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';

let failed = 0;

async function open(url) {
  const res = await fetch(url);
  const body = await res.text();
  if (!res.ok) failed++;
  console.log(res.status, url, res.url === url ? '' : `→ ${res.url}`);
  return { url: res.url, body };
}

async function check(root) {
  const files = new Set();
  for (const page of ['', ...readdirSync('dist').filter((f) => f.endsWith('.html'))]) {
    const { url, body } = await open(root + page);
    // 옮겨진 뒤의 주소를 기준으로 상대 경로를 풀어야 실제 브라우저와 같습니다
    for (const [, ref] of body.matchAll(/(?:src|href)="(\.[^"]+)"/g)) files.add(new URL(ref, url).href);
    for (const dir of ['models', 'catalog']) for (const f of readdirSync(`dist/${dir}`)) files.add(new URL(`./${dir}/${f}`, url).href);
  }
  for (const f of files) await open(f);
}

const pages = createServer((req, res) => {
  const path = req.url.replace(/\/$/, '/index.html');
  try {
    if (!path.startsWith('/paper-house/')) throw new Error();
    res.end(readFileSync(`dist/${path.slice('/paper-house/'.length)}`));
  } catch {
    res.writeHead(404).end();
  }
}).listen(8788, '127.0.0.1');
const cloudflare = spawn('npx', ['wrangler', 'dev', '--port', '8787', '--ip', '127.0.0.1'], { stdio: 'inherit', detached: true });

try {
  for (let i = 0; !(await fetch('http://127.0.0.1:8787/').then(() => true, () => false)); i++) {
    if (i === 60) throw new Error('wrangler dev가 뜨지 않음');
    await new Promise((r) => setTimeout(r, 1000));
  }
  await check('http://127.0.0.1:8787/');
  await check('http://127.0.0.1:8788/paper-house/');
} finally {
  process.kill(-cloudflare.pid);
  pages.close();
}
console.log(failed ? `${failed}개가 열리지 않음` : '모두 열림');
process.exit(failed ? 1 : 0);
