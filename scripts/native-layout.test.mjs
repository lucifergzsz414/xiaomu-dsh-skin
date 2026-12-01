import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Official version CSS with representative slot DOM; no real DSH host or user data.
const require = createRequire(import.meta.url);
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const area = path.resolve(project, '..');
const sampleRoot = process.env.XIAOMU_DSH_SAMPLES || path.join(area, 'native-samples');
const stage = process.argv[2] || 'candidate';
assert.match(stage, /^[a-z0-9-]+$/i);
const out = process.env.XIAOMU_NATIVE_LAYOUT_OUTPUT || path.join(area, 'native-layout-results');
await fs.mkdir(path.join(out, 'temp'), { recursive: true });
process.env.TEMP = process.env.TMP = path.join(out, 'temp');
const { chromium } = require(process.env.XIAOMU_PLAYWRIGHT_MODULE || 'C:/Users/Administrator/AppData/Local/OpenAI/Codex/runtimes/cua_node/23b8c1efed953688/bin/node_modules/playwright');
const sourceCss = (await Promise.all(['skin.css', 'surfaces.css'].map(name => fs.readFile(path.join(project, 'src', name), 'utf8')))).join('\n');
const details = execFileSync('git', ['show', 'HEAD:src/details.js'], { cwd: project, encoding: 'utf8' });
const slots = new Map();
vm.runInNewContext('(' + details + ')', { document: { addEventListener() {}, removeEventListener() {} } })({ slots: { inject: (_, fn) => fn(), register: ({ name }, component) => { slots.set(name, component); return () => {}; } } }, { createElement: (type, props, ...children) => ({ type, props: props || {}, children }) });
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
function render(node) { if (node == null) return ''; if (typeof node !== 'object') return esc(node); const attrs = Object.entries(node.props).map(([name, value]) => ' ' + (name === 'className' ? 'class' : name === 'viewBox' ? 'viewBox' : name.replace(/[A-Z]/g, c => '-' + c.toLowerCase())) + '="' + esc(value) + '"').join(''); return '<' + node.type + attrs + '>' + node.children.map(render).join('') + '</' + node.type + '>'; }
const mark = render(slots.get('sidebar.brand.mark')({})), name = render(slots.get('sidebar.brand.name')({}));
const slot = (id, content) => '<div data-slot="' + id + '" style="display:contents">' + content + '</div>';
const tokens = ':root{--dsh-windows-titlebar-height:40px;--dsw-specific-sidebar-fill:#e8f0df;--dsw-alias-label-primary:#314f3b;--dsw-alias-label-secondary:#617760;--dsw-alias-brand-text:#3a6045;--dsw-alias-bg-base:#fffef8;--dsw-alias-bg-layer-1:#fffef8;--dsw-alias-bg-module-platform:#eef3e8;--dsw-specific-input-major:#fffef8;--dsw-specific-menu:#fffef8;--dsw-alias-border-l1:#cbdaba;--dsw-alias-border-l2:#cbdaba;--dsw-alias-border-l3:#aabf96;--dsw-alias-button-primary-fill:#426548;--dsw-alias-label-primary-foreground:#fff;--dsw-font-family:Arial,sans-serif}html,body{margin:0;height:100%;font-family:Arial,sans-serif}body{display:flex;background:#fffef8}';
const documentHtml = (css, content, platform = 'web') => '<!doctype html><html data-xiaomu-skin="true"' + (platform === 'darwin' ? ' data-platform="darwin"' : '') + (platform === 'win32' ? ' data-windows-titlebar' : '') + '><head><meta charset="utf-8"><style>' + tokens + css + '</style></head><body>' + content + '</body></html>';
function sidebarHtml(nativeCss, version, platform, width, height, collapsed, brandTag) {
  const modern = version === '0.2.2-rc.5';
  const toggle = '<button type="button" class="hHd-Xa_iconButton hHd-Xa_toggle" data-action="toggle">' + (collapsed && !(modern && platform === 'win32') ? '<span class="hHd-Xa_railMark">' + slot('sidebar.brand.mark', mark) + '</span>' : '<svg class="hHd-Xa_panelIcon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1" fill="none" stroke="currentColor"/><path d="M6 3v10" stroke="currentColor"/></svg>') + '</button>';
  const identity = '<span class="hHd-Xa_brandIdentity"><span class="hHd-Xa_brandMark">' + slot('sidebar.brand.mark', mark) + '</span><span class="hHd-Xa_brandName">' + slot('sidebar.brand.name', name) + '</span></span>';
  const brand = collapsed ? '' : '<' + brandTag + ' class="hHd-Xa_brand" data-action="brand">' + identity + '</' + brandTag + '>';
  const top = modern && platform === 'darwin' ? '<div class="hHd-Xa_topStrip" data-window-drag>' + toggle + '</div>' : '';
  const logo = '<div class="hHd-Xa_logoRow" data-window-drag>' + brand + (modern && platform === 'darwin' ? '' : toggle) + '</div>';
  const fresh = '<button type="button" class="hHd-Xa_newSession" data-action="new"><span class="hHd-Xa_newSessionLabel">新会话</span></button>';
  const scroll = '<div class="fixture-scroll" style="min-height:0;overflow-y:auto;flex:1">' + Array.from({ length: 50 }, (_, n) => '<div style="height:28px">布局会话 ' + n + '</div>').join('') + '</div>';
  const root = '<div class="hHd-Xa_root' + (collapsed ? ' hHd-Xa_collapsed' : '') + '">' + top + logo + (modern ? '<div class="hHd-Xa_newSessionRow">' + slot('sidebar.session.action', fresh) + '</div>' : fresh) + '<div class="fixture-area" style="min-height:0;display:flex;flex-direction:column;flex:1">工作区' + scroll + '</div><div class="hHd-Xa_footArea">设置</div></div>';
  return documentHtml(nativeCss, '<aside style="width:' + width + 'px;height:' + height + 'px;flex:none;' + (platform === 'win32' ? 'margin-top:40px' : '') + '">' + slot('sidebar', root) + '</aside>', platform);
}
const report = { stage, boundary: 'Official 0.1.1-rc.2, 0.1.5-rc.1 and 0.2.2-rc.5 styles with representative sidebar, hero-frame, MarkdownText, settings and role-based surface DOM. Not full DSH startup or remote-user acceptance.', externalRequests: 0, pageErrors: [], cases: [] };
report.settingsSchemaChanges = JSON.parse(await fs.readFile(path.join(sampleRoot, 'settings-prefix-changes.json'), 'utf8'));
function settingsHtml(modules, platform) {
  const find = suffix => modules.find(item => item.id.endsWith('/' + suffix + '.module.css'));
  const cls = (module, field, required = true) => {
    const value = module?.css.match(new RegExp('\\.([A-Za-z0-9_-]+_' + field + ')(?![A-Za-z0-9_-])'))?.[1];
    assert.ok(value || !required, 'Official settings field missing: ' + module?.id + '#' + field);
    return value || '';
  };
  const shell = find('SettingsRoot'), models = find('ModelsSection'), plugins = find('PluginsSettingsSection'), inventory = find('PluginInventorySettingsTab'), pluginCard = find('PluginCard'), fields = find('fields'), preset = find('AgentPresetSection');
  assert.ok(shell && models && plugins && inventory);
  const control = '<input id="settings-model-input" class="' + cls(models, 'input') + '" value="保留本地配置" aria-label="模型名称"><span id="settings-success" class="' + cls(models, 'savedNotice') + '">保存成功</span><button id="settings-danger" class="' + cls(models, 'dangerButton') + '">删除</button>';
  const model = '<section class="' + cls(models, 'section') + '"><h2 class="' + cls(models, 'title') + '">模型</h2><div class="' + cls(models, 'rowCard') + '">' + control + '</div></section>';
  const tab = '<button id="settings-tab" class="' + cls(plugins, 'tab') + '" data-active="true">已安装</button>';
  const oldCard = pluginCard ? '<article class="' + cls(pluginCard, 'card') + ' ' + cls(pluginCard, 'cardOpen') + '"><button class="' + cls(pluginCard, 'header') + '">小睦皮肤</button>' + (fields ? '<div class="' + cls(pluginCard, 'body') + '"><input class="' + cls(fields, 'input') + '" aria-label="皮肤设置" value="保留设置"></div>' : '') + '</article>' : '';
  const available = '<section class="' + cls(inventory, 'section') + '"><label class="' + cls(inventory, 'search') + '"><input aria-label="搜索插件" placeholder="搜索插件"></label><ul class="' + cls(inventory, 'cards') + '"><li class="' + cls(inventory, 'card') + '" data-open="true"><button class="' + cls(inventory, 'cardContent') + '">小睦皮肤</button><p id="settings-failure" class="' + cls(inventory, 'failure') + '">示例错误状态</p></li></ul></section>';
  const plugin = '<section class="' + cls(plugins, 'section') + '"><h2 class="' + cls(plugins, 'heading') + '">插件</h2><div class="' + cls(plugins, 'tabs') + '">' + tab + '</div>' + oldCard + available + '</section>';
  const presetContent = '<section class="' + cls(preset, 'section') + '"><h2 class="' + cls(preset, 'title') + '">智能体</h2><article class="' + cls(preset, 'card') + '">保留原生智能体卡片</article></section>';
  const title = '<div class="' + cls(shell, 'navTitle') + '">设置</div>', navList = '<div class="' + cls(shell, 'navList') + '"><button id="settings-selected" class="' + cls(shell, 'navCell') + ' ' + cls(shell, 'active') + '">模型</button><button class="' + cls(shell, 'navCell') + '">插件</button></div>', nav = '<nav class="' + cls(shell, 'nav') + '">' + navList + '</nav>';
  const header = '<header class="' + cls(shell, 'header') + '"><button class="' + cls(shell, 'close') + '" aria-label="关闭设置">×</button></header>';
  const options = '<main class="' + cls(shell, 'options') + '" id="settings-options">' + model + plugin + presetContent + '<div style="height:650px"></div></main>';
  const contentClass = cls(shell, 'content', false);
  const panel = '<div class="' + cls(shell, 'panel') + '" id="settings-panel">' + (contentClass ? '<nav class="' + cls(shell, 'nav') + '">' + title + navList + '</nav><div class="' + contentClass + '">' + header + options + '</div>' : title + nav + header + options) + '</div>';
  const sampleTokens = ':root{--dsw-alias-bg-layer-2:#f6f8f0;--dsw-alias-bg-layer-3:#f1f5eb;--dsw-specific-sidebar-nav-item-active:#dbe8cd;--dsw-alias-state-error-primary:#a43543;--dsw-alias-state-success-primary:#2a7945;--dsw-alias-label-tertiary:#6b7a66;--dsw-alias-brand-primary:#426548;--dsw-alias-state-business-primary:#426548;--dsw-focus-ring-width:2px;--dsw-alias-interactive-bg-hover:#e4edda;--dsw-radius-panel:24px;--dsw-radius-md:8px;--dsw-radius-xl:16px;--dsw-radius-sm:6px;--dsw-alias-settings-card-stroke:#cbdaba;--dsw-alias-settings-card-fill:#fffef8}';
  return { html: documentHtml(modules.map(item => item.css).join('\n') + sampleTokens, '<div class="' + cls(shell, 'overlay') + '">' + panel + '</div>', platform), moduleIds: modules.map(item => item.id), removedLegacyCard: !pluginCard, contentSchema: contentClass ? 'flex-content' : 'grid-areas' };
}
const browser = await chromium.launch({ headless: true, executablePath: process.env.XIAOMU_CHROMIUM_PATH || 'C:/Users/Administrator/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe', env: { ...process.env, TEMP: process.env.TEMP, TMP: process.env.TMP } });
async function pageFor(context, html) { const page = await context.newPage(); page.on('pageerror', e => report.pageErrors.push(e.message)); await page.setContent(html); await page.addStyleTag({ content: sourceCss }); await page.evaluate(() => document.fonts.ready); return page; }
try {
  for (const version of ['0.1.1-rc.2', '0.1.5-rc.1', '0.2.2-rc.5']) {
    const modules = JSON.parse(await fs.readFile(path.join(sampleRoot, version, 'native-css-modules.json'), 'utf8'));
    const sidebar = modules.find(item => item.id.endsWith('/SidebarRoot.module.css'));
    assert.ok(sidebar, 'Official sidebar stylesheet missing.');
    const nativeCss = modules.map(item => item.css).join('\n');
    for (const platform of ['web', 'win32', 'darwin']) for (const scale of [1, 1.25, 1.5]) {
      const context = await browser.newContext({ viewport: { width: 1000, height: 780 }, deviceScaleFactor: scale });
      await context.route('**/*', route => { report.externalRequests++; return route.abort(); });
      try {
        for (const [width, height, collapsed, brandTag] of [[220, 720, false, 'button'], [280, 480, false, 'span'], [56, 480, true, 'button']]) {
          const page = await pageFor(context, sidebarHtml(sidebar.css, version, platform, width, height, collapsed, brandTag));
          const result = await page.evaluate(({ width, collapsed }) => {
            const nodes = [...document.querySelectorAll('[data-action]')], scroll = document.querySelector('.fixture-scroll'); scroll.scrollTop = 43;
            window.kept = nodes; window.events = { brand: 0, new: 0, toggle: 0 }; nodes.forEach(node => node.addEventListener('click', () => window.events[node.dataset.action]++));
            const clips = []; const rect = node => node.getBoundingClientRect();
            for (const node of document.querySelectorAll('.xm-brand-mark,.xm-brand-copy strong,.xm-brand-copy small')) { const r = rect(node); for (let p = node.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p), b = rect(p); if ((/^(hidden|clip|auto|scroll)$/.test(s.overflowX) && (r.x < b.x - .8 || r.right > b.right + .8)) || (/^(hidden|clip|auto|scroll)$/.test(s.overflowY) && (r.y < b.y - .8 || r.bottom > b.bottom + .8))) { clips.push({ child: node.className || node.tagName, parent: p.className || p.tagName }); break; } } }
            nodes.forEach(node => node.click());
            return { clips, width: rect(document.querySelector('.hHd-Xa_root')).width, expectedWidth: width, scrollTop: scroll.scrollTop, callbacks: window.events, identityHeight: collapsed ? null : rect(document.querySelector('.hHd-Xa_brandIdentity')).height, rowHeight: rect(document.querySelector('.hHd-Xa_logoRow')).height };
          }, { width, collapsed });
          result.pause = await page.evaluate(() => { const old = document.querySelector('.hHd-Xa_logoRow').getBoundingClientRect().height; document.documentElement.removeAttribute('data-xiaomu-skin'); return { before: old, nativeRow: document.querySelector('.hHd-Xa_logoRow').getBoundingClientRect().height, sameNodes: window.kept.every(node => node.isConnected), scrollTop: document.querySelector('.fixture-scroll').scrollTop }; });
          result.passed = !result.clips.length && result.width === width && result.scrollTop === 43 && result.pause.sameNodes && result.pause.scrollTop === 43 && result.callbacks.new === 1 && result.callbacks.toggle === 1 && (collapsed || result.callbacks.brand === 1);
          if (scale === 1.5 && width === 280) { await page.evaluate(() => document.documentElement.dataset.xiaomuSkin = 'true'); result.screenshot = path.join(out, stage + '-' + version + '-' + platform + '-span.png'); await page.screenshot({ path: result.screenshot, clip: { x: 0, y: 0, width: 280, height: 230 }, animations: 'disabled' }); }
          report.cases.push({ kind: 'sidebar', version, platform, scale, width, height, collapsed, brandTag, ...result }); await page.close();
        }
        if (platform === 'web' && scale === 1) {
          const content = '<section data-phase="hero" class="fixture-home" style="width:700px;height:500px;display:flex;flex-direction:column"><div class="xm-hero-frame" data-xiaomu-home="true"><div class="xm-scene"><div class="xm-scene-poster" style="background:#dce8cb"></div></div><div data-conversation-content data-content-phase="hero" data-conversation-scroll class="fixture-native" style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center"><div class="xm-home-intro"><h1 class="xm-home-title">从这里开始</h1></div><div data-slot="conversation.input.dock"><div class="xm-starter-row"><button class="xm-starter" data-action="starter">一起看代码</button></div></div><div data-composer-card style="padding:20px"><textarea aria-label="draft">保留草稿</textarea><button data-action="send">发送</button></div></div></div></section>';
          const page = await pageFor(context, documentHtml(nativeCss, content));
          const result = await page.evaluate(() => { const frame = document.querySelector('.xm-hero-frame'), scene = document.querySelector('.xm-scene'), editor = document.querySelector('textarea'), starter = document.querySelector('.xm-starter-row'); window.editor = editor; const before = { frameDisplay: getComputedStyle(frame).display, height: frame.getBoundingClientRect().height, sceneHeight: scene.getBoundingClientRect().height, scenePointer: getComputedStyle(scene).pointerEvents, starterVisible: getComputedStyle(starter).display !== 'none' }; document.querySelector('[data-phase]').dataset.phase = 'active'; document.querySelector('[data-content-phase]').dataset.contentPhase = 'active'; delete frame.dataset.xiaomuHome; const chatHidden = getComputedStyle(starter).display === 'none'; document.documentElement.removeAttribute('data-xiaomu-skin'); return { before, chatHidden, pauseDisplay: getComputedStyle(frame).display, sameEditor: window.editor === document.querySelector('textarea'), value: editor.value }; });
          result.passed = result.before.frameDisplay === 'flex' && result.before.height === 500 && result.before.sceneHeight === 500 && result.before.scenePointer === 'none' && result.before.starterVisible && result.chatHidden && result.pauseDisplay === 'contents' && result.sameEditor && result.value === '保留草稿';
          report.cases.push({ kind: 'hero-frame', version, ...result }); await page.close();
          const roles = await pageFor(context, documentHtml('', '<div role="menu" class="new-native-menu" style="border:1px solid"><button role="menuitem" id="danger" style="color:rgb(180,30,40)">删除</button></div><div role="dialog" class="new-native-dialog"><h2>设置</h2></div><div role="tooltip">提示</div><div role="status" id="native-status">思考中</div>'));
          const roleResult = await roles.evaluate(() => ({ menuRadius: getComputedStyle(document.querySelector('[role=menu]')).borderRadius, itemRadius: getComputedStyle(document.querySelector('[role=menuitem]')).borderRadius, dangerColor: getComputedStyle(document.querySelector('#danger')).color, dialogRadius: getComputedStyle(document.querySelector('[role=dialog]')).borderRadius, tooltipRadius: getComputedStyle(document.querySelector('[role=tooltip]')).borderRadius, statusBorder: getComputedStyle(document.querySelector('#native-status')).borderTopWidth }));
          roleResult.passed = roleResult.menuRadius === '8px' && roleResult.itemRadius === '5px' && roleResult.dangerColor === 'rgb(180, 30, 40)' && roleResult.dialogRadius === '12px' && roleResult.tooltipRadius === '6px' && roleResult.statusBorder === '0px';
          report.cases.push({ kind: 'semantic-surfaces', version, ...roleResult }); await roles.close();
          const primitiveRoot = path.join(sampleRoot, version, 'dsh-client-ui-primitives/package');
          const markdownCss = await fs.readFile(path.join(primitiveRoot, version === '0.2.2-rc.5' ? 'src/markdown/MarkdownText.module.css' : 'lib/markdown/MarkdownText.module.css'), 'utf8');
          const prefix = version === '0.1.1-rc.2' ? 'Sxvs8a' : 'hWmORq';
          const message = '<section style="width:560px;--xm-message-size:20px;--xm-reading-avatar:linear-gradient(#426548,#426548);--dsw-font-markdown-base:400 16px/26px Arial;--dsw-alias-state-success-primary:#267d32;--dsw-alias-state-error-primary:#b23a44"><div id="text-flow" data-chat-flow-kind="assistant-step"><div class="' + prefix + '_root"><div class="' + prefix + '_body"><div class="markdown"><p id="prose">保留正文</p><div class="md-code-block"><pre><code id="code" style="font:13px/18px monospace;color:rgb(147,45,108)">const sample = 1;</code></pre></div></div></div></div></div><div id="tool-flow" data-chat-flow-kind="assistant-step"><div data-tool="Bash">工具输出</div></div><div class="o3BgMG_row" aria-expanded="true"><span class="o3BgMG_diffAdded">+3</span><span class="o3BgMG_diffRemoved">-2</span></div><div class="CY-8Ka_terminal"><pre id="terminal" style="font:13px/18px monospace;color:rgb(32,87,45)">output</pre></div></section>';
          const prose = await context.newPage(); prose.on('pageerror', e => report.pageErrors.push(e.message)); await prose.setContent(documentHtml(nativeCss + markdownCss, message));
          const original = await prose.evaluate(() => { window.proseNode = document.querySelector('#prose'); const style = selector => { const s = getComputedStyle(document.querySelector(selector)); return { color: s.color, fontSize: s.fontSize, lineHeight: s.lineHeight, fontFamily: s.fontFamily }; }; return { code: style('#code'), terminal: style('#terminal'), added: style('.o3BgMG_diffAdded'), removed: style('.o3BgMG_diffRemoved'), proseFont: getComputedStyle(window.proseNode).fontSize }; });
          await prose.addStyleTag({ content: sourceCss });
          const messageResult = await prose.evaluate(() => { const style = selector => { const s = getComputedStyle(document.querySelector(selector)); return { color: s.color, fontSize: s.fontSize, lineHeight: s.lineHeight, fontFamily: s.fontFamily }; }; return { code: style('#code'), terminal: style('#terminal'), added: style('.o3BgMG_diffAdded'), removed: style('.o3BgMG_diffRemoved'), proseFont: getComputedStyle(document.querySelector('#prose')).fontSize, sameProse: window.proseNode === document.querySelector('#prose'), textAvatar: getComputedStyle(document.querySelector('#text-flow'), '::before').content, toolAvatar: getComputedStyle(document.querySelector('#tool-flow'), '::before').content }; });
          messageResult.passed = original.proseFont === '16px' && messageResult.proseFont === '20px' && messageResult.sameProse && messageResult.textAvatar === '""' && messageResult.toolAvatar === 'none' && ['code', 'terminal', 'added', 'removed'].every(key => JSON.stringify(original[key]) === JSON.stringify(messageResult[key]));
          report.cases.push({ kind: 'markdown-and-native-semantics', version, original, ...messageResult }); await prose.close();
        }
      } finally { await context.close(); }
    }
  }
  const latestModules = JSON.parse(await fs.readFile(path.join(sampleRoot, '0.2.2-rc.5/native-css-modules.json'), 'utf8'));
  const latestSidebar = latestModules.find(item => item.id.endsWith('/SidebarRoot.module.css')).css;
  const lateContext = await browser.newContext({ viewport: { width: 1000, height: 780 }, deviceScaleFactor: 1.5 });
  await lateContext.route('**/*', route => { report.externalRequests++; return route.abort(); });
  try {
    for (const [collapsed, brandTag] of [[false, 'button'], [false, 'span'], [true, 'button']]) {
      const width = collapsed ? 56 : 280;
      const page = await pageFor(lateContext, sidebarHtml('', '0.2.2-rc.5', 'win32', width, 480, collapsed, brandTag));
      await page.addStyleTag({ content: latestSidebar });
      const result = await page.evaluate(({ width, collapsed }) => {
        const scroll = document.querySelector('.fixture-scroll'); scroll.scrollTop = 43;
        const retained = [...document.querySelectorAll('[data-action]')]; const callbacks = { brand: 0, new: 0, toggle: 0 };
        retained.forEach(node => node.addEventListener('click', () => callbacks[node.dataset.action]++));
        const clips = [];
        for (const node of document.querySelectorAll('.xm-brand-mark,.xm-brand-copy strong,.xm-brand-copy small')) { const r = node.getBoundingClientRect(); for (let p = node.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p), b = p.getBoundingClientRect(); if ((/^(hidden|clip|auto|scroll)$/.test(s.overflowX) && (r.x < b.x - .8 || r.right > b.right + .8)) || (/^(hidden|clip|auto|scroll)$/.test(s.overflowY) && (r.y < b.y - .8 || r.bottom > b.bottom + .8))) { clips.push({ child: node.className || node.tagName, parent: p.className || p.tagName }); break; } } }
        retained.forEach(node => node.click());
        return { clips, callbacks, scrollTop: scroll.scrollTop, sameNodes: retained.every(node => node.isConnected), width: document.querySelector('.hHd-Xa_root').getBoundingClientRect().width, expectedWidth: width, collapsed };
      }, { width, collapsed });
      result.passed = !result.clips.length && result.callbacks.new === 1 && result.callbacks.toggle === 1 && (collapsed || result.callbacks.brand === 1) && result.scrollTop === 43 && result.sameNodes && result.width === width;
      report.cases.push({ kind: 'late-native-style', version: '0.2.2-rc.5', platform: 'win32', brandTag, ...result }); await page.close();
    }
  } finally { await lateContext.close(); }
  for (const version of ['0.1.1-rc.2', '0.1.5-rc.1', '0.2.2-rc.5']) {
    const settingsModules = JSON.parse(await fs.readFile(path.join(sampleRoot, version, 'settings-css-modules.json'), 'utf8'));
    for (const width of [1000, 560]) {
      const context = await browser.newContext({ viewport: { width, height: 780 } });
      await context.route('**/*', route => { report.externalRequests++; return route.abort(); });
      try {
        const fixture = settingsHtml(settingsModules, 'web');
        const page = await context.newPage(); page.on('pageerror', error => report.pageErrors.push(error.message)); await page.setContent(fixture.html);
        const read = () => page.evaluate(() => {
          const style = id => getComputedStyle(document.querySelector(id)), rect = id => { const r = document.querySelector(id).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
          return { panel: rect('#settings-panel'), input: rect('#settings-model-input'), selected: style('#settings-selected').backgroundColor, tabColor: style('#settings-tab').color, success: style('#settings-success').color, danger: style('#settings-danger').color, failure: style('#settings-failure').color, focusBorder: style('#settings-model-input').borderColor, focusOutline: style('#settings-model-input').outlineStyle, tabOutline: style('#settings-tab').outlineWidth, optionsOverflow: style('#settings-options').overflowY };
        });
        await page.locator('#settings-model-input').focus(); const original = await read();
        await page.locator('#settings-tab').focus(); original.tabOutline = (await read()).tabOutline;
        await page.evaluate(() => { window.settingsEditor = document.querySelector('#settings-model-input'); document.querySelector('#settings-options').scrollTop = 41; });
        await page.addStyleTag({ content: sourceCss }); await page.locator('#settings-model-input').focus(); const result = await read();
        await page.locator('#settings-tab').focus(); result.tabOutline = (await read()).tabOutline;
        result.retained = await page.evaluate(() => ({ sameEditor: window.settingsEditor === document.querySelector('#settings-model-input'), value: window.settingsEditor.value, scrollTop: document.querySelector('#settings-options').scrollTop }));
        result.passed = result.panel.width === original.panel.width && result.panel.height === original.panel.height && result.input.height === original.input.height && result.panel.x >= 0 && result.panel.y >= 0 && result.panel.x + result.panel.width <= width && result.optionsOverflow === 'auto' && result.retained.sameEditor && result.retained.value === '保留本地配置' && ['selected', 'tabColor', 'success', 'danger', 'failure', 'focusBorder', 'focusOutline', 'tabOutline'].every(key => result[key] === original[key]) && Number.parseFloat(result.tabOutline) > 0;
        result.screenshot = path.join(out, stage + '-' + version + '-settings-' + width + '.png'); await page.screenshot({ path: result.screenshot, animations: 'disabled' });
        report.cases.push({ kind: 'native-settings', version, width, contentSchema: fixture.contentSchema, removedLegacyCard: fixture.removedLegacyCard, moduleIds: fixture.moduleIds, original, ...result }); await page.close();
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }
report.passed = report.cases.filter(item => item.passed).length; report.failed = report.cases.length - report.passed;
await fs.writeFile(path.join(out, stage + '-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ stage, cases: report.cases.length, passed: report.passed, failed: report.failed, externalRequests: report.externalRequests, pageErrors: report.pageErrors.length, out }));
if (report.failed || report.pageErrors.length || report.externalRequests) process.exitCode = 1;
