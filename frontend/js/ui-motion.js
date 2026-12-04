(function () {
  let revealObserver = null;

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function refreshIcons() {
    try {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    } catch {
      // Never block app flow if icon CDN is unreachable
    }
  }

  function ensureToastContainer() {
    let container = document.getElementById('ch-toast-container');
    if (container) return container;

    container = document.createElement('div');
    container.id = 'ch-toast-container';
    container.setAttribute('aria-live', 'polite');
    container.className =
      'no-print fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[70] flex flex-col gap-2.5 max-w-sm w-[calc(100%-2rem)] pointer-events-none';
    document.body.appendChild(container);
    return container;
  }

  function showToast(message, type = 'info') {
    if (!message) return;
    const container = ensureToastContainer();

    const styles = {
      success: {
        wrap: 'bg-white border-emerald-200 text-slate-900',
        iconWrap: 'bg-emerald-50 text-emerald-600',
        icon: 'check-circle-2',
      },
      error: {
        wrap: 'bg-white border-red-200 text-slate-900',
        iconWrap: 'bg-red-50 text-red-600',
        icon: 'alert-circle',
      },
      warning: {
        wrap: 'bg-white border-amber-200 text-slate-900',
        iconWrap: 'bg-amber-50 text-amber-600',
        icon: 'alert-triangle',
      },
      info: {
        wrap: 'bg-white border-brand-200 text-slate-900',
        iconWrap: 'bg-brand-50 text-brand-500',
        icon: 'info',
      },
    };

    const cfg = styles[type] || styles.info;
    const toast = document.createElement('div');
    toast.className = `ch-toast pointer-events-auto rounded-2xl border shadow-lg px-4 py-3 flex items-center gap-3 ${cfg.wrap}`;

    const iconSpan = document.createElement('span');
    iconSpan.className = `w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${cfg.iconWrap}`;
    iconSpan.innerHTML = `<i data-lucide="${cfg.icon}" class="w-4 h-4"></i>`;

    const msgSpan = document.createElement('p');
    msgSpan.className = 'text-sm font-medium flex-1 leading-snug';
    msgSpan.textContent = String(message);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.className =
      'w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center shrink-0 transition';
    closeBtn.innerHTML = '<i data-lucide="x" class="w-4 h-4"></i>';

    toast.appendChild(iconSpan);
    toast.appendChild(msgSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);
    refreshIcons();

    let dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      toast.classList.add('ch-toast-leaving');
      setTimeout(() => toast.remove(), 220);
    }

    closeBtn.addEventListener('click', dismiss);
    setTimeout(dismiss, 3800);
  }

  function observeReveals(root = document) {
    const scope = root || document;
    const nodes = scope.querySelectorAll('[data-reveal]');
    if (!nodes.length) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((node) => node.setAttribute('data-reveal', 'visible'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const el = entry.target;
              const delay = Number(el.getAttribute('data-reveal-delay') || 0);
              if (delay > 0) {
                setTimeout(() => el.setAttribute('data-reveal', 'visible'), delay);
              } else {
                el.setAttribute('data-reveal', 'visible');
              }
              revealObserver.unobserve(el);
            }
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
      );
    }

    nodes.forEach((node, idx) => {
      if (node.getAttribute('data-reveal') === 'visible') return;
      if (!node.hasAttribute('data-reveal-delay')) {
        node.setAttribute('data-reveal-delay', String(Math.min(idx * 45, 240)));
      }
      revealObserver.observe(node);

      // Safety fallback so dynamically rendered elements never remain hidden
      setTimeout(() => {
        if (node.getAttribute('data-reveal') !== 'visible') {
          node.setAttribute('data-reveal', 'visible');
        }
      }, 650);
    });
  }

  function animateCount(el, target, duration = 600) {
    if (!el) return;
    const endValue = Math.max(0, Math.round(Number(target) || 0));
    if (prefersReducedMotion() || endValue === 0) {
      el.textContent = String(endValue);
      return;
    }

    const startTime = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(endValue * eased));
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = String(endValue);
      }
    }
    requestAnimationFrame(tick);
  }

  function celebrate(mode = 'quiz') {
    if (prefersReducedMotion() || typeof window.confetti !== 'function') {
      return;
    }
    const colors = ['#1A88F8', '#06B6D4', '#10B981', '#F59E0B'];
    if (mode === 'certificate') {
      window.confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.65 },
        colors,
      });
      return;
    }

    window.confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.6 },
      colors,
    });
  }

  function confirmAction({
    title = 'Confirm Action',
    message = 'Are you sure you want to continue?',
    confirmLabel = 'Confirm',
    tone = 'danger',
  } = {}) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className =
        'fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');

      const confirmCls =
        tone === 'danger'
          ? 'bg-red-600 hover:bg-red-700 text-white'
          : 'bg-brand-500 hover:bg-brand-600 text-white';

      const card = document.createElement('div');
      card.className =
        'ch-modal-panel bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4';

      const header = document.createElement('div');
      header.className = 'flex items-start gap-3';
      const iconBox = document.createElement('div');
      iconBox.className =
        tone === 'danger'
          ? 'w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0'
          : 'w-10 h-10 rounded-xl bg-brand-50 text-brand-500 flex items-center justify-center shrink-0';
      iconBox.innerHTML = `<i data-lucide="${
        tone === 'danger' ? 'trash-2' : 'help-circle'
      }" class="w-5 h-5"></i>`;

      const textBox = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.className = 'text-lg font-bold text-slate-900 font-display';
      h3.textContent = title;
      const p = document.createElement('p');
      p.className = 'text-sm text-slate-600 mt-1 leading-relaxed';
      p.textContent = message;

      textBox.appendChild(h3);
      textBox.appendChild(p);
      header.appendChild(iconBox);
      header.appendChild(textBox);

      const actions = document.createElement('div');
      actions.className = 'flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className =
        'min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition';
      cancelBtn.textContent = 'Cancel';

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = `min-h-[42px] px-5 py-2 rounded-xl text-sm font-semibold shadow-xs transition ${confirmCls}`;
      okBtn.textContent = confirmLabel;

      actions.appendChild(cancelBtn);
      actions.appendChild(okBtn);
      card.appendChild(header);
      card.appendChild(actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      refreshIcons();
      okBtn.focus();

      function cleanup(result) {
        document.removeEventListener('keydown', onKeyDown);
        overlay.remove();
        resolve(result);
      }

      function onKeyDown(e) {
        if (e.key === 'Escape') cleanup(false);
      }

      document.addEventListener('keydown', onKeyDown);
      cancelBtn.addEventListener('click', () => cleanup(false));
      okBtn.addEventListener('click', () => cleanup(true));
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) cleanup(false);
      });
    });
  }

  function initPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-toggle-password');
        const input = document.getElementById(targetId);
        if (!input) return;

        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        btn.setAttribute('aria-pressed', String(isHidden));
        btn.innerHTML = `<i data-lucide="${isHidden ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>`;
        refreshIcons();
      });
    });
  }

  // Modern Accessible Custom Select Replacement
  const selectRegistry = new WeakMap();

  function syncSelect(selectEl) {
    if (!selectEl) return;
    const api = selectRegistry.get(selectEl);
    if (api && typeof api.sync === 'function') {
      api.sync();
    }
  }

  function closeAllCustomSelects(exceptWrap = null) {
    document.querySelectorAll('[data-ch-select-open="true"]').forEach((wrap) => {
      if (wrap !== exceptWrap) {
        const closeFn = selectRegistry.get(wrap._selectEl)?.close;
        if (closeFn) closeFn();
      }
    });
  }

  function enhanceSelect(selectEl) {
    if (!selectEl || selectEl.dataset.chSelectReady === 'true') return;
    selectEl.dataset.chSelectReady = 'true';

    const originalClass = selectEl.className || '';
    const isFullWidth = /\bw-full\b/.test(originalClass);
    const isCompact = /\bmin-h-\[40px\]/.test(originalClass);
    const ariaLabel = selectEl.getAttribute('aria-label') || 'Select option';

    const wrap = document.createElement('div');
    wrap.className = `relative ${
      isFullWidth ? 'w-full' : `inline-block ${isCompact ? 'min-w-[105px]' : 'min-w-[175px]'}`
    }`;
    wrap._selectEl = selectEl;

    selectEl.parentNode.insertBefore(wrap, selectEl);
    wrap.appendChild(selectEl);

    selectEl.className = 'sr-only';
    selectEl.tabIndex = -1;
    selectEl.setAttribute('aria-hidden', 'true');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', ariaLabel);
    trigger.className = `${
      isCompact ? 'min-h-[40px]' : 'min-h-[44px]'
    } w-full flex items-center justify-between gap-2.5 rounded-xl border border-slate-300 bg-white hover:border-brand-400 px-3.5 py-2 text-sm font-medium text-slate-800 shadow-xs transition`;

    const labelSpan = document.createElement('span');
    labelSpan.className = 'truncate text-left';

    const chevronSpan = document.createElement('span');
    chevronSpan.className = 'text-slate-400 transition-transform duration-200 shrink-0';
    chevronSpan.innerHTML = '<i data-lucide="chevron-down" class="w-4 h-4"></i>';

    trigger.appendChild(labelSpan);
    trigger.appendChild(chevronSpan);

    const menu = document.createElement('div');
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', ariaLabel);
    menu.className =
      'hidden ch-select-menu absolute left-0 z-50 min-w-full w-max max-w-[280px] max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5';

    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    let isOpen = false;

    function buildOptions() {
      const options = Array.from(selectEl.options);
      const selectedOption = options[selectEl.selectedIndex] || options[0];
      labelSpan.textContent = selectedOption ? selectedOption.textContent : '';

      menu.innerHTML = '';
      options.forEach((opt, idx) => {
        const isSelected = idx === selectEl.selectedIndex;
        const itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.setAttribute('role', 'option');
        itemBtn.setAttribute('aria-selected', String(isSelected));
        itemBtn.dataset.value = opt.value;
        itemBtn.className = `w-full min-h-[38px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left text-sm transition ${
          isSelected
            ? 'bg-brand-50 text-brand-700 font-semibold'
            : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-medium'
        }`;

        const textEl = document.createElement('span');
        textEl.className = 'truncate';
        textEl.textContent = opt.textContent;

        itemBtn.appendChild(textEl);
        if (isSelected) {
          const checkEl = document.createElement('span');
          checkEl.className = 'text-brand-600 shrink-0';
          checkEl.innerHTML = '<i data-lucide="check" class="w-4 h-4"></i>';
          itemBtn.appendChild(checkEl);
        }

        itemBtn.addEventListener('click', () => {
          const changed = selectEl.value !== opt.value;
          selectEl.value = opt.value;
          closeMenu();
          trigger.focus();
          if (changed) {
            selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          } else {
            buildOptions();
          }
        });

        menu.appendChild(itemBtn);
      });

      refreshIcons();
    }

    function openMenu() {
      closeAllCustomSelects(wrap);
      isOpen = true;
      wrap.dataset.chSelectOpen = 'true';
      trigger.setAttribute('aria-expanded', 'true');
      trigger.classList.add('border-brand-500', 'ring-2', 'ring-brand-200');
      chevronSpan.style.transform = 'rotate(180deg)';

      const rect = trigger.getBoundingClientRect();
      const openUp = window.innerHeight - rect.bottom < 220 && rect.top > 220;
      menu.classList.toggle('ch-select-up', openUp);
      if (openUp) {
        menu.classList.remove('top-full', 'mt-1.5');
        menu.classList.add('bottom-full', 'mb-1.5');
      } else {
        menu.classList.remove('bottom-full', 'mb-1.5');
        menu.classList.add('top-full', 'mt-1.5');
      }

      menu.classList.remove('hidden');
      buildOptions();
    }

    function closeMenu() {
      if (!isOpen) return;
      isOpen = false;
      delete wrap.dataset.chSelectOpen;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.classList.remove('border-brand-500', 'ring-2', 'ring-brand-200');
      chevronSpan.style.transform = '';
      menu.classList.add('hidden');
    }

    trigger.addEventListener('click', () => {
      if (isOpen) closeMenu();
      else openMenu();
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) {
          openMenu();
        }
        const items = Array.from(menu.querySelectorAll('[role="option"]'));
        if (!items.length) return;
        const currentIdx = Math.max(0, selectEl.selectedIndex);
        const nextIdx =
          e.key === 'ArrowDown'
            ? (currentIdx + 1) % items.length
            : (currentIdx - 1 + items.length) % items.length;
        items[nextIdx].focus();
      } else if (e.key === 'Escape') {
        closeMenu();
      }
    });

    menu.addEventListener('keydown', (e) => {
      const items = Array.from(menu.querySelectorAll('[role="option"]'));
      const activeIdx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(activeIdx + 1) % items.length]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(activeIdx - 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'Escape') {
        closeMenu();
        trigger.focus();
      }
    });

    selectEl.addEventListener('change', buildOptions);

    const parentForm = selectEl.closest('form');
    if (parentForm) {
      parentForm.addEventListener('reset', () => setTimeout(buildOptions, 0));
    }

    const observer = new MutationObserver(() => buildOptions());
    observer.observe(selectEl, { childList: true, subtree: true });

    selectRegistry.set(selectEl, { sync: buildOptions, close: closeMenu });
    buildOptions();
  }

  function enhanceSelects(root = document) {
    (root || document).querySelectorAll('select').forEach(enhanceSelect);
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest('[data-ch-select-open="true"]')) {
      closeAllCustomSelects();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    refreshIcons();
    observeReveals(document);
    initPasswordToggles();
    enhanceSelects(document);
  });

  window.showToast = showToast;
  window.CourseHubUI = {
    refreshIcons,
    showToast,
    observeReveals,
    animateCount,
    celebrate,
    confirmAction,
    enhanceSelects,
    syncSelect,
  };
})();
