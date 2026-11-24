import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// Controller integration with real browser DOM and mocked host services/media.
// Native React component behavior and versioned layouts have separate tests.
const require = createRequire(import.meta.url);
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(project, '../client-lifecycle-results');
await fs.mkdir(path.join(out, 'temp'), { recursive: true });
process.env.TEMP = process.env.TMP = path.join(out, 'temp');
const { chromium } = require(process.env.XIAOMU_PLAYWRIGHT_MODULE ||
  'C:/Users/Administrator/AppData/Local/OpenAI/Codex/runtimes/cua_node/23b8c1efed953688/bin/node_modules/playwright');
const [client, details, conversation, skin, surfaces] = await Promise.all([
  'client.js', 'details.js', 'conversation.js', 'skin.css', 'surfaces.css',
].map(name => fs.readFile(path.join(project, 'src', name), 'utf8')));
const assets = { idle: '', reading: '', thinking: '', poster: '', background: '', opening: '' };
const code = client.replace('__XIAOMU_BUNDLE__', JSON.stringify({ tokens: {}, css: skin + '\n' + surfaces, assets }))
  .replace('__XIAOMU_DETAILS__', details.trim())
  .replace('__XIAOMU_CONVERSATION__', '(function(ctx, React, options) { window.fixtureOptions = options; return (' + conversation.trim() + ')(ctx, React, options); })');

test('native and legacy background controllers preserve the composer through lifecycle transitions', async t => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.XIAOMU_CHROMIUM_PATH ||
    'C:/Users/Administrator/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe' });
  const report = { boundary: 'Real controller and contribution constructors with mocked slots, React descriptors and media; no DSH process or model calls.', cases: [] };
  try {
    for (const mode of ['legacy-then-native', 'native']) await t.test(mode, async () => {
      const context = await browser.newContext();
      let externalRequests = 0;
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await context.route('**/*', route => {
        if (route.request().url() === 'http://skin-test.invalid/') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><head><meta charset="utf-8"></head><body><div data-phase="hero" style="width:800px;height:400px"><textarea id="draft">原有草稿</textarea><button id="native">原生按钮</button></div></body></html>' });
        externalRequests++; return route.abort();
      });
      try {
        await page.goto('http://skin-test.invalid/');
        await page.evaluate(({ source, mode }) => {
          const metrics = window.fixtureMetrics = { plays: 0, pauses: 0, loads: 0, raf: 0, tokens: 0, releases: 0, nativeClicks: 0 };
          HTMLMediaElement.prototype.play = function () { this.fixturePlaying = true; metrics.plays++; return Promise.resolve(); };
          HTMLMediaElement.prototype.pause = function () { this.fixturePlaying = false; metrics.pauses++; };
          HTMLMediaElement.prototype.load = function () { metrics.loads++; };
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = callback => raf(time => { metrics.raf++; callback(time); });
          localStorage.setItem('dsh-xiaomu-skin:appearance:v1', JSON.stringify({ enabled: false }));
          window.fixtureDraft = document.querySelector('#draft');
          document.querySelector('#native').addEventListener('click', () => metrics.nativeClicks++);
          const definitions = new Set(['settings.section', 'sidebar.footer.action', 'sidebar.brand.mark', 'sidebar.brand.name', 'conversation.hero.brand.mark', 'conversation.input.dock']);
          if (mode === 'native') definitions.add('conversation.hero.frame');
          const components = new Map(), injections = [], effects = [];
          const React = {
            Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
            useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
            useEffect() {}, useRef: current => ({ current }),
          };
          window.__ModuleLoader__ = { load: ({ factory }) => { window.fixturePlugin = factory(() => React); } };
          (0, eval)(source);
          const ctx = {
            theme: { overrideTokens() { metrics.tokens++; return () => metrics.releases++; } },
            slots: {
              inject(name, callback) {
                const item = { name, callback, stop: null, removed: false }; injections.push(item);
                if (definitions.has(name)) item.stop = callback();
                return () => { if (item.removed) return; item.removed = true; item.stop?.(); };
              },
              register({ name }, component) { components.set(name, component); return () => { if (components.get(name) === component) components.delete(name); }; },
            },
            effect(callback) { effects.push(callback()); },
          };
          window.fixturePlugin.apply(ctx);
          const visit = (node, predicate) => {
            if (!node || typeof node !== 'object') return null;
            if (predicate(node)) return node;
            for (const child of node.children || []) { const found = visit(child, predicate); if (found) return found; }
            return null;
          };
          const appearance = () => components.get('settings.section')();
          window.fixtureToggle = (label, checked) => visit(appearance(), node => node.props['aria-label'] === label).props.onChange({ target: { checked } });
          window.fixtureOpening = () => visit(appearance(), node => node.type === 'button' && node.children.includes('播放片头')).props.onClick();
          window.fixtureEnableNative = () => {
            definitions.add('conversation.hero.frame');
            for (const item of injections) if (item.name === 'conversation.hero.frame' && !item.stop && !item.removed) item.stop = item.callback();
          };
          window.fixtureDispose = () => { effects.reverse().forEach(stop => stop?.()); injections.reverse().forEach(item => { if (!item.removed) { item.removed = true; item.stop?.(); } }); };
        }, { source: code, mode });
        const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await page.evaluate(() => window.fixtureToggle('小睦皮肤', true));
        await settle();
        assert.equal(await page.locator('.xm-scene').count(), mode === 'native' ? 0 : 1);
        await page.evaluate(() => {
          window.fixtureMetrics.composerNotifications = 0;
          window.fixtureStopComposer = window.fixtureOptions.subscribeComposerState(() => window.fixtureMetrics.composerNotifications++);
          window.fixtureDraft.readOnly = true;
        });
        await settle();
        assert.ok(await page.evaluate(() => window.fixtureMetrics.composerNotifications > 0), 'Native readonly attributes notify the optional shortcut component.');
        const notifications = await page.evaluate(() => window.fixtureMetrics.composerNotifications);
        await page.evaluate(() => window.fixtureDraft.remove());
        await settle();
        assert.ok((await page.evaluate(() => window.fixtureMetrics.composerNotifications)) > notifications, 'Removed native editors notify without polling.');
        await page.evaluate(() => { document.querySelector('[data-phase="hero"]').prepend(window.fixtureDraft); window.fixtureDraft.readOnly = false; });
        await settle();
        await page.evaluate(() => window.fixtureEnableNative());
        await settle();
        assert.equal(await page.locator('.xm-scene').count(), 0, 'Legacy scene must be removed when the native frame becomes available.');
        await page.evaluate(() => {
          const owner = document.createElement('div'); owner.className = 'xm-scene'; owner.dataset.xiaomuOwned = 'true'; owner.style.cssText = 'position:relative;width:40px;height:40px';
          const video = document.createElement('video'); video.style.cssText = 'width:40px;height:40px'; owner.append(video); document.body.append(owner);
          window.fixtureNativeVideo = video; window.fixtureReleaseVideo = window.fixtureOptions.registerVideo(video, owner);
          document.querySelector('#draft').focus(); window.fixtureOpening();
        });
        assert.equal(await page.evaluate(() => window.fixtureNativeVideo.fixturePlaying), false, 'Opening pauses all registered backgrounds.');
        await page.getByRole('button', { name: '跳过片头', exact: true }).click();
        assert.equal(await page.evaluate(() => window.fixtureNativeVideo.fixturePlaying), true);
        assert.equal(await page.evaluate(() => document.activeElement === window.fixtureDraft), true);
        await page.evaluate(() => window.fixtureToggle('背景动画', false));
        assert.equal(await page.evaluate(() => window.fixtureNativeVideo.fixturePlaying), false);
        await page.evaluate(() => window.fixtureToggle('背景动画', true));
        await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
        assert.equal(await page.evaluate(() => window.fixtureNativeVideo.fixturePlaying), false);
        await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: false }); document.dispatchEvent(new Event('visibilitychange')); });
        assert.equal(await page.evaluate(() => window.fixtureNativeVideo.fixturePlaying), true);
        await settle();
        const before = await page.evaluate(() => window.fixtureMetrics.raf);
        await page.waitForTimeout(80);
        assert.ok((await page.evaluate(() => window.fixtureMetrics.raf)) - before <= 1, 'No reconciliation loop at idle.');
        await page.evaluate(() => window.fixtureToggle('小睦皮肤', false));
        assert.equal(await page.evaluate(() => window.fixtureNativeVideo.fixturePlaying), false);
        await page.evaluate(() => { window.fixtureStopComposer(); window.fixtureReleaseVideo(); window.fixtureDispose(); document.querySelector('#native').click(); });
        const result = await page.evaluate(() => ({ ...window.fixtureMetrics,
          sameDraft: document.querySelector('#draft') === window.fixtureDraft, draft: window.fixtureDraft.value,
          active: document.documentElement.hasAttribute('data-xiaomu-skin'), styles: document.querySelectorAll('style[data-xiaomu-style]').length,
          playing: window.fixtureNativeVideo.fixturePlaying, openings: document.querySelectorAll('.xm-opening').length,
        }));
        assert.equal(result.sameDraft, true); assert.equal(result.draft, '原有草稿');
        assert.equal(result.nativeClicks, 1); assert.equal(result.tokens, result.releases);
        assert.equal(result.active, false); assert.equal(result.styles, 0); assert.equal(result.openings, 0); assert.equal(result.playing, false);
        assert.equal(externalRequests, 0); assert.deepEqual(errors, []);
        report.cases.push({ mode, ...result, externalRequests, pageErrors: errors });
      } finally { await context.close(); }
    });
    await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  } finally { await browser.close(); }
});
