import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig(({ mode }) => ({
  plugins: [
    sveltekit(),
    mode === 'analyze' && visualizer({ open: true, filename: 'dist/bundle-stats.html', gzipSize: true }),
  ].filter(Boolean),
}));
