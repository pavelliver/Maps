import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
/** `vite build` builds the game; `--mode sheet` the contact sheet and `--mode preview` the round and `--mode table` the whole game without a server. */
export default defineConfig(({ mode }) => {
  const page = mode === 'sheet' || mode === 'preview' || mode === 'table' ? mode : 'index';
  return { root: 'app', base: page === 'index' ? '/' : './', plugins: [react()], build: { outDir: page === 'index' ? '../dist/app' : `../dist/${page}`, emptyOutDir: true, chunkSizeWarningLimit: 900, rolldownOptions: { input: `app/${page}.html` } } };
});
