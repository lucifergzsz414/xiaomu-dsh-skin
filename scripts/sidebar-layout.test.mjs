import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// A synthetic CSS fixture, not the tester's real DSH window or a full DSH boot.
// Native sidebar CSS is read from an existing DSH installation; no server starts.
const require = createRequire(import.meta.url);
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = process.env.XIAOMU_SIDEBAR_SOURCE || project;
const stage = process.argv[2] || 'candidate';
if (!/^[a-z0-9-]+$/i.test(stage)) throw new Error('Invalid artifact stage.');
const out = process.env.XIAOMU_SIDEBAR_OUTPUT || path.resolve(project, '../browser-results');
await fs.mkdir(out, { recursive: true });
const temp = path.join(out, 'browser-temp');
await fs.mkdir(temp, { recursive: true });
process.env.TEMP = temp;
process.env.TMP = temp;
const { chromium } = require(process.env.XIAOMU_PLAYWRIGHT_MODULE ||
  'C:/Users/Administrator/AppData/Local/OpenAI/Codex/runtimes/cua_node/23b8c1efed953688/bin/node_modules/playwright');
const nativeFile = process.env.XIAOMU_DSH_SIDEBAR_MODULE ||
  'C:/Users/Administrator/AppData/Roaming/npm/node_modules/@deepseek-ai/dsh/node_modules/@deepseek-ai/dsh-client-ui-sidebar/lib/client.js';
const nativeSource = await fs.readFile(nativeFile, 'utf8');
const cssLiteral = nativeSource.match(/const css = ("(?:\\.|[^"\\])*");/);
assert.ok(cssLiteral, 'Existing native sidebar stylesheet must be present.');
const nativeCss = JSON.parse(cssLiteral[1]);
const skinCss = (await Promise.all(['skin.css', 'surfaces.css'].map(name =>
  fs.readFile(path.join(sourceRoot, 'src', name), 'utf8')))).join('\n');
const slots = new Map();
const React = { createElement: (type, props, ...children) => ({ type, props: props || {}, children }) };
const installDetails = vm.runInNewContext('(' + await fs.readFile(path.join(sourceRoot, 'src/details.js'), 'utf8') + ')',
  { document: { addEventListener() {}, removeEventListener() {} } });
installDetails({ slots: {
  inject: (_name, callback) => callback(),
  register: ({ name }, component) => { slots.set(name, component); return () => {}; },
} }, React);
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
function render(node) {
  if (node == null) return '';
  if (typeof node !== 'object') return escape(node);
  const attrs = Object.entries(node.props).map(([name, value]) =>
    ` ${name === 'className' ? 'class' : name === 'viewBox' ? 'viewBox' : name.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${escape(value)}"`).join('');
  return `<${node.type}${attrs}>${node.children.map(render).join('')}</${node.type}>`;
}
const mark = render(slots.get('sidebar.brand.mark')({}));
const name = render(slots.get('sidebar.brand.name')({}));
function fixture(prefix, width, height, collapsed) {
  const slot = (id, content) => `<div data-slot="${id}" style="display:contents">${content}</div>`;
  const identity = `<span class="${prefix}_brandIdentity" aria-hidden="true"><span class="${prefix}_brandMark">${slot('sidebar.brand.mark', mark)}</span><span class="${prefix}_brandName">${slot('sidebar.brand.name', name)}</span></span>`;
  const logo = `<div class="${prefix}_logoRow">${collapsed ? '' : `<button type="button" class="${prefix}_brand" data-action="brand" aria-label="新会话">${identity}</button>`}<button type="button" class="${prefix}_iconButton ${prefix}_toggle" data-action="toggle" aria-label="切换侧栏">${collapsed ? `<span class="${prefix}_railMark">${slot('sidebar.brand.mark', mark)}</span>` : '<svg width="16" height="16"><path d="M2 2h12v12H2z"/></svg>'}</button></div>`;
  return `<!doctype html><html data-xiaomu-skin="true"><head><meta charset="utf-8"><style>
    :root{--dsw-specific-sidebar-fill:#e8f0df;--dsw-alias-label-primary:#314f3b;--dsw-alias-label-secondary:#617760;--dsw-alias-brand-text:#3a6045;--dsw-alias-bg-layer-1:#fffef8;--dsw-alias-border-l1:#cbdaba;--dsw-alias-border-l2:#cbdaba;--dsw-alias-border-l3:#aabf96;--dsw-alias-button-primary-fill:#426548;--dsw-alias-label-primary-foreground:#fff;--dsw-font-family:Arial,sans-serif}
    html,body{margin:0;height:100%;font-family:Arial,sans-serif}body{display:flex;overflow:hidden;background:#fffef8}
    .fixture-sidebar{height:${height}px;width:${width}px;flex:none}.fixture-scroll{overflow-y:auto;min-height:0;flex:1}.fixture-list-header{height:32px;flex:none}.fixture-item{height:28px}.fixture-main{padding:24px;font-size:14px}
    ${nativeCss.replaceAll('hHd-Xa_', prefix + '_')}
    </style></head><body><aside class="fixture-sidebar">${slot('sidebar', `<div class="${prefix}_root${collapsed ? ' ' + prefix + '_collapsed' : ''}">${logo}<button type="button" class="${prefix}_newSession" data-action="new">＋ <span class="${prefix}_newSessionLabel">新会话</span></button><div class="${prefix}_regionArea"><div class="fixture-list-header">工作区</div><div class="fixture-scroll">${Array.from({ length: 35 }, (_, n) => `<div class="fixture-item">布局测试会话 ${n + 1}</div>`).join('')}</div></div><div class="${prefix}_footArea"><button type="button">设置</button></div></div>`)}</aside><main class="fixture-main">独立侧栏布局夹具<br>不是对方的真实 DSH 窗口</main><script>
    window.fixtureEvents={brand:0,new:0,toggle:0};
    document.querySelectorAll('[data-action]').forEach(node=>node.addEventListener('click',()=>window.fixtureEvents[node.dataset.action]++));
    window.fixtureNodes=[...document.querySelectorAll('[data-action],.fixture-scroll')];
    document.querySelector('.fixture-scroll').scrollTop=43;
    </script></body></html>`;
}
const report = { stage, sourceRoot, boundary: 'Independent synthetic sidebar fixture using existing native CSS and actual skin brand components. Not real remote-user DSH acceptance. No app startup, user browser, login, model or tool calls.',
  externalRequests: 0, pageErrors: [], cases: [] };
const browser = await chromium.launch({ headless: true, executablePath: process.env.XIAOMU_CHROMIUM_PATH ||
  'C:/Users/Administrator/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe',
  downloadsPath: temp, env: { ...process.env, TEMP: temp, TMP: temp } });
try {
  for (const prefix of ['hHd-Xa', 'changed123']) for (const scale of [1, 1.25, 1.5]) {
    const context = await browser.newContext({ viewport: { width: 960, height: 760 }, deviceScaleFactor: scale });
    await context.route('**/*', route => { report.externalRequests++; return route.abort(); });
    try {
      for (const [width, height, collapsed] of [[220, 720, false], [280, 720, false], [220, 480, false], [280, 480, false], [56, 480, true]]) {
        const page = await context.newPage();
        page.on('pageerror', error => report.pageErrors.push(error.message));
        await page.setContent(fixture(prefix, width, height, collapsed));
        await page.addStyleTag({ content: skinCss });
        await page.evaluate(() => document.fonts.ready);
        const result = await page.evaluate(({ prefix, width, collapsed }) => {
          const clips = [];
          const rect = node => { const r = node.getBoundingClientRect(); return { x:r.x, y:r.y, right:r.right, bottom:r.bottom, width:r.width, height:r.height }; };
          for (const node of document.querySelectorAll('.xm-brand-mark,.xm-brand-copy strong,.xm-brand-copy small')) {
            const r = rect(node);
            for (let parent=node.parentElement;parent;parent=parent.parentElement) {
              const s=getComputedStyle(parent), b=rect(parent);
              const x=/^(hidden|clip|auto|scroll)$/.test(s.overflowX), y=/^(hidden|clip|auto|scroll)$/.test(s.overflowY);
              if ((x && (r.x < b.x-0.75 || r.right > b.right+0.75)) || (y && (r.y < b.y-0.75 || r.bottom > b.bottom+0.75))) {
                clips.push({ child:node.className || node.tagName, ancestor:parent.className || parent.tagName, childRect:r, ancestorRect:b }); break;
              }
            }
          }
          const scroll=document.querySelector('.fixture-scroll');
          const sameNodes=window.fixtureNodes.every(node=>node.isConnected);
          const root=document.querySelector('.'+prefix+'_root');
          const sidebarWidth=rect(root).width;
          return { clips, sameNodes, sidebarWidth, expectedWidth:width, scrollTop:scroll.scrollTop, scrollOverflow:getComputedStyle(scroll).overflowY,
            brandIdentityHeight:collapsed?null:rect(document.querySelector('.'+prefix+'_brandIdentity')).height,
            markHeight:rect(document.querySelector('.xm-brand-mark')).height };
        }, { prefix, width, collapsed });
        for (const action of collapsed ? ['new','toggle'] : ['brand','new','toggle']) await page.locator(`[data-action="${action}"]`).click();
        result.callbacks = await page.evaluate(() => window.fixtureEvents);
        result.passed = result.clips.length===0 && result.sameNodes && result.sidebarWidth===width && result.scrollTop===43 &&
          result.scrollOverflow==='auto' && result.callbacks.new===1 && result.callbacks.toggle===1 && (collapsed || result.callbacks.brand===1);
        const label=`${prefix}-${scale}-${width}x${height}-${collapsed?'rail':'wide'}`;
        if ((scale===1.5 && width===280 && height===720) || !result.passed) {
          result.screenshot=path.join(out,`${stage}-${label}.png`);
          await page.screenshot({path:result.screenshot,clip:{x:0,y:0,width:Math.max(width,160),height:Math.min(height,210)},animations:'disabled'});
        }
        result.pause = await page.evaluate(({prefix,collapsed,width}) => {
          document.documentElement.removeAttribute('data-xiaomu-skin');
          const row=document.querySelector('.'+prefix+'_logoRow');
          const identity=document.querySelector('.'+prefix+'_brandIdentity');
          const root=document.querySelector('.'+prefix+'_root');
          const rowHeight=row.getBoundingClientRect().height;
          const identityHeight=identity?.getBoundingClientRect().height ?? null;
          const scrollTop=document.querySelector('.fixture-scroll').scrollTop;
          return {scope:'CSS gating only; this fixture does not execute native slot disposal',rowHeight,identityHeight,scrollTop,
            passed:rowHeight===(collapsed?36:60) && (collapsed||identityHeight===24) && scrollTop===43 && root.getBoundingClientRect().width===width && window.fixtureNodes.every(node=>node.isConnected)};
        },{prefix,collapsed,width});
        result.passed &&= result.pause.passed;
        report.cases.push({label,prefix,scale,width,height,collapsed,...result});
        await page.close();
      }
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
report.passed=report.cases.filter(item=>item.passed).length;
report.failed=report.cases.length-report.passed;
await fs.writeFile(path.join(out,`${stage}-report.json`),JSON.stringify(report,null,2));
console.log(JSON.stringify({stage,cases:report.cases.length,passed:report.passed,failed:report.failed,externalRequests:report.externalRequests,pageErrors:report.pageErrors.length,out}));
if (report.failed || report.pageErrors.length || report.externalRequests) process.exitCode=1;
