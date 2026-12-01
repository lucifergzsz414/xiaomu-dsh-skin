import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { TOKENS } from '../src/palette.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.XIAOMU_PLAYWRIGHT_MODULE || 'playwright');
const out = process.env.XIAOMU_MULTI_LAYOUT_OUTPUT || fileURLToPath(new URL('../../evidence/multi-plugin-layout/', import.meta.url));
const temp = path.join(out, 'temp');
await fs.mkdir(temp, { recursive: true });
const [client, details, conversation, skin, surfaces] = await Promise.all(
  ['client.js', 'details.js', 'conversation.js', 'skin.css', 'surfaces.css'].map(name =>
    fs.readFile(new URL('../src/' + name, import.meta.url), 'utf8')));
const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const source = client.replace('__XIAOMU_BUNDLE__', JSON.stringify({
  tokens: TOKENS, css: skin + '\n' + surfaces,
  assets: { idle: pixel, thinking: pixel, reading: pixel, poster: pixel, background: '', opening: '' },
})).replace('__XIAOMU_DETAILS__', details.trim()).replace('__XIAOMU_CONVERSATION__', conversation.trim());

const buttons = (count, kind, role = '') => Array.from({ length: count }, (_, i) =>
  '<button data-third="' + kind + '-' + (i + 1) + '"' + role + '>' + kind + ' ' + (i + 1) + '</button>').join('');
function markup(theme, split) {
  return '<!doctype html><html data-theme="' + theme + '"><head><style>' + [
    '*,*::before,*::after{box-sizing:border-box} body{margin:0;font:14px Arial;color:var(--dsw-alias-label-primary,#333)}',
    '#workspace{display:grid;grid-template-columns:clamp(110px,16vw,204px) minmax(0,1fr)' + (split ? ' 420px' : '') + ';height:100dvh}',
    '#workspace[hidden], #settings[hidden], #plugin-overlays[hidden]{display:none}',
    'aside{display:flex;flex-direction:column;min-height:0;min-width:0;padding:8px;gap:8px;background:var(--dsw-specific-sidebar-fill,#eee)}',
    '.hHd-Xa_root{height:100%} .hHd-Xa_logoRow,.hHd-Xa_newSession{display:flex;align-items:center}',
    '#threads{flex:1;min-height:0;overflow-y:auto}.hHd-Xa_footerActions{display:flex;gap:4px;flex:none}',
    '.hHd-Xa_footerActions [data-third]{flex:0 0 20px;padding-inline:0}',
    '[data-slot="sidebar.footer.action"]{display:contents}',
    'button{cursor:pointer} button,textarea{max-width:100%;min-width:0}',
    '.wSkVaW_root{min-width:0;height:100%;--dsh-composer-side-clearance:16px;background:var(--dsw-alias-bg-base,#fafafa)}',
    '.xm-hero-frame{height:100%} .wSkVaW_composerSeat{width:100%;min-width:0;padding-top:24px}',
    '.wSkVaW_composerHero{width:min(100%,780px);margin-inline:auto}',
    '.pXSMma_headline{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}',
    '.pXSMma_headlineText{font-size:18px} #home-stack{margin-bottom:24px}',
    '.host-dock{display:grid;gap:8px;margin-inline:var(--dsh-composer-side-clearance);min-width:0}',
    '.toolbar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:4px;border:1px solid #99a}',
    '.card{margin:12px var(--dsh-composer-side-clearance);min-width:0;padding:10px;border:1px solid #99a}',
    '.card textarea{width:100%;height:46px}.plugin-rail{padding:8px;border-left:1px solid #999}',
    '.plugin-absolute{position:absolute;z-index:19;right:6px;bottom:6px}',
    '#settings{display:grid;grid-template-columns:minmax(0,1fr);min-height:100dvh;padding:16px}',
    '#settings [role=tablist]{display:flex;flex-wrap:wrap;gap:6px;align-content:start}',
    '.plugin-dialog,.plugin-menu{position:fixed;margin:0;left:auto;max-width:100%;background:var(--dsw-alias-bg-layer-1,#fff);color:inherit}',
    '.plugin-dialog{inset:16px auto auto 16px;width:200px;padding:10px;border:1px solid #789}',
    '.plugin-dialog h2{font-size:14px;line-height:18px;margin:0 0 8px}',
    '.plugin-menu{inset:16px 16px auto auto;padding:5px;width:126px;border:1px solid #789}',
  ].join('') + '</style></head><body><div id="workspace">'
    + '<aside class="hHd-Xa_root"><div class="hHd-Xa_logoRow"><span>DSH</span><button data-third="brand-extra">+</button></div>'
    + '<button class="hHd-Xa_newSession"><svg width="18" height="18"></svg><span>New session</span></button><div id="threads">'
    + Array.from({ length: 40 }, (_, i) => '<div>Session ' + (i + 1) + '</div>').join('') + '</div>'
    + '<div class="hHd-Xa_footerActions"><div data-slot="sidebar.footer.action">'
    + [1, 2, 3].map(i => '<button data-third="foot-' + i + '" aria-label="Footer plugin ' + i + '">' + i + '</button>').join('')
    + '</div></div></aside>'
    + '<main class="wSkVaW_root" data-phase="hero"><div class="xm-hero-frame"><div class="wSkVaW_composerSeat">'
    + '<div class="wSkVaW_composerHero"><div class="pXSMma_root"><div id="home-stack" class="pXSMma_stack">'
    + '<div class="pXSMma_headline"><span class="pXSMma_headlineText">欢迎</span><button data-third="headline">开始</button></div>'
    + '<div class="pXSMma_body"></div></div></div><div class="host-dock" data-slot="conversation.input.dock">'
    + '<div class="toolbar">' + buttons(2, 'toolA') + '</div><div class="toolbar">' + buttons(2, 'toolB') + '</div></div>'
    + '<div class="card" data-composer-card><textarea data-composer-input>原草稿</textarea></div></div></div>'
    + '<span id="plugin-static"></span><button data-third="floating" class="plugin-absolute">浮动工具</button></div></main>'
    + (split ? '<div class="plugin-rail"><button data-third="panel">右侧工具</button></div>' : '') + '</div>'
    + '<section id="settings" hidden><div role="tablist" data-slot="settings.section">' + buttons(8, 'settings', ' type="button" role="tab"') + '</div><output id="active-settings"></output></section>'
    + '<section id="plugin-overlays" hidden><dialog open role="dialog" class="plugin-dialog"><header><h2>紧凑插件弹窗</h2></header>'
    + '<button data-third="dialog">确认</button></dialog><div role="menu" class="plugin-menu"><button data-third="menu" role="menuitem">执行</button></div></section></body></html>';
}

const formats = [
  { id: 'wide', width: 1440, height: 900, split: false },
  { id: 'split', width: 1440, height: 900, split: true },
  { id: 'narrow', width: 760, height: 680, split: false },
  { id: 'mobile', width: 480, height: 800, split: false },
];

function loadFixture({ source, theme }) {
  const slots = new Map();
  const cleanup = [];
  const { documentElement: root } = document;
  const requestFrame = window.requestAnimationFrame.bind(window);
  window.fixtureFrames = 0;
  window.requestAnimationFrame = callback => { window.fixtureFrames++; return requestFrame(callback); };
  window.settleFixture = () => new Promise(resolve => requestFrame(() => requestFrame(resolve)));
  const recorded = window.clicks = {};
  const initialNodes = window.initialNodes = [...document.querySelectorAll('[data-third]')];
  for (const node of initialNodes) node.addEventListener('click', () => {
    const key = node.dataset.third;
    recorded[key] = (recorded[key] || 0) + 1;
    if (node.role === 'tab') document.querySelector('#active-settings').textContent = key;
  });
  const React = {
    Fragment: 'fragment',
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat() }),
    useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
    useEffect() {}, useRef: current => ({ current }),
  };
  function render(node) {
    if (node == null || typeof node === 'boolean') return document.createDocumentFragment();
    if (typeof node === 'string') return document.createTextNode(node);
    if (typeof node.type === 'function') return render(node.type(node.props));
    const el = node.type === 'fragment' ? document.createDocumentFragment()
      : ['svg', 'path'].includes(node.type) ? document.createElementNS('http://www.w3.org/2000/svg', node.type)
        : document.createElement(node.type);
    for (const [key, value] of Object.entries(node.props)) {
      if (key === 'key' || value == null || value === false || /^on[A-Z]/.test(key)) continue;
      if (key === 'ref') { value.current = el; continue; }
      if (key === 'src' && value === '') continue;
      el.setAttribute(key === 'className' ? 'class' : key, value === true ? '' : value);
    }
    el.append(...node.children.map(render));
    return el;
  }
  window.__ModuleLoader__ = { load: ({ factory }) => { window.fixturePlugin = factory(() => React); } };
  localStorage.setItem('dsh-xiaomu-skin:appearance:v1', JSON.stringify({ enabled: false, motion: false }));
  (0, eval)(source);
  window.fixturePlugin.apply({
    theme: { overrideTokens(_, tokens) {
      const style = document.createElement('style');
      style.textContent = ':root{' + Object.entries(tokens).map(([key, val]) => key + ':' + val[theme]).join(';') + '}';
      document.head.append(style);
      return () => style.remove();
    } },
    slots: {
      inject(_, register) { return register(); },
      register({ name }, Component) {
        slots.set(name, Component);
        return () => slots.delete(name);
      },
    },
    effect(callback) { cleanup.push(callback()); },
  });
  const frame = document.querySelector('.xm-hero-frame');
  const footer = document.querySelector('[data-slot="sidebar.footer.action"]');
  const footerSkin = render(slots.get('sidebar.footer.action')({ wide: true }));
  footer.prepend(footerSkin);
  function findSwitch(node) {
    if (!node?.props) return null;
    if (node.props['aria-label'] === '小睦皮肤') return node;
    return node.children.map(findSwitch).find(Boolean);
  }
  window.toggleSkin = enabled => {
    findSwitch(slots.get('settings.section')()).props.onChange({ target: { checked: enabled } });
    const view = slots.get('conversation.hero.frame')({ hero: true, children: null });
    frame.querySelector('.xm-scene')?.remove();
    if (view.props['data-xiaomu-home']) {
      frame.dataset.xiaomuHome = 'true';
      frame.prepend(render(view.children[0]));
      document.querySelector('.host-dock').prepend(render(slots.get('conversation.input.dock')({
        useInput: fn => fn({ phase: 'plain', occurrences: [], draft: '' }), useWorkspaces: fn => fn({ phase: 'ready', items: [{sessionIds: ['sample']}] }),
        sessionId: 'sample', session: { blank: true }, inputActions: { setDraft() {} },
      })));
    } else {
      delete frame.dataset.xiaomuHome;
      document.querySelector('.xm-starter-row')?.remove();
    }
    return root.hasAttribute('data-xiaomu-skin');
  };
  const rect = el => { const {x, y, width, height} = el.getBoundingClientRect(); return {x, y, width, height}; };
  window.view = mode => {
    document.querySelector('#workspace').hidden = mode !== 'workspace';
    document.querySelector('#settings').hidden = mode !== 'settings';
    document.querySelector('#plugin-overlays').hidden = mode !== 'overlays';
  };
  window.snapshot = () => ({
    scroll: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
    nativeNodes: initialNodes.every(n => n.isConnected && document.querySelector('[data-third="' + n.dataset.third + '"]') === n),
    draft: document.querySelector('textarea').value,
    geometry: Object.fromEntries(initialNodes.map(n => [n.dataset.third, rect(n)])),
    composer: rect(document.querySelector('.wSkVaW_composerHero')),
    dialog: ['.plugin-dialog', '.plugin-dialog header', '.plugin-dialog h2'].map(s => rect(document.querySelector(s))),
    controls: ['.plugin-dialog h2', '[data-third="floating"]', '#plugin-static', '.wSkVaW_root'].map(s => {
      const css = getComputedStyle(document.querySelector(s));
      return [css.position, css.zIndex, css.fontSize, css.lineHeight, css.backgroundColor];
    }),
  });
  window.disposeFixture = () => {
    cleanup.reverse().forEach(release => release?.());
    footer.querySelector('.xm-sidebar-action')?.remove();
  };
}

test('multiple plugins share native slots and restore their original layout after pausing Xiaomu', async t => {
  const browser = await chromium.launch({
    headless: true, executablePath: process.env.XIAOMU_CHROMIUM_PATH,
    env: { ...process.env, TEMP: temp, TMP: temp }, downloadsPath: temp,
  });
  const results = [];
  try {
    for (const { id, width, height, split } of formats) for (const theme of ['light', 'dark']) {
      await t.test(id + ' ' + theme, async () => {
        const entry = { layout: id, width, height, split, theme, passed: false, overlaps: 0, overflow: 0, clicks: 0 };
        results.push(entry);
        const page = await browser.newPage({ viewport: { width, height }, colorScheme: theme });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        let externalRequests = 0;
        await page.route('**/*', route => {
          if (route.request().url() === 'http://skin-test.invalid/') return route.fulfill({
            contentType: 'text/html;charset=UTF-8', body: markup(theme, split),
          });
          externalRequests++;
          return route.abort();
        });
        const settle = () => page.evaluate(() => window.settleFixture());
        const mode = value => page.evaluate(value => window.view(value), value);
        try {
          await page.goto('http://skin-test.invalid/');
          await page.evaluate(loadFixture, { source, theme });
          const baseline = {};
          for (const screen of ['workspace', 'settings', 'overlays']) {
            await mode(screen);
            baseline[screen] = await page.evaluate(() => window.snapshot());
          }
          assert.equal(await page.evaluate(() => window.toggleSkin(true)), true);
          for (const [screen, groups] of [
            ['workspace', ['.hHd-Xa_footerActions button', '.host-dock > *', '.pXSMma_headline > *']],
            ['settings', ['[role=tab]']], ['overlays', ['.plugin-dialog, .plugin-menu']],
          ]) {
            await mode(screen);
            await settle();
            const layout = await page.evaluate(({ screen, groups }) => {
              const rect = node => node.getBoundingClientRect();
              const overlaps = groups.flatMap(selector => {
                const nodes = [...document.querySelectorAll(selector)];
                return nodes.flatMap((a, i) => nodes.slice(i + 1).flatMap(b => {
                  const x = rect(a), y = rect(b);
                  return Math.min(x.right, y.right) - Math.max(x.left, y.left) > .75
                    && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > .75
                    ? [[a.dataset.third || a.className, b.dataset.third || b.className]] : [];
                }));
              });
              const boxes = ['html', 'body', ...(screen === 'workspace'
                ? ['aside', '.wSkVaW_root', '.wSkVaW_composerSeat', '.wSkVaW_composerHero', '.host-dock', '.xm-starter-row', '.card']
                : screen === 'settings' ? ['#settings', '[role=tablist]'] : ['.plugin-dialog', '.plugin-menu'])];
              const overflow = boxes.filter(selector => {
                const node = document.querySelector(selector);
                return node.scrollWidth > node.clientWidth;
              });
              return { overlaps, overflow, parts: window.snapshot() };
            }, { screen, groups });
            entry.overlaps += layout.overlaps.length;
            entry.overflow += layout.overflow.length;
            assert.deepEqual(layout.overlaps, [], screen + ' peers overlap');
            assert.deepEqual(layout.overflow, [], screen + ' horizontal overflow');
            assert.equal(layout.parts.nativeNodes, true);
            assert.equal(layout.parts.draft, '原草稿');
            if (screen === 'workspace') {
              const hero = await page.evaluate(() => {
                const rect = s => document.querySelector(s).getBoundingClientRect();
                const seat = rect('.wSkVaW_composerSeat'), composer = rect('.wSkVaW_composerHero');
                return { width: seat.width, before: composer.left - seat.left, after: seat.right - composer.right,
                  dock: rect('.toolbar').left, starters: rect('.xm-starter-row').left,
                  portraitHeight: rect('.xm-sidebar-portrait').height,
                  sceneBehind: Number(getComputedStyle(document.querySelector('.xm-scene')).zIndex) < 0 };
              });
              entry.heroWidth = hero.width;
              entry.alignment = hero.width >= 960 ? 'left' : 'center';
              assert.ok(hero.width >= 960 ? hero.before + 8 < hero.after : Math.abs(hero.before - hero.after) <= 1, JSON.stringify(hero));
              assert.ok(hero.before >= 31 && hero.after >= 31, JSON.stringify(hero));
              assert.ok(Math.abs(hero.dock - hero.starters) <= 1, JSON.stringify(hero));
              assert.equal(hero.portraitHeight, 44);
              assert.equal(hero.sceneBehind, true);
              assert.deepEqual(layout.parts.controls.slice(1,3), baseline[screen].controls.slice(1,3));
              assert.notEqual(layout.parts.controls[3][4], baseline[screen].controls[3][4], 'theme tokens applied');
              assert.equal(await page.locator('.xm-home-intro').count(), 0);
            }
            if (screen === 'overlays') {
              entry.dialogTitle = layout.parts.controls[0].slice(2, 4).join(' / ');
              assert.equal(entry.dialogTitle, '14px / 18px');
              assert.deepEqual(layout.parts.dialog, baseline[screen].dialog, 'dialog box model kept by the plugin');
            }
            const active = page.locator('[data-third]:visible');
            assert.equal(await active.count(), screen === 'workspace' ? (split ? 11 : 10) : screen === 'settings' ? 8 : 2);
            for (const control of await active.all()) {
              const name = await control.getAttribute('data-third');
              await control.click({ timeout: 2000 });
              entry.clicks++;
              assert.equal(await page.evaluate(key => window.clicks[key], name), 1, name);
              if (screen === 'settings') assert.equal(await page.locator('#active-settings').textContent(), name);
            }
          }
          await mode('workspace');
          if (id === 'wide' && theme === 'light') {
            await page.evaluate(() => {
              const editor = document.createElement('div');
              editor.id = 'lexical-test';
              editor.dataset.lexicalEditor = 'true';
              editor.contentEditable = 'true';
              document.querySelector('[data-composer-card]').append(editor);
            });
            await settle();
            const priorFrames = await page.evaluate(() => window.fixtureFrames);
            await page.evaluate(() => {
              const editor = document.querySelector('#lexical-test');
              const status = document.querySelector('#threads').firstElementChild;
              for (let i = 0; i < 100; i++) {
                const span = document.createElement('span');
                span.textContent = 'draft ' + i;
                editor.replaceChildren(span);
                status.textContent = 'thread ' + i;
              }
            });
            await settle();
            entry.interactionFrames = await page.evaluate(() => window.fixtureFrames) - priorFrames;
            assert.equal(entry.interactionFrames, 0, 'editor and unrelated text changes do not rescan the skin');
            await page.evaluate(() => document.querySelector('#lexical-test').remove());
          }
          const editorState = await page.evaluate(() => {
            const headline = document.querySelector('.pXSMma_headline');
            const button = headline.querySelector('[data-third]');
            const owner = headline.parentNode;
            button.remove();
            return { owner: owner.className };
          });
          assert.equal(editorState.owner, 'pXSMma_stack');
          await settle();
          assert.equal(await page.locator('.xm-home-intro').count(), 1);
          await page.evaluate(() => {
            const headline = document.querySelector('.pXSMma_headline');
            headline.append(window.initialNodes.find(n => n.dataset.third === 'headline'));
          });
          await settle();
          assert.equal(await page.locator('.xm-home-intro').count(), 0, 'Late plugin button restores the native headline');
          assert.equal(await page.locator('[data-third="headline"]').isVisible(), true);
          await page.evaluate(() => {
            const headline = document.querySelector('.pXSMma_headline');
            headline.querySelector('[data-third]').remove();
          });
          await settle();
          assert.equal(await page.locator('.xm-home-intro').count(), 1);
          await page.evaluate(() => {
            const titleGroup = document.createElement('span');
            titleGroup.className = 'pXSMma_titleGroup';
            const control = document.createElement('span');
            control.tabIndex = 0;
            control.textContent = '插件快捷键';
            titleGroup.append(control);
            document.querySelector('.pXSMma_headline').append(titleGroup);
          });
          await settle();
          assert.equal(await page.locator('.xm-home-intro').count(), 0, 'A nested focusable plugin control restores the native headline');
          assert.equal(await page.locator('.pXSMma_titleGroup [tabindex]').isVisible(), true);
          await page.evaluate(() => {
            const headline = document.querySelector('.pXSMma_headline');
            headline.querySelector('.pXSMma_titleGroup').remove();
            const welcome = document.createElement('div');
            welcome.id = 'custom-welcome';
            welcome.textContent = '插件欢迎';
            headline.after(welcome);
          });
          await settle();
          assert.equal(await page.locator('.xm-home-intro').count(), 0, 'A custom welcome block stays visible');
          assert.equal(await page.locator('#custom-welcome').isVisible(), true);
          await page.evaluate(() => {
            document.querySelector('#custom-welcome').remove();
            document.querySelector('.pXSMma_headline').append(window.initialNodes.find(n => n.dataset.third === 'headline'));
          });
          await settle();
          assert.equal(await page.evaluate(() => window.toggleSkin(false)), false);
          assert.equal(await page.locator('[data-xiaomu-owned], [data-xm-glyph], [data-xiaomu-home]').count(), 0);
          for (const screen of ['workspace', 'settings', 'overlays']) {
            await mode(screen);
            assert.deepEqual(await page.evaluate(() => window.snapshot()), baseline[screen], screen + ' restored geometry, styles and node identities');
          }
          await page.evaluate(() => window.disposeFixture());
          assert.equal(await page.locator('style[data-xiaomu-style], .xm-sidebar-action').count(), 0);
          assert.deepEqual(errors, []);
          assert.equal(externalRequests, 0);
          entry.restored = true;
          entry.passed = true;
        } catch (error) {
          entry.error = error.message;
          throw error;
        } finally {
          await page.close();
        }
      });
    }
  } finally {
    await browser.close();
    await fs.writeFile(path.join(out, 'matrix.json'), JSON.stringify(results, null, 2) + '\n');
  }
});
