import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const file = new URL('../src/conversation.js', import.meta.url);
const source = await fs.readFile(file, 'utf8');
const install = vm.runInNewContext('(' + source + ')');

// These are public-slot contract fixtures, not a DSH host or remote-user UI.
function harness({ modern = true, frameAvailable = true } = {}) {
  const slots = new Map(), declared = new Map(), subscriptions = new Set(), composerSubscriptions = new Set();
  const calls = { insert: [], captures: 0, drafts: [], submit: 0, availability: [], videos: [], releases: 0 };
  let settings = { enabled: true, motion: true, strength: 75 };
  let input = { draft: '已有草稿', draftRev: 7, phase: 'plain', attachmentIds: ['keep-image'], occurrences: [] };
  const props = { sessionId: 'session-1', session: { blank: true }, useInput: pick => pick(input), useWorkspaces: pick => pick(workspaces), inputActions: {} };
  let workspaces = { phase: 'ready', items: [{ sessionIds: ['session-1'] }] };
  let selection, detectLength;
  const nativeScope = { querySelectorAll: () => nativeEditors };
  const nativeEditor = { tagName: 'DIV', attributes: { contenteditable: 'true' }, disabled: false, readOnly: false,
    get isContentEditable() { return ['true', 'plaintext-only'].includes(this.attributes.contenteditable); },
    getAttribute(name) { return this.attributes[name] ?? null; }, closest() { return nativeScope; } };
  let nativeEditors = [nativeEditor];
  let nativeRow = { isConnected: true, closest() { return nativeScope; } };
  const actions = props.inputActions;
  actions.setDraft = text => { calls.drafts.push(text); input.draft = text; };
  actions.submit = () => { calls.submit++; };
  if (modern) {
    actions.captureInsertion = () => { calls.captures++; const end = detectLength ?? input.draft.length; return { ...(selection || { start: end, end }), draftRev: input.draftRev }; };
    // This action double enforces the real detect-coordinate bounds and CAS.
    // Lexical's projection/rendering is not recreated by this contract fixture.
    actions.insertText = (text, span) => { calls.insert.push({ text, span }); if (span.draftRev !== input.draftRev || input.phase !== 'plain' || span.start < 0 || span.start > span.end || span.end > (detectLength ?? input.draft.length)) return false; input.draft += text; input.draftRev++; return true; };
  }
  let current;
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: initial => current.state(initial),
    useRef: initial => current.ref(initial),
    useEffect: (effect, deps) => current.effect(effect, deps),
  };
  const ctx = { slots: {
    inject(name, callback) { const item = { callback, release: null }; declared.set(name, item); if (name !== 'conversation.hero.frame' || frameAvailable) item.release = callback(); return () => { item.release?.(); declared.delete(name); }; },
    register(info, component) { slots.set(info.name, component); return () => { slots.delete(info.name); }; },
  } };
  const installed = install(ctx, React, {
    assets: { poster: 'poster-image', background: 'background-video' },
    getSettings: () => settings,
    subscribe(callback) { subscriptions.add(callback); return () => subscriptions.delete(callback); },
    subscribeComposerState(callback) { composerSubscriptions.add(callback); return () => composerSubscriptions.delete(callback); },
    registerVideo(video, owner) { calls.videos.push({ video, owner }); return () => { calls.releases++; }; },
    onHeroFrameAvailable(value) { calls.availability.push(value); },
  });
  function renderer(name) {
    const values = [], effects = [];
    let index = 0, pending = [];
    const api = {
      state(initial) { const i = index++; if (!(i in values)) values[i] = typeof initial === 'function' ? initial() : initial; return [values[i], value => { values[i] = typeof value === 'function' ? value(values[i]) : value; }]; },
      ref(initial) { const i = index++; return values[i] ||= { current: initial }; },
      effect(callback, deps) { const i = index++; const old = effects[i]; if (!old || deps.some((v, n) => v !== old.deps[n])) pending.push(() => { old?.cleanup?.(); effects[i] = { deps, callback, cleanup: callback() }; }); },
      render(value = props, mount = node => { for (const item of descendants(node, item => item.props.className === 'xm-starter-row')) item.props.ref.current = nativeRow; }) { index = 0; pending = []; current = api; const node = slots.get(name)(value); mount(node); pending.forEach(run => run()); return node; },
      unmount() { effects.forEach(item => item?.cleanup?.()); },
      replayEffects() { effects.forEach(item => { if (item) { item.cleanup?.(); item.cleanup = item.callback(); } }); },
    };
    return api;
  }
  return { slots, declared, calls, settings, get input() { return input; }, props, actions, installed, renderer,
    replaceInput(next) { input = next; },
    setSelection(span, length) { selection = span; detectLength = length; },
    setWorkspace(next) { workspaces = next; },
    nativeEditor,
    setNativeEditors(next) { nativeEditors = next; },
    setNativeRow(next) { nativeRow = next; },
    notifyComposer() { composerSubscriptions.forEach(callback => callback()); },
    updateSettings(next) { settings = { ...settings, ...next }; subscriptions.forEach(callback => callback(settings)); },
    get subscriptionCount() { return subscriptions.size; },
    get composerSubscriptionCount() { return composerSubscriptions.size; },
  };
}
function descendants(node, predicate) { if (!node?.props) return []; return [...(predicate(node) ? [node] : []), ...node.children.flat(Infinity).flatMap(child => descendants(child, predicate))]; }
const buttons = node => descendants(node, item => item.type === 'button');
function mountFrame(node) { for (const item of descendants(node, item => item.props.ref)) item.props.ref.current = item.type === 'video' ? { src: item.props.src, pause() { this.paused = true; }, removeAttribute(name) { delete this[name]; }, load() {} } : { isConnected: true, classList: { add() {} } }; }

test('modern public insertion uses detect coordinates and preserves reference chips and attachments', () => {
  const h = harness(); h.input.draft = 'A@a-very-long-file-reference.tsB'; h.input.occurrences = [{ source: 'file', ref: 'keep.ts' }]; h.setSelection({ start: 3, end: 3 }, 3);
  const references = h.input.occurrences, attachments = h.input.attachmentIds;
  const node = h.renderer('conversation.input.dock').render();
  const choices = buttons(node); assert.equal(choices.length, 3); choices[0].props.onClick();
  assert.equal(h.calls.insert.length, 1); assert.equal(h.calls.drafts.length, 0);
  assert.equal(h.calls.insert[0].span.start, 3); assert.equal(h.calls.insert[0].span.end, 3); assert.equal(h.calls.insert[0].span.draftRev, 7);
  assert.ok(h.input.draft.startsWith('A@a-very-long-file-reference.tsB')); assert.equal(h.input.occurrences, references); assert.equal(h.input.attachmentIds, attachments); assert.equal(h.calls.submit, 0);
});
test('modern stale revision is rejected instead of replacing later input', () => {
  const h = harness(), renderer = h.renderer('conversation.input.dock');
  const node = renderer.render(); buttons(node)[0].props.onPointerDown({ button: 0 }); h.replaceInput({ ...h.input, draftRev: h.input.draftRev + 1 });
  buttons(node)[0].props.onClick(); assert.equal(h.input.draft, '已有草稿'); assert.equal(h.calls.drafts.length, 0); assert.equal(h.calls.submit, 0);
});
test('legacy public setDraft appends pure text and leaves attachments alone', () => {
  const h = harness({ modern: false }), attachments = h.input.attachmentIds;
  buttons(h.renderer('conversation.input.dock').render())[1].props.onClick();
  assert.equal(h.calls.drafts.length, 1); assert.ok(h.input.draft.startsWith('已有草稿\n')); assert.equal(h.input.attachmentIds, attachments); assert.equal(h.calls.submit, 0);
});
test('legacy reference chips disable shortcut insertion rather than losing references', () => {
  const h = harness({ modern: false }); h.input.occurrences = [{ source: 'file', ref: 'keep.ts' }];
  const node = h.renderer('conversation.input.dock').render();
  assert.ok(buttons(node).every(button => button.props.disabled)); buttons(node)[0].props.onClick(); assert.equal(h.calls.drafts.length, 0);
});
test('every non-plain admission phase prevents writing, even through an old click handler', () => {
  for (const phase of ['adjudicating', 'claimed', 'submitting', 'sending']) {
    const h = harness(), render = h.renderer('conversation.input.dock'); const node = render.render(); h.input.phase = phase; render.render(); buttons(node)[0].props.onClick();
    assert.equal(h.calls.insert.length, 0); assert.equal(h.calls.drafts.length, 0); assert.ok(buttons(render.render()).every(button => button.props.disabled));
  }
});
test('pending, deleted or unselected workspaces do not enable optional shortcuts', () => {
  for (const state of [{ phase: 'loading', items: [{ sessionIds: ['session-1'] }] }, { phase: 'ready', items: [] }]) {
    const h = harness(); h.setWorkspace(state); const node = h.renderer('conversation.input.dock').render();
    assert.ok(buttons(node).every(button => button.props.disabled)); buttons(node)[0].props.onClick(); assert.equal(h.calls.insert.length, 0);
  }
  const h = harness(); h.props.sessionId = undefined; const node = h.renderer('conversation.input.dock').render(); assert.ok(buttons(node).every(button => button.props.disabled));
});
test('existing nonblank sessions do not receive home shortcuts', () => {
  const h = harness(); h.props.session.blank = false; assert.equal(h.renderer('conversation.input.dock').render(), null);
});
test('retained click handlers read the latest rendered input and action refs', () => {
  const h = harness(), render = h.renderer('conversation.input.dock'); const first = render.render();
  h.input.draft = '新草稿'; h.input.draftRev = 9; render.render(); buttons(first)[2].props.onClick();
  assert.equal(h.calls.insert[0].span.start, 3); assert.equal(h.calls.insert[0].span.draftRev, 9); assert.ok(h.input.draft.startsWith('新草稿'));
});
test('hero frame preserves the native child position across phase and appearance changes', () => {
  const h = harness(), render = h.renderer('conversation.hero.frame'), child = { nativeComposer: true };
  const hero = render.render({ hero: true, children: child }, mountFrame);
  assert.equal(hero.type, 'div'); assert.equal(hero.props['data-xiaomu-home'], 'true'); assert.equal(hero.children[1], child); assert.equal(h.calls.videos.length, 1);
  const chat = render.render({ hero: false, children: child }); assert.equal(chat.type, hero.type); assert.equal(chat.children[1], child); assert.equal(chat.children[0], null); assert.equal(h.calls.releases, 1);
  h.updateSettings({ enabled: false }); const paused = render.render({ hero: true, children: child }); assert.equal(paused.children[1], child); assert.equal(paused.children[0], null); assert.equal(paused.props['data-xiaomu-home'], undefined);
  render.unmount(); assert.equal(h.subscriptionCount, 0);
});
test('unavailable hero frame leaves the legacy background route available and cleans registrations', () => {
  const h = harness({ frameAvailable: false }); assert.equal(h.slots.has('conversation.hero.frame'), false); assert.equal(h.calls.availability.length, 0);
  h.installed.dispose(); assert.equal(h.slots.size, 0); assert.equal(h.declared.size, 0);
});
test('available frame and shortcut registrations are released when the contribution is disposed', () => {
  const h = harness(); assert.deepEqual(h.calls.availability, [true]); h.installed.dispose(); assert.deepEqual(h.calls.availability, [true, false]); assert.equal(h.slots.size, 0);
});
test('effect replay preserves React-owned video source while releasing old media registration', () => {
  const h = harness(), render = h.renderer('conversation.hero.frame'); render.render({ hero: true, children: null }, mountFrame);
  const video = h.calls.videos[0].video; render.replayEffects();
  assert.equal(video.src, 'background-video'); assert.equal(h.calls.videos.length, 2); assert.equal(h.calls.releases, 1);
  render.unmount(); assert.equal(h.calls.releases, 2); assert.equal(h.subscriptionCount, 0);
});
test('empty drafts get one prompt without a leading blank line and never submit', () => {
  const h = harness(); h.input.draft = ''; buttons(h.renderer('conversation.input.dock').render())[0].props.onClick();
  assert.ok(h.input.draft.startsWith('先看看')); assert.equal(h.calls.submit, 0);
});
test('an editor selection containing a chip is collapsed to its end rather than replaced', () => {
  const h = harness(); h.input.draft = 'A@selected-file.tsB'; h.input.occurrences = [{ source: 'file', ref: 'selected-file.ts' }]; h.setSelection({ start: 0, end: 2 }, 3);
  const button = buttons(h.renderer('conversation.input.dock').render())[0]; button.props.onPointerDown({ button: 0 }); button.props.onClick();
  assert.equal(h.calls.insert[0].span.start, 2); assert.equal(h.calls.insert[0].span.end, 2); assert.ok(h.input.draft.startsWith('A@selected-file.tsB')); assert.equal(h.input.occurrences.length, 1); assert.equal(h.calls.drafts.length, 0);
});
test('keyboard activation uses the retained nonterminal caret instead of clipboard length', () => {
  const h = harness(); h.setSelection({ start: 1, end: 1 }, 4);
  const button = buttons(h.renderer('conversation.input.dock').render())[0]; button.props.onKeyDown({ key: 'Enter' }); button.props.onClick();
  assert.equal(h.calls.insert[0].span.start, 1); assert.equal(h.calls.insert[0].span.end, 1);
});
test('pointer cancellation discards an earlier capture before keyboard activation', () => {
  const h = harness(), button = buttons(h.renderer('conversation.input.dock').render())[0];
  h.setSelection({ start: 1, end: 1 }, 4); button.props.onPointerDown({ button: 0 }); button.props.onPointerCancel(); h.setSelection({ start: 2, end: 2 }, 4); button.props.onClick();
  assert.equal(h.calls.captures, 2); assert.equal(h.calls.insert[0].span.start, 2);
});
test('a pointer gesture captured in another session cannot write to the newly rendered session', () => {
  const h = harness(), render = h.renderer('conversation.input.dock');
  const old = render.render(); buttons(old)[0].props.onPointerDown({ button: 0 });
  h.props.sessionId = 'session-2'; h.setWorkspace({ phase: 'ready', items: [{ sessionIds: ['session-2'] }] }); render.render();
  buttons(old)[0].props.onClick(); assert.equal(h.calls.insert.length, 0); assert.equal(h.calls.drafts.length, 0);
});
test('live native editor gates reject blocked, removed, readonly and missing input before capture or click', () => {
  for (const prepare of [
    h => { h.nativeEditor.attributes.contenteditable = 'false'; },
    h => { h.nativeEditor.attributes['aria-disabled'] = 'true'; },
    h => { h.nativeEditor.attributes['aria-readonly'] = 'true'; },
    h => { h.nativeEditor.tagName = 'TEXTAREA'; h.nativeEditor.disabled = true; },
    h => { h.nativeEditor.tagName = 'TEXTAREA'; h.nativeEditor.readOnly = true; },
    h => { h.setNativeEditors([]); },
  ]) {
    const h = harness(), render = h.renderer('conversation.input.dock'); render.render(); const node = render.render();
    prepare(h); buttons(node)[0].props.onPointerDown({ button: 0 }); buttons(node)[0].props.onClick();
    assert.equal(h.calls.captures, 0); assert.equal(h.calls.insert.length, 0); assert.equal(h.calls.drafts.length, 0);
    h.notifyComposer(); assert.ok(buttons(render.render()).every(button => button.props.disabled)); render.unmount(); assert.equal(h.composerSubscriptionCount, 0);
  }
});
test('real Chromium editor attributes gate same-composer actions without borrowing another pane', async () => {
  const require = createRequire(import.meta.url);
  const { chromium } = require(process.env.XIAOMU_PLAYWRIGHT_MODULE || 'C:/Users/Administrator/AppData/Local/OpenAI/Codex/runtimes/cua_node/23b8c1efed953688/bin/node_modules/playwright');
  const temporary = fileURLToPath(new URL('../../conversation-browser-temp/', import.meta.url));
  await fs.mkdir(temporary, { recursive: true }); process.env.TEMP = temporary; process.env.TMP = temporary;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.XIAOMU_CHROMIUM_PATH || 'C:/Users/Administrator/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe' });
  try {
    const page = await browser.newPage(); let requests = 0; const errors = [];
    await page.route('**/*', route => { requests++; return route.abort(); });
    page.on('pageerror', error => errors.push(error.message));
    const results = await page.evaluate(({ source, harnessSource, walkSource }) => {
      window.install = (0, eval)('(' + source + ')');
      window.descendants = (0, eval)('(' + walkSource + ')');
      const make = (0, eval)('(' + harnessSource + ')');
      const scenarios = ['editable', 'blocked', 'removed', 'aria-disabled', 'aria-readonly', 'missing', 'readonly-textarea', 'disabled-textarea', 'nested-other-pane', 'restored'];
      return scenarios.map(name => {
        document.body.innerHTML = '<div data-phase="hero"><div data-composer-seat id="a"><div id="dock"><div id="row"></div></div><div data-composer-card><div data-composer-input contenteditable="true" role="textbox" id="editor"></div></div></div><div data-composer-seat id="b"><div data-composer-card><div data-composer-input contenteditable="true" role="textbox"></div></div></div></div>';
        const h = make(); h.setNativeRow(document.getElementById('row'));
        const render = h.renderer('conversation.input.dock'); render.render(); const old = render.render();
        const editor = document.getElementById('editor');
        if (name === 'blocked' || name === 'removed') editor.contentEditable = 'false';
        if (name === 'aria-disabled') editor.setAttribute('aria-disabled', 'true');
        if (name === 'aria-readonly') editor.setAttribute('aria-readonly', 'true');
        if (name === 'missing') editor.remove();
        if (name === 'readonly-textarea' || name === 'disabled-textarea') { const textarea = document.createElement('textarea'); textarea.readOnly = name === 'readonly-textarea'; textarea.disabled = name === 'disabled-textarea'; editor.replaceWith(textarea); }
        if (name === 'nested-other-pane') { editor.remove(); const nested = document.createElement('div'); nested.setAttribute('data-composer-seat', ''); nested.innerHTML = '<div data-composer-input contenteditable="true"></div>'; document.getElementById('a').append(nested); }
        if (name === 'restored') { editor.contentEditable = 'false'; h.notifyComposer(); render.render(); editor.contentEditable = 'true'; }
        h.notifyComposer(); const current = render.render();
        const oldButton = window.descendants(old, item => item.type === 'button')[0]; oldButton.props.onPointerDown({ button: 0 }); oldButton.props.onClick();
        const disabled = window.descendants(current, item => item.type === 'button')[0].props.disabled;
        const result = { name, disabled, captures: h.calls.captures, writes: h.calls.insert.length + h.calls.drafts.length, submits: h.calls.submit };
        render.unmount(); h.installed.dispose(); return result;
      });
    }, { source, harnessSource: harness.toString(), walkSource: descendants.toString() });
    for (const result of results) {
      const accepts = ['editable', 'restored'].includes(result.name);
      assert.equal(result.writes, accepts ? 1 : 0, result.name);
      assert.equal(result.captures, accepts ? 1 : 0, result.name);
      assert.equal(result.disabled, !accepts, result.name);
      assert.equal(result.submits, 0, result.name);
    }
    assert.equal(requests, 0); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
test('all three official contracts declare the input dock and published input hooks', async () => {
  const base = process.env.XIAOMU_DSH_SAMPLES
    ? pathToFileURL(path.resolve(process.env.XIAOMU_DSH_SAMPLES) + path.sep)
    : new URL('../../native-samples/', import.meta.url);
  for (const version of ['0.1.1-rc.2', '0.1.5-rc.1', '0.2.2-rc.5']) {
    const url = new URL(version + '/dsh-client-ui-conversation/package/lib/types/client/contract/slots.d.ts', base);
    const declaration = await fs.readFile(url, 'utf8');
    assert.match(declaration, /'conversation\.input\.dock':\s*\{\s*kind: 'list';\s*scope: 'session';\s*owner: InputZone;/);
    assert.match(declaration, /useInput: SnapshotSelectorHook<InputState>/); assert.match(declaration, /inputActions: InputActions/);
    assert.match(declaration, /interface InputZone\s*\{\s*readonly session:/);
  }
});
