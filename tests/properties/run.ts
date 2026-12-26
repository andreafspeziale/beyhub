import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { statsCatalogue } from '../fixtures';

// Serve a fresh build on loopback only. Keep optional GPU support out of UI exploration.
const port = 4179;
const server = await preview({
  preview: { host: '127.0.0.1', port, strictPort: true },
  plugins: [
    {
      name: 'stats-catalogue',
      configurePreviewServer({ middlewares }) {
        middlewares.use('/data/beyblades.json', (_request, response) => {
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify(statsCatalogue));
        });
      },
    },
  ],
});

try {
  mkdirSync('bombadil-results', { recursive: true });
  const args = [
    'browser',
    'test',
    `http://127.0.0.1:${port}/compose`,
    'tests/properties/catalogue.ts',
    '--headless',
    '--no-screenshots',
    '--exit-on-violation',
    '--time-limit',
    process.argv[2] ?? '1m',
    '--output-path',
    'bombadil-results/catalogue.bin',
    '--output-path-overwrite',
  ];
  // Hosted Ubuntu runners restrict the user namespaces Chromium needs.
  if (process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux') {
    args.push('--no-sandbox');
  }
  const test = spawn('bombadil', args, {
    env: { ...process.env, CHROME: chromium.executablePath() },
    stdio: 'inherit',
  });
  const [code] = await once(test, 'exit');
  process.exitCode = code ?? 1;
} finally {
  await server.close();
}
