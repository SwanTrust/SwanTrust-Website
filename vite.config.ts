import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function preloadCriticalFontsPlugin(): Plugin {
  return {
    name: 'preload-critical-fonts',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      if (!ctx.bundle) {
        return html;
      }
      const criticalFonts = Object.keys(ctx.bundle).filter(
        (fileName) =>
          fileName.endsWith('.woff2') &&
          (fileName.includes('fraunces-latin-opsz-normal') ||
            fileName.includes('public-sans-latin-wght-normal')),
      );
      if (criticalFonts.length === 0) {
        return html;
      }
      const tags = criticalFonts.map((fileName) => ({
        tag: 'link',
        attrs: {
          rel: 'preload',
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
          href: `./${fileName}`,
        },
        injectTo: 'head' as const,
      }));
      return { html, tags };
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), preloadCriticalFontsPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
