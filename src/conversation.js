function installConversation(ctx, React, options) {
  const h = React.createElement;
  const starters = [
    ['整理一个项目', '先看看这个项目的目录，整理一下接下来要做的事。', 'M3 19V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v1M3 19l3-8h16l-3 8H3Z M15 15c0-3 2-4 5-4-1 3-2 4-5 4Zm0 0 3-2'],
    ['一起看代码', '帮我看看这段代码，找出需要修改的地方。', 'm7 7-5 5 5 5m10-10 5 5-5 5m-7 2 4-14'],
    ['记下一个想法', '把这个想法记下来，整理成几步能做的事。', 'M14 3H5v18h14V8l-5-5Zm0 0v5h5M8 12h8m-8 4h6'],
  ];

  function useAppearance() {
    const [value, setValue] = React.useState(() => ({ ...options.getSettings() }));
    React.useEffect(() => options.subscribe(next => setValue({ ...next })), []);
    return value;
  }

  function writable(value) {
    return value.enabled && value.blank && !!value.sessionId && value.workspace
      && value.input?.phase === 'plain'
      && (canInsert(value.actions)
        || (typeof value.actions?.setDraft === 'function' && value.input.occurrences.length === 0));
  }

  function canInsert(actions) {
    return typeof actions?.captureInsertion === 'function' && typeof actions.insertText === 'function';
  }

  function nativeEditable(row) {
    if (!row?.isConnected) return false;
    const scopeSelector = '[data-composer-seat], [data-composer-dock], [data-phase="hero"], [data-content-phase="hero"]';
    const scope = row.closest(scopeSelector);
    if (!scope) return false;
    const editors = [...scope.querySelectorAll('[data-composer-input], [data-composer-card] textarea')]
      .filter(editor => editor.closest(scopeSelector) === scope);
    if (editors.length !== 1) return false;
    const editor = editors[0];
    if (editor.getAttribute('aria-disabled') === 'true' || editor.getAttribute('aria-readonly') === 'true') return false;
    return editor.tagName === 'TEXTAREA' ? !editor.disabled && !editor.readOnly : editor.isContentEditable;
  }

  function Starters(props) {
    const input = props.useInput(value => value);
    const workspace = props.useWorkspaces(value => value.phase === 'ready'
      && value.items.some(item => item.sessionIds.includes(props.sessionId)));
    const appearance = useAppearance();
    const [notice, setNotice] = React.useState('');
    const [editable, setEditable] = React.useState(false);
    const row = React.useRef(null);
    const latest = React.useRef(null);
    const insertion = React.useRef(null);
    latest.current = { input, actions: props.inputActions, workspace,
      sessionId: props.sessionId, blank: props.session?.blank === true, enabled: appearance.enabled };
    React.useEffect(() => {
      const sync = () => setEditable(nativeEditable(row.current));
      sync();
      return options.subscribeComposerState(sync);
    }, [appearance.enabled, props.session?.blank, props.sessionId]);
    if (!appearance.enabled || props.session?.blank !== true) return null;

    function append(prompt) {
      const current = latest.current;
      const captured = insertion.current;
      insertion.current = null;
      if (!writable(current) || !nativeEditable(row.current)) return;
      if (captured && (captured.actions !== current.actions || captured.sessionId !== current.sessionId)) {
        setNotice('会话有变化，再点一次就好。');
        return;
      }
      if (canInsert(current.actions)) {
        const span = captured?.prompt === prompt && captured.actions === current.actions
          ? captured.span : current.actions.captureInsertion();
        // TokenSpan uses the editor's detect coordinates, not draft's clipboard
        // projection. Collapse to the selection end to retain selected chips/text.
        if (!current.actions.insertText(prompt, { ...span, start: span.end })) {
          setNotice('内容有变化，再点一次就好。');
          return;
        }
      } else {
        // Legacy public setDraft has no revision guard and discards reference chips.
        // It is used only for the latest rendered, plain-text-only snapshot.
        current.actions.setDraft(current.input.draft + (current.input.draft ? '\n' : '') + prompt);
      }
      setNotice('');
    }

    const hint = !workspace || !props.sessionId ? '先选一个工作区。'
      : !canInsert(props.inputActions) && input.occurrences.length
        ? '此版本已有引用，请直接在输入框继续。' : notice;
    return h('div', { ref: row, className: 'xm-starter-row', role: 'group', 'aria-label': '开始入口', 'data-xiaomu-owned': 'true' },
      ...starters.map(([label, prompt, drawing]) => h('button', {
        key: label, type: 'button', className: 'xm-starter', disabled: !writable(latest.current) || !editable,
        onPointerDown: event => {
          insertion.current = null;
          const current = latest.current;
          if (event.button === 0 && writable(current) && nativeEditable(row.current)) {
            insertion.current = { prompt, actions: current.actions, sessionId: current.sessionId,
              span: canInsert(current.actions) ? current.actions.captureInsertion() : null };
          }
        },
        onPointerCancel: () => { insertion.current = null; },
        onKeyDown: () => { insertion.current = null; },
        onClick: () => append(prompt),
      }, h('svg', { className: 'xm-starter-glyph', width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: drawing })), label)),
      h('p', { className: 'xm-home-hint', role: 'status' }, hint));
  }

  function HeroFrame(props) {
    const appearance = useAppearance();
    const owner = React.useRef(null);
    const video = React.useRef(null);
    const show = props.hero && appearance.enabled;
    React.useEffect(() => {
      if (!show) return;
      const element = video.current;
      const release = options.registerVideo(element, owner.current);
      return () => {
        release();
        element.pause();
      };
    }, [show]);
    // The wrapper and native child position stay stable through hero/chat and
    // pause transitions. Only this plugin's scene mounts and unmounts.
    return h('div', { className: 'xm-hero-frame', 'data-xiaomu-home': show ? 'true' : undefined },
      show ? h('div', { ref: owner, className: 'xm-scene', 'data-xiaomu-owned': 'true', 'aria-hidden': 'true' },
        h('img', { className: 'xm-scene-poster', src: options.assets.poster, alt: '' }),
        h('video', { ref: video, className: 'xm-scene-video', src: options.assets.background, poster: options.assets.poster,
          muted: true, loop: true, playsInline: true, preload: 'metadata',
          onLoadedData: event => event.currentTarget.parentElement?.classList.add('xm-video-ready') })) : null,
      props.children);
  }

  const releases = [
    ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({ name: 'conversation.input.dock', id: 'xiaomu-starters', order: -10 }, Starters)),
    ctx.slots.inject('conversation.hero.frame', () => {
      const release = ctx.slots.register({ name: 'conversation.hero.frame', id: 'xiaomu-background', order: 0 }, HeroFrame);
      options.onHeroFrameAvailable(true);
      return () => { release(); options.onHeroFrameAvailable(false); };
    }),
  ];
  return { dispose() { releases.reverse().forEach(release => release()); } };
}
