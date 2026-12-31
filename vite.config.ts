import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
export default defineConfig({ root: 'app', base: './', plugins: [react()], build: { outDir: '../dist/sheet', emptyOutDir: true, rolldownOptions: { input: 'app/sheet.html' } } });
