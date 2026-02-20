import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { copyFileSync, existsSync, mkdirSync } from 'fs';

export default defineConfig({
  plugins: [
    svelte(),
    {
      closeBundle() {
        if (!existsSync('dist')) mkdirSync('dist');
        copyFileSync('manifest.json', 'dist/manifest.json');
        copyFileSync('src/background.js', 'dist/background.js');
        copyFileSync('src/content.css', 'dist/content.css');
      }
    }
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: { content: 'src/content.js' },
      output: {
        entryFileNames: '[name].js',
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
    cssCodeSplit: false,
  },
});