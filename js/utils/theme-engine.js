/**
 * PDFZen / JellyKit Theme & Workspace State Engine
 * Supports Nothing × Colorful Fusion, Nothing Dark, Nothing Light, Original Colorful Dark & Light.
 */
(function () {
  const THEMES = [
    { id: 'nothing-colorful', label: 'Nothing × Colorful', short: 'Fusion', mode: 'dark', swatch: 'linear-gradient(135deg,#D71921,#a3e635,#06b6d4)' },
    { id: 'nothing-dark', label: 'Nothing OS Dark', short: 'Nothing Dark', mode: 'dark', swatch: 'linear-gradient(135deg,#000000 60%,#D71921 60%)' },
    { id: 'nothing-light', label: 'Nothing OS Light', short: 'Nothing Light', mode: 'light', swatch: 'linear-gradient(135deg,#f4f4f5 60%,#D71921 60%)' },
    { id: 'colorful-dark', label: 'Original Colorful Dark', short: 'Boxy Dark', mode: 'dark', swatch: 'linear-gradient(135deg,#f43f5e,#facc15,#a3e635)' },
    { id: 'colorful-light', label: 'Original Colorful Light', short: 'Boxy Light', mode: 'light', swatch: 'linear-gradient(135deg,#faf5ee,#f43f5e,#facc15)' }
  ];

  function applyTheme(themeId, save = true) {
    const valid = THEMES.find(t => t.id === themeId) || THEMES[0];
    const html = document.documentElement;
    html.setAttribute('data-theme', valid.id);

    // Keep html.light / html.dark synchronized so all Tailwind dark: and legacy light rules work cleanly
    if (valid.mode === 'light') {
      html.classList.remove('dark');
      html.classList.add('light');
    } else {
      html.classList.remove('light');
      html.classList.add('dark');
    }

    if (save) {
      try { localStorage.setItem('pdfzen_theme_mode', valid.id); } catch (e) {}
    }

    const icon = document.getElementById('theme-icon');
    const dockIcon = document.getElementById('dock-theme-icon');
    const iconName = valid.mode === 'light' ? 'dark_mode' : 'light_mode';
    if (icon) icon.innerText = iconName;
    if (dockIcon) dockIcon.innerText = iconName;

    const badge = document.getElementById('active-theme-label');
    if (badge) badge.innerText = valid.short;

    document.querySelectorAll('.theme-pill-btn').forEach(btn => {
      if (btn.getAttribute('data-theme-pick') === valid.id) {
        btn.classList.add('active-theme-pill');
      } else {
        btn.classList.remove('active-theme-pill');
      }
    });

    return valid.id;
  }

  function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme') || 'nothing-colorful';
    // Preserve quick light/dark toggling semantics expected by users & audit tests
    if (html.classList.contains('light')) {
      const next = current.startsWith('nothing') && current !== 'nothing-colorful' ? 'nothing-dark' : (current === 'colorful-light' ? 'colorful-dark' : 'nothing-colorful');
      applyTheme(next);
    } else {
      const next = current === 'nothing-dark' ? 'nothing-light' : 'colorful-light';
      applyTheme(next);
    }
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
    let saved = 'nothing-colorful';
    try { saved = localStorage.getItem('pdfzen_theme_mode') || 'nothing-colorful'; } catch (e) {}
    applyTheme(saved, false);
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
  window.applyTheme = applyTheme;
  window.toggleTheme = toggleTheme;
  window.cycleTheme = cycleTheme;
  window.initTheme = initTheme;
  window.getFavorites = getFavorites;
  window.toggleFavoriteTool = toggleFavoriteTool;
  window.getRecentTools = getRecentTools;
  window.recordRecentTool = recordRecentTool;
})();
