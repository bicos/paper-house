// 첫 화면: 키트를 골라 조립하러 가는 카탈로그
import { KITS } from '../kits.js';

const base = import.meta.env.BASE_URL;
document.getElementById('kits').innerHTML = KITS.map((k, i) => `
  <a class="kit ${k.id}" href="./${k.page}">
    <span class="scene"><img src="${base}catalog/${k.id}.webp" width="1200" height="1000" alt="${k.name}을 다 조립한 모습" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></span>
    <span class="sheets" aria-hidden="true">${[1, 2, 3].map((n) => `<img src="${base}catalog/${k.id}-${n}.webp" width="420" height="300" alt="" loading="lazy">`).join('')}</span>
    <span class="words">
      <strong>${k.name}</strong>
      <span class="note">${k.note}</span>
      <span class="go"><span>부품 ${k.parts}개</span><b>조립하기</b></span>
    </span>
  </a>`).join('');
