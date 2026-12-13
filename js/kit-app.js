/**
 * PDFZen × JellyKit Unified Application Controller (572+ Unique Tools + Nothing/Colorful Themes)
 * Hydrates extended grid cards, collapsible sidebar, quick search, favorites, recent history,
 * dual router dispatch, and global Ctrl+K search across all 572+ client-side tools.
 */
(function () {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function bootstrapUnifiedApp() {
    const coreTools = Array.isArray(window.TOOLS_DATABASE) ? window.TOOLS_DATABASE : [];
    const extTools = Array.isArray(window.KIT_REGISTRY) ? window.KIT_REGISTRY : [];
    const aliases = window.TOOL_ALIASES || {};

    // Mark core tools with parent category 'pdf' so both legacy filters (organize/optimize/edit/secure) and 'pdf' pill include them
    const normalizedCore = coreTools.map(t => ({
      ...t,
      legacyCategory: t.category,
      category: t.id === 'jpg-to-pdf' || t.id === 'pdf-to-jpg' ? t.category : 'pdf',
      isCorePdf: true
    }));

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

    // 2. Render Theme Switcher Strip in Header & Sidebar
    const themeStrip = document.getElementById('theme-switcher-pills');
    if (themeStrip && Array.isArray(window.PDFZEN_THEMES)) {
      const curTheme = document.documentElement.getAttribute('data-theme') || 'nothing-colorful';
      themeStrip.innerHTML = window.PDFZEN_THEMES.map(th => `
        <button type="button" data-theme-pick="${th.id}" onclick="applyTheme('${th.id}')" title="${esc(th.label)}"
          class="theme-pill-btn ${th.id === curTheme ? 'active-theme-pill' : ''} px-2.5 py-1 rounded-full border-2 border-black text-[10px] font-black uppercase flex items-center gap-1.5 bg-card-bg whitespace-nowrap">
          <span class="w-2.5 h-2.5 rounded-full border border-black" style="background:${th.swatch}"></span>
          <span>${esc(th.short)}</span>
        </button>`).join('');
    }

    // 3. Tag 27 pre-rendered core HTML cards with data-category-ext="pdf" and nothing dots
    document.querySelectorAll('#tools-grid > .tool-item-card').forEach(card => {
      card.classList.add('nothing-corner-dots');
      if (!card.getAttribute('data-category-ext')) {
        card.setAttribute('data-category-ext', 'pdf');
      }
      const tid = card.getAttribute('data-tool-id');
      // Add lightweight icon pill class for Nothing monochrome override
      const iconBox = card.querySelector('.w-14.h-14');
      if (iconBox) iconBox.classList.add('tool-icon-pill');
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
        card.className = `tool-item-card boxy-card nothing-corner-dots ${t.theme} p-5 sm:p-6 flex flex-col justify-between cursor-pointer group`;
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `${t.name}: ${t.desc}`);
        card.onclick = () => window.router.navigate(t.id);

        const isFav = favSet.has(t.id);
        card.innerHTML = `
          <div>
            <div class="flex items-center justify-between mb-4">
              <div class="tool-icon-pill w-12 h-12 rounded-2xl ${t.accentBg} text-black border-2 border-black boxy-shadow flex items-center justify-center font-black group-hover:rotate-6 transition-transform">
                <span class="material-symbols-outlined text-2xl font-black" aria-hidden="true">${esc(t.icon)}</span>
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="event.stopPropagation(); window.toggleFavoriteTool('${t.id}')" title="Toggle Favorite"
                  class="kit-fav-btn w-7 h-7 rounded-lg border border-black/40 bg-black/20 flex items-center justify-center text-xs ${isFav ? 'text-brand-yellow' : 'opacity-60 hover:opacity-100'}" data-fav-id="${t.id}">
                  <span class="material-symbols-outlined text-sm">${isFav ? 'star' : 'star_outline'}</span>
                </button>
                <span class="sticker-badge px-2.5 py-0.5 rounded-md bg-black text-white text-[10px] font-black tracking-wider">
                  ${esc(t.badge)}
                </span>
              </div>
            </div>
            <h3 class="text-lg sm:text-xl font-black uppercase mb-1.5 flex items-center justify-between group-hover:text-brand-yellow transition-colors">
              <span class="truncate pr-2">${esc(t.name)}</span>
              <span class="material-symbols-outlined text-lg font-black group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform shrink-0" aria-hidden="true">arrow_outward</span>
            </h3>
            <p class="text-xs font-bold opacity-85 leading-relaxed mb-4 line-clamp-2">${esc(t.desc)}</p>
          </div>
          <div class="pt-3 border-t border-black/25 flex items-center justify-between text-[11px] font-mono font-black">
            <span class="flex items-center gap-1.5 uppercase">
              <span class="nothing-dot-led"></span>
              LOCAL RAM
            </span>
            <span class="underline uppercase">OPEN TOOL &rarr;</span>
          </div>`;
        frag.appendChild(card);
      }
      grid.appendChild(frag);
    }

    // 5. Render Collapsible Nothing/JellyKit Sidebar & Extended Category Pills
    const sidebarList = document.getElementById('kit-sidebar-cats');
    const extCatContainer = document.getElementById('extended-cat-pills');
    const catsMeta = window.CATEGORIES_META || [];
    const counts = { all: allTools.length };
    allTools.forEach(t => {
      const c = t.extCategory || t.category;
      counts[c] = (counts[c] || 0) + 1;
    });

    if (sidebarList) {
      sidebarList.innerHTML = catsMeta.map(c => `
        <button type="button" onclick="window.filterAndScrollCategory('${c.id}')" data-side-cat="${c.id}"
          class="kit-side-btn w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-bold hover:bg-white/10 transition-colors text-left">
          <span class="flex items-center gap-2.5 truncate">
            <span class="material-symbols-outlined text-base">${esc(c.icon)}</span>
            <span class="sidebar-label truncate">${esc(c.name)}</span>
          </span>
          <span class="sidebar-count text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/30 font-black">${counts[c.id] || 0}</span>
        </button>`).join('');
    }

    if (extCatContainer) {
      extCatContainer.innerHTML = catsMeta.map(c => `
        <button type="button" onclick="filterCategory('${c.id}', this)"
          class="ext-cat-pill cat-pill btn-boxy px-3.5 py-1.5 ${c.id === 'all' ? 'bg-brand-yellow text-black' : 'bg-card-bg text-neutral-300 hover:bg-brand-yellow hover:text-black'} text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5">
          <span class="material-symbols-outlined text-sm">${esc(c.icon)}</span>
          <span>${esc(c.name)} (${counts[c.id] || 0})</span>
        </button>`).join('') + `
        <button type="button" onclick="filterCategory('favorites', this)"
          class="ext-cat-pill cat-pill btn-boxy px-3.5 py-1.5 bg-card-bg text-neutral-300 hover:bg-brand-yellow hover:text-black text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1">
          <span class="material-symbols-outlined text-sm text-brand-yellow">star</span>
          <span>Favorites (<span id="fav-pill-cnt">0</span>)</span>
        </button>`;
    }

    // Update UI Total Count Displays dynamically
    const totalCountEl = document.getElementById('nav-tools-count');
    if (totalCountEl) totalCountEl.innerText = `Tools (${allTools.length})`;
    const heroCountEl = document.getElementById('hero-browse-count');
    if (heroCountEl) heroCountEl.innerText = `BROWSE ALL ${allTools.length} TOOLS`;
    const allPillEl = document.getElementById('all-tools-pill-cnt');
    if (allPillEl) allPillEl.innerText = `All Tools (${allTools.length})`;

    // 6. Quick Grid Filter + Category Filter
    let activeCat = 'all';
    window.filterCategory = function (cat, btn) {
      activeCat = cat;
      document.querySelectorAll('.cat-pill').forEach(b => {
        b.classList.remove('bg-brand-yellow', 'text-black');
        b.setAttribute('aria-selected', 'false');
      });
      if (btn) {
        btn.classList.add('bg-brand-yellow', 'text-black');
        btn.setAttribute('aria-selected', 'true');
      }
      applyGridFilters();
    };

    window.filterGridByQuery = function () {
      applyGridFilters();
    };

    function applyGridFilters() {
      const q = (document.getElementById('grid-search-input')?.value || '').toLowerCase().trim();
      const favSet = new Set(window.getFavorites ? window.getFavorites() : []);
      const cards = document.querySelectorAll('#tools-grid > .tool-item-card');
      let vis = 0;
      cards.forEach(card => {
        const tid = card.getAttribute('data-tool-id');
        const c1 = card.getAttribute('data-category');
        const c2 = card.getAttribute('data-category-ext');
        const catMatch = activeCat === 'all' || c1 === activeCat || c2 === activeCat || (activeCat === 'favorites' && favSet.has(tid));
        let textMatch = true;
        if (q) {
          const tObj = allMap.get(tid);
          textMatch = tObj ? (tObj.name.toLowerCase().includes(q) || tObj.desc.toLowerCase().includes(q) || tObj.id.includes(q)) : card.innerText.toLowerCase().includes(q);
        }
        if (catMatch && textMatch) {
          card.style.display = 'flex';
          vis++;
        } else {
          card.style.display = 'none';
        }
      });
      const shownEl = document.getElementById('grid-shown-count');
      if (shownEl) shownEl.innerText = `Showing ${vis} of ${allTools.length} tools`;
    }

    window.filterAndScrollCategory = function (cat) {
      if (window.currentRoute !== 'home') window.router.navigate('home', false);
      const pill = document.querySelector(`.ext-cat-pill[onclick*="'${cat}'"]`);
      window.filterCategory(cat, pill);
      document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' });
    };

    // 7. Upgrade Global Command Palette Search across ALL 572 Tools
    window.filterToolsInModal = function (query) {
      const container = document.getElementById('search-results');
      if (!container) return;
      const q = (query || '').toLowerCase().trim();
      let matches;
      if (!q) {
        matches = allTools.slice(0, 30);
      } else {
        matches = allTools.filter(t =>
          t.name.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.desc.toLowerCase().includes(q)
        ).slice(0, 50);
      }

      let omniHtml = '';
      if (!q || ['word', 'doc', 'docx', 'convert', 'universal', 'omni'].some(k => q.includes(k) || k.includes(q))) {
        omniHtml = `
          <div onclick="closeSearchModal(); router.navigate('universal')" class="search-result-item p-3.5 rounded-xl border-2 border-black bg-brand-pink/20 hover:bg-brand-pink hover:text-white flex items-center justify-between cursor-pointer transition-colors group mb-2">
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined font-black text-xl text-brand-pink group-hover:text-white">all_inclusive</span>
              <div>
                <span class="text-sm font-black uppercase">OmniConvert Universal Converter (Any ➔ Any)</span>
                <p class="text-xs font-bold opacity-80 line-clamp-1">1:1 high-fidelity Word (.docx), Excel, PowerPoint, PDF, Images & Text converter</p>
              </div>
            </div>
            <span class="sticker-badge px-2 py-0.5 rounded bg-brand-pink text-white text-[10px] uppercase font-black">Universal</span>
          </div>`;
      }

      if (matches.length === 0 && !omniHtml) {
        container.innerHTML = `<div class="py-6 text-center text-xs font-bold text-neutral-400">No matching tools found across ${allTools.length} tools</div>`;
        return;
      }

      container.innerHTML = omniHtml + matches.map(t => `
        <div onclick="closeSearchModal(); router.navigate('${t.id}')" class="search-result-item p-3 rounded-xl border-2 border-black hover:bg-brand-lime hover:text-black flex items-center justify-between cursor-pointer transition-colors group">
          <div class="flex items-center gap-3 min-w-0">
            <span class="material-symbols-outlined font-black text-xl shrink-0">${esc(t.icon)}</span>
            <div class="min-w-0">
              <span class="text-sm font-black uppercase block truncate">${esc(t.name)}</span>
              <p class="text-xs font-bold opacity-80 truncate">${esc(t.desc)}</p>
            </div>
          </div>
          <span class="sticker-badge px-2 py-0.5 rounded bg-black text-white text-[10px] uppercase shrink-0 ml-2">${esc(t.category)}</span>
        </div>`).join('');
    };

    // 8. Refresh Favorites & Recent Strip UI
    window.refreshFavoritesUI = function () {
      const favs = window.getFavorites ? window.getFavorites() : [];
      const rec = window.getRecentTools ? window.getRecentTools() : [];
      const favCnt = document.getElementById('fav-pill-cnt');
      if (favCnt) favCnt.innerText = favs.length;

      document.querySelectorAll('.kit-fav-btn').forEach(btn => {
        const fid = btn.getAttribute('data-fav-id');
        const active = favs.includes(fid);
        const sp = btn.querySelector('.material-symbols-outlined');
        if (sp) sp.innerText = active ? 'star' : 'star_outline';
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
          const chip = (t, isStar) => `<button type="button" onclick="router.navigate('${t.id}')" class="px-3 py-1.5 rounded-xl border-2 border-black bg-card-bg hover:bg-brand-yellow hover:text-black text-xs font-black flex items-center gap-1.5"><span class="material-symbols-outlined text-sm ${isStar ? 'text-brand-yellow' : ''}">${isStar ? 'star' : esc(t.icon)}</span><span>${esc(t.name)}</span></button>`;
          strip.innerHTML = `
            <div class="boxy-card p-4 flex flex-wrap items-center gap-2" style="background:var(--card-bg)">
              <span class="text-[10px] font-black uppercase font-dotmatrix px-2 flex items-center gap-1"><span class="nothing-dot-led"></span> YOUR WORKSPACE:</span>
              ${favTools.map(t => chip(t, true)).join('')}
              ${recTools.filter(t => !favs.includes(t.id)).map(t => chip(t, false)).join('')}
            </div>`;
        }
      }
      if (activeCat === 'favorites') applyGridFilters();
    };
    window.refreshFavoritesUI();

    // 9. Upgrade Router to handle Core PDF Tools, Jellykit Aliases & Extended 545 Tools!
    const origNavigate = window.router.navigate.bind(window.router);
    window.router.navigate = function (rawTarget, updateHash = true) {
      const target = aliases[rawTarget] || rawTarget;
      const kitView = document.getElementById('view-kit-tool');
      const extTool = extTools.find(t => t.id === target);

      if (extTool && kitView) {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        window.currentRoute = target;
        window.currentTool = extTool;
        if (window.updateDockActive) window.updateDockActive(target);

        document.getElementById('view-home')?.classList.add('hidden');
        document.getElementById('view-tool')?.classList.add('hidden');
        document.getElementById('view-universal')?.classList.add('hidden');
        kitView.classList.remove('hidden');
        kitView.classList.remove('view-enter');
        void kitView.offsetWidth;
        kitView.classList.add('view-enter');

        if (updateHash) window.location.hash = `tool-${extTool.id}`;

        document.getElementById('kit-tool-title').innerText = extTool.name;
        document.getElementById('kit-tool-desc').innerText = extTool.desc;
        document.getElementById('kit-tool-badge').innerText = `${extTool.category.toUpperCase()} • ${extTool.badge}`;
        document.getElementById('kit-tool-icon').innerText = extTool.icon;

        // Favorite toggle inside tool header
        const favBtn = document.getElementById('kit-tool-fav-btn');
        const syncFavBtn = () => {
          const isFav = (window.getFavorites ? window.getFavorites() : []).includes(extTool.id);
          if (favBtn) favBtn.innerHTML = `<span class="material-symbols-outlined text-base ${isFav ? 'text-brand-yellow' : ''}">${isFav ? 'star' : 'star_outline'}</span><span>${isFav ? 'Favorited' : 'Favorite'}</span>`;
        };
        if (favBtn) {
          syncFavBtn();
          favBtn.onclick = () => { if (window.toggleFavoriteTool) window.toggleFavoriteTool(extTool.id); syncFavBtn(); };
        }

        // Mount tool engine dynamically
        const stage = document.getElementById('kit-tool-stage');
        stage.innerHTML = '';
        window.processedBlob = null;
        window.processedFilename = `${extTool.id}.txt`;
        window.kitExecuteCurrent = null;

        const engineObj = window[extTool.engine];
        if (engineObj && typeof engineObj.mount === 'function') {
          engineObj.mount(extTool, stage);
        } else {
          stage.innerHTML = `<div class="p-6 text-red-400 font-mono text-xs">Engine ${esc(extTool.engine)} unavailable.</div>`;
        }

        // Related tools strip
        const related = extTools.filter(t => t.category === extTool.category && t.id !== extTool.id).slice(0, 6);
        const relEl = document.getElementById('kit-related-tools');
        if (relEl) {
          relEl.innerHTML = related.map(r => `
            <button type="button" onclick="router.navigate('${r.id}')" class="boxy-card p-3 text-left hover:border-brand-yellow transition-colors" style="background:var(--card-bg)">
              <div class="text-xs font-black uppercase truncate">${esc(r.name)}</div>
              <div class="text-[10px] opacity-75 truncate">${esc(r.desc)}</div>
            </button>`).join('');
        }

        if (window.recordRecentTool) window.recordRecentTool(extTool.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        if (kitView) kitView.classList.add('hidden');
        origNavigate(target, updateHash);
        if (target !== 'home' && target !== 'universal' && window.recordRecentTool) {
          window.recordRecentTool(target);
        }
      }
    };

    // Re-check hash after extended tools are registered (handles direct #tool-<ext-slug> links!)
    const h = (window.location.hash || '').replace(/^#\/?/, '').replace(/^tool-/, '').toLowerCase();
    if (h && extTools.some(t => t.id === h)) {
      window.router.navigate(h, false);
    }

    applyGridFilters();
  }

  window.toggleKitSidebar = function () {
    const sb = document.getElementById('kit-sidebar');
    if (sb) sb.classList.toggle('collapsed');
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootstrapUnifiedApp);
  } else {
    bootstrapUnifiedApp();
  }
})();
