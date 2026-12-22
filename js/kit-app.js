if (!Array.isArray(window.PDFZEN_HOLDS)) {
  throw new Error('PDFZen capability policy (js/utils/capabilities.js) must load before js/kit-app.js.');
}
/**
 * PDFZen Unified Application Controller (572+ Unique Tools + Nothing/Colorful Themes)
 * Hydrates extended grid cards, collapsible desktop sidebar, responsive mobile/tablet drawer,
 * grid clear/sort/empty-state controls, favorites, recent history, dual router dispatch,
 * and keyboard-navigable Ctrl+K search across all 572+ client-side tools.
 */
(function () {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function svgIcon(name, cls = '', opts = {}) {
    return window.KitIcons ? window.KitIcons.svg(name, cls, opts) : `<span class="material-symbols-outlined ${cls}">${esc(name)}</span>`;
  }
  function getScrollBehavior() {
    try {
      return (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth';
    } catch (_) { return 'auto'; }
  }

  const HOME_META = {
    title: 'PDFZen — 572+ Free Browser Tools (PDF, Image, Audio, Dev & Converter)',
    desc: 'Free privacy-first browser suite with 572+ tools for PDF merge/split/compress/sign, images, audio/video, developer formatters, cryptography, and OmniConvert with zero server uploads.'
  };

  const HUB_SLUGS = {
    pdf: 'pdf-tools',
    images: 'image-tools',
    developer: 'developer-tools',
    utilities: 'utility-tools',
    text: 'text-tools',
    media: 'audio-video-tools',
    design: 'design-tools',
    data: 'data-tools',
    business: 'business-tools',
    security: 'security-tools',
    social: 'social-media-tools',
    files: 'file-tools'
  };
  const CAT_BY_HUB_SLUG = Object.fromEntries(Object.entries(HUB_SLUGS).map(([k, v]) => [v, k]));

  function updateSeoHead(route, toolObj, hubMeta) {
    try {
      const origin = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? window.location.origin : 'https://pdfzen.org';
      let title = HOME_META.title;
      let desc = HOME_META.desc;
      let cleanPath = '/';

      if (route === 'universal') {
        title = 'OmniConvert Universal File Converter (Free, In-Browser) — PDFZen';
        desc = 'Convert Word (.docx), PDF, Excel, CSV, Markdown, HTML, JSON, and images cleanly in local browser RAM with zero server uploads.';
        cleanPath = '/universal';
      } else if (hubMeta) {
        const displayName = /\b(tools|suite|media)\b/i.test(hubMeta.name) ? hubMeta.name : `${hubMeta.name} Tools`;
        title = `Free ${displayName} Online (${hubMeta.count}+ Tools, No Upload) — PDFZen`;
        desc = `Use ${hubMeta.count}+ free ${displayName.toLowerCase()} directly in browser RAM with zero server uploads, zero ads, and zero watermarks.`;
        cleanPath = `/${hubMeta.slug}`;
      } else if (toolObj) {
        title = `${toolObj.name} Free Online (No Upload, In-Browser) — PDFZen`;
        desc = `${toolObj.desc} Processed locally in your browser memory with no server uploads; capacity depends on device memory.`;
        cleanPath = `/${toolObj.id}`;
      }

      document.title = title;
      const setMeta = (sel, attr, val) => {
        const el = document.querySelector(sel);
        if (el) el.setAttribute(attr, val);
      };
      setMeta('meta[name="description"]', 'content', desc);
      setMeta('link[rel="canonical"]', 'href', origin + cleanPath);
      setMeta('meta[property="og:title"]', 'content', title);
      setMeta('meta[property="og:description"]', 'content', desc);
      setMeta('meta[property="og:url"]', 'content', origin + cleanPath);
      setMeta('meta[name="twitter:title"]', 'content', title);
      setMeta('meta[name="twitter:description"]', 'content', desc);
    } catch (e) {}
  }
  window.updateSeoHead = updateSeoHead;

  function bootstrapUnifiedApp() {
    const coreTools = Array.isArray(window.TOOLS_DATABASE) ? window.TOOLS_DATABASE : [];
    const extTools = Array.isArray(window.KIT_REGISTRY) ? window.KIT_REGISTRY : [];
    const aliases = window.TOOL_ALIASES || {};

    const allTools = [...coreTools.map(t => ({ ...t, extCategory: 'pdf', isCorePdf: true })), ...extTools];
    const allMap = new Map();
    allTools.forEach(t => allMap.set(t.id, t));
    window.ALL_TOOLS = allTools;
    window.ALL_TOOLS_MAP = allMap;

    window.findToolById = function (rawId) {
      const clean = String(rawId || '').replace(/^tool-/, '').trim();
      const mapped = aliases[clean] || clean;
      return allMap.get(mapped) || null;
    };

    // 1. Update Theme Toggle Hooks safely while preserving html.dark / html.light compatibility
    if (window.initTheme) window.initTheme();

    // 2. Render Theme Switcher Strip in Header & Mobile Drawer
    const renderThemePills = (targetEl) => {
      if (!targetEl || !Array.isArray(window.PDFZEN_THEMES)) return;
      const curTheme = document.documentElement.getAttribute('data-theme') || 'nothing-colorful';
      targetEl.innerHTML = window.PDFZEN_THEMES.map(th => `
        <button type="button" data-theme-pick="${th.id}" onclick="applyTheme('${th.id}')" title="${esc(th.label)}"
          class="theme-pill-btn ${th.id === curTheme ? 'active-theme-pill' : ''} px-3 py-1.5 rounded-full border-2 border-black text-[11px] font-black uppercase flex items-center gap-1.5 bg-card-bg whitespace-nowrap">
          <span class="w-2.5 h-2.5 rounded-full border border-black" style="background:${th.swatch}"></span>
          <span>${esc(th.short)}</span>
        </button>`).join('');
    };
    renderThemePills(document.getElementById('theme-switcher-pills'));
    renderThemePills(document.getElementById('mobile-drawer-themes'));

    // 3. Tag 27 pre-rendered core HTML cards with metadata, nothing dots & favorite star button
    const favInitialSet = new Set(window.getFavorites ? window.getFavorites() : []);
    let cardOrigCounter = 0;
    document.querySelectorAll('#tools-grid > .tool-item-card').forEach(card => {
      card.classList.add('nothing-corner-dots');
      if (!card.getAttribute('data-category-ext')) {
        card.setAttribute('data-category-ext', 'pdf');
      }
      const tid = card.getAttribute('data-tool-id');
      const tObj = allMap.get(tid);
      card.setAttribute('data-orig-index', String(cardOrigCounter++));
      card.setAttribute('data-tool-name', (tObj?.name || card.querySelector('h3')?.innerText || tid || '').toLowerCase());
      const iconBox = card.querySelector('.w-14.h-14');
      if (iconBox) iconBox.classList.add('tool-icon-pill');

      // Attach favorite star button cleanly alongside sticker badge if not yet present
      if (tid && !card.querySelector('.kit-fav-btn')) {
        const badgeRow = card.querySelector('.flex.items-center.justify-between.mb-5');
        const badgeEl = badgeRow?.querySelector('.sticker-badge');
        if (badgeRow && badgeEl) {
          const isFav = favInitialSet.has(tid);
          const wrap = document.createElement('div');
          wrap.className = 'flex items-center gap-1.5';
          const favBtn = document.createElement('button');
          favBtn.type = 'button';
          favBtn.title = 'Toggle Favorite';
          favBtn.setAttribute('aria-label', `Favorite ${tObj?.name || tid}`);
          favBtn.setAttribute('data-fav-id', tid);
          favBtn.className = `kit-fav-btn w-9 h-9 rounded-lg border border-black/40 bg-black/20 flex items-center justify-center text-xs ${isFav ? 'text-brand-yellow' : 'opacity-60 hover:opacity-100'}`;
          favBtn.onclick = (e) => {
            e.stopPropagation();
            if (window.toggleFavoriteTool) window.toggleFavoriteTool(tid);
          };
          favBtn.innerHTML = svgIcon('star', 'w-3.5 h-3.5', { filled: isFav });
          badgeRow.replaceChild(wrap, badgeEl);
          wrap.appendChild(favBtn);
          wrap.appendChild(badgeEl);
        }
      }
      // Upgrade core arrow icon to crisp vector & ensure crawlable link href
      if (tid) {
        const openSpan = card.querySelector('.pt-4.border-t-2 .underline.uppercase');
        if (openSpan && openSpan.tagName !== 'A') {
          const a = document.createElement('a');
          a.href = `/${tid}`;
          a.className = 'underline uppercase';
          a.textContent = 'OPEN TOOL →';
          a.onclick = (e) => { e.preventDefault(); e.stopPropagation(); window.router.navigate(tid); };
          openSpan.replaceWith(a);
        }
      }
    });

    // 4. Hydrate Extended 545 Tool Cards into #tools-grid using DocumentFragment
    const grid = document.getElementById('tools-grid');
    if (grid && !grid.getAttribute('data-ext-hydrated')) {
      grid.setAttribute('data-ext-hydrated', 'true');
      const frag = document.createDocumentFragment();
      const favSet = new Set(window.getFavorites ? window.getFavorites() : []);

      for (const t of extTools) {
        const card = document.createElement('div');
        card.setAttribute('data-tool-id', t.id);
        card.setAttribute('data-category', t.category);
        card.setAttribute('data-category-ext', t.category);
        card.setAttribute('data-orig-index', String(cardOrigCounter++));
        card.setAttribute('data-tool-name', t.name.toLowerCase());
        card.className = `tool-item-card boxy-card nothing-corner-dots ${t.theme} p-4 sm:p-6 flex flex-col justify-between cursor-pointer group`;
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `${t.name}: ${t.desc}`);
        card.onclick = () => window.router.navigate(t.id);

        const isFav = favSet.has(t.id);
        card.innerHTML = `
          <div>
            <div class="flex items-center justify-between mb-4">
              <div class="tool-icon-pill w-12 h-12 rounded-2xl ${t.accentBg} text-black border-2 border-black boxy-shadow flex items-center justify-center font-black group-hover:rotate-6 transition-transform">
                ${svgIcon(t.icon, 'w-6 h-6', { toolId: t.id, category: t.category })}
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="event.stopPropagation(); window.toggleFavoriteTool('${t.id}')" title="Toggle Favorite" aria-label="Favorite ${esc(t.name)}"
                  class="kit-fav-btn w-9 h-9 rounded-lg border border-black/40 bg-black/20 flex items-center justify-center text-xs ${isFav ? 'text-brand-yellow' : 'opacity-60 hover:opacity-100'}" data-fav-id="${t.id}">
                  ${svgIcon('star', 'w-3.5 h-3.5', { filled: isFav })}
                </button>
                <span class="sticker-badge px-2.5 py-0.5 rounded-md bg-black text-white text-[10px] font-black tracking-wider">
                  ${esc(t.badge)}
                </span>
              </div>
            </div>
            <h3 class="text-lg sm:text-xl font-black uppercase mb-1.5 flex items-center justify-between group-hover:text-brand-yellow transition-colors">
              <span class="truncate pr-2">${esc(t.name)}</span>
              ${svgIcon('arrow-up-right', 'w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform shrink-0')}
            </h3>
            <p class="text-xs font-bold opacity-85 leading-relaxed mb-4 line-clamp-2">${esc(t.desc)}</p>
          </div>
          <div class="pt-3 border-t border-black/25 flex items-center justify-between text-[11px] font-mono font-black">
            <span class="flex items-center gap-1.5 uppercase">
              <span class="nothing-dot-led"></span>
              LOCAL RAM
            </span>
            <a href="/${esc(t.id)}" onclick="event.preventDefault(); event.stopPropagation(); window.router.navigate('${t.id}')" class="underline uppercase">OPEN TOOL &rarr;</a>
          </div>`;
        frag.appendChild(card);
      }
      grid.appendChild(frag);
    }

    // Inject Empty-State Card cleanly via JS right after #tools-grid (preserves static index.html structure)
    let emptyStateEl = document.getElementById('grid-empty-state');
    if (grid && !emptyStateEl) {
      emptyStateEl = document.createElement('div');
      emptyStateEl.id = 'grid-empty-state';
      emptyStateEl.className = 'hidden kit-empty-state boxy-card p-8 sm:p-10 text-center max-w-xl mx-auto my-8 space-y-4';
      grid.insertAdjacentElement('afterend', emptyStateEl);
    }

    // 5. Render Collapsible Desktop Sidebar, Mobile Drawer Categories & Extended Category Pills
    const sidebarList = document.getElementById('kit-sidebar-cats');
    const mobileCatList = document.getElementById('mobile-drawer-cats');
    const extCatContainer = document.getElementById('extended-cat-pills');
    const catsMeta = window.CATEGORIES_META || [];
    const counts = { all: allTools.length };
    allTools.forEach(t => {
      const c = t.extCategory || t.category;
      counts[c] = (counts[c] || 0) + 1;
    });

    if (sidebarList) {
      sidebarList.innerHTML = catsMeta.map(c => `
        <button type="button" onclick="window.filterAndScrollCategory('${c.id}')" data-side-cat="${c.id}" title="${esc(c.name)} (${counts[c.id] || 0})"
          class="kit-side-btn w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-bold text-left">
          <span class="flex items-center gap-2.5 truncate">
            ${svgIcon(c.icon, 'w-4 h-4', { category: c.id })}
            <span class="sidebar-label truncate">${esc(c.name)}</span>
          </span>
          <span class="sidebar-count text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/30 font-black">${counts[c.id] || 0}</span>
        </button>`).join('');
    }

    if (mobileCatList) {
      mobileCatList.innerHTML = catsMeta.map(c => `
        <button type="button" onclick="window.filterAndScrollCategory('${c.id}'); window.closeMobileDrawer();" data-side-cat="${c.id}"
          class="kit-side-btn w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-xs font-bold text-left">
          <span class="flex items-center gap-2.5 truncate">
            ${svgIcon(c.icon, 'w-4 h-4', { category: c.id })}
            <span class="truncate">${esc(c.name)}</span>
          </span>
          <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/20 font-black">${counts[c.id] || 0}</span>
        </button>`).join('');
    }

    if (extCatContainer) {
      extCatContainer.innerHTML = catsMeta.map(c => `
        <button type="button" onclick="filterCategory('${c.id}', this)"
          class="ext-cat-pill cat-pill btn-boxy px-3.5 py-2 ${c.id === 'all' ? 'bg-brand-yellow text-black' : 'bg-card-bg text-neutral-300 hover:bg-brand-yellow hover:text-black'} text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5">
          ${svgIcon(c.icon, 'w-3.5 h-3.5', { category: c.id })}
          <span>${esc(c.name)} (${counts[c.id] || 0})</span>
        </button>`).join('') + `
        <button type="button" onclick="filterCategory('favorites', this)"
          class="ext-cat-pill cat-pill btn-boxy px-3.5 py-2 bg-card-bg text-neutral-300 hover:bg-brand-yellow hover:text-black text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5">
          ${svgIcon('star', 'w-3.5 h-3.5 text-brand-yellow', { filled: true })}
          <span>Favorites (<span id="fav-pill-cnt">0</span>)</span>
        </button>`;
    }

    // Populate real crawlable Category Hub strip linking all 12 dedicated hubs
    const hubStrip = document.getElementById('category-hub-strip');
    if (hubStrip) {
      hubStrip.innerHTML = `<span class="text-[10px] uppercase opacity-70 shrink-0 mr-1" style="color: var(--muted);">Hub Guides:</span>` +
        catsMeta.filter(c => c.id !== 'all' && HUB_SLUGS[c.id]).map(c => {
          const slug = HUB_SLUGS[c.id];
          return `<a href="/${slug}" onclick="event.preventDefault(); window.router.navigate('${slug}')"
            class="px-2.5 py-1 rounded-lg border whitespace-nowrap shrink-0 font-bold hover:border-brand-yellow transition-colors"
            style="background-color: var(--card-bg); border-color: var(--border-color); color: var(--fg);">${esc(c.name)} (${counts[c.id] || 0})</a>`;
        }).join('');
    }

    // Update UI Total Count Displays dynamically
    const totalCountEl = document.getElementById('nav-tools-count');
    if (totalCountEl) totalCountEl.innerText = `Tools (${allTools.length})`;
    const heroCountEl = document.getElementById('hero-browse-count');
    if (heroCountEl) heroCountEl.innerText = `BROWSE ALL ${allTools.length} TOOLS`;
    const allPillEl = document.getElementById('all-tools-pill-cnt');
    if (allPillEl) allPillEl.innerText = `All Tools (${allTools.length})`;

    // Mobile / Tablet Drawer Controllers (<1024px)
    let prevFocusEl = null;
    let drawerFocusTimer = null;
    window.openMobileDrawer = function () {
      const drawer = document.getElementById('mobile-cat-drawer');
      const backdrop = document.getElementById('mobile-drawer-backdrop');
      const openBtn = document.getElementById('mobile-drawer-btn');
      if (!drawer || !backdrop) return;
      prevFocusEl = document.activeElement;
      backdrop.classList.add('open');
      drawer.classList.add('open');
      drawer.inert = false;
      drawer.setAttribute('aria-hidden', 'false');
      if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      const closeBtn = document.getElementById('mobile-drawer-close');
      clearTimeout(drawerFocusTimer);
      if (closeBtn) drawerFocusTimer = setTimeout(() => { if (drawer.classList.contains('open')) closeBtn.focus(); }, 50);
    };

    window.closeMobileDrawer = function () {
      const drawer = document.getElementById('mobile-cat-drawer');
      const backdrop = document.getElementById('mobile-drawer-backdrop');
      const openBtn = document.getElementById('mobile-drawer-btn');
      clearTimeout(drawerFocusTimer);
      drawerFocusTimer = null;
      if (backdrop) backdrop.classList.remove('open');
      if (drawer) {
        drawer.classList.remove('open');
        drawer.inert = true;
        drawer.setAttribute('aria-hidden', 'true');
      }
      if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      if (prevFocusEl && typeof prevFocusEl.focus === 'function' && prevFocusEl.isConnected) {
        try { prevFocusEl.focus(); } catch (e) {}
      }
      prevFocusEl = null;
    };

    // Keyboard & TV Remote / D-pad Ergonomics: Drawer focus trap/arrows + Bento Grid spatial arrows
    if (!window.__pdfzenNavKeysBound) {
      window.__pdfzenNavKeysBound = true;
      const initDrawer = document.getElementById('mobile-cat-drawer');
      if (initDrawer && !initDrawer.classList.contains('open')) initDrawer.inert = true;
      window.addEventListener('resize', () => {
        if (window.innerWidth >= 1024) {
          const d = document.getElementById('mobile-cat-drawer');
          if (d && d.classList.contains('open') && typeof window.closeMobileDrawer === 'function') {
            window.closeMobileDrawer();
          }
        }
      });
      document.addEventListener('keydown', (e) => {
        const drawer = document.getElementById('mobile-cat-drawer');
        if (drawer && drawer.classList.contains('open')) {
          if (e.key === 'Tab' || e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
            const focusables = Array.from(drawer.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
              .filter(el => el.offsetParent !== null);
            if (!focusables.length) return;
            const curIdx = focusables.indexOf(document.activeElement);
            if (e.key === 'Tab') {
              if (e.shiftKey && curIdx <= 0) {
                e.preventDefault();
                focusables[focusables.length - 1].focus();
              } else if (!e.shiftKey && (curIdx === -1 || curIdx >= focusables.length - 1)) {
                e.preventDefault();
                focusables[0].focus();
              }
            } else {
              e.preventDefault();
              let nextIdx = curIdx;
              if (e.key === 'ArrowDown') nextIdx = (curIdx + 1) % focusables.length;
              else if (e.key === 'ArrowUp') nextIdx = curIdx <= 0 ? focusables.length - 1 : curIdx - 1;
              else if (e.key === 'Home') nextIdx = 0;
              else if (e.key === 'End') nextIdx = focusables.length - 1;
              focusables[nextIdx].focus();
            }
          }
          return;
        }

        const modal = document.getElementById('search-modal');
        if (modal && !modal.classList.contains('hidden')) return;
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        const active = document.activeElement;
        const toolsGrid = document.getElementById('tools-grid');
        if (!active || !toolsGrid || !active.classList.contains('tool-item-card') || active.parentElement !== toolsGrid) return;

        const visibleCards = Array.from(toolsGrid.querySelectorAll(':scope > .tool-item-card'))
          .filter(c => c.style.display !== 'none' && c.offsetParent !== null);
        const idx = visibleCards.indexOf(active);
        if (idx === -1) return;

        let targetCard = null;
        if (e.key === 'ArrowRight') {
          targetCard = visibleCards[Math.min(visibleCards.length - 1, idx + 1)];
        } else if (e.key === 'ArrowLeft') {
          targetCard = visibleCards[Math.max(0, idx - 1)];
        } else {
          const curRect = active.getBoundingClientRect();
          const curCx = curRect.left + curRect.width / 2;
          const curCy = curRect.top + curRect.height / 2;
          const dir = e.key === 'ArrowDown' ? 1 : -1;
          let bestScore = Infinity;
          for (const cand of visibleCards) {
            if (cand === active) continue;
            const r = cand.getBoundingClientRect();
            const dy = (r.top + r.height / 2) - curCy;
            if (dir === 1 && dy <= curRect.height * 0.35) continue;
            if (dir === -1 && dy >= -curRect.height * 0.35) continue;
            const dx = Math.abs((r.left + r.width / 2) - curCx);
            const score = Math.abs(dy) * 1.6 + dx;
            if (score < bestScore) {
              bestScore = score;
              targetCard = cand;
            }
          }
        }
        if (targetCard && targetCard !== active) {
          e.preventDefault();
          targetCard.focus({ preventScroll: true });
          targetCard.scrollIntoView({ block: 'nearest', behavior: getScrollBehavior() });
        }
      });
    }

    window.toggleMobileDrawer = function () {
      const drawer = document.getElementById('mobile-cat-drawer');
      if (drawer && drawer.classList.contains('open')) window.closeMobileDrawer();
      else window.openMobileDrawer();
    };

    // 6. Quick Grid Filter + Category Filter + Sort Selector + Empty State
    let activeCat = 'all';
    let currentSort = 'recommended';

    function syncSidebarActive(key) {
      document.querySelectorAll('[data-side-cat]').forEach(btn => {
        btn.classList.toggle('active-side-cat', btn.getAttribute('data-side-cat') === key);
      });
    }

    window.filterCategory = function (cat, btn) {
      activeCat = cat;
      document.querySelectorAll('.cat-pill').forEach(b => {
        if (!String(b.getAttribute('onclick') || '').includes('filterCategory')) return;
        b.classList.remove('bg-brand-yellow', 'text-black');
        b.classList.add('bg-card-bg', 'text-neutral-300');
        b.style.backgroundColor = 'var(--card-bg)';
        b.setAttribute('aria-selected', 'false');
      });
      if (btn) {
        btn.classList.remove('bg-card-bg', 'text-neutral-300');
        btn.classList.add('bg-brand-yellow', 'text-black');
        btn.style.backgroundColor = '';
        btn.setAttribute('aria-selected', 'true');
      }
      syncSidebarActive(cat);
      applyGridFilters();
    };

    const gridSearchInput = document.getElementById('grid-search-input');
    if (gridSearchInput) {
      gridSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && gridSearchInput.value) {
          e.preventDefault();
          e.stopPropagation();
          window.clearGridSearch();
        }
      });
    }

    window.clearGridSearch = function () {
      const inp = document.getElementById('grid-search-input');
      if (inp) {
        inp.value = '';
        inp.focus();
      }
      applyGridFilters();
    };

    window.resetGridFilters = function () {
      const inp = document.getElementById('grid-search-input');
      if (inp) inp.value = '';
      currentSort = 'recommended';
      const sortSel = document.getElementById('grid-sort-select');
      if (sortSel) sortSel.value = 'recommended';
      reorderGridCards('recommended');
      const allPill = document.querySelector('.ext-cat-pill[onclick*="\'all\'"]') || document.getElementById('all-tools-pill-cnt');
      window.filterCategory('all', allPill);
    };

    function reorderGridCards(mode) {
      if (!grid) return;
      const cards = Array.from(grid.querySelectorAll(':scope > .tool-item-card'));
      const favSet = new Set(window.getFavorites ? window.getFavorites() : []);
      cards.sort((a, b) => {
        if (mode === 'az') {
          return (a.getAttribute('data-tool-name') || '').localeCompare(b.getAttribute('data-tool-name') || '');
        }
        if (mode === 'favorites') {
          const fa = favSet.has(a.getAttribute('data-tool-id')) ? 0 : 1;
          const fb = favSet.has(b.getAttribute('data-tool-id')) ? 0 : 1;
          if (fa !== fb) return fa - fb;
        }
        return Number(a.getAttribute('data-orig-index') || 0) - Number(b.getAttribute('data-orig-index') || 0);
      });
      const frag = document.createDocumentFragment();
      cards.forEach(c => frag.appendChild(c));
      grid.appendChild(frag);
    }

    window.changeGridSort = function (mode) {
      currentSort = mode || 'recommended';
      reorderGridCards(currentSort);
      applyGridFilters();
    };

    let gridFilterRaf = 0;
    window.filterGridByQuery = function () {
      if (gridFilterRaf) cancelAnimationFrame(gridFilterRaf);
      gridFilterRaf = requestAnimationFrame(() => {
        gridFilterRaf = 0;
        applyGridFilters();
      });
    };

    // Quick '/' shortcut to focus the tool filter input from anywhere on homepage
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
      if (window.currentRoute !== 'home') return;
      const inp = document.getElementById('grid-search-input');
      if (inp) {
        e.preventDefault();
        inp.focus();
        inp.scrollIntoView({ behavior: getScrollBehavior(), block: 'center' });
      }
    });

    window.applyQuickSearchChip = function (term) {
      const inp = document.getElementById('grid-search-input');
      if (inp) {
        inp.value = term;
        inp.focus();
      }
      applyGridFilters();
    };

    function applyGridFilters() {
      const rawQ = document.getElementById('grid-search-input')?.value || '';
      const q = rawQ.toLowerCase().trim();
      const clearBtn = document.getElementById('grid-search-clear');
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', !rawQ);
        clearBtn.classList.toggle('flex', !!rawQ);
      }

      const favSet = new Set(window.getFavorites ? window.getFavorites() : []);
      const ranker = window.KitSearchRank;
      const matchedOrder = q && ranker
        ? new Map(ranker.rankTools(allTools, q).map((t, i) => [t.id, i]))
        : null;

      const cards = Array.from(document.querySelectorAll('#tools-grid > .tool-item-card'));
      let vis = 0;
      cards.forEach(card => {
        const tid = card.getAttribute('data-tool-id');
        const c1 = card.getAttribute('data-category');
        const c2 = card.getAttribute('data-category-ext');
        const catMatch = activeCat === 'all' || c1 === activeCat || c2 === activeCat || (activeCat === 'favorites' && favSet.has(tid));
        let textMatch = true;
        if (q) {
          if (matchedOrder) {
            textMatch = matchedOrder.has(tid);
          } else {
            const tObj = allMap.get(tid);
            textMatch = tObj
              ? (tObj.name.toLowerCase().includes(q) || tObj.desc.toLowerCase().includes(q) || tObj.id.includes(q) || String(tObj.category || '').toLowerCase().includes(q))
              : card.innerText.toLowerCase().includes(q);
          }
        }
        if (catMatch && textMatch) {
          card.style.display = 'flex';
          card.style.order = matchedOrder ? String(matchedOrder.get(tid)) : '';
          vis++;
        } else {
          card.style.display = 'none';
          card.style.order = '';
        }
      });

      const shownEl = document.getElementById('grid-shown-count');
      if (shownEl) shownEl.innerText = `Showing ${vis} of ${allTools.length} tools`;

      if (emptyStateEl) {
        if (vis === 0) {
          const isFavEmpty = activeCat === 'favorites' && !q;
          const title = isFavEmpty ? 'No Favorite Tools Yet' : 'No Matching Tools Found';
          const desc = isFavEmpty
            ? 'Tap the star icon on any tool card to pin your go-to utilities here.'
            : `No tools matched ${q ? `"${esc(rawQ.trim())}"` : 'this category filter'} across ${allTools.length} tools.`;
          const suggestions = isFavEmpty ? '' : `
            <div class="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[11px]">
              <span class="opacity-70 font-mono">Try:</span>
              ${['Merge PDF', 'Compress Image', 'JSON Formatter', 'QR Generator'].map(s =>
                `<button type="button" onclick="window.applyQuickSearchChip('${s}')" class="px-2.5 py-1 rounded-lg border font-bold hover:border-brand-yellow" style="background-color: var(--card-bg); border-color: var(--border-color); color: var(--fg);">${s}</button>`
              ).join('')}
            </div>`;
          emptyStateEl.innerHTML = `
            <div class="w-16 h-16 mx-auto rounded-2xl bg-brand-yellow text-black border-3 border-black boxy-shadow flex items-center justify-center">
              ${svgIcon(isFavEmpty ? 'star' : 'search', 'w-7 h-7')}
            </div>
            <h3 class="text-xl sm:text-2xl font-black uppercase font-dotmatrix">${title}</h3>
            <p class="text-xs sm:text-sm font-bold opacity-80 max-w-md mx-auto">${desc}</p>
            ${suggestions}
            <div class="pt-2">
              <button type="button" id="grid-reset-filters-btn" onclick="window.resetGridFilters()" class="btn-boxy btn-primary-nothing px-6 py-2.5 bg-brand-yellow text-black text-xs font-black inline-flex items-center gap-2">
                ${svgIcon('rotate-ccw', 'w-4 h-4')}
                <span>Reset Filters</span>
              </button>
            </div>`;
          emptyStateEl.classList.remove('hidden');
        } else {
          emptyStateEl.classList.add('hidden');
        }
      }
    }

    window.filterAndScrollCategory = function (cat) {
      if (window.currentRoute !== 'home') window.router.navigate('home', true);
      const pill = document.querySelector(`.ext-cat-pill[onclick*="'${cat}'"]`);
      window.filterCategory(cat, pill);
      const beh = (window.prefersReducedMotion && window.prefersReducedMotion()) ? 'auto' : 'smooth';
      setTimeout(() => document.getElementById('tools')?.scrollIntoView({ behavior: beh }), 60);
    };

    // 7. Upgrade Global Command Palette Search across ALL 572 Tools with Keyboard Navigation
    window.filterToolsInModal = function (query) {
      const container = document.getElementById('search-results');
      if (!container) return;
      const clearBtn = document.getElementById('modal-search-clear');
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', !query);
        clearBtn.classList.toggle('flex', !!query);
      }

      const q = (query || '').toLowerCase().trim();
      let matches;
      if (!q) {
        matches = allTools.slice(0, 30);
      } else if (window.KitSearchRank) {
        matches = window.KitSearchRank.rankTools(allTools, q, 50);
      } else {
        const scored = [];
        for (const t of allTools) {
          const nm = t.name.toLowerCase();
          const idL = t.id.toLowerCase();
          const catL = String(t.category || '').toLowerCase();
          const descL = String(t.desc || '').toLowerCase();
          if (nm.includes(q) || idL.includes(q) || catL.includes(q) || descL.includes(q)) {
            const score = nm === q || idL === q ? 0 : nm.startsWith(q) ? 1 : nm.includes(q) ? 2 : 3;
            scored.push({ t, score });
          }
        }
        scored.sort((a, b) => a.score - b.score);
        matches = scored.slice(0, 50).map(x => x.t);
      }

      let itemIdx = 0;
      let omniHtml = '';
      if (!q || ['word', 'doc', 'docx', 'convert', 'universal', 'omni'].some(k => q.includes(k) || k.includes(q))) {
        const idx = itemIdx++;
        omniHtml = `
          <div role="option" data-search-idx="${idx}" onmousemove="window.handleSearchItemHover && window.handleSearchItemHover(${idx}, event)" onclick="closeSearchModal(); router.navigate('universal')" class="search-result-item p-3.5 rounded-xl border-2 border-black bg-brand-pink/20 hover:bg-brand-pink hover:text-white flex items-center justify-between cursor-pointer transition-colors group mb-2">
            <div class="flex items-center gap-3 min-w-0">
              ${svgIcon('infinity', 'w-5 h-5 text-brand-pink group-hover:text-white shrink-0')}
              <div class="min-w-0">
                <span class="text-sm font-black uppercase block truncate">OmniConvert Universal Converter (Any-to-Any)</span>
                <p class="text-xs font-bold opacity-80 line-clamp-1">1:1 high-fidelity Word (.docx), Excel, PowerPoint, PDF, Images & Text converter</p>
              </div>
            </div>
            <span class="sticker-badge px-2 py-0.5 rounded bg-brand-pink text-white text-[10px] uppercase font-black shrink-0 ml-2">Universal</span>
          </div>`;
      }

      if (matches.length === 0 && !omniHtml) {
        container.innerHTML = `
          <div class="py-8 text-center space-y-3">
            <div class="text-xs font-bold opacity-75">No matching tools found for "${esc(query.trim())}" across ${allTools.length} tools</div>
            <button type="button" onclick="window.clearModalSearch && window.clearModalSearch()" class="btn-boxy px-4 py-1.5 bg-brand-yellow text-black text-xs font-black">Clear Search</button>
          </div>`;
        if (window.syncSearchModalHighlight) window.syncSearchModalHighlight(-1);
        return;
      }

      container.innerHTML = omniHtml + matches.map(t => {
        const idx = itemIdx++;
        return `
          <div role="option" data-search-idx="${idx}" onmousemove="window.handleSearchItemHover && window.handleSearchItemHover(${idx}, event)" onclick="closeSearchModal(); router.navigate('${t.id}')" class="search-result-item p-3 rounded-xl border-2 border-black hover:bg-brand-lime hover:text-black flex items-center justify-between cursor-pointer transition-colors group">
            <div class="flex items-center gap-3 min-w-0">
              ${svgIcon(t.icon, 'w-5 h-5 shrink-0', { toolId: t.id, category: t.category })}
              <div class="min-w-0">
                <span class="text-sm font-black uppercase block truncate">${esc(t.name)}</span>
                <p class="text-xs font-bold opacity-80 truncate">${esc(t.desc)}</p>
              </div>
            </div>
            <span class="sticker-badge px-2 py-0.5 rounded bg-black text-white text-[10px] uppercase shrink-0 ml-2">${esc(t.category)}</span>
          </div>`;
      }).join('');

      if (window.lockSearchHoverToPointer) window.lockSearchHoverToPointer();
      if (window.syncSearchModalHighlight) window.syncSearchModalHighlight(0, true);
    };

    // 8. Refresh Favorites & Recent Strip UI
    window.refreshFavoritesUI = function () {
      const favs = window.getFavorites ? window.getFavorites() : [];
      const rec = window.getRecentTools ? window.getRecentTools() : [];
      const favCnt = document.getElementById('fav-pill-cnt');
      if (favCnt) favCnt.innerText = favs.length;
      const drawerFavCnt = document.getElementById('mobile-drawer-fav-cnt');
      if (drawerFavCnt) drawerFavCnt.innerText = favs.length;

      document.querySelectorAll('.kit-fav-btn').forEach(btn => {
        const fid = btn.getAttribute('data-fav-id');
        const active = favs.includes(fid);
        if (window.KitIcons) {
          btn.innerHTML = window.KitIcons.svg('star', 'w-3.5 h-3.5', { filled: active });
        } else {
          const sp = btn.querySelector('.material-symbols-outlined');
          if (sp) sp.innerText = active ? 'star' : 'star_outline';
        }
        btn.classList.toggle('text-brand-yellow', active);
        btn.classList.toggle('opacity-60', !active);
      });

      const strip = document.getElementById('kit-recent-strip');
      if (strip) {
        const recTools = rec.map(id => allMap.get(id)).filter(Boolean).slice(0, 6);
        const favTools = favs.map(id => allMap.get(id)).filter(Boolean).slice(0, 6);
        if (!recTools.length && !favTools.length) {
          strip.classList.add('hidden');
        } else {
          strip.classList.remove('hidden');
          const chip = (t, isStar) => `<button type="button" onclick="router.navigate('${t.id}')" class="px-3 py-1.5 rounded-xl border-2 border-black bg-card-bg hover:bg-brand-yellow hover:text-black text-xs font-black flex items-center gap-1.5" style="background:var(--card-bg);color:var(--fg)">${svgIcon(isStar ? 'star' : t.icon, `w-3.5 h-3.5 ${isStar ? 'text-brand-yellow' : ''}`, { filled: isStar, toolId: t.id, category: t.category })}<span>${esc(t.name)}</span></button>`;
          strip.innerHTML = `
            <div class="boxy-card p-4 flex flex-wrap items-center gap-2" style="background:var(--card-bg)">
              <span class="text-[10px] font-black uppercase font-dotmatrix px-2 flex items-center gap-1"><span class="nothing-dot-led"></span> YOUR WORKSPACE:</span>
              ${favTools.map(t => chip(t, true)).join('')}
              ${recTools.filter(t => !favs.includes(t.id)).map(t => chip(t, false)).join('')}
            </div>`;
        }
      }
      if (currentSort === 'favorites') reorderGridCards('favorites');
      if (activeCat === 'favorites') applyGridFilters();
    };
    window.refreshFavoritesUI();

    // 9. Upgrade Router to handle Core PDF Tools, Route Aliases, Release Holds & Extended 545 Tools!
    const cleanupKitStage = () => {
      if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      if (typeof window.kitCleanupCurrent === 'function') {
        try { window.kitCleanupCurrent(); } catch (_) {}
        window.kitCleanupCurrent = null;
      }
      const stage = document.getElementById('kit-tool-stage');
      if (stage) {
        stage.querySelectorAll('[id]').forEach(el => {
          if (el._kitPreviewUrl) {
            const oldUrl = el._kitPreviewUrl;
            el._kitPreviewUrl = null;
            setTimeout(() => { try { URL.revokeObjectURL(oldUrl); } catch (e) {} }, 3000);
          }
        });
        stage.innerHTML = '';
      }
      window.processedBlob = null;
      window.kitLastBlob = null;
      window.kitExecuteCurrent = null;
    };

    const origNavigate = window.router.navigate.bind(window.router);
    window.router.navigate = function (rawTarget, updateHash = true) {
      if (window.closeMobileDrawer) window.closeMobileDrawer();
      const cleaned = String(rawTarget || '').replace(/^#\/?/, '').replace(/^tool-/, '').trim();
      const target = aliases[cleaned] || cleaned || 'home';
      const hubCatId = CAT_BY_HUB_SLUG[target] || null;
      const kitView = document.getElementById('view-kit-tool');
      const extTool = extTools.find(t => t.id === target);
      const favBtn = document.getElementById('kit-tool-fav-btn');
      const relEl = document.getElementById('kit-related-tools');

      // Enforce REVIEW HOLD gate uniformly for core tools, extended tools, and route aliases
      if (Array.isArray(window.PDFZEN_HOLDS) && window.PDFZEN_HOLDS.includes(target) && typeof window.checkReleaseHold === 'function') {
        cleanupKitStage();
        window.currentRoute = target;
        window.currentTool = null;
        window.processedFilename = '';
        if (window.updateDockActive) window.updateDockActive(target);
        syncSidebarActive(extTool ? extTool.category : 'pdf');
        if (updateHash) {
          if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
            const holdUrl = `/${target}`;
            if (window.location.pathname !== holdUrl || window.location.hash) {
              history.pushState(null, '', holdUrl);
            }
          } else {
            window.location.hash = `tool-${target}`;
          }
        }
        if (favBtn) favBtn.classList.add('hidden');
        if (relEl) {
          relEl.innerHTML = '';
          relEl.parentElement?.classList.add('hidden');
        }
        document.getElementById('seo-route-guide')?.remove();
        const kitIconEl = document.getElementById('kit-tool-icon');
        if (kitIconEl) {
          if (window.KitIcons) window.KitIcons.set(kitIconEl, 'shield-alert', { className: 'w-8 h-8' });
          else kitIconEl.innerText = 'shield';
        }
        if (window.checkReleaseHold(target)) {
          updateSeoHead('home', null);
          document.title = 'Temporarily Unavailable — PDFZen';
          if (kitView) {
            kitView.classList.remove('view-enter');
            void kitView.offsetWidth;
            kitView.classList.add('view-enter');
          }
          window.scrollTo({ top: 0, behavior: getScrollBehavior() });
          return;
        }
      }

      // Handle 12 dedicated Category Hub pages cleanly
      if (hubCatId) {
        if (typeof window.kitCleanupCurrent === 'function') {
          try { window.kitCleanupCurrent(); } catch (_) {}
          window.kitCleanupCurrent = null;
        }
        if (kitView) kitView.classList.add('hidden');
        origNavigate('home', false);
        window.currentRoute = target;
        const catInfo = catsMeta.find(c => c.id === hubCatId) || { id: hubCatId, name: hubCatId };
        const pill = document.querySelector(`.ext-cat-pill[onclick*="'${hubCatId}'"]`);
        window.filterCategory(hubCatId, pill);
        if (updateHash && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
          const targetUrl = `/${target}`;
          if (window.location.pathname !== targetUrl || window.location.hash) {
            history.pushState(null, '', targetUrl);
          }
        }
        if (updateHash) document.getElementById('seo-route-guide')?.remove();
        updateSeoHead(target, null, { slug: target, name: catInfo.name, count: counts[hubCatId] || 0 });
        syncSidebarActive(hubCatId);
        setTimeout(() => {
          const guideEl = document.getElementById('seo-route-guide');
          if (guideEl && !updateHash) window.scrollTo({ top: 0, behavior: 'auto' });
          else document.getElementById('tools')?.scrollIntoView({ behavior: getScrollBehavior() });
        }, 60);
        return;
      }

      if (extTool && kitView) {
        cleanupKitStage();
        window.currentRoute = target;
        window.currentTool = extTool;
        if (window.updateDockActive) window.updateDockActive(target);
        syncSidebarActive(extTool.category);

        document.getElementById('view-home')?.classList.add('hidden');
        document.getElementById('view-tool')?.classList.add('hidden');
        document.getElementById('view-universal')?.classList.add('hidden');
        kitView.classList.remove('hidden');
        kitView.classList.remove('view-enter');
        void kitView.offsetWidth;
        kitView.classList.add('view-enter');

        if (updateHash) {
          document.getElementById('seo-route-guide')?.remove();
          if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
            const targetUrl = `/${extTool.id}`;
            if (window.location.pathname !== targetUrl || window.location.hash) {
              history.pushState(null, '', targetUrl);
            }
          } else {
            window.location.hash = `tool-${extTool.id}`;
          }
        }
        updateSeoHead(extTool.id, extTool);

        document.getElementById('kit-tool-title').innerText = extTool.name;
        document.getElementById('kit-tool-desc').innerText = extTool.desc;
        const catLabel = String(extTool.category || '').toUpperCase();
        const badgeLabel = String(extTool.badge || '').toUpperCase();
        document.getElementById('kit-tool-badge').innerText = (!badgeLabel || catLabel === badgeLabel) ? catLabel : `${catLabel} • ${badgeLabel}`;
        if (relEl) relEl.parentElement?.classList.remove('hidden');
        const kitIconEl = document.getElementById('kit-tool-icon');
        if (kitIconEl) {
          if (window.KitIcons) window.KitIcons.set(kitIconEl, extTool.icon, { toolId: extTool.id, category: extTool.category, className: 'w-8 h-8' });
          else kitIconEl.innerText = extTool.icon;
        }

        // Favorite toggle inside tool header
        const syncFavBtn = () => {
          const isFav = (window.getFavorites ? window.getFavorites() : []).includes(extTool.id);
          if (favBtn) {
            favBtn.classList.remove('hidden');
            favBtn.setAttribute('aria-pressed', String(isFav));
            favBtn.innerHTML = `${svgIcon('star', `w-4 h-4 ${isFav ? 'text-brand-yellow' : ''}`, { filled: isFav })}<span>${isFav ? 'Favorited' : 'Favorite'}</span>`;
          }
        };
        if (favBtn) {
          syncFavBtn();
          favBtn.onclick = () => { if (window.toggleFavoriteTool) window.toggleFavoriteTool(extTool.id); syncFavBtn(); };
        }

        // Mount tool engine dynamically with safe error boundary
        const stage = document.getElementById('kit-tool-stage');
        window.processedFilename = `${extTool.id}.txt`;

        const engineObj = window[extTool.engine];
        if (engineObj && typeof engineObj.mount === 'function') {
          try {
            engineObj.mount(extTool, stage);
          } catch (mountErr) {
            console.error(`Failed to mount tool ${extTool.id}:`, mountErr);
            stage.innerHTML = `<div class="boxy-card p-6 text-red-400 font-mono text-xs" style="background:var(--card-bg)">Failed to initialize ${esc(extTool.name)}: ${esc(mountErr?.message || String(mountErr))}</div>`;
          }
        } else {
          stage.innerHTML = `<div class="p-6 text-red-400 font-mono text-xs">Engine ${esc(extTool.engine)} unavailable.</div>`;
        }

        // Related tools strip (exclude tools currently under review hold)
        const holdsSet = new Set(Array.isArray(window.PDFZEN_HOLDS) ? window.PDFZEN_HOLDS : []);
        const related = extTools.filter(t => t.category === extTool.category && t.id !== extTool.id && !holdsSet.has(t.id)).slice(0, 6);
        if (relEl) {
          relEl.innerHTML = related.map(r => `
            <a href="/${esc(r.id)}" onclick="event.preventDefault(); router.navigate('${r.id}')" class="boxy-card nothing-corner-dots p-3 text-left hover:border-brand-yellow transition-colors flex items-center gap-3 min-w-0" style="background:var(--card-bg);color:var(--fg)">
              <span class="w-9 h-9 rounded-xl ${r.accentBg} text-black border-2 border-black flex items-center justify-center shrink-0">
                ${svgIcon(r.icon, 'w-4 h-4', { toolId: r.id, category: r.category })}
              </span>
              <div class="min-w-0 flex-1">
                <div class="text-xs font-black uppercase truncate">${esc(r.name)}</div>
                <div class="text-[10px] opacity-75 truncate">${esc(r.desc)}</div>
              </div>
            </a>`).join('');
        }

        if (window.recordRecentTool) window.recordRecentTool(extTool.id);
        window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      } else {
        cleanupKitStage();
        if (kitView) kitView.classList.add('hidden');
        const isKnownCore = target === 'home' || target === 'universal' || target === 'word-to-pdf' || target === 'doc-to-pdf' || (Array.isArray(coreTools) && coreTools.some(t => t.id === target));
        const renderNotFoundBanner = (badSlug) => {
          const homeEl = document.getElementById('view-home');
          if (!homeEl) return;
          let banner = document.getElementById('kit-not-found-banner');
          if (!badSlug) {
            if (banner) banner.remove();
            return;
          }
          if (!banner) {
            banner = document.createElement('div');
            banner.id = 'kit-not-found-banner';
            banner.className = 'max-w-5xl mx-auto px-4 sm:px-6 pt-4';
            homeEl.insertBefore(banner, homeEl.firstChild);
          }
          banner.innerHTML = `
            <div role="alert" class="boxy-card p-4 border-2 border-brand-pink bg-card-bg flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="px-2 py-0.5 rounded bg-brand-pink text-white font-mono text-xs font-black">404</span>
                <p class="text-xs sm:text-sm font-bold truncate">Page or tool <code class="font-mono text-brand-yellow">/${esc(badSlug)}</code> was not found.</p>
              </div>
              <button type="button" onclick="window.router.navigate('home', true)" class="btn-boxy px-3 py-1.5 bg-brand-yellow text-black text-xs font-black shrink-0">Return Home</button>
            </div>`;
        };

        if (!isKnownCore) {
          origNavigate('home', false);
          renderNotFoundBanner(target || cleaned);
          syncSidebarActive(activeCat);
          return;
        }
        renderNotFoundBanner(null);
        origNavigate(target, updateHash);
        const coreObj = Array.isArray(coreTools) ? coreTools.find(t => t.id === target) : null;
        if (updateHash) document.getElementById('seo-route-guide')?.remove();
        updateSeoHead(target, coreObj);
        if (target === 'home') syncSidebarActive(activeCat);
        else if (target === 'universal') syncSidebarActive('universal');
        else syncSidebarActive('pdf');
        if (target !== 'home' && target !== 'universal' && window.recordRecentTool) {
          window.recordRecentTool(target);
        }
      }
    };

    // Re-check hash or clean path after extended tools are registered (handles /slug & #tool-slug!)
    const h = (window.location.hash || '').replace(/^#\/?/, '').replace(/^tool-/, '').toLowerCase();
    const pSlug = (window.location.pathname || '/').replace(/^\/+|\/+$/g, '').replace(/^tools?\//, '').replace(/\/index\.html$/, '').toLowerCase();
    const rawSlug = h || pSlug;
    const initSlug = aliases[rawSlug] || rawSlug;
    const homeAnchors = new Set(['', 'index.html', 'tools', 'features', 'faq']);
    if (initSlug && CAT_BY_HUB_SLUG[initSlug]) {
      window.router.navigate(initSlug, false);
    } else if (initSlug && extTools.some(t => t.id === initSlug)) {
      window.router.navigate(initSlug, false);
    } else if (initSlug === 'universal' || initSlug === 'omniconvert' || initSlug === 'word-to-pdf' || initSlug === 'doc-to-pdf') {
      window.router.navigate('universal', false);
    } else if (initSlug && coreTools.some(t => t.id === initSlug)) {
      window.router.navigate(initSlug, false);
    } else if (initSlug && !homeAnchors.has(rawSlug)) {
      window.router.navigate(initSlug, false);
    } else if (window.currentRoute === 'home') {
      syncSidebarActive('all');
      updateSeoHead('home', null);
      const urlQuery = new URLSearchParams(window.location.search || '').get('q');
      if (urlQuery && urlQuery.trim()) {
        const gs = document.getElementById('grid-search-input');
        if (gs) {
          gs.value = urlQuery.trim();
          setTimeout(() => document.getElementById('tools')?.scrollIntoView({ behavior: (window.prefersReducedMotion && window.prefersReducedMotion()) ? 'auto' : 'smooth' }), 120);
        }
      }
    }

    applyGridFilters();

    // Register app-shell Service Worker on secure origins (caches shell assets only, never user docs)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }

  window.toggleKitSidebar = function () {
    const sb = document.getElementById('kit-sidebar');
    if (!sb) return;
    const isCollapsed = sb.classList.toggle('collapsed');
    const toggleBtn = document.getElementById('kit-sidebar-toggle');
    const toggleIcon = document.getElementById('kit-sidebar-toggle-icon');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
      toggleBtn.title = isCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
      toggleBtn.setAttribute('aria-label', isCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
    }
    if (toggleIcon) {
      if (window.KitIcons) {
        window.KitIcons.set(toggleIcon, isCollapsed ? 'panel-left-open' : 'panel-left-close', { className: 'w-4 h-4' });
      } else {
        toggleIcon.innerText = isCollapsed ? 'dock_to_left' : 'dock_to_right';
      }
    }
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootstrapUnifiedApp);
  } else {
    bootstrapUnifiedApp();
  }
})();
