import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const page = (f) => resolve(__dirname, f);
// base: './' 로 두면 GitHub Pages 같은 하위 경로에서도 그대로 동작합니다.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022', // 조립 화면이 최상위 await를 씀 (iOS 15 이상)
    rollupOptions: {
      input: {
        catalog: page('index.html'),
        christmas: page('christmas.html'),
        greenhouse: page('greenhouse.html'),
        house: page('house.html'),
        room: page('room.html'),
      },
    },
  },
});
