import { chromium } from 'playwright';
const job = process.argv[2], url = 'http://localhost:4173/';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const PHONE = { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const DESK = { viewport: { width: 1360, height: 820 } };
async function open(opt, page, dpr) {
  const c = await b.newContext({ ...opt, deviceScaleFactor: dpr }), p = await c.newPage();
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log('console', m.type(), m.text().slice(0, 300)); });
  p.on('pageerror', (e) => console.log('pageerror', e.stack));
  await p.goto(url + page);
  return p;
}
const ready = (p) => p.waitForFunction(() => window.kit && !document.getElementById('load'), null, { timeout: 120000 });
const wait = (p, ms) => p.waitForTimeout(ms);
const shot = async (p, n) => { await p.screenshot({ path: `out/${n}.png`, timeout: 90000 }); console.log('shot', n); };
if (job === 'catalog') {
  for (const [n, o, d] of [['phone', PHONE, 2], ['desk', DESK, 1]]) {
    const p = await open(o, 'index.html', d); await wait(p, 2500);
    await shot(p, `catalog-${n}`); await p.screenshot({ path: `out/catalog-${n}-full.png`, fullPage: true });
    console.log(n, await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, links: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')) })));
    await p.click('a.kit'); await ready(p); console.log('clicked to', p.url()); await p.click('.back'); await p.waitForSelector('a.kit'); console.log('back to', p.url());
  }
} else {
  const [id, mode, from = '0', to = '99'] = job.split('-');
  if (mode === 'phone' || mode === 'desk') {
    const p = await open(mode === 'phone' ? PHONE : DESK, `${id}.html`, mode === 'phone' ? 2 : 1);
    await ready(p); await wait(p, 5000); await shot(p, `${job}-0-start`);
    console.log(JSON.stringify(await p.evaluate(() => ({ info: { ...window.kit.info() }, sheets: window.kit.kit.sheets.length }))));
    if (id === 'house') { await p.evaluate(() => window.kit.finish(19)); await wait(p, 9000); await shot(p, `${job}-1b-upstairs`); await p.evaluate(() => window.kit.setMode('manual')); }
    await p.evaluate((n) => window.kit.finish(n), id === 'house' ? 9 : 7); await wait(p, 9000); await shot(p, `${job}-1-half`);
    if (mode === 'phone') { await p.evaluate(() => document.getElementById('hint').click()); await wait(p, 1500); await shot(p, `${job}-2-hint`); }
    await p.evaluate(() => window.kit.finish()); await p.waitForFunction(() => window.kit.glow() >= 1, null, { timeout: 90000 }); await wait(p, 9000); await shot(p, `${job}-3-done`);
    console.log(JSON.stringify(await p.evaluate(() => ({ ...window.kit.info() }))));
  } else {
    // 진짜 손가락처럼 끌어서 16개 전부 끼우기
    for (const touch of [mode === 'touch']) {
      const p = await open(touch ? PHONE : DESK, `${id}.html`, 1), cdp = await p.context().newCDPSession(p);
      await ready(p); await wait(p, 1500);
      const ids = (await p.evaluate(() => window.kit.kit.parts.map((q) => q.id))).slice(+from, +to);
      if (+from) await p.evaluate((n) => window.kit.finish(n), +from);
      let ok = 0;
      for (const part of ids) {
        for (let tries = 0; tries < 3; tries++) {
          await p.waitForFunction((k) => { const q = window.kit.kit.part(k); return q.placed || (q.sheet.show === 1 && window.kit.kit.isReady(q)); }, part, { timeout: 25000 }).catch(() => {});
          await wait(p, 500);
          const w = await p.evaluate((k) => window.kit.where(k), part);
          if (w.placed) break;
          const [x0, y0] = w.grab, [x1, y1] = [w.end[0], w.end[1] + (touch ? 62 : 0)], N = 7;
          const send = (type, x, y) => (touch ? cdp.send('Input.dispatchTouchEvent', { type: { d: 'touchStart', m: 'touchMove', u: 'touchEnd' }[type], touchPoints: type === 'u' ? [] : [{ x, y }] }) : type === 'd' ? p.mouse.move(x, y).then(() => p.mouse.down()) : type === 'm' ? p.mouse.move(x, y) : p.mouse.up());
          await send('d', x0, y0);
          for (let i = 1; i <= N; i++) { await send('m', x0 + ((x1 - x0) * i) / N, y0 + ((y1 - y0) * i) / N); await wait(p, 90); }
          if (part === ids[3] && tries === 0) await shot(p, `${job}-drag`);
          await wait(p, 1100); await send('u', x1, y1); await p.waitForFunction((k) => window.kit.kit.part(k).placed || /가까이/.test(document.getElementById('now').textContent), part, { timeout: 9000 }).catch(() => {});
          const done = await p.evaluate((k) => window.kit.kit.part(k).placed, part);
          console.log(touch ? 'touch' : 'mouse', part, done ? 'placed' : `miss (${JSON.stringify(w)} msg ${await p.textContent('#now')})`);
          if (done) break;
        }
        ok += await p.evaluate((k) => (window.kit.kit.part(k).placed ? 1 : 0), part);
      }
      console.log(`RESULT ${job} ${ok}/${ids.length}`, await p.textContent('#now'));
      await wait(p, 6000); await shot(p, `${job}-end`);
      await p.close();
    }
  }
}
await b.close();
