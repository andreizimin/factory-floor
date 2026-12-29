import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { stageName } from './deploy/hosting';

/** Counts visits, on the production page only. */
// @spec BOARD-050
const visits: Plugin = {
  name: 'visits',
  transformIndexHtml: () =>
    process.env['VITE_STAGE'] === 'production'
      ? [{ tag: 'script', attrs: { defer: true, src: 'https://cloud.umami.is/script.js', 'data-website-id': '743c516f-8c6d-4584-9f2a-72a062108294' }, injectTo: 'head' }]
      : [],
};

/** Puts the stage's name before the page's title. */
// @spec HOST-004
const title: Plugin = {
  name: 'title',
  transformIndexHtml: (html) => {
    const name = stageName(process.env['VITE_STAGE']);
    return name ? html.replace('<title>', () => `<title>${name} `) : html;
  },
};

export default defineConfig({
  plugins: [visits, title],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { include: ['src/**/*.test.ts', 'deploy/**/*.test.ts'] },
});
