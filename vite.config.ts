import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        project: resolve(__dirname, 'project.html'),
        studio: resolve(__dirname, 'studio.html'),
        print: resolve(__dirname, 'print.html'),
      },
    },
  },
});
