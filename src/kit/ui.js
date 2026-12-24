// 조립 화면의 글과 버튼
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const icon = {
  back: '<path d="M14.5 5 8 12l6.5 7"/>', fwd: '<path d="M9.5 5 16 12l-6.5 7"/>',
  view: '<path d="M4 9V4.5h4.5M20 9V4.5h-4.5M4 15v4.5h4.5M20 15v4.5h-4.5"/><circle cx="12" cy="12" r="2.6"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icon[k]}</svg>`;

export function buildUI(info, kits) {
  const app = document.getElementById('app'), on = {};
  const others = kits.filter((k) => k.id !== info.id);
  app.append(el(`<div class="stage" id="stage" role="application" aria-label="${info.name} 조립. 판에 있는 부품을 끌어서 방 안 반투명한 자리에 놓습니다."></div>`));
  app.append(el(`<header class="top">
    <a class="back" href="./index.html">${svg('back')}<span>카탈로그</span></a>
    <div class="title"><h1>${info.name}</h1><p id="now" aria-live="polite">부품을 꺼내는 중</p></div>
  </header>`));
  app.append(el(`<button class="recenter" id="recenter" type="button" hidden>${svg('view')}<span>시점 맞추기</span></button>`));
  app.append(el(`<section class="bar" aria-label="조립 도구" hidden>
    <div class="pager" id="pager">
      <button type="button" id="prev" aria-label="이전 판">${svg('back')}</button>
      <p><b id="sheet">판 1</b><span id="left"></span></p>
      <button type="button" id="next" aria-label="다음 판">${svg('fwd')}</button>
    </div>
    <div class="progress" id="progress"><span id="count">0 / 0</span><i><i id="fill"></i></i></div>
    <div class="play" id="playbox" hidden><button type="button" id="play">멈춤</button><input id="scrub" type="range" min="0" max="1000" value="0" aria-label="조립 진행도"></div>
    <div class="tools">
      <button type="button" id="hint">힌트</button>
      <button type="button" id="auto" aria-pressed="false">자동 조립</button>
      <button type="button" id="spin" aria-pressed="false">돌려 보기</button>
      <button type="button" id="reset">처음부터</button>
    </div>
    <div class="more" id="more" hidden>${others.map((k) => `<a href="./${k.page}">${k.name}</a>`).join('')}</div>
  </section>`));
  app.append(el('<div class="load" id="load"><i><i></i></i><p>부품을 꺼내는 중이에요</p></div>'));
  const $ = (id) => document.getElementById(id), bar = app.querySelector('.bar'), top = app.querySelector('.top');
  const fire = (k, v) => on[k]?.(v);
  for (const id of ['prev', 'next', 'hint', 'reset', 'recenter', 'play']) $(id).addEventListener('click', () => fire(id));
  $('auto').addEventListener('click', () => fire('mode', $('auto').getAttribute('aria-pressed') === 'true' ? 'manual' : 'auto'));
  $('spin').addEventListener('click', () => { const v = $('spin').getAttribute('aria-pressed') !== 'true'; $('spin').setAttribute('aria-pressed', v); fire('spin', v); });
  $('scrub').addEventListener('input', () => fire('scrub', Number($('scrub').value) / 1000));
  let text = '';
  return {
    stage: $('stage'),
    on: (k, f) => { on[k] = f; },
    say(t, warn) { if (t !== text) { $('now').textContent = t; text = t; } $('now').classList.toggle('warn', !!warn); },
    loading(p) { $('load').querySelector('i i').style.width = `${Math.round(p * 100)}%`; },
    failed() { $('load').innerHTML = '<p>부품을 불러오지 못했어요. 인터넷을 확인하고 새로 고쳐 주세요.</p>'; },
    ready() { $('load').remove(); },
    night(v) { app.classList.toggle('night', v); },
    recenter(show) { $('recenter').hidden = !show; },
    spin(v) { $('spin').setAttribute('aria-pressed', v); },
    insets() { const h = app.clientHeight, b = bar.hidden ? 120 : h - bar.offsetTop; return { top: top.offsetHeight + top.offsetTop + 6, bottom: b + 8, side: Math.min(28, app.clientWidth * 0.03) }; },
    sync(s) {
      const first = bar.hidden; bar.hidden = false; void first;
      const auto = s.mode === 'auto';
      bar.classList.toggle('done', s.done);
      $('auto').setAttribute('aria-pressed', auto); $('auto').textContent = auto ? '직접 조립' : '자동 조립';
      $('pager').hidden = auto || s.done; $('progress').hidden = auto; $('playbox').hidden = !auto; $('hint').hidden = auto || s.done;
      $('auto').hidden = s.done; $('spin').hidden = !s.done && !auto; $('more').hidden = !s.done;
      $('sheet').textContent = `판 ${s.sheet + 1}`; $('left').textContent = s.left ? `${s.sheets}장 중 · 부품 ${s.left}개` : `${s.sheets}장 중 · 다 썼어요`;
      $('count').textContent = `${s.placed} / ${s.total}`; $('fill').style.width = `${(s.placed / s.total) * 100}%`;
      $('play').textContent = s.playing ? '멈춤' : '재생';
      if (document.activeElement !== $('scrub') || s.playing) $('scrub').value = String(Math.round(s.k * 1000));
      $('reset').textContent = s.done ? '다시 조립' : '처음부터';
    },
  };
}
