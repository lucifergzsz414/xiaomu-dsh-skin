function installXiaomuDetails(ctx, React) {
  const h = React.createElement;
  const drawings = {
    leaf: '<path d="M5 18C4 9 9 4 20 4c0 10-4 16-12 15M5 21 16 10M9 15l-1-4m5 0 4 1"/>',
    new: '<path d="M17 19H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10m-4 5v7m-3.5-3.5h7M17 11c-1-4 1-7 5-8 1 4-1 7-5 8Zm0 0 3-5"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 6 6M7 10c0-3 2-4 5-4 0 3-2 4-5 4Z"/>',
    view: '<path d="M5 4v16m7-16v16m7-12v12M2 9h6m1 6h6m1-4h6M17 6c-1-3 1-5 4-5 0 3-2 5-4 5Z"/>',
    folder: '<path d="M3 19V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v1M3 19l3-8h16l-3 8H3Z"/><path d="M15 15c0-3 2-4 5-4-1 3-2 4-5 4Zm0 0 3-2"/>',
    settings: '<path d="m9 3 1 3h4l1-3 3 2-1 3 2 2 3-1v4l-3 1-2 2 1 3-3 2-2-2h-3l-2 2-3-2 1-3-2-2-3-1V9l3-1 2-2-1-2 4-1Z"/><circle cx="11.5" cy="12" r="3"/><path d="M17 7c-1-3 1-5 5-5 0 3-2 5-5 5Z"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m4-7c0-3 2-5 5-5 0 3-2 5-5 5Zm0 0 3-3"/>',
    code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-7 2 4-14"/>',
    note: '<path d="M14 3H5v18h14V8l-5-5Zm0 0v5h5M8 12h8m-8 4h6"/>',
  };
  const iconUrls = Object.fromEntries(Object.entries(drawings).map(([name, drawing]) => [name,
    `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`)}")`,
  ]));
  const iconRules = [
    ['button.hHd-Xa_newSession svg', 'new'],
    ['button.qDHVXG_searchButton[aria-label="搜索会话"] svg', 'search'],
    ['button[aria-label="视图选项"] svg', 'view'],
    ['button[aria-label="添加工作区"] svg', 'folder'],
    ['[data-slot="sidebar.settings"] button.VOzbGW_trigger svg', 'settings'],
    ['button.hHd-Xa_toggle .hHd-Xa_panelIcon', 'panel'],
  ];
  const changedIcons = new Map();
  const settingsLabels = new Map();
  const ownedNodes = new Set();
  const modelMenuSelector = '._7KE1Ra_menu[role="menu"]';
  const menuTabIndexes = new Map();
  let modelFocus = null;

  function trackModelFocus(event) {
    const menu = event.target.closest?.(modelMenuSelector);
    modelFocus = menu ? { menu, node: event.target } : null;
  }

  function clearOutsideModelFocus(event) {
    if (modelFocus && !modelFocus.menu.contains(event.target)) modelFocus = null;
  }

  function restoreModelFocus() {
    for (const menu of menuTabIndexes.keys()) {
      if (!menu.isConnected) menuTabIndexes.delete(menu);
    }
    if (!modelFocus?.menu.isConnected) { modelFocus = null; return; }
    const { menu, node } = modelFocus;
    // A pane switch unmounts the focused cell. Never take focus from another control.
    if (node.isConnected || ![document.body, document.documentElement].includes(document.activeElement)) return;
    const items = [...menu.querySelectorAll('[role="menuitem"], [role="menuitemradio"]')]
      .filter((item) => !item.disabled && item.getAttribute('aria-disabled') !== 'true' && item.getClientRects().length);
    const next = items.find((item) => item.getAttribute('aria-checked') === 'true') || items[0];
    if (next) next.focus({ preventScroll: true });
    else {
      if (!menuTabIndexes.has(menu)) menuTabIndexes.set(menu, menu.getAttribute('tabindex'));
      menu.tabIndex = -1;
      menu.focus({ preventScroll: true });
    }
  }

  function closePermissionMenu(event) {
    if (event.key !== 'Escape') return;
    const trigger = document.querySelector('.VOzbGW_panel button.oY77xG_selector[aria-expanded="true"]');
    const menu = document.querySelector('._list_19372_8[role="menu"]');
    if (!trigger || !menu?.getClientRects().length) return;
    // Both native overlays listen on document. Close only the inner menu via its
    // existing toggle, so the next Escape still belongs to the settings panel.
    event.preventDefault();
    event.stopPropagation();
    trigger.click();
    trigger.focus({ preventScroll: true });
  }

  document.addEventListener('focusin', trackModelFocus);
  document.addEventListener('pointerdown', clearOutsideModelFocus, true);
  document.addEventListener('keydown', closePermissionMenu, true);

  function Mark(props) {
    return h('span', { className: `xm-brand-mark ${props.className || ''}`, 'aria-hidden': 'true' },
      h('svg', { viewBox: '0 0 24 24', fill: 'none' },
        h('path', { d: 'M5 18C4 9 9 4 20 4c0 10-4 16-12 15M5 21 16 10M9 15l-1-4m5 0 4 1', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' })));
  }
  function Name() {
    return h('span', { className: 'xm-brand-copy' }, h('strong', null, '小睦'), h('small', null, 'DeepSeek Harness'));
  }
  const releaseSlots = [
    ctx.slots.inject('sidebar.brand.mark', () => ctx.slots.register({ name: 'sidebar.brand.mark', priority: -10 }, Mark)),
    ctx.slots.inject('sidebar.brand.name', () => ctx.slots.register({ name: 'sidebar.brand.name', priority: -10 }, Name)),
    ctx.slots.inject('conversation.hero.brand.mark', () => ctx.slots.register({ name: 'conversation.hero.brand.mark', priority: -10 }, Mark)),
  ];

  function icon(name) {
    const span = document.createElement('span');
    span.className = 'xm-detail-icon';
    span.style.setProperty('--xm-glyph-image', iconUrls[name]);
    span.setAttribute('aria-hidden', 'true');
    return span;
  }

  function remember(node) {
    node.dataset.xiaomuOwned = 'true';
    ownedNodes.add(node);
    return node;
  }

  function addHomeDetails(hero) {
    const headline = hero.querySelector('.pXSMma_headline');
    if (headline && !hero.querySelector('.xm-home-intro')) {
      const intro = remember(document.createElement('div'));
      intro.className = 'xm-home-intro';
      const eyebrow = document.createElement('div');
      eyebrow.className = 'xm-home-eyebrow';
      eyebrow.append(icon('leaf'), document.createTextNode('窗边，有个位置。'));
      const title = document.createElement('h1');
      title.className = 'xm-home-title';
      title.textContent = '……从这里开始吧。';
      const note = document.createElement('p');
      note.className = 'xm-home-note';
      note.textContent = '把想做的事写下来，我们接着往下做。';
      intro.append(eyebrow, title, note);
      headline.before(intro);
    }

    const composer = hero.querySelector('.wSkVaW_composerHero');
    if (!composer) return;
    let starters = composer.querySelector('.xm-starter-row');
    if (!starters) {
      starters = remember(document.createElement('div'));
      starters.className = 'xm-starter-row';
      starters.setAttribute('role', 'group');
      starters.setAttribute('aria-label', '开始入口');
      for (const [glyph, label, prompt] of [
        ['folder', '整理一个项目', '先看看这个项目的目录，整理一下接下来要做的事。'],
        ['code', '一起看代码', '帮我看看这段代码，找出需要修改的地方。'],
        ['note', '记下一个想法', '把这个想法记下来，整理成几步能做的事。'],
      ]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'xm-starter';
        button.append(icon(glyph), document.createTextNode(label));
        button.addEventListener('click', () => {
          const editor = hero.querySelector('textarea.uV2eYG_input');
          if (!editor || editor.disabled || editor.readOnly || editor.dataset.phase === 'inert') return;
          const value = editor.value ? `${editor.value}\n${prompt}` : prompt;
          // Use the native input event so DSH remains the owner of this draft.
          Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(editor, value);
          editor.dispatchEvent(new Event('input', { bubbles: true }));
          editor.focus();
          editor.setSelectionRange(value.length, value.length);
        });
        starters.append(button);
      }
      const hint = document.createElement('p');
      hint.className = 'xm-home-hint';
      starters.append(hint);
      composer.append(starters);
    }
    const editor = hero.querySelector('textarea.uV2eYG_input');
    const unavailable = !editor || editor.disabled || editor.readOnly || editor.dataset.phase === 'inert';
    for (const button of starters.querySelectorAll('button')) button.disabled = unavailable;
    const hint = starters.querySelector('.xm-home-hint');
    const text = unavailable ? '先选一个工作区。' : '';
    if (hint.textContent !== text) hint.textContent = text;
  }

  function restoreIcon(svg, previous) {
    if (previous.marker === null) svg.removeAttribute('data-xm-glyph');
    else svg.setAttribute('data-xm-glyph', previous.marker);
    if (previous.image) svg.style.setProperty('--xm-glyph-image', previous.image, previous.priority);
    else svg.style.removeProperty('--xm-glyph-image');
  }

  function restoreSettingsLabel(button, previous) {
    for (const name of ['aria-label', 'title']) {
      if (button.getAttribute(name) !== '设置') continue;
      if (previous[name] === null) button.removeAttribute(name);
      else button.setAttribute(name, previous[name]);
    }
  }

  function reconcile() {
    const selected = new Set();
    for (const [selector, name] of iconRules) {
      for (const svg of document.querySelectorAll(selector)) {
        selected.add(svg);
        if (!changedIcons.has(svg)) changedIcons.set(svg, {
          marker: svg.getAttribute('data-xm-glyph'),
          image: svg.style.getPropertyValue('--xm-glyph-image'),
          priority: svg.style.getPropertyPriority('--xm-glyph-image'),
        });
        if (svg.dataset.xmGlyph !== name) {
          svg.dataset.xmGlyph = name;
          svg.style.setProperty('--xm-glyph-image', iconUrls[name]);
        }
      }
    }
    for (const [svg, previous] of changedIcons) {
      if (!selected.has(svg)) { restoreIcon(svg, previous); changedIcons.delete(svg); }
    }
    for (const button of document.querySelectorAll('[data-slot="sidebar.settings"] button.VOzbGW_rail')) {
      if (settingsLabels.has(button) || button.getAttribute('aria-label')) continue;
      settingsLabels.set(button, { 'aria-label': button.getAttribute('aria-label'), title: button.getAttribute('title') });
      button.setAttribute('aria-label', '设置');
      if (!button.getAttribute('title')) button.setAttribute('title', '设置');
    }
    for (const [button, previous] of settingsLabels) {
      if (!button.isConnected) { restoreSettingsLabel(button, previous); settingsLabels.delete(button); }
    }
    for (const hero of document.querySelectorAll('div[data-phase="hero"]')) addHomeDetails(hero);
    for (const node of ownedNodes) if (!node.isConnected) ownedNodes.delete(node);
    restoreModelFocus();
  }

  return {
    reconcile,
    dispose() {
      document.removeEventListener('focusin', trackModelFocus);
      document.removeEventListener('pointerdown', clearOutsideModelFocus, true);
      document.removeEventListener('keydown', closePermissionMenu, true);
      for (const [menu, previous] of menuTabIndexes) {
        if (menu.getAttribute('tabindex') !== '-1') continue;
        if (previous === null) menu.removeAttribute('tabindex');
        else menu.setAttribute('tabindex', previous);
      }
      menuTabIndexes.clear();
      modelFocus = null;
      releaseSlots.reverse().forEach((release) => release());
      ownedNodes.forEach((node) => node.remove());
      ownedNodes.clear();
      changedIcons.forEach((previous, svg) => restoreIcon(svg, previous));
      changedIcons.clear();
      settingsLabels.forEach((previous, button) => restoreSettingsLabel(button, previous));
      settingsLabels.clear();
    },
  };
}
