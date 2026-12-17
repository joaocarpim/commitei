import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2020', assetsInlineLimit: 0, rollupOptions: { input: { main: 'index.html', privacidade: 'privacidade.html' } } },
  test: { environment: 'node' },
});
