import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// base: './' 로 두면 GitHub Pages 같은 하위 경로에서도 그대로 동작합니다.
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        laser: resolve(__dirname, 'index.html'),
        greenhouse: resolve(__dirname, 'greenhouse.html'),
        room: resolve(__dirname, 'room.html'),
        cube: resolve(__dirname, 'cube.html'),
      },
    },
  },
});
