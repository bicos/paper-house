import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// base: './' 로 두면 GitHub Pages 같은 하위 경로에서도 그대로 동작합니다.
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        room: resolve(__dirname, 'index.html'),
        cube: resolve(__dirname, 'cube.html'),
      },
    },
  },
});
