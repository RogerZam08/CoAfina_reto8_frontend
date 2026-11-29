#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);

const BASE_URL = (process.env.BASE_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');

const ROUTES = [
  '/',
  '/home',
  '/map',
  '/collection',
  '/timeline',
  '/games',
  '/museums',
  '/colofon',
  '/derechos-de-autor',
  '/privacidad',
  '/aviso-legal',
];

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 1000, isMobile: false, hasTouch: false },
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
];

function findLocalChromiumExecutable() {
  if (process.env.BROWSER_PATH && existsSync(process.env.BROWSER_PATH)) {
    return process.env.BROWSER_PATH;
  }
  const cacheRoot = path.join(os.homedir(), '.cache', 'ms-playwright');
  const candidates = [
    path.join(cacheRoot, 'chromium-1243', 'chrome-linux64', 'chrome'),
    path.join(cacheRoot, 'chromium_headless_shell-1243', 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
  ];
  return candidates.find((p) => existsSync(p));
}

function resolveFromNpxOrNodePath(name) {
  const candidates = [];
  if (process.env.NODE_PATH) {
    for (const dir of process.env.NODE_PATH.split(path.delimiter)) {
      if (dir) candidates.push(path.join(dir, name));
    }
  }
  for (const binDir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (binDir.endsWith(`${path.sep}node_modules${path.sep}.bin`)) {
      candidates.push(path.join(path.dirname(binDir), name));
    }
  }
  for (const candidate of candidates) {
    if (!existsSync(candidate)) continue;
    try {
      return require(candidate);
    } catch {
      // Try next candidate
    }
  }
  return null;
}

async function loadPlaywright() {
  const names = ['playwright', 'playwright-core'];
  for (const name of names) {
    try {
      return require(name);
    } catch {
      // Try next resolver path
    }
    const resolved = resolveFromNpxOrNodePath(name);
    if (resolved) return resolved;
  }
  try {
    return await import('playwright');
  } catch {
    return null;
  }
}

async function run() {
  const pw = await loadPlaywright();
  if (!pw?.chromium) {
    console.error(
      'Playwright npm package was not found locally (intentional: kept out of package.json). Run with a global/npx Playwright installation.'
    );
    process.exit(2);
  }

  const executablePath = findLocalChromiumExecutable();
  const browser = await pw.chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });

  try {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
      });
      const page = await context.newPage();
      const pageErrors = [];
      const consoleErrors = [];
      const badAssetResponses = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        const url = res.url();
        if (!url.startsWith(BASE_URL)) return;
        const isApiPath = new URL(url).pathname.startsWith('/api/');
        if (isApiPath && process.env.REQUIRE_API !== '1') return;
        if (res.status() >= 400) {
          badAssetResponses.push(`${res.status()} ${url}`);
        }
      });
      page.on('console', (msg) => {
        if (msg.type() !== 'error') return;
        const text = msg.text();
        // Standalone preview runs without a live backend naturally hit 404/502 on /api/ fallback checks.
        if (
          process.env.REQUIRE_API !== '1' &&
          /Failed to load resource: the server responded with a status of (404|502)/.test(text)
        ) {
          return;
        }
        consoleErrors.push(text);
      });

      for (const route of ROUTES) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('main, [data-testid="door-canvas"], #root > *', { timeout: 10000 });
        await page.waitForTimeout(200);

        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        assert.ok(
          overflow.scrollWidth <= overflow.innerWidth + 1,
          `${vp.name} ${route}: horizontal overflow ${overflow.scrollWidth} > ${overflow.innerWidth}`
        );

        if (route === '/timeline') {
          await page.waitForSelector('[data-testid="timeline-methodology-note"]');
        }

        if (route === '/games') {
          await page.waitForSelector('[data-testid="geocultura"]');
          await page.waitForSelector('#mas-juegos');
          await page.waitForSelector('[data-testid="visual-games-section"]');
          await page.click('[data-testid="visual-launch-memorama"]');
          await page.waitForSelector('[data-testid="visual-difficulty-easy"]');
          await page.click('[data-testid="visual-difficulty-easy"]');
          await page.waitForSelector('[data-testid="memorama-board"]');
          const firstCard = page.locator('[data-testid="memorama-board"] button').first();
          await firstCard.click();
          assert.equal(await firstCard.getAttribute('aria-pressed'), 'true');
        }
      }

      // Verify ES -> EN -> ES language toggle on interior route
      await page.goto(`${BASE_URL}/home`, { waitUntil: 'domcontentloaded' });
      const langSwitch = page.locator('[data-testid="footer-lang-switch"]');
      await langSwitch.waitFor();
      await langSwitch.locator('button[lang="en"]').click();
      await page.waitForFunction(() => document.documentElement.lang === 'en');
      await langSwitch.locator('button[lang="es"]').click();
      await page.waitForFunction(() => document.documentElement.lang === 'es');

      assert.deepEqual(pageErrors, [], `${vp.name} page errors: ${pageErrors.join('; ')}`);
      assert.deepEqual(badAssetResponses, [], `${vp.name} bad responses: ${badAssetResponses.join('; ')}`);
      assert.deepEqual(consoleErrors, [], `${vp.name} console errors: ${consoleErrors.join('; ')}`);
      console.log(`${vp.name} (${vp.width}x${vp.height}): ${ROUTES.length} routes, games start, ES/EN toggle PASS`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
