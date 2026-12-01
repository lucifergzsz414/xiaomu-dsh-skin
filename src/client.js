window.__ModuleLoader__.load({
  id: 'dsh-xiaomu-skin',
  factory(require) {
    const React = require('react');
    const { tokens, css, assets } = __XIAOMU_BUNDLE__;
    const installDetails = __XIAOMU_DETAILS__;
    const installConversation = __XIAOMU_CONVERSATION__;
    const h = React.createElement;

    return {
      name: 'xiaomu-skin',
      inject: ['theme', 'slots'],
      apply(ctx) {
        const KEY = 'dsh-xiaomu-skin:appearance:v1';
        const defaults = { enabled: true, motion: true, strength: 75, textSize: 16 };
        let settings = { ...defaults };
        try {
          const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
          if (saved) {
            settings = {
              enabled: typeof saved.enabled === 'boolean' ? saved.enabled : true,
              motion: typeof saved.motion === 'boolean' ? saved.motion : true,
              strength: Number.isFinite(saved.strength) ? Math.min(100, Math.max(20, saved.strength)) : 75,
              textSize: [16, 18, 20].includes(saved.textSize) ? saved.textSize : 16,
            };
          }
        } catch { /* A broken local preference should not prevent the native app from opening. */ }

        const subscribers = new Set();
        const composerSubscribers = new Set();
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        let active = false;
        let removeTokens;
        let observer;
        let frame = 0;
        let scene;
        let home;
        let backgroundVideo;
        let details;
        let opening;
        let nativeHeroFrame = false;
        let removeLegacyVideo;
        const backgroundVideos = new Map();

        const style = document.createElement('style');
        style.dataset.xiaomuStyle = 'true';
        style.textContent = css;
        document.head.append(style);

        function updateMedia() {
          const canPlay = active && settings.motion && !reducedMotion.matches && !document.hidden && !opening;
          for (const [video, owner] of backgroundVideos) {
            if (canPlay && owner.isConnected && video.getClientRects().length) {
              const pending = video.play();
              if (pending) pending.catch(() => owner.classList.remove('xm-video-ready'));
            } else {
              video.pause();
            }
          }
          if (opening?.video) {
            if (document.hidden) opening.video.pause();
            else if (opening.video.paused) opening.video.play().catch(() => {});
          }
        }

        function registerVideo(video, owner) {
          backgroundVideos.set(video, owner);
          updateMedia();
          scheduleReconcile();
          return () => {
            if (backgroundVideos.get(video) !== owner) return;
            backgroundVideos.delete(video);
            video.pause();
          };
        }

        function clearLegacyScene() {
          removeLegacyVideo?.();
          removeLegacyVideo = null;
          if (backgroundVideo) {
            backgroundVideo.pause();
            backgroundVideo.removeAttribute('src');
            backgroundVideo.load();
          }
          scene?.remove();
          scene = null;
          backgroundVideo = null;
        }

        function reconcile() {
          frame = 0;
          if (!active) return;
          if (nativeHeroFrame) clearLegacyScene();
          else ensureLegacyScene();
          const nextHome = nativeHeroFrame ? null : document.querySelector('[data-phase="hero"], [data-conversation-content][data-content-phase="hero"]');
          if (nextHome !== home) {
            home?.removeAttribute('data-xiaomu-home');
            home = nextHome;
            if (home) {
              home.dataset.xiaomuHome = 'true';
              if (scene) home.prepend(scene);
            } else {
              scene?.remove();
            }
            updateMedia();
          }
          details.reconcile();
        }

        function scheduleReconcile(records) {
          if (!active) return;
          const editors = 'textarea, [data-composer-input], [data-lexical-editor], [contenteditable="true"]';
          let composerChanged = false;
          let needsReconcile = !records?.length;
          for (const record of records || []) {
            const target = record.target;
            if (target.closest?.('[data-xiaomu-owned]')) continue;
            const insideEditor = target.closest?.(editors);
            if (record.type === 'attributes') {
              if (['disabled', 'readonly', 'contenteditable', 'aria-disabled', 'aria-readonly'].includes(record.attributeName)) {
                composerChanged ||= !!insideEditor || target.matches?.('[contenteditable]') && !!target.closest?.('[data-composer-card]');
              } else if (!insideEditor) {
                needsReconcile = true;
              }
              continue;
            }
            if (insideEditor) continue;
            for (const node of [...record.addedNodes, ...record.removedNodes]) {
              if (node.nodeType !== 1 || node.matches('[data-xiaomu-owned]')) continue;
              needsReconcile = true;
              composerChanged ||= node.matches(editors) || !!node.querySelector(editors);
            }
          }
          if (composerChanged) composerSubscribers.forEach(notify => notify());
          if (needsReconcile && !frame) frame = requestAnimationFrame(reconcile);
        }

        function ensureLegacyScene() {
          if (scene || nativeHeroFrame) return;
          scene = document.createElement('div');
          scene.className = 'xm-scene';
          scene.dataset.xiaomuOwned = 'true';
          scene.setAttribute('aria-hidden', 'true');
          const poster = document.createElement('img');
          poster.className = 'xm-scene-poster';
          poster.src = assets.poster;
          poster.alt = '';
          backgroundVideo = document.createElement('video');
          backgroundVideo.className = 'xm-scene-video';
          backgroundVideo.muted = true;
          backgroundVideo.loop = true;
          backgroundVideo.playsInline = true;
          backgroundVideo.preload = 'metadata';
          backgroundVideo.poster = assets.poster;
          const currentScene = scene;
          backgroundVideo.addEventListener('loadeddata', () => currentScene.classList.add('xm-video-ready'));
          backgroundVideo.src = assets.background;
          scene.append(poster, backgroundVideo);
          removeLegacyVideo = registerVideo(backgroundVideo, scene);
        }

        function activate() {
          if (active) return;
          active = true;
          document.documentElement.dataset.xiaomuSkin = 'true';
          document.documentElement.style.setProperty('--xm-reading-avatar', `url("${assets.reading}")`);
          removeTokens = ctx.theme.overrideTokens('dsh-xiaomu-skin', tokens);
          details = installDetails(ctx, React);
          observer = new MutationObserver(scheduleReconcile);
          observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-phase', 'data-content-phase', 'aria-label', 'readonly', 'disabled', 'contenteditable', 'aria-disabled', 'aria-readonly'] });
          reconcile();
        }

        function deactivate() {
          active = false;
          for (const video of backgroundVideos.keys()) video.pause();
          observer?.disconnect();
          observer = null;
          cancelAnimationFrame(frame);
          frame = 0;
          details?.dispose();
          details = null;
          home?.removeAttribute('data-xiaomu-home');
          home = null;
          clearLegacyScene();
          removeTokens?.();
          removeTokens = null;
          delete document.documentElement.dataset.xiaomuSkin;
          document.documentElement.style.removeProperty('--xm-background-strength');
          document.documentElement.style.removeProperty('--xm-message-size');
          document.documentElement.style.removeProperty('--xm-reading-avatar');
        }

        function update(next) {
          settings = { ...settings, ...next };
          try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Session controls still work when storage is unavailable. */ }
          if (settings.enabled) activate(); else deactivate();
          if (active) {
            document.documentElement.style.setProperty('--xm-background-strength', String(settings.strength / 100));
            document.documentElement.style.setProperty('--xm-message-size', `${settings.textSize}px`);
          }
          updateMedia();
          subscribers.forEach((notify) => notify({ ...settings }));
        }

        function closeOpening() {
          if (!opening) return;
          const current = opening;
          opening = null;
          current.video.pause();
          current.video.removeAttribute('src');
          current.video.load();
          current.dialog.close();
          current.dialog.remove();
          if (current.returnFocus?.isConnected) current.returnFocus.focus();
          updateMedia();
        }

        function playOpening() {
          if (opening) return;
          const dialog = document.createElement('dialog');
          dialog.className = 'xm-opening';
          dialog.setAttribute('aria-label', '小睦雨景片头');
          const video = document.createElement('video');
          video.className = 'xm-opening-video';
          video.muted = true;
          video.playsInline = true;
          video.src = assets.opening;
          const skip = document.createElement('button');
          skip.type = 'button';
          skip.className = 'xm-opening-skip';
          skip.textContent = '跳过片头';
          const status = document.createElement('p');
          status.className = 'xm-opening-status';
          status.setAttribute('role', 'status');
          opening = { dialog, video, returnFocus: document.activeElement };
          skip.addEventListener('click', closeOpening);
          dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeOpening(); });
          dialog.addEventListener('keydown', (event) => {
            if (event.key === 'Tab') { event.preventDefault(); skip.focus(); }
          });
          video.addEventListener('ended', closeOpening);
          video.addEventListener('error', () => { status.textContent = '片头暂时没能播放。'; });
          dialog.append(video, status, skip);
          document.body.append(dialog);
          dialog.showModal();
          skip.focus();
          updateMedia();
          if (!document.hidden) video.play().catch(() => { status.textContent = '片头暂时没能播放。'; });
        }

        function AppearanceSettings() {
          const [value, setValue] = React.useState(() => ({ ...settings }));
          React.useEffect(() => { subscribers.add(setValue); return () => subscribers.delete(setValue); }, []);
          const row = (title, description, control) => h('div', { className: 'xm-setting-row' },
            h('div', null, h('h3', null, title), h('p', null, description)), control);
          return h('section', { className: 'xm-settings', 'aria-label': '小睦外观' },
            h('header', { className: 'xm-settings-heading' },
              h('div', null, h('p', { className: 'xm-eyebrow' }, '小睦的窗边'), h('h2', null, '小睦外观'), h('p', null, '调成你看着舒服的样子。')),
              h('img', { src: assets.thinking, alt: '', width: 76, height: 76 })),
            row('小睦皮肤', '随时切回原来的外观。', h('input', { type: 'checkbox', role: 'switch', 'aria-label': '小睦皮肤', checked: value.enabled, onChange: (event) => update({ enabled: event.target.checked }) })),
            row('背景动画', '风轻轻吹过窗边。', h('input', { type: 'checkbox', role: 'switch', 'aria-label': '背景动画', checked: value.motion, onChange: (event) => update({ motion: event.target.checked }) })),
            row('背景强度', '留一点画面，也留一点空白。', h('div', { className: 'xm-range' },
              h('input', { type: 'range', min: 20, max: 100, value: value.strength, 'aria-label': '背景强度', onChange: (event) => update({ strength: Number(event.target.value) }) }), h('output', null, `${value.strength}%`))),
            row('正文大小', '让聊天读起来轻松一些。', h('select', { value: value.textSize, 'aria-label': '正文大小', onChange: (event) => update({ textSize: Number(event.target.value) }) },
              ...[16, 18, 20].map((size) => h('option', { value: size, key: size }, `${size} 像素`)))),
            row('雨景片头', '五秒的相遇，想看时再放一次。', h('button', { type: 'button', onClick: playOpening }, '播放片头')),
            h('footer', { className: 'xm-settings-footer' }, h('span', null, '明暗跟随 DSH 的外观设置。'), h('button', { type: 'button', onClick: () => update(defaults) }, '恢复默认')));
        }

        function SidebarAction(props) {
          const [showSettings, setShowSettings] = React.useState(false);
          const dialogRef = React.useRef(null);
          const buttonRef = React.useRef(null);
          React.useEffect(() => {
            if (!showSettings) return;
            const dialog = dialogRef.current;
            dialog.showModal();
            return () => { dialog.close(); buttonRef.current?.focus(); };
          }, [showSettings]);
          return h(React.Fragment, null,
            h('button', { ref: buttonRef, type: 'button', className: 'xm-sidebar-action', 'data-wide': String(props.wide), title: '小睦外观', 'aria-label': '小睦外观', onClick: () => setShowSettings(true) },
              h('img', { className: 'xm-sidebar-portrait', src: assets.idle, alt: '' }),
              props.wide ? h('span', null, h('strong', null, '……我在。'), h('small', null, '小睦 · 主题与外观')) : null),
            showSettings ? h('dialog', { ref: dialogRef, className: 'xm-dialog', 'aria-label': '小睦外观', onCancel: (event) => { event.preventDefault(); setShowSettings(false); } },
              h('button', { type: 'button', className: 'xm-dialog-close', onClick: () => setShowSettings(false) }, '关闭'),
              h(AppearanceSettings)) : null);
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: 'xiaomu', label: '小睦外观', order: 90 }, AppearanceSettings));
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({ name: 'sidebar.footer.action', id: 'xiaomu', order: 10 }, SidebarAction));

        const conversation = installConversation(ctx, React, {
          assets,
          getSettings: () => settings,
          subscribe(notify) { subscribers.add(notify); return () => subscribers.delete(notify); },
          subscribeComposerState(notify) { composerSubscribers.add(notify); return () => composerSubscribers.delete(notify); },
          registerVideo,
          onHeroFrameAvailable(available) {
            nativeHeroFrame = available;
            if (active) scheduleReconcile();
          },
        });

        ctx.effect(() => {
          update(settings);
          if (settings.enabled) playOpening();
          document.addEventListener('visibilitychange', updateMedia);
          reducedMotion.addEventListener('change', updateMedia);
          return () => {
            closeOpening();
            document.removeEventListener('visibilitychange', updateMedia);
            reducedMotion.removeEventListener('change', updateMedia);
            deactivate();
            conversation.dispose();
            style.remove();
            subscribers.clear();
            composerSubscribers.clear();
          };
        }, 'xiaomu appearance and motion');
      },
    };
  },
});
