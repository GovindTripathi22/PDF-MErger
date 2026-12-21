/**
 * PDFZen Theme & Workspace State Engine
 * Supports Nothing × Colorful Fusion, Nothing Dark, Nothing Light, Original Colorful Dark & Light.
 * Features silky GPU-composited theme transitions, synced light/dark memory, and staggered card reveals.
 */
(function () {
  const THEMES = [
    { id: 'nothing-colorful', label: 'Nothing × Colorful', short: 'Fusion', mode: 'dark', swatch: 'linear-gradient(135deg,#D71921,#a3e635,#06b6d4)' },
    { id: 'nothing-dark', label: 'Nothing OS Dark', short: 'Nothing Dark', mode: 'dark', swatch: 'linear-gradient(135deg,#000000 60%,#D71921 60%)' },
    { id: 'nothing-light', label: 'Nothing OS Light', short: 'Nothing Light', mode: 'light', swatch: 'linear-gradient(135deg,#f4f4f5 60%,#D71921 60%)' },
    { id: 'colorful-dark', label: 'Original Colorful Dark', short: 'Boxy Dark', mode: 'dark', swatch: 'linear-gradient(135deg,#f43f5e,#facc15,#a3e635)' },
    { id: 'colorful-light', label: 'Original Colorful Light', short: 'Boxy Light', mode: 'light', swatch: 'linear-gradient(135deg,#faf5ee,#f43f5e,#facc15)' }
  ];

  const THEME_BG_HINTS = {
    'nothing-colorful': '#050507',
    'nothing-dark': '#000000',
    'nothing-light': '#f1f1f4',
    'colorful-dark': '#0d0f17',
    'colorful-light': '#faf5ee'
  };

  function prefersReducedMotion() {
    try {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  }

  function triggerThemeVeil(prevThemeId, nextThemeId) {
    if (!document.body || prefersReducedMotion() || prevThemeId === nextThemeId) return;
    let veil = document.getElementById('pdfzen-theme-veil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'pdfzen-theme-veil';
      document.body.appendChild(veil);
    }
    veil.style.backgroundColor = THEME_BG_HINTS[prevThemeId] || '#050507';
    veil.classList.remove('is-active');
    void veil.offsetWidth;
    veil.classList.add('is-active');
  }

  function applyTheme(themeId, save = true) {
    const valid = THEMES.find(t => t.id === themeId) || THEMES[0];
    const html = document.documentElement;
    const prevTheme = html.getAttribute('data-theme') || 'nothing-colorful';

    // Temporarily disable color/bg transitions while flushing theme tokens so no
    // header, sidebar, or offscreen card stays mid-transition with stale colors.
    html.classList.add('theme-switching');

    // Synchronous attribute/class updates keep DOM state & tests 100% deterministic
    html.setAttribute('data-theme', valid.id);
    if (valid.mode === 'light') {
      html.classList.remove('dark');
      html.classList.add('light');
    } else {
      html.classList.remove('light');
      html.classList.add('dark');
    }

    // Flush computed styles immediately while transitions are suppressed
    void html.offsetWidth;
    html.classList.remove('theme-switching');

    if (save && prevTheme !== valid.id) {
      triggerThemeVeil(prevTheme, valid.id);
    }

    if (save) {
      try {
        localStorage.setItem('pdfzen_theme_mode', valid.id);
        localStorage.setItem('pdfzen-theme', valid.mode);
        if (valid.mode === 'dark') localStorage.setItem('pdfzen_last_dark_theme', valid.id);
        else localStorage.setItem('pdfzen_last_light_theme', valid.id);
      } catch (e) {}
    }

    const icon = document.getElementById('theme-icon');
    const dockIcon = document.getElementById('dock-theme-icon');
    const iconName = valid.mode === 'light' ? 'moon' : 'sun';
    if (window.KitIcons) {
      if (icon) window.KitIcons.set(icon, iconName);
      if (dockIcon) window.KitIcons.set(dockIcon, iconName);
    } else {
      const matName = valid.mode === 'light' ? 'dark_mode' : 'light_mode';
      if (icon) icon.innerText = matName;
      if (dockIcon) dockIcon.innerText = matName;
    }

    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', valid.mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
      toggleBtn.setAttribute('title', `Current: ${valid.label}`);
    }

    const badge = document.getElementById('active-theme-label');
    if (badge) badge.innerText = valid.short;

    document.querySelectorAll('.theme-pill-btn').forEach(btn => {
      const isMatch = btn.getAttribute('data-theme-pick') === valid.id;
      btn.classList.toggle('active-theme-pill', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    return valid.id;
  }

  function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme') || 'nothing-colorful';
    let next;
    if (html.classList.contains('light')) {
      let lastDark = '';
      try { lastDark = localStorage.getItem('pdfzen_last_dark_theme') || ''; } catch (e) {}
      if (current === 'nothing-light') {
        next = lastDark === 'nothing-colorful' ? 'nothing-colorful' : 'nothing-dark';
      } else {
        next = lastDark === 'colorful-dark' ? 'colorful-dark' : 'nothing-colorful';
      }
    } else {
      next = current === 'nothing-dark' ? 'nothing-light' : 'colorful-light';
    }
    const applied = applyTheme(next);
    const meta = THEMES.find(t => t.id === applied);
    if (typeof window.showToast === 'function' && meta) {
      window.showToast(`Switched to ${meta.label}`, 'info');
    }
    return applied;
  }

  function cycleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'nothing-colorful';
    const idx = THEMES.findIndex(t => t.id === current);
    const next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next.id);
    if (typeof window.showToast === 'function') {
      window.showToast(`Theme switched to ${next.label}`, 'info');
    }
    return next.id;
  }

  function initTheme() {
    let saved = '';
    try {
      saved = localStorage.getItem('pdfzen_theme_mode') || '';
      if (!saved) {
        const legacy = localStorage.getItem('pdfzen-theme');
        if (legacy === 'light') saved = 'colorful-light';
        else if (legacy === 'dark') saved = 'colorful-dark';
      }
    } catch (e) {}
    applyTheme(saved || 'nothing-colorful', false);
  }

  // GPU-composited staggered card reveal for visible grid items
  function triggerStaggerReveal(selector = '#tools-grid > .tool-item-card') {
    if (prefersReducedMotion()) return;
    const cards = Array.from(document.querySelectorAll(selector)).filter(el => el.style.display !== 'none');
    const batch = cards.slice(0, 12);
    batch.forEach((card, i) => {
      card.classList.remove('kit-card-stagger');
      card.style.animationDelay = `${Math.min(i, 9) * 26}ms`;
      void card.offsetWidth;
      card.classList.add('kit-card-stagger');
    });
  }

  // Favorites & Recent History persistence
  function getFavorites() {
    try { return JSON.parse(localStorage.getItem('pdfzen_favorites') || '[]'); } catch (e) { return []; }
  }
  function toggleFavoriteTool(toolId) {
    const favs = new Set(getFavorites());
    if (favs.has(toolId)) favs.delete(toolId);
    else favs.add(toolId);
    const arr = Array.from(favs);
    try { localStorage.setItem('pdfzen_favorites', JSON.stringify(arr)); } catch (e) {}
    if (typeof window.refreshFavoritesUI === 'function') window.refreshFavoritesUI();
    return favs.has(toolId);
  }
  function getRecentTools() {
    try { return JSON.parse(localStorage.getItem('pdfzen_recent_tools') || '[]'); } catch (e) { return []; }
  }
  function recordRecentTool(toolId) {
    if (!toolId || toolId === 'home' || toolId === 'universal') return;
    let rec = getRecentTools().filter(id => id !== toolId);
    rec.unshift(toolId);
    rec = rec.slice(0, 12);
    try { localStorage.setItem('pdfzen_recent_tools', JSON.stringify(rec)); } catch (e) {}
    if (typeof window.refreshFavoritesUI === 'function') window.refreshFavoritesUI();
  }

  window.PDFZEN_THEMES = THEMES;
  window.prefersReducedMotion = prefersReducedMotion;
  window.applyTheme = applyTheme;
  window.toggleTheme = toggleTheme;
  window._kitToggleTheme = toggleTheme;
  window.cycleTheme = cycleTheme;
  window.initTheme = initTheme;
  window.triggerStaggerReveal = triggerStaggerReveal;
  window.getFavorites = getFavorites;
  window.toggleFavoriteTool = toggleFavoriteTool;
  window.getRecentTools = getRecentTools;
  window.recordRecentTool = recordRecentTool;

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => setTimeout(() => triggerStaggerReveal(), 30));
  } else {
    setTimeout(() => triggerStaggerReveal(), 30);
  }
})();
