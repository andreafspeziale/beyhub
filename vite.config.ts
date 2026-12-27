import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { pageMetadata, pages } from './src/constants/pages';

// Link previews read the HTML response without starting React.
function pageHtml(template: string, pathname: string) {
  const meta = pageMetadata(pathname);
  return template.replace(/{{(title|description|url|robots)}}/g, (_, key: keyof typeof meta) =>
    meta[key].replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;'),
  );
}

const pageHtmlPlugin: Plugin = {
  name: 'beyhub-pages',
  enforce: 'post',
  transformIndexHtml(html, { server, originalUrl }) {
    if (server) {
      return pageHtml(html, originalUrl?.split('?')[0] ?? '/');
    }
  },
  generateBundle(_, bundle) {
    const index = bundle['index.html'];
    if (index?.type !== 'asset' || typeof index.source !== 'string') {
      this.error('Missing built index.html');
    }
    const template = index.source;
    for (const route of [...pages.map((page) => page.path), '/404']) {
      this.emitFile({
        type: 'asset',
        fileName: `${route.slice(1)}.html`,
        source: pageHtml(template, route),
      });
    }
    index.source = pageHtml(template, '/');
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), pageHtmlPlugin],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
