// wrangler dev로 dist를 띄우고, 페이지마다 200인지, 페이지가 부르는 파일과 모델·그림이 모두 있는지 확인합니다.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';

const origin = 'http://127.0.0.1:8787';
const server = spawn('npx', ['wrangler', 'dev', '--port', '8787', '--ip', '127.0.0.1'], { stdio: 'inherit', detached: true });
let failed = 0;

async function open(url) {
  const res = await fetch(url);
  const body = await res.text();
  if (!res.ok) failed++;
  console.log(res.status, url, res.url === url ? '' : `→ ${res.url}`);
  return { url: res.url, body };
}

try {
  for (let i = 0; ; i++) {
    if (await fetch(origin).then(() => true, () => false)) break;
    if (i === 60) throw new Error('wrangler dev가 뜨지 않음');
    await new Promise((r) => setTimeout(r, 1000));
  }
  const pages = readdirSync('dist').filter((f) => f.endsWith('.html'));
  const files = new Set();
  for (const path of ['', ...pages]) {
    const { url, body } = await open(`${origin}/${path}`);
    // 옮겨진 뒤의 주소를 기준으로 상대 경로를 풀어야 실제 브라우저와 같습니다
    for (const [, ref] of body.matchAll(/(?:src|href)="(\.[^"]+)"/g)) files.add(new URL(ref, url).href);
    for (const dir of ['models', 'catalog']) for (const f of readdirSync(`dist/${dir}`)) files.add(new URL(`./${dir}/${f}`, url).href);
  }
  for (const f of files) await open(f);
} finally {
  process.kill(-server.pid);
}
console.log(failed ? `${failed}개가 열리지 않음` : '모두 열림');
process.exit(failed ? 1 : 0);
