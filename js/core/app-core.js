    // Shared zero-flash inline SVG icon & canvas memory cleanup helpers
    function kitIconHtml(name, cls = 'w-4 h-4') {
      if (typeof window !== 'undefined' && window.KitIcons && typeof window.KitIcons.svg === 'function') {
        return `<span class="kit-icon-slot inline-flex items-center justify-center" aria-hidden="true">${window.KitIcons.svg(name, cls)}</span>`;
      }
      return `<span class="kit-icon-slot inline-flex items-center justify-center" aria-hidden="true">${String(name || '')}</span>`;
    }
    function releaseCanvas(canvas) {
      if (!canvas) return;
      try { canvas.width = 0; canvas.height = 0; } catch (_) {}
    }

    // ==========================================
    // MULTI-COLOR TOOL MATRIX (27 Tools)
    // ==========================================
    const TOOLS_DATABASE = [
      {
        id: 'merge',
        name: 'Merge PDF',
        category: 'organize',
        icon: 'call_merge',
        theme: 'card-theme-lime',
        accentBg: 'bg-brand-lime',
        badge: 'MULTI-FILE',
        desc: 'Combine multiple PDFs into a single unified document with drag-and-drop re-sequencing.',
        allowMultiple: true,
        accept: '.pdf'
      },
      {
        id: 'split',
        name: 'Split PDF',
        category: 'organize',
        icon: 'call_split',
        theme: 'card-theme-pink',
        accentBg: 'bg-brand-pink',
        badge: 'PAGE RANGE',
        desc: 'Extract specific page ranges or burst every page into separate individual PDFs in a ZIP.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'organize',
        name: 'Organize PDF',
        category: 'organize',
        icon: 'grid_view',
        theme: 'card-theme-cyan',
        accentBg: 'bg-brand-cyan',
        badge: 'VISUAL GRID',
        desc: 'Drag & drop pages to reorder, rotate individual sheets 90°, or strike out unwanted pages.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'remove-pages',
        name: 'Remove Pages',
        category: 'organize',
        icon: 'delete_sweep',
        theme: 'card-theme-orange',
        accentBg: 'bg-brand-orange',
        badge: 'ONE CLICK',
        desc: 'Visually select and strike out blank or unwanted pages instantly.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'extract-pages',
        name: 'Extract Pages',
        category: 'organize',
        icon: 'tab_unselected',
        theme: 'card-theme-purple',
        accentBg: 'bg-brand-purple',
        badge: 'LOSSLESS',
        desc: 'Select key sections or pages and generate a pristine standalone PDF.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'compress',
        name: 'Compress PDF',
        category: 'optimize',
        icon: 'compress',
        theme: 'card-theme-pink',
        accentBg: 'bg-brand-pink',
        badge: 'POPULAR',
        desc: 'Downsample high-DPI raster assets and strip unreferenced metadata to slash file size.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'repair',
        name: 'Repair PDF',
        category: 'optimize',
        icon: 'build',
        theme: 'card-theme-yellow',
        accentBg: 'bg-brand-yellow',
        badge: 'XREF FIX',
        desc: 'Reconstruct broken xref index tables and recover damaged PDF files.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'jpg-to-pdf',
        name: 'JPG to PDF',
        category: 'convert',
        icon: 'image',
        theme: 'card-theme-lime',
        accentBg: 'bg-brand-lime',
        badge: 'IMAGES',
        desc: 'Convert JPG, PNG, or WebP images into a beautifully formatted PDF book.',
        allowMultiple: true,
        accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'
      },
      {
        id: 'pdf-to-jpg',
        name: 'PDF to JPG',
        category: 'convert',
        icon: 'photo_camera',
        theme: 'card-theme-cyan',
        accentBg: 'bg-brand-cyan',
        badge: 'HIGH DPI',
        desc: 'Convert every PDF page into crystal-clear JPG/PNG images bundled in a ZIP.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'html-to-pdf',
        name: 'HTML to PDF',
        category: 'convert',
        icon: 'code',
        theme: 'card-theme-orange',
        accentBg: 'bg-brand-orange',
        badge: 'GENERATOR',
        desc: 'Type or paste custom styled HTML, Markdown, or invoices to render a crisp PDF.',
        allowMultiple: false,
        noUpload: true
      },
      {
        id: 'ocr-pdf',
        name: 'Extract PDF Text',
        category: 'convert',
        icon: 'document_scanner',
        theme: 'card-theme-purple',
        accentBg: 'bg-brand-purple',
        badge: 'TEXT LAYER',
        desc: 'Extract existing selectable text layers from PDFs to .txt (scanned-image OCR is not yet bundled).',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'pdf-to-word',
        name: 'PDF to Word (.docx)',
        category: 'convert',
        icon: 'description',
        theme: 'card-theme-cyan',
        accentBg: 'bg-brand-cyan',
        badge: 'DOCX',
        desc: 'Extract text and layout blocks into an editable formatted Word document.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'rotate',
        name: 'Rotate PDF',
        category: 'edit',
        icon: 'rotate_right',
        theme: 'card-theme-yellow',
        accentBg: 'bg-brand-yellow',
        badge: '90°/180°/270°',
        desc: 'Rotate all pages or specific orientation mismatches permanently.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'page-numbers',
        name: 'Page Numbers',
        category: 'edit',
        icon: 'format_list_numbered',
        theme: 'card-theme-lime',
        accentBg: 'bg-brand-lime',
        badge: 'HEADERS',
        desc: 'Stamp customizable page numbers with dynamic positioning, prefixes, and fonts.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'watermark',
        name: 'Watermark PDF',
        category: 'edit',
        icon: 'branding_watermark',
        theme: 'card-theme-pink',
        accentBg: 'bg-brand-pink',
        badge: 'STAMPS',
        desc: 'Add semi-transparent text stamps e.g. "CONFIDENTIAL" with custom rotation.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'edit',
        name: 'Edit PDF Annotator',
        category: 'edit',
        icon: 'edit_document',
        theme: 'card-theme-purple',
        accentBg: 'bg-brand-purple',
        badge: 'INTERACTIVE',
        desc: 'Add custom text, highlights, shapes, and freehand doodles on top of your PDF.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'sign',
        name: 'Sign PDF',
        category: 'edit',
        icon: 'signature',
        theme: 'card-theme-orange',
        accentBg: 'bg-brand-orange',
        badge: 'CANVAS PAD',
        desc: 'Draw or type a visual signature image and place it on the document (visual stamp only; not a certificate-based cryptographic signature).',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'protect',
        name: 'Protect PDF',
        category: 'secure',
        icon: 'lock',
        theme: 'card-theme-yellow',
        accentBg: 'bg-brand-yellow',
        badge: 'ENCRYPTION',
        desc: 'Encrypt your document with user/read passwords to restrict access.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'unlock',
        name: 'Unlock PDF',
        category: 'secure',
        icon: 'lock_open',
        theme: 'card-theme-cyan',
        accentBg: 'bg-brand-cyan',
        badge: 'DECRYPT',
        desc: 'Provide your password once to permanently remove restrictions and save unlocked.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'pdf-to-powerpoint',
        name: 'PDF to PowerPoint (.pptx)',
        category: 'convert',
        icon: 'co_present',
        theme: 'card-theme-orange',
        accentBg: 'bg-brand-orange',
        badge: 'PPTX SLIDES',
        desc: 'Export PDF pages into PowerPoint (.pptx) visual image slides with optional hidden text layer (not native editable shapes).',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'pdf-to-excel',
        name: 'PDF to Excel (.xlsx)',
        category: 'convert',
        icon: 'table_chart',
        theme: 'card-theme-lime',
        accentBg: 'bg-brand-lime',
        badge: 'SHEETS',
        desc: 'Extract structured tables, spreadsheet data, and financial grids from PDF into CSV and Excel.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'compare-pdf',
        name: 'Compare PDF Diff',
        category: 'organize',
        icon: 'compare',
        theme: 'card-theme-cyan',
        accentBg: 'bg-brand-cyan',
        badge: 'SIDE-BY-SIDE',
        desc: 'Upload two versions of a document to inspect side-by-side visual diffs and text revision changes.',
        allowMultiple: true,
        accept: '.pdf'
      },
      {
        id: 'redact-pdf',
        name: 'Redact & Sanitize',
        category: 'secure',
        icon: 'ink_eraser',
        theme: 'card-theme-pink',
        accentBg: 'bg-brand-pink',
        badge: 'PERMANENT',
        desc: 'Permanently black out and eliminate confidential info, SSNs, and names so they cannot be recovered.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'crop-pdf',
        name: 'Crop PDF Viewport',
        category: 'edit',
        icon: 'crop',
        theme: 'card-theme-yellow',
        accentBg: 'bg-brand-yellow',
        badge: 'TRIM MARGINS',
        desc: 'Trim unnecessary page margins, headers, or footers with interactive crop presets and bounding boxes.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'grayscale-pdf',
        name: 'Grayscale / B&W',
        category: 'optimize',
        icon: 'monochrome_photos',
        theme: 'card-theme-purple',
        accentBg: 'bg-brand-purple',
        badge: 'MONOCHROME',
        desc: 'Convert color documents to clean monochrome or grayscale to save printer toner and optimize rendering.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'metadata-pdf',
        name: 'PDF Metadata Editor',
        category: 'edit',
        icon: 'badge',
        theme: 'card-theme-cyan',
        accentBg: 'bg-brand-cyan',
        badge: 'INFO TAGS',
        desc: 'Inspect and edit document Title, Author, Subject, Keywords, Producer, and remove tracking metadata.',
        allowMultiple: false,
        accept: '.pdf'
      },
      {
        id: 'tts-reader',
        name: 'Text-to-Speech Reader',
        category: 'optimize',
        icon: 'volume_up',
        theme: 'card-theme-orange',
        accentBg: 'bg-brand-orange',
        badge: 'VOICE ZEN',
        desc: 'In-browser speech synthesizer that reads aloud PDF documents with speed control, voice selection, and sentence highlighting.',
        allowMultiple: false,
        accept: '.pdf'
      }
    ];
    window.TOOLS_DATABASE = TOOLS_DATABASE;

    // Buffer and Byte Safety Utilities
    function safePdfData(bytes) {
      if (!bytes) return new Uint8Array(0);
      if (bytes instanceof Uint8Array) return bytes.slice();
      if (bytes instanceof ArrayBuffer) return new Uint8Array(bytes).slice();
      return new Uint8Array(bytes);
    }
    window.safePdfData = safePdfData;

    function dataUrlToBytes(dataUrl) {
      if (!dataUrl || typeof dataUrl !== 'string') return new Uint8Array(0);
      let b64 = dataUrl;
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx !== -1) {
        b64 = dataUrl.substring(commaIdx + 1);
      }
      b64 = b64.replace(/\s/g, '');
      if (!b64 || b64.length === 0) return new Uint8Array(0);
      try {
        const bin = atob(b64);
        const len = bin.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = bin.charCodeAt(i);
        }
        return bytes;
      } catch (e) {
        console.warn("dataUrlToBytes decode warning:", e);
        return new Uint8Array(0);
      }
    }
    window.dataUrlToBytes = dataUrlToBytes;

    // ==========================================
    // STATE MANAGEMENT
    // ==========================================
    let currentRoute = window.currentRoute = 'home';
    let currentTool = window.currentTool = null;
    let loadedFiles = window.loadedFiles = [];
    let processedBlob = null;
    let processedFilename = 'pdfzen_output.pdf';

    Object.defineProperty(window, 'processedBlob', {
      get() { return processedBlob; },
      set(val) { processedBlob = val; },
      configurable: true
    });
    Object.defineProperty(window, 'processedFilename', {
      get() { return processedFilename; },
      set(val) { processedFilename = val; },
      configurable: true
    });

    // Signature Canvas state
    let sigPadCanvas = window.sigPadCanvas = null;
    let sigPadCtx = window.sigPadCtx = null;
    let isDrawingSig = false;
    let isSignatureDirty = false;
    let sigAbortCtrl = null;

    // Annotator Canvas state (Multi-Page & Shapes)
    let annotatorCanvas = window.annotatorCanvas = null;
    let annotatorCtx = window.annotatorCtx = null;
    let isDrawingAnnot = false;
    let annotMode = 'draw';
    let annotColor = '#ef4444';
    let annotCurrentPage = 1;
    let annotPagesData = {};
    let annotDirtyPages = new Set();
    let annotAbortCtrl = null;
    let redactAbortCtrl = null;
    let annotStartX = 0;
    let annotStartY = 0;
    let annotSnapshot = null;
    let annotDefaultText = 'APPROVED';

    // ==========================================
    // INITIALIZATION & ROUTING
    // ==========================================
    function checkHash() {
      const rawHash = (window.location.hash || '').trim();
      const rawPath = (window.location.pathname || '/').replace(/^\/+|\/+$/g, '').replace(/^tools?\//, '').replace(/\/index\.html$/, '').toLowerCase();
      const hash = rawHash ? rawHash.replace(/^#\/?/, '').replace(/\/$/, '').toLowerCase() : rawPath;
      if (!hash || hash === 'tools' || hash === 'features' || hash === 'faq' || hash === 'index.html') {
        if (currentRoute !== 'home') {
          router.navigate('home', false);
        }
        return;
      }
      if (hash === 'universal' || hash === 'omniconvert') {
        router.navigate('universal', false);
        return;
      }
      if (hash.startsWith('tool-')) {
        const toolId = hash.replace('tool-', '');
        router.navigate(toolId, false);
      } else if (TOOLS_DATABASE.some(t => t.id === hash) || (window.findToolById && window.findToolById(hash))) {
        router.navigate(hash, false);
      } else if (window.ALL_TOOLS) {
        router.navigate(hash, false);
      }
    }

    function getScrollBehavior() {
      return (window.prefersReducedMotion && window.prefersReducedMotion()) ? 'auto' : 'smooth';
    }
    window.getScrollBehavior = getScrollBehavior;

    function updateDockActive(route) {
      const btnHome = document.getElementById('dock-btn-home');
      const btnUniv = document.getElementById('dock-btn-universal');
      const btnTools = document.getElementById('dock-btn-tools');
      if (!btnHome || !btnUniv || !btnTools) return;
      
      [btnHome, btnUniv, btnTools].forEach(btn => {
        btn.classList.remove('text-brand-lime', 'text-brand-pink', 'text-brand-yellow', 'font-black', 'active-dock-pill');
        btn.classList.add('text-neutral-400');
      });

      if (route === 'home') {
        btnHome.classList.remove('text-neutral-400');
        btnHome.classList.add('text-brand-lime', 'font-black', 'active-dock-pill');
      } else if (route === 'universal') {
        btnUniv.classList.remove('text-neutral-400');
        btnUniv.classList.add('text-brand-pink', 'font-black', 'active-dock-pill');
      } else {
        btnTools.classList.remove('text-neutral-400');
        btnTools.classList.add('text-brand-yellow', 'font-black', 'active-dock-pill');
      }
    }

    window.checkReleaseHold = (id) => {
      if (!Array.isArray(window.PDFZEN_HOLDS) || !window.PDFZEN_HOLDS.includes(id)) return false;
      const homeView = document.getElementById('view-home');
      const toolView = document.getElementById('view-tool');
      const univView = document.getElementById('view-universal');
      const kitView = document.getElementById('view-kit-tool');
      if (homeView) homeView.classList.add('hidden');
      if (toolView) toolView.classList.add('hidden');
      if (univView) univView.classList.add('hidden');
      const favBtn = document.getElementById('kit-tool-fav-btn');
      if (favBtn) favBtn.classList.add('hidden');
      const relEl = document.getElementById('kit-related-tools');
      if (relEl) {
        relEl.innerHTML = '';
        if (relEl.parentElement) relEl.parentElement.classList.add('hidden');
      }
      const seoGuide = document.getElementById('seo-route-guide');
      if (seoGuide) seoGuide.classList.add('hidden');
      if (kitView) {
        kitView.classList.remove('hidden');
        const titleEl = document.getElementById('kit-tool-title');
        const descEl = document.getElementById('kit-tool-desc');
        const badgeEl = document.getElementById('kit-tool-badge');
        const stageEl = document.getElementById('kit-tool-stage');
        if (titleEl) titleEl.textContent = 'Temporarily Unavailable';
        if (descEl) descEl.textContent = 'This tool is paused under a safety and accuracy review hold.';
        if (badgeEl) badgeEl.textContent = 'REVIEW HOLD';
        if (stageEl) {
          stageEl.innerHTML = '<div class="boxy-card p-6 sm:p-8 text-center space-y-4" style="background:var(--card-bg)"><p class="text-sm font-bold opacity-90">To protect your files and prevent misleading results, <code>' + escapeXml(id) + '</code> is temporarily disabled until independent verification completes.</p><button type="button" onclick="router.navigate(\'home\')" class="btn-boxy px-6 py-2.5 bg-brand-yellow text-black text-xs font-black">Return to PDFZen Tools</button></div>';
        }
      }
      return true;
    };
    const router = window.router = {
      navigate(target, updateHash = true) {
        if (window.PDFZEN_HOLDS && window.checkReleaseHold(target)) return;
        const holdFavBtn = document.getElementById('kit-tool-fav-btn');
        if (holdFavBtn) holdFavBtn.classList.remove('hidden');
        const holdRelEl = document.getElementById('kit-related-tools');
        if (holdRelEl && holdRelEl.parentElement) holdRelEl.parentElement.classList.remove('hidden');
        const holdSeoGuide = document.getElementById('seo-route-guide');
        if (holdSeoGuide) holdSeoGuide.classList.remove('hidden');
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
        currentRoute = window.currentRoute = target;
        updateDockActive(target);
        const homeView = document.getElementById('view-home');
        const toolView = document.getElementById('view-tool');
        const universalView = document.getElementById('view-universal');
        const kitView = document.getElementById('view-kit-tool');
        const useCleanPath = window.location.protocol === 'http:' || window.location.protocol === 'https:';

        if (target === 'home') {
          if (updateHash) {
            if (useCleanPath && (window.location.pathname !== '/' || (window.location.hash && !['#tools', '#features', '#faq'].includes(window.location.hash)))) {
              history.pushState(null, '', '/');
            } else if (!useCleanPath && window.location.hash && !['#tools', '#features', '#faq'].includes(window.location.hash)) {
              history.pushState(null, '', window.location.pathname);
            }
          }
          homeView.classList.remove('hidden');
          homeView.classList.remove('view-enter');
          void homeView.offsetWidth;
          homeView.classList.add('view-enter');
          toolView.classList.add('hidden');
          if (universalView) universalView.classList.add('hidden');
          if (kitView) kitView.classList.add('hidden');
          announceA11y("Navigated to PDFZen homepage");
        } else if (target === 'universal') {
          if (updateHash) {
            if (useCleanPath) history.pushState(null, '', '/universal');
            else window.location.hash = 'universal';
          }
          homeView.classList.add('hidden');
          toolView.classList.add('hidden');
          if (kitView) kitView.classList.add('hidden');
          if (universalView) {
            universalView.classList.remove('hidden');
            universalView.classList.remove('view-enter');
            void universalView.offsetWidth;
            universalView.classList.add('view-enter');
          }
          initUniversalDropZone();
          announceA11y("Navigated to Universal Format Converter workspace");
          window.scrollTo({ top: 0, behavior: getScrollBehavior() });
        } else if (target === 'word-to-pdf' || target === 'doc-to-pdf') {
          router.navigate('universal', updateHash);
          return;
        } else {
          const tool = TOOLS_DATABASE.find(t => t.id === target);
          if (tool) {
            currentTool = tool;
            if (updateHash) {
              if (useCleanPath) history.pushState(null, '', `/${tool.id}`);
              else window.location.hash = `tool-${tool.id}`;
            }
            homeView.classList.add('hidden');
            if (universalView) universalView.classList.add('hidden');
            if (kitView) kitView.classList.add('hidden');
            toolView.classList.remove('hidden');
            toolView.classList.remove('view-enter');
            void toolView.offsetWidth;
            toolView.classList.add('view-enter');
            setupToolWorkspace(tool);
            announceA11y(`Navigated to ${tool.name} tool workspace`);
            window.scrollTo({ top: 0, behavior: getScrollBehavior() });
          } else {
            router.navigate('home', updateHash);
          }
        }
      }
    };

    function filterCategory(cat, btn) {
      document.querySelectorAll('.cat-pill').forEach(b => {
        b.className = "cat-pill btn-boxy px-4 py-2 bg-card-bg text-neutral-300 hover:text-black hover:bg-brand-yellow text-xs font-black whitespace-nowrap shrink-0";
        b.setAttribute('aria-selected', 'false');
        b.style.backgroundColor = 'var(--card-bg)';
      });
      btn.className = "cat-pill btn-boxy px-4 py-2 bg-brand-yellow text-black text-xs font-black whitespace-nowrap shrink-0";
      btn.setAttribute('aria-selected', 'true');
      btn.style.backgroundColor = '';

      const cards = document.querySelectorAll('.tool-item-card');
      let visibleIdx = 0;
      cards.forEach(card => {
        if (cat === 'all' || card.getAttribute('data-category') === cat) {
          card.style.display = 'flex';
          card.classList.remove('card-anim-in');
          void card.offsetWidth;
          card.style.animationDelay = `${visibleIdx * 0.022}s`;
          card.classList.add('card-anim-in');
          visibleIdx++;
        } else {
          card.style.display = 'none';
        }
      });
    }

    function init() {
      setupDropZone();
      checkHash();
      initTheme();
      updateDockActive(currentRoute);
    }

    window.addEventListener('hashchange', checkHash);
    window.addEventListener('popstate', checkHash);

    // ==========================================
    // TOOL WORKSPACE SETUP
    // ==========================================
    function setupToolWorkspace(tool) {
      document.getElementById('tool-title').innerText = tool.name;
      document.getElementById('tool-desc').innerText = tool.desc;
      if (window.KitIcons) window.KitIcons.set('tool-header-icon', tool.icon, { toolId: tool.id, className: 'w-10 h-10' });
      else document.getElementById('tool-header-icon').innerText = tool.icon;
      document.getElementById('tool-badge').innerText = `${tool.category.toUpperCase()} TOOL`;
      document.getElementById('execute-btn-text').innerText = `${tool.name}`;
      
      const iconWrapper = document.getElementById('tool-icon-wrapper');
      iconWrapper.className = `w-20 h-20 rounded-2xl ${tool.accentBg} text-black border-3 border-black boxy-shadow flex items-center justify-center text-4xl shrink-0`;

      const fileInput = document.getElementById('file-input');
      fileInput.multiple = tool.allowMultiple || false;
      fileInput.accept = tool.accept || '.pdf';

      if (tool.id === 'jpg-to-pdf') {
        document.getElementById('upload-heading').innerText = "Select Image Files";
        document.getElementById('upload-subheading').innerText = "Upload JPG, PNG, or WebP images to convert into a PDF";
        if (window.KitIcons) window.KitIcons.set('upload-icon', 'image-plus', { className: 'w-12 h-12' });
        else document.getElementById('upload-icon').innerText = "add_photo_alternate";
      } else if (tool.noUpload) {
        initHtmlToPdfEditor();
        return;
      } else {
        document.getElementById('upload-heading').innerText = tool.allowMultiple ? "Select PDF Files" : "Select PDF File";
        document.getElementById('upload-subheading').innerText = tool.allowMultiple ? "Choose 2 or more PDF documents to process" : "Choose a PDF document from your device";
        if (window.KitIcons) window.KitIcons.set('upload-icon', 'upload-cloud', { className: 'w-12 h-12' });
        else document.getElementById('upload-icon').innerText = "cloud_upload";
      }

      const limitNotice = document.getElementById('upload-limit-notice');
      const isSensitive = tool.category === 'secure' || tool.id === 'sign' || tool.id === 'protect' || tool.id === 'unlock' || tool.id === 'redact-pdf';
      if (limitNotice) {
        if (isSensitive) {
          limitNotice.innerHTML = `Sensitive Operation • 5 GB Guard • Local Browser RAM (actual limit depends on device memory)`;
        } else {
          limitNotice.innerHTML = `No server-imposed upload limits • Capacity depends on browser, device RAM, and file complexity`;
        }
      }

      resetWorkspace();
    }

    function resetWorkspace() {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      activeRedactions = [];
      redactKeywordsList = [];
      redactCurrentPage = 1;
      ttsSentences = [];
      ttsActiveIndex = 0;
      currentOcrText = "";
      annotPagesData = {};
      annotCurrentPage = 1;
      annotatorCanvas = window.annotatorCanvas = null;
      annotatorCtx = window.annotatorCtx = null;
      sigPadCanvas = window.sigPadCanvas = null;
      sigPadCtx = window.sigPadCtx = null;

      if (Array.isArray(loadedFiles)) {
        loadedFiles.forEach(item => {
          if (item) {
            item.bytes = null;
            item.doc = null;
            item.file = null;
          }
        });
      }
      loadedFiles = window.loadedFiles = [];
      processedBlob = window.processedBlob = null;
      document.getElementById('file-input').value = '';

      document.getElementById('upload-step').classList.remove('hidden');
      document.getElementById('config-step').classList.add('hidden');
      document.getElementById('progress-step').classList.add('hidden');
      document.getElementById('download-step').classList.add('hidden');
      document.getElementById('dynamic-tool-controls').innerHTML = '';
      document.getElementById('add-more-btn').classList.add('hidden');
      const errBanner = document.getElementById('tool-error-banner');
      if (errBanner) { errBanner.classList.add('hidden'); errBanner.innerHTML = ''; }
      const resPreview = document.getElementById('tool-result-preview');
      if (resPreview) {
        if (resPreview._previewUrl) { try { URL.revokeObjectURL(resPreview._previewUrl); } catch (e) {} resPreview._previewUrl = null; }
        resPreview.innerHTML = '';
      }
    }
    window.resetWorkspace = resetWorkspace;

    // ==========================================
    // DROP ZONE & FILE SELECTION
    // ==========================================
    function setupDropZone() {
      const dropZone = document.getElementById('drop-zone');
      const fileInput = document.getElementById('file-input');

      ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropZone.classList.add('dragover', 'kit-dz-bounce');
        }, false);
      });

      dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!dropZone.contains(e.relatedTarget)) {
          dropZone.classList.remove('dragover', 'kit-dz-bounce');
        }
      }, false);

      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('dragover', 'kit-dz-bounce');
        const dt = e.dataTransfer;
        const files = Array.from(dt.files);
        handleSelectedFiles(files);
      });

      fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        handleSelectedFiles(files);
      });
    }

    async function handleSelectedFiles(files) {
      if (!files || files.length === 0) return;

      if (files.some(file => !file.size)) { showToast('Empty files cannot be processed.', 'error'); return; }
      const selectedCount = files.length;

      if (currentTool.id === 'jpg-to-pdf') {
        files = files.filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|svg)$/i.test(f.name));
        if (files.length === 0) {
          showToast("Please select valid image files (JPG, PNG, WebP)", "error");
          return;
        }
      } else if (!currentTool.noUpload) {
        files = files.filter(f => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf');
        if (files.length === 0) {
          showToast("Please select valid PDF documents", "error");
          return;
        }
      }

      if (files.length !== selectedCount || (!currentTool.allowMultiple && files.length > 1)) {
        showToast('Choose only supported files in the requested quantity.', 'error'); return;
      }
      // 5 GB Memory Limit for Sensitive Tools (security, encryption, redaction, signatures)
      const isSensitiveTool = currentTool && (currentTool.category === 'secure' || currentTool.id === 'sign' || currentTool.id === 'protect' || currentTool.id === 'unlock' || currentTool.id === 'redact-pdf');
      const MAX_SENSITIVE_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB
      if (isSensitiveTool) {
        const tooBig = files.find(f => f.size > MAX_SENSITIVE_BYTES);
        if (tooBig) {
          showToast(`File "${tooBig.name}" exceeds the 5 GB memory protection limit for sensitive tools (${formatBytes(tooBig.size)}).`, "error");
          return;
        }
      }

      showToast(`Loading ${files.length} file(s)...`, "info");

      if (files.some(f => f.size > 150 * 1024 * 1024)) {
        showToast(`Loading large file(s) into local RAM... hardware acceleration active`, "info");
      }

      for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const item = {
          file: file,
          name: file.name,
          size: file.size,
          bytes: new Uint8Array(arrayBuffer),
          doc: null,
          numPages: 0
        };

        if (currentTool.id !== 'jpg-to-pdf') {
          try {
            const pdfDoc = await PDFLib.PDFDocument.load(item.bytes, { ignoreEncryption: false });
            item.doc = pdfDoc;
            item.numPages = pdfDoc.getPageCount();
          } catch (err) {
            console.warn("PDF-lib initial load notice", err);
          }
        }
        loadedFiles.push(item);
      }

      document.getElementById('upload-step').classList.add('hidden');
      document.getElementById('config-step').classList.remove('hidden');

      if (currentTool.allowMultiple) {
        document.getElementById('add-more-btn').classList.remove('hidden');
      }

      buildToolControls();
      announceA11y(`Files loaded. Configure options for ${currentTool.name}.`);
    }
    window.handleSelectedFiles = handleSelectedFiles;

    // ==========================================
    // DYNAMIC TOOL CONTROLS BUILDER
    // ==========================================
    async function buildToolControls() {
      const container = document.getElementById('dynamic-tool-controls');
      container.innerHTML = '';

      const filesCard = document.createElement('div');
      filesCard.className = "p-4 rounded-2xl bg-black/20 border-3 border-black boxy-shadow flex flex-wrap items-center justify-between gap-4";
      
      let summaryText = "";
      if (loadedFiles.length === 1) {
        summaryText = `<strong class="uppercase">${escapeXml(loadedFiles[0].name)}</strong> (${formatBytes(loadedFiles[0].size)}${loadedFiles[0].numPages ? ` • ${loadedFiles[0].numPages} pages` : ''})`;
      } else {
        const totalSize = loadedFiles.reduce((acc, cur) => acc + cur.size, 0);
        summaryText = `<strong class="uppercase">${loadedFiles.length} files loaded</strong> (${formatBytes(totalSize)} total)`;
      }
      filesCard.innerHTML = `
        <div class="text-sm font-bold font-mono">${summaryText}</div>
        <div class="sticker-badge px-2.5 py-1 rounded bg-brand-lime text-black text-xs font-black flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-black animate-ping"></span>
          DECODED IN RAM
        </div>
      `;
      container.appendChild(filesCard);

      switch (currentTool.id) {
        case 'merge':
          renderMergeControls(container);
          break;
        case 'split':
          renderSplitControls(container);
          break;
        case 'organize':
          await renderOrganizeControls(container);
          break;
        case 'remove-pages':
          await renderRemovePagesControls(container);
          break;
        case 'extract-pages':
          renderExtractPagesControls(container);
          break;
        case 'compress':
          renderCompressControls(container);
          break;
        case 'repair':
          renderRepairControls(container);
          break;
        case 'jpg-to-pdf':
          renderJpgToPdfControls(container);
          break;
        case 'pdf-to-jpg':
          renderPdfToJpgControls(container);
          break;
        case 'rotate':
          renderRotateControls(container);
          break;
        case 'page-numbers':
          renderPageNumbersControls(container);
          break;
        case 'watermark':
          renderWatermarkControls(container);
          break;
        case 'protect':
          renderProtectControls(container);
          break;
        case 'unlock':
          renderUnlockControls(container);
          break;
        case 'sign':
          renderSignControls(container);
          break;
        case 'edit':
          await renderEditAnnotatorControls(container);
          break;
        case 'ocr-pdf':
          renderOcrControls(container);
          break;
        case 'pdf-to-word':
          renderPdfToWordControls(container);
          break;
        case 'pdf-to-powerpoint':
          renderPdfToPptxControls(container);
          break;
        case 'pdf-to-excel':
          renderPdfToExcelControls(container);
          break;
        case 'compare-pdf':
          await renderComparePdfControls(container);
          break;
        case 'redact-pdf':
          await renderRedactControls(container);
          break;
        case 'crop-pdf':
          await renderCropControls(container);
          break;
        case 'grayscale-pdf':
          renderGrayscaleControls(container);
          break;
        case 'metadata-pdf':
          await renderMetadataControls(container);
          break;
        case 'tts-reader':
          await renderTtsControls(container);
          break;
        default:
          break;
      }
    }

    // 1. MERGE CONTROLS
    function renderMergeControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "space-y-4";
      wrapper.innerHTML = `
        <div class="flex items-center justify-between">
          <label class="text-sm font-black uppercase flex items-center gap-2">
            <span>Arrange Order (Drag cards to re-sequence)</span>
          </label>
          <span class="text-xs text-neutral-400 font-bold">Top &rarr; Bottom</span>
        </div>
        <div id="merge-list" class="space-y-2.5">
          ${loadedFiles.map((file, idx) => `
            <div data-index="${idx}" class="p-4 rounded-xl bg-card-bg border-3 border-black boxy-shadow flex items-center justify-between cursor-move hover:bg-brand-lime hover:text-black transition-colors" style="background-color: var(--card-bg)">
              <div class="flex items-center gap-3">
                ${kitIconHtml('drag_indicator', 'w-4 h-4')}
                <span class="w-7 h-7 rounded-lg bg-black text-white text-xs font-mono font-black flex items-center justify-center">${idx + 1}</span>
                <span class="text-sm font-black uppercase truncate max-w-xs sm:max-w-md">${escapeXml(file.name)}</span>
              </div>
              <div class="flex items-center gap-3">
                <span class="text-xs font-mono font-black">${file.numPages || '?'} PGS</span>
                <button type="button" aria-label="Remove file" onclick="removeLoadedFile(${idx})" class="w-8 h-8 rounded-lg bg-red-500 text-white border-2 border-black flex items-center justify-center hover:scale-105">
                  ${kitIconHtml('close', 'w-4 h-4')}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      container.appendChild(wrapper);

      setTimeout(() => {
        const el = document.getElementById('merge-list');
        if (el && window.Sortable) {
          Sortable.create(el, {
            animation: 200,
            ghostClass: 'opacity-40',
            onEnd: () => {
              const newOrder = [];
              el.querySelectorAll('[data-index]').forEach(item => {
                const oldIdx = parseInt(item.getAttribute('data-index'));
                newOrder.push(loadedFiles[oldIdx]);
              });
              loadedFiles = window.loadedFiles = newOrder;
              buildToolControls();
            }
          });
        }
      }, 50);
    }

    function removeLoadedFile(index) {
      loadedFiles.splice(index, 1);
      if (loadedFiles.length === 0) resetWorkspace();
      else buildToolControls();
    }

    // 2. SPLIT CONTROLS
    function renderSplitControls(container) {
      const file = loadedFiles[0];
      const maxPages = file.numPages || 1;
      const wrapper = document.createElement('div');
      wrapper.className = "space-y-6";
      wrapper.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label class="p-5 rounded-2xl bg-card-bg border-3 border-black boxy-shadow cursor-pointer hover:bg-brand-pink hover:text-white flex items-start gap-4 transition-colors" style="background-color: var(--card-bg)">
            <input type="radio" name="split-mode" value="range" checked class="mt-1 text-black focus:ring-black"/>
            <div>
              <strong class="block font-black uppercase text-base">Split by Custom Ranges</strong>
              <p class="text-xs mt-1 font-bold opacity-90">Specify intervals like "1-3, 5, 7-${maxPages}".</p>
            </div>
          </label>
          <label class="p-5 rounded-2xl bg-card-bg border-3 border-black boxy-shadow cursor-pointer hover:bg-brand-cyan hover:text-black flex items-start gap-4 transition-colors" style="background-color: var(--card-bg)">
            <input type="radio" name="split-mode" value="every" class="mt-1 text-black focus:ring-black"/>
            <div>
              <strong class="block font-black uppercase text-base">Extract All Separate Pages</strong>
              <p class="text-xs mt-1 font-bold opacity-90">Every page saved as its own PDF (bundled as .ZIP).</p>
            </div>
          </label>
        </div>

        <div id="split-range-input-group" class="p-5 rounded-2xl bg-black/10 border-3 border-black space-y-3">
          <label class="text-sm font-black uppercase flex items-center justify-between">
            <span>Page Range</span>
            <span class="sticker-badge px-2 py-0.5 rounded bg-brand-yellow text-black text-xs font-mono font-black">${maxPages} Pages Total</span>
          </label>
          <input type="text" id="split-range-input" value="1-${Math.min(2, maxPages)}" placeholder="e.g. 1-2, 4" 
                 class="w-full bg-card-bg border-3 border-black rounded-xl px-4 py-3 font-mono font-black text-base outline-none" style="background-color: var(--card-bg)"/>
          <p class="text-xs font-bold text-neutral-400">Separate ranges with commas. Example: 1-2, 4, 6-${maxPages}</p>
        </div>
      `;
      container.appendChild(wrapper);

      wrapper.querySelectorAll('input[name="split-mode"]').forEach(r => {
        r.onchange = (e) => {
          document.getElementById('split-range-input-group').style.display = e.target.value === 'range' ? 'block' : 'none';
        };
      });
    }

    // 3. ORGANIZE CONTROLS
    let organizerState = { status: 'idle', pages: [], originalPageCount: 0, gen: 0 };
    window.organizerState = organizerState;
    async function renderOrganizeControls(container) {
      const file = loadedFiles[0];
      const gen = ++organizerState.gen;
      organizerState.status = 'loading';
      organizerState.pages = [];
      organizerState.originalPageCount = 0;

      const wrapper = document.createElement('div');
      wrapper.className = "space-y-4";
      wrapper.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-sm font-black uppercase">Drag cards to reorder or click ↻ to rotate</span>
          <span id="organize-status-badge" class="sticker-badge px-2 py-0.5 rounded bg-brand-cyan text-black text-xs font-mono font-black">Loading...</span>
        </div>
        <div id="organize-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 min-h-[160px]">
          <div class="col-span-full py-8 text-center text-sm font-black uppercase animate-pulse">Rendering page previews in RAM...</div>
        </div>
      `;
      container.appendChild(wrapper);

      setTimeout(async () => {
        const grid = document.getElementById('organize-grid');
        const statusBadge = document.getElementById('organize-status-badge');
        if (!grid || gen !== organizerState.gen) return;
        grid.innerHTML = '';

        try {
          const loadingTask = pdfjsLib.getDocument({ data: safePdfData(file.bytes) });
          const pdf = await loadingTask.promise;
          if (gen !== organizerState.gen) return;
          const numPages = pdf.numPages;
          organizerState.originalPageCount = numPages;
          organizerState.pages = Array.from({ length: numPages }, (_, idx) => ({
            sourceIndex: idx,
            rotation: 0,
            removed: false
          }));

          for (let i = 1; i <= numPages; i++) {
            if (gen !== organizerState.gen) return;
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 0.35 });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;

            const card = document.createElement('div');
            card.className = "page-thumb-boxy rounded-2xl p-2.5 bg-card-bg flex flex-col items-center justify-between cursor-move relative";
            card.setAttribute('data-page-index', i - 1);
            card.setAttribute('data-rotation', '0');

            card.innerHTML = `
              <div class="w-full flex items-center justify-between mb-1.5 px-1 font-mono font-black">
                <span class="text-xs text-brand-lime">#${i}</span>
                <div class="flex items-center gap-1">
                  <button type="button" aria-label="Rotate page 90 degrees" onclick="rotateThumbCard(this)" class="w-6 h-6 rounded bg-brand-yellow text-black border border-black flex items-center justify-center hover:scale-105" title="Rotate 90°">
                    ${kitIconHtml('rotate_right', 'w-4 h-4')}
                  </button>
                  <button type="button" aria-label="Delete page" onclick="deleteThumbCard(this)" class="w-6 h-6 rounded bg-red-500 text-white border border-black flex items-center justify-center hover:scale-105" title="Delete page">
                    ${kitIconHtml('delete', 'w-4 h-4')}
                  </button>
                </div>
              </div>
              <div class="overflow-hidden rounded-xl border-2 border-black bg-black flex items-center justify-center w-full" style="height: 140px;">
                <img src="${canvas.toDataURL()}" alt="Page ${i} preview" class="max-h-full max-w-full object-contain transition-transform duration-200 thumb-img"/>
              </div>
            `;
            grid.appendChild(card);
          }

          organizerState.status = 'ready';
          if (statusBadge) statusBadge.innerText = `${numPages} Page(s) Ready`;
          if (window.Sortable) {
            Sortable.create(grid, {
              animation: 150,
              ghostClass: 'opacity-40',
              onEnd: () => syncOrganizerModelFromDom()
            });
          }
        } catch (e) {
          if (gen !== organizerState.gen) return;
          organizerState.status = 'error';
          if (statusBadge) statusBadge.innerText = 'Error';
          const errDiv = document.createElement('div');
          errDiv.className = 'col-span-full py-4 text-center text-xs text-red-500 font-bold';
          errDiv.textContent = `Preview error: ${e.message}`;
          grid.appendChild(errDiv);
        }
      }, 20);
    }

    function syncOrganizerModelFromDom() {
      const cards = document.querySelectorAll('#organize-grid .page-thumb-boxy');
      if (organizerState.status !== 'ready') return;
      const byIdx = new Map(organizerState.pages.map(p => [p.sourceIndex, p]));
      const present = new Set();
      const ordered = [];
      cards.forEach(card => {
        const idx = parseInt(card.getAttribute('data-page-index'), 10);
        const rot = parseInt(card.getAttribute('data-rotation') || '0', 10);
        if (Number.isInteger(idx) && byIdx.has(idx)) {
          present.add(idx);
          ordered.push({ sourceIndex: idx, rotation: Number.isFinite(rot) ? rot : 0, removed: false });
        }
      });
      organizerState.pages.forEach(p => {
        if (!present.has(p.sourceIndex)) ordered.push({ ...p, removed: true });
      });
      organizerState.pages = ordered;
    }

    function rotateThumbCard(btn) {
      window.rotateThumbCard = rotateThumbCard;
      const card = btn.closest('.page-thumb-boxy');
      if (!card) return;
      const idx = parseInt(card.getAttribute('data-page-index'), 10);
      let rot = parseInt(card.getAttribute('data-rotation') || '0', 10);
      rot = (rot + 90) % 360;
      card.setAttribute('data-rotation', rot);
      const img = card.querySelector('.thumb-img');
      if (img) img.style.transform = `rotate(${rot}deg)`;
      const entry = organizerState.pages.find(p => p.sourceIndex === idx);
      if (entry) entry.rotation = rot;
    };

    function deleteThumbCard(btn) {
      window.deleteThumbCard = deleteThumbCard;
      const card = btn.closest('.page-thumb-boxy');
      if (!card) return;
      const idx = parseInt(card.getAttribute('data-page-index'), 10);
      const entry = organizerState.pages.find(p => p.sourceIndex === idx);
      if (entry) entry.removed = true;
      card.remove();
      const rem = organizerState.pages.filter(p => !p.removed).length;
      const badge = document.getElementById('organize-status-badge');
      if (badge) badge.innerText = `${rem} Remaining`;
      showToast(rem === 0 ? "All pages removed — at least one page must remain to export" : "Page removed from export order", rem === 0 ? "error" : "info");
    };

    // 4. REMOVE PAGES CONTROLS
    async function renderRemovePagesControls(container) {
      const file = loadedFiles[0];
      const wrapper = document.createElement('div');
      wrapper.className = "space-y-4";
      wrapper.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-sm font-black uppercase">Click pages to toggle removal (red = will delete)</span>
          <span id="remove-count-badge" class="sticker-badge px-2.5 py-1 rounded bg-red-500 text-white text-xs font-mono font-black">0 PAGES MARKED</span>
        </div>
        <div id="remove-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 min-h-[160px]">
          <div class="col-span-full py-8 text-center text-sm font-black uppercase animate-pulse">Rendering page previews...</div>
        </div>
      `;
      container.appendChild(wrapper);

      setTimeout(async () => {
        const grid = document.getElementById('remove-grid');
        if (!grid || !grid.isConnected) return;
        grid.innerHTML = '';
        try {
          const pdf = await pdfjsLib.getDocument({ data: safePdfData(file.bytes) }).promise;
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 0.35 });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;

            const card = document.createElement('div');
            card.className = "page-thumb-boxy rounded-2xl p-2.5 bg-card-bg flex flex-col items-center justify-between cursor-pointer relative";
            card.setAttribute('data-page-index', i - 1);
            card.onclick = () => {
              card.classList.toggle('selected-remove');
              const count = grid.querySelectorAll('.selected-remove').length;
              document.getElementById('remove-count-badge').innerText = `${count} PAGES MARKED`;
            };

            card.innerHTML = `
              <div class="w-full flex items-center justify-between mb-1.5 px-1 font-mono font-black">
                <span class="text-xs text-brand-lime">#${i}</span>
                ${kitIconHtml('delete', 'w-4 h-4 text-red-500')}
              </div>
              <div class="overflow-hidden rounded-xl border-2 border-black bg-black flex items-center justify-center w-full" style="height: 140px;">
                <img src="${canvas.toDataURL()}" class="max-h-full max-w-full object-contain"/>
              </div>
            `;
            grid.appendChild(card);
          }
        } catch (e) {
          grid.innerHTML = `<div class="col-span-full py-4 text-center text-xs text-red-500 font-bold">Error: ${e.message}</div>`;
        }
      }, 50);
    }

    // 5. EXTRACT PAGES CONTROLS
    function renderExtractPagesControls(container) {
      const file = loadedFiles[0];
      const maxPages = file.numPages || 1;
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-4";
      wrapper.innerHTML = `
        <label class="text-sm font-black uppercase flex items-center justify-between">
          <span>Pages to Extract</span>
          <span class="sticker-badge px-2 py-0.5 rounded bg-brand-purple text-white text-xs font-mono font-black">${maxPages} Pages Total</span>
        </label>
        <input type="text" id="extract-range-input" value="1" placeholder="e.g. 1, 3-5, 7" 
               class="w-full bg-black/10 border-3 border-black rounded-xl px-4 py-3 font-mono font-black text-lg outline-none"/>
        <p class="text-xs font-bold text-neutral-400">Specify exact pages or intervals to separate into a brand new document.</p>
      `;
      container.appendChild(wrapper);
    }

    // 6. COMPRESS CONTROLS
    function renderCompressControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "space-y-6";
      wrapper.innerHTML = `
        <div class="text-sm font-black uppercase">Select Compression Intensity</div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label class="boxy-card p-5 cursor-pointer hover:bg-brand-orange hover:text-black flex flex-col justify-between transition-colors" style="background-color: var(--card-bg)">
            <div class="flex items-center justify-between mb-3">
              <span class="sticker-badge px-2 py-0.5 rounded bg-black text-white text-[10px] font-black">EXTREME</span>
              <input type="radio" name="compress-level" value="extreme" class="text-black focus:ring-black"/>
            </div>
            <strong class="block font-black uppercase text-base">High Compression</strong>
            <p class="text-xs font-bold mt-1 opacity-90">May rasterize whole pages to JPEG at ~61 dpi. Text, links and forms are lost if rasterized.</p>
          </label>

          <label class="boxy-card p-5 cursor-pointer bg-brand-pink text-white flex flex-col justify-between transition-colors">
            <div class="flex items-center justify-between mb-3">
              <span class="sticker-badge px-2 py-0.5 rounded bg-brand-yellow text-black text-[10px] font-black">RECOMMENDED 🔥</span>
              <input type="radio" name="compress-level" value="recommended" checked class="text-black focus:ring-black"/>
            </div>
            <strong class="block font-black uppercase text-base">Balanced Quality</strong>
            <p class="text-xs font-bold mt-1 opacity-90">May rasterize whole pages to JPEG at ~83 dpi. Text, links and forms are lost if rasterized.</p>
          </label>

          <label class="boxy-card p-5 cursor-pointer hover:bg-brand-cyan hover:text-black flex flex-col justify-between transition-colors" style="background-color: var(--card-bg)">
            <div class="flex items-center justify-between mb-3">
              <span class="sticker-badge px-2 py-0.5 rounded bg-black text-white text-[10px] font-black">LOW</span>
              <input type="radio" name="compress-level" value="low" class="text-black focus:ring-black"/>
            </div>
            <strong class="block font-black uppercase text-base">Light Compression</strong>
            <p class="text-xs font-bold mt-1 opacity-90">Repack PDF objects without rendering pages. A smaller output is not guaranteed.</p>
          </label>
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 7. REPAIR CONTROLS
    function renderRepairControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-4 text-center py-8";
      wrapper.innerHTML = `
        <div class="w-16 h-16 rounded-2xl bg-brand-yellow text-black border-3 border-black boxy-shadow flex items-center justify-center text-4xl mx-auto mb-2 font-black">
          ${kitIconHtml('build_circle', 'w-10 h-10')}
        </div>
        <h4 class="text-xl font-black uppercase">Automated Cross-Reference Reconstruction</h4>
        <p class="text-xs text-neutral-300 font-bold max-w-md mx-auto">
          Our analyzer will parse byte offsets, rebuild the damaged XRef stream, strip orphaned pointers, and re-serialize valid PDF objects into a standards-compliant structure.
        </p>
      `;
      container.appendChild(wrapper);
    }

    // 8. JPG TO PDF CONTROLS
    function renderJpgToPdfControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "space-y-6";
      wrapper.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="p-4 rounded-2xl bg-card-bg border-3 border-black boxy-shadow space-y-2" style="background-color: var(--card-bg)">
            <label class="text-xs font-black uppercase">Page Orientation</label>
            <select id="jpg-orient" class="w-full bg-black/10 border-2 border-black rounded-lg p-2.5 text-xs font-black outline-none" style="color: var(--fg)">
              <option value="auto" class="bg-neutral-900 text-white">Auto (Match Image)</option>
              <option value="portrait" class="bg-neutral-900 text-white">Portrait</option>
              <option value="landscape" class="bg-neutral-900 text-white">Landscape</option>
            </select>
          </div>

          <div class="p-4 rounded-2xl bg-card-bg border-3 border-black boxy-shadow space-y-2" style="background-color: var(--card-bg)">
            <label class="text-xs font-black uppercase">Page Size</label>
            <select id="jpg-size" class="w-full bg-black/10 border-2 border-black rounded-lg p-2.5 text-xs font-black outline-none" style="color: var(--fg)">
              <option value="fit" class="bg-neutral-900 text-white">Fit to Image Size</option>
              <option value="a4" class="bg-neutral-900 text-white">Standard A4</option>
              <option value="letter" class="bg-neutral-900 text-white">US Letter</option>
            </select>
          </div>

          <div class="p-4 rounded-2xl bg-card-bg border-3 border-black boxy-shadow space-y-2" style="background-color: var(--card-bg)">
            <label class="text-xs font-black uppercase">Margin</label>
            <select id="jpg-margin" class="w-full bg-black/10 border-2 border-black rounded-lg p-2.5 text-xs font-black outline-none" style="color: var(--fg)">
              <option value="none" class="bg-neutral-900 text-white">No Margin (Full Bleed)</option>
              <option value="small" class="bg-neutral-900 text-white">Small Margin</option>
              <option value="big" class="bg-neutral-900 text-white">Big Margin</option>
            </select>
          </div>
        </div>

        <div class="sticker-badge px-3 py-1.5 rounded-lg bg-brand-lime text-black text-xs font-black inline-block">
          ${loadedFiles.length} IMAGES READY TO MERGE INTO 1 PDF
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 9. PDF TO JPG CONTROLS
    function renderPdfToJpgControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-6";
      wrapper.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div class="space-y-2">
            <label class="text-sm font-black uppercase">Image Format</label>
            <select id="pdf2jpg-format" class="w-full bg-black/10 border-3 border-black rounded-xl p-3 text-sm font-black outline-none" style="color: var(--fg)">
              <option value="image/jpeg" class="bg-neutral-900 text-white">JPEG (.jpg)</option>
              <option value="image/png" class="bg-neutral-900 text-white">PNG (.png) - Crisp Vectors</option>
            </select>
          </div>

          <div class="space-y-2">
            <label class="text-sm font-black uppercase">Render Resolution / DPI</label>
            <select id="pdf2jpg-scale" class="w-full bg-black/10 border-3 border-black rounded-xl p-3 text-sm font-black outline-none" style="color: var(--fg)">
              <option value="150" class="bg-neutral-900 text-white">Standard (150 DPI)</option>
              <option value="200" selected class="bg-neutral-900 text-white">High Definition (200 DPI)</option>
              <option value="300" class="bg-neutral-900 text-white">Ultra Print Quality (300 DPI)</option>
            </select>
          </div>
        </div>
        <p class="text-xs font-bold text-neutral-400">
          Pages will be extracted as individual high-res images and compiled into an instant zip archive.
        </p>
      `;
      container.appendChild(wrapper);
    }

    // 10. ROTATE CONTROLS
    function renderRotateControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-6 text-center";
      wrapper.innerHTML = `
        <div class="text-sm font-black uppercase mb-4">Choose Rotation Angle</div>
        <div class="grid grid-cols-3 gap-4 max-w-md mx-auto">
          <button type="button" data-deg="90" aria-label="Rotate plus 90 degrees clockwise" onclick="setRotateAngle(90, this)" class="rot-btn active btn-boxy p-4 bg-brand-yellow text-black flex flex-col items-center">
            ${kitIconHtml('rotate_right', 'w-8 h-8 mb-1')}
            <span>+90° CW</span>
          </button>
          <button type="button" data-deg="180" aria-label="Rotate 180 degrees flip" onclick="setRotateAngle(180, this)" class="rot-btn btn-boxy p-4 bg-card-bg flex flex-col items-center" style="background-color: var(--card-bg)">
            ${kitIconHtml('screen_rotation', 'w-8 h-8 mb-1')}
            <span>180° Flip</span>
          </button>
          <button type="button" data-deg="270" aria-label="Rotate 270 degrees clockwise (90 degrees counter-clockwise)" onclick="setRotateAngle(270, this)" class="rot-btn btn-boxy p-4 bg-card-bg flex flex-col items-center" style="background-color: var(--card-bg)">
            ${kitIconHtml('rotate_left', 'w-8 h-8 mb-1')}
            <span>+270° CW (90° CCW)</span>
          </button>
        </div>
        <input type="hidden" id="selected-rotate-angle" value="90"/>
      `;
      container.appendChild(wrapper);
    }

    function setRotateAngle(deg, btnEl) {
      window.setRotateAngle = setRotateAngle;
      const numDeg = Number(deg);
      const hidden = document.getElementById('selected-rotate-angle');
      if (hidden) hidden.value = String(numDeg);
      document.querySelectorAll('.rot-btn').forEach(b => {
        b.classList.remove('active', 'bg-brand-yellow', 'text-black');
        b.style.backgroundColor = 'var(--card-bg)';
      });
      const target = btnEl || document.querySelector(`.rot-btn[data-deg="${numDeg}"]`);
      if (target) {
        target.classList.add('active', 'bg-brand-yellow', 'text-black');
        target.style.backgroundColor = '';
      }
    };

    // 11. PAGE NUMBERS CONTROLS
    function renderPageNumbersControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-6";
      wrapper.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div class="space-y-2">
            <label class="text-sm font-black uppercase">Numbering Format</label>
            <select id="pgnum-format" class="w-full bg-black/10 border-3 border-black rounded-xl p-3 text-sm font-black outline-none" style="color: var(--fg)">
              <option value="n-of-total" class="bg-neutral-900 text-white">Page {n} of {total}</option>
              <option value="n" class="bg-neutral-900 text-white">{n} (Only page number)</option>
              <option value="slash" class="bg-neutral-900 text-white">{n} / {total}</option>
            </select>
          </div>

          <div class="space-y-2">
            <label class="text-sm font-black uppercase">Placement Position</label>
            <select id="pgnum-pos" class="w-full bg-black/10 border-3 border-black rounded-xl p-3 text-sm font-black outline-none" style="color: var(--fg)">
              <option value="bottom-right" selected class="bg-neutral-900 text-white">Bottom Right</option>
              <option value="bottom-center" class="bg-neutral-900 text-white">Bottom Center</option>
              <option value="bottom-left" class="bg-neutral-900 text-white">Bottom Left</option>
              <option value="top-right" class="bg-neutral-900 text-white">Top Right</option>
              <option value="top-center" class="bg-neutral-900 text-white">Top Center</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-6">
          <div class="space-y-2">
            <label class="text-xs font-black uppercase text-neutral-300">Starting Number</label>
            <input type="number" id="pgnum-start" value="1" min="1" class="w-full bg-black/10 border-3 border-black rounded-xl p-3 text-sm font-mono font-black outline-none"/>
          </div>
          <div class="space-y-2">
            <label class="text-xs font-black uppercase text-neutral-300">Font Size (pt)</label>
            <input type="number" id="pgnum-size" value="11" min="8" max="24" class="w-full bg-black/10 border-3 border-black rounded-xl p-3 text-sm font-mono font-black outline-none"/>
          </div>
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 12. WATERMARK CONTROLS
    function renderWatermarkControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-6";
      wrapper.innerHTML = `
        <div class="space-y-2">
          <label class="text-sm font-black uppercase">Watermark Text Stamp</label>
          <input type="text" id="watermark-text" value="CONFIDENTIAL" placeholder="e.g. DRAFT, COPY, REVISED" 
                 class="w-full bg-black/10 border-3 border-black rounded-xl px-4 py-3 font-mono font-black text-xl outline-none"/>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div class="space-y-2">
            <label class="text-xs font-black uppercase">Opacity: <span id="opacity-val" class="font-mono text-brand-pink">0.3</span></label>
            <input type="range" id="watermark-opacity" min="0.1" max="1" step="0.05" value="0.3" 
                   oninput="document.getElementById('opacity-val').innerText = this.value" class="w-full accent-pink-500"/>
          </div>

          <div class="space-y-2">
            <label class="text-xs font-black uppercase">Rotation Angle: <span id="angle-val" class="font-mono text-brand-purple">45°</span></label>
            <input type="range" id="watermark-angle" min="-90" max="90" step="5" value="45" 
                   oninput="document.getElementById('angle-val').innerText = this.value + '°'" class="w-full accent-purple-500"/>
          </div>

          <div class="space-y-2">
            <label class="text-xs font-black uppercase">Font Size: <span id="size-val" class="font-mono text-brand-cyan">50pt</span></label>
            <input type="range" id="watermark-size" min="20" max="100" step="2" value="50" 
                   oninput="document.getElementById('size-val').innerText = this.value + 'pt'" class="w-full accent-cyan-500"/>
          </div>
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 13. PROTECT CONTROLS
    function renderProtectControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-5 max-w-lg mx-auto";
      wrapper.innerHTML = `
        <div class="space-y-2">
          <label class="text-sm font-black uppercase">Create Document Open Password</label>
          <input type="password" id="protect-pass" placeholder="Enter strong password" 
                 class="w-full bg-black/10 border-3 border-black rounded-xl px-4 py-3 font-mono font-black text-sm outline-none"/>
        </div>

        <div class="space-y-2">
          <label class="text-sm font-black uppercase">Confirm Password</label>
          <input type="password" id="protect-pass-confirm" placeholder="Re-enter password" 
                 class="w-full bg-black/10 border-3 border-black rounded-xl px-4 py-3 font-mono font-black text-sm outline-none"/>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
          <label class="flex items-center gap-2 p-3 rounded-xl border-2 border-black bg-black/10 cursor-pointer">
            <input type="checkbox" id="protect-allow-print" checked/> Allow Printing
          </label>
          <label class="flex items-center gap-2 p-3 rounded-xl border-2 border-black bg-black/10 cursor-pointer">
            <input type="checkbox" id="protect-allow-copy"/> Allow Text Copying
          </label>
        </div>

        <div class="space-y-2">
          <label class="text-sm font-black uppercase">Additional Privacy Options</label>
          <select id="protect-mode" class="w-full bg-black/10 border-3 border-black rounded-xl px-4 py-3 font-bold text-sm outline-none" style="color: var(--fg)">
            <option value="encrypt">RC4-128 Password Encryption + Metadata Strip</option>
            <option value="confidential">RC4-128 Encryption + Confidential Banner</option>
          </select>
        </div>

        <div class="p-4 rounded-xl bg-brand-lime/15 border-2 border-black text-xs font-bold space-y-1">
          <div class="font-black uppercase flex items-center gap-1.5 text-brand-lime">
            ${kitIconHtml('lock', 'w-4 h-4')}
            <span>Real ISO 32000-1 RC4-128 Encryption</span>
          </div>
          <p class="opacity-90">
            Encrypts all document strings, streams, and permission flags in browser RAM using RC4-128 (/Standard /V 2 /R 3). Opening the downloaded PDF requires your password.
          </p>
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 14. UNLOCK CONTROLS
    function renderUnlockControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-6 max-w-lg mx-auto";
      wrapper.innerHTML = `
        <div class="space-y-2">
          <label class="text-sm font-black uppercase">Current PDF Password</label>
          <input type="password" id="unlock-pass" placeholder="Enter file password to decrypt" 
                 class="w-full bg-black/10 border-3 border-black rounded-xl px-4 py-3 font-mono font-black text-sm outline-none"/>
        </div>
        <p class="text-xs font-bold text-neutral-400">
          Entering the password decrypts the PDF and reconstructs a clean, unrestricted version without future password prompts.
        </p>
      `;
      container.appendChild(wrapper);
    }

    // 15. SIGN CONTROLS
    function renderSignControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-6";
      wrapper.innerHTML = `
        <div class="flex items-center justify-between">
          <div class="text-sm font-black uppercase">Draw Signature on Pad</div>
          <button type="button" aria-label="Clear signature canvas" onclick="clearSignaturePad()" class="sticker-badge px-2.5 py-1 rounded bg-red-500 text-white text-xs font-bold">Clear Pad</button>
        </div>

        <!-- Signature Pad Canvas in Boxy Border -->
        <div class="border-3 border-black rounded-2xl p-2 bg-white flex flex-col items-center justify-center boxy-shadow">
          <canvas id="sig-canvas" width="550" height="209" style="aspect-ratio: 1 / 0.38;" class="w-full h-auto bg-white rounded-xl cursor-crosshair touch-none"></canvas>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="space-y-2">
            <label class="text-xs font-black uppercase">Ink Color</label>
            <div class="flex items-center gap-3">
              <button type="button" aria-label="Black ink" onclick="setSigColor('#000000', this)" class="w-8 h-8 rounded-full bg-black border-2 border-black ring-3 ring-brand-yellow"></button>
              <button type="button" aria-label="Blue ink" onclick="setSigColor('#1e40af', this)" class="w-8 h-8 rounded-full bg-blue-800 border-2 border-black"></button>
              <button type="button" aria-label="Purple ink" onclick="setSigColor('#7c3aed', this)" class="w-8 h-8 rounded-full bg-purple-600 border-2 border-black"></button>
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-xs font-black uppercase">Apply to Page</label>
            <select id="sig-page-select" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
              <option value="last">Last Page (Recommended)</option>
              <option value="all">All Pages</option>
              <option value="first">First Page</option>
            </select>
          </div>

          <div class="space-y-2">
            <label class="text-xs font-black uppercase">Stamp Position</label>
            <select id="sig-pos-select" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="bottom-center">Bottom Center</option>
            </select>
          </div>
        </div>
      `;
      container.appendChild(wrapper);

      setTimeout(() => initSignaturePad(), 50);
    }

    function initSignaturePad() {
      sigPadCanvas = document.getElementById('sig-canvas');
      if (!sigPadCanvas) return;
      if (sigAbortCtrl) sigAbortCtrl.abort();
      sigAbortCtrl = new AbortController();
      const sigOpt = { signal: sigAbortCtrl.signal };
      isSignatureDirty = false;

      // Responsive canvas sizing for mobile & tablet screens
      const containerWidth = sigPadCanvas.parentElement ? sigPadCanvas.parentElement.clientWidth : 550;
      if (containerWidth > 40) {
        sigPadCanvas.width = Math.min(600, Math.max(280, containerWidth - 20));
        sigPadCanvas.height = Math.round(sigPadCanvas.width * 0.38);
      }
      sigPadCanvas.style.aspectRatio = `${sigPadCanvas.width} / ${sigPadCanvas.height}`;

      sigPadCtx = sigPadCanvas.getContext('2d');
      sigPadCtx.strokeStyle = '#000000';
      sigPadCtx.lineWidth = 3;
      sigPadCtx.lineCap = 'round';
      sigPadCtx.lineJoin = 'round';

      function getPos(e) {
        const rect = sigPadCanvas.getBoundingClientRect();
        const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
        const clientX = touch ? touch.clientX : e.clientX;
        const clientY = touch ? touch.clientY : e.clientY;
        const scaleX = sigPadCanvas.width / rect.width;
        const scaleY = sigPadCanvas.height / rect.height;
        return {
          x: (clientX - rect.left) * scaleX,
          y: (clientY - rect.top) * scaleY
        };
      }

      const start = (e) => {
        isDrawingSig = true;
        const pos = getPos(e);
        sigPadCtx.beginPath();
        sigPadCtx.moveTo(pos.x, pos.y);
        sigPadCtx.lineTo(pos.x + 0.01, pos.y + 0.01);
        sigPadCtx.stroke();
        isSignatureDirty = true;
        e.preventDefault();
      };
      const move = (e) => {
        if (!isDrawingSig) return;
        const pos = getPos(e);
        sigPadCtx.lineTo(pos.x, pos.y);
        sigPadCtx.stroke();
        isSignatureDirty = true;
        e.preventDefault();
      };
      const stop = () => { isDrawingSig = false; };

      sigPadCanvas.addEventListener('mousedown', start, sigOpt);
      sigPadCanvas.addEventListener('mousemove', move, sigOpt);
      window.addEventListener('mouseup', stop, sigOpt);

      sigPadCanvas.addEventListener('touchstart', start, { passive: false, signal: sigAbortCtrl.signal });
      sigPadCanvas.addEventListener('touchmove', move, { passive: false, signal: sigAbortCtrl.signal });
      window.addEventListener('touchend', stop, sigOpt);
    }

    function clearSignaturePad() {
      window.clearSignaturePad = clearSignaturePad;
      if (!sigPadCtx || !sigPadCanvas) return;
      sigPadCtx.clearRect(0, 0, sigPadCanvas.width, sigPadCanvas.height);
      isSignatureDirty = false;
    };

    function setSigColor(color, btn) {
      window.setSigColor = setSigColor;
      if (sigPadCtx) sigPadCtx.strokeStyle = color;
      btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('ring-3', 'ring-brand-yellow'));
      btn.classList.add('ring-3', 'ring-brand-yellow');
    };

    // 16. EDIT ANNOTATOR CONTROLS (Multi-Page & Rich Annotation Tools)
    async function renderEditAnnotatorControls(container) {
      // Compute responsiveScale and containerWidth for mobile & tablet responsive canvas scaling
      const file = loadedFiles[0];
      const totalPages = file.numPages || 1;
      annotCurrentPage = 1;
      annotPagesData = {};
      annotDirtyPages = new Set();

      const wrapper = document.createElement('div');
      wrapper.className = "space-y-4";
      wrapper.innerHTML = `
        <!-- Boxy Annotator Toolbar -->
        <div class="boxy-card p-3 sm:p-4 space-y-3" style="background-color: var(--card-bg)">
          <div class="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button type="button" aria-label="Pen draw tool" onclick="setAnnotMode('draw', this)" class="annot-tool-btn btn-boxy px-2.5 sm:px-3 py-2 min-h-[38px] bg-brand-yellow text-black text-xs font-black flex items-center gap-1.5">
                ${kitIconHtml('edit', 'w-4 h-4')}
                <span>PEN DRAW</span>
              </button>
              <button type="button" aria-label="Highlighter tool" onclick="setAnnotMode('highlight', this)" class="annot-tool-btn btn-boxy px-2.5 sm:px-3 py-2 min-h-[38px] bg-card-bg text-xs font-black flex items-center gap-1.5" style="background-color: var(--card-bg)">
                ${kitIconHtml('ink_highlighter', 'w-4 h-4')}
                <span>HIGHLIGHTER</span>
              </button>
              <button type="button" aria-label="Rectangle box tool" onclick="setAnnotMode('rect', this)" class="annot-tool-btn btn-boxy px-2.5 sm:px-3 py-2 min-h-[38px] bg-card-bg text-xs font-black flex items-center gap-1.5" style="background-color: var(--card-bg)">
                ${kitIconHtml('crop_square', 'w-4 h-4')}
                <span>RECTANGLE</span>
              </button>
              <button type="button" aria-label="Arrow tool" onclick="setAnnotMode('arrow', this)" class="annot-tool-btn btn-boxy px-2.5 sm:px-3 py-2 min-h-[38px] bg-card-bg text-xs font-black flex items-center gap-1.5" style="background-color: var(--card-bg)">
                ${kitIconHtml('arrow_outward', 'w-4 h-4')}
                <span>ARROW</span>
              </button>
              <button type="button" aria-label="Text stamp tool" onclick="setAnnotMode('text', this)" class="annot-tool-btn btn-boxy px-2.5 sm:px-3 py-2 min-h-[38px] bg-card-bg text-xs font-black flex items-center gap-1.5" style="background-color: var(--card-bg)">
                ${kitIconHtml('title', 'w-4 h-4')}
                <span>TEXT STAMP</span>
              </button>
              <button type="button" aria-label="Eraser tool" onclick="setAnnotMode('eraser', this)" class="annot-tool-btn btn-boxy px-2.5 sm:px-3 py-2 min-h-[38px] bg-card-bg text-xs font-black flex items-center gap-1.5" style="background-color: var(--card-bg)">
                ${kitIconHtml('backspace', 'w-4 h-4')}
                <span>ERASER</span>
              </button>
            </div>

            <!-- Page Switcher -->
            <div class="flex items-center gap-2 border-2 border-black rounded-xl px-2.5 py-1 bg-black/20">
              <button type="button" aria-label="Previous Page" onclick="changeAnnotPage(-1)" class="btn-boxy px-3 py-1.5 min-h-[36px] bg-neutral-800 text-white text-xs font-black hover:bg-brand-pink">&lt; Prev</button>
              <span class="text-xs font-black font-mono px-1">Page <span id="annot-page-num">1</span> of <span id="annot-total-pages">${totalPages}</span></span>
              <button type="button" aria-label="Next Page" onclick="changeAnnotPage(1)" class="btn-boxy px-3 py-1.5 min-h-[36px] bg-neutral-800 text-white text-xs font-black hover:bg-brand-pink">Next &gt;</button>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-2 border-t-2 border-black/20">
            <!-- Color Palette -->
            <div class="flex items-center gap-2">
              <span class="text-[10px] font-black uppercase text-neutral-400">Color:</span>
              <div class="flex items-center gap-2">
                <button type="button" aria-label="Red color" onclick="setAnnotColor('#ef4444', this)" class="w-8 h-8 rounded-full bg-red-500 border-2 border-black ring-2 ring-brand-yellow"></button>
                <button type="button" aria-label="Blue color" onclick="setAnnotColor('#3b82f6', this)" class="w-8 h-8 rounded-full bg-blue-500 border-2 border-black"></button>
                <button type="button" aria-label="Emerald color" onclick="setAnnotColor('#10b981', this)" class="w-8 h-8 rounded-full bg-emerald-500 border-2 border-black"></button>
                <button type="button" aria-label="Yellow color" onclick="setAnnotColor('#eab308', this)" class="w-8 h-8 rounded-full bg-yellow-500 border-2 border-black"></button>
                <button type="button" aria-label="Black color" onclick="setAnnotColor('#000000', this)" class="w-8 h-8 rounded-full bg-black border-2 border-neutral-400"></button>
                <button type="button" aria-label="White color" onclick="setAnnotColor('#ffffff', this)" class="w-8 h-8 rounded-full bg-white border-2 border-black"></button>
              </div>
            </div>

            <!-- Quick Text Stamps -->
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] font-black uppercase text-neutral-400">Stamps:</span>
              <button type="button" onclick="setQuickStamp('APPROVED')" class="sticker-badge px-2.5 py-1.5 rounded bg-brand-lime text-black text-[10px] font-black">APPROVED</button>
              <button type="button" onclick="setQuickStamp('CONFIDENTIAL')" class="sticker-badge px-2.5 py-1.5 rounded bg-red-500 text-white text-[10px] font-black">CONFIDENTIAL</button>
              <button type="button" onclick="setQuickStamp('DRAFT')" class="sticker-badge px-2.5 py-1.5 rounded bg-brand-yellow text-black text-[10px] font-black">DRAFT</button>
              <button type="button" onclick="setQuickStamp('REVISED')" class="sticker-badge px-2.5 py-1.5 rounded bg-brand-cyan text-black text-[10px] font-black">REVISED</button>
              <button type="button" onclick="setQuickStamp('SIGN HERE')" class="sticker-badge px-2.5 py-1.5 rounded bg-brand-pink text-white text-[10px] font-black">SIGN HERE</button>
            </div>

            <button type="button" aria-label="Clear page annotations" onclick="clearAnnotator()" class="sticker-badge px-3 py-1.5 min-h-[34px] rounded bg-red-600 text-white text-xs font-bold hover:bg-red-700">Clear Page</button>
          </div>
        </div>

        <!-- Inline Text Stamp Input Popover (replaces blocking window.prompt) -->
        <div id="annot-text-popover" class="hidden boxy-card p-3 flex flex-wrap items-center gap-2 border-2 border-black bg-card-bg">
          <span class="text-xs font-black uppercase">Stamp Text:</span>
          <input id="annot-text-input" type="text" value="APPROVED" class="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border-2 border-black bg-black/15 text-xs font-bold font-mono outline-none"/>
          <button type="button" id="annot-text-apply" class="btn-boxy px-3 py-1.5 bg-brand-lime text-black text-xs font-black">Stamp</button>
          <button type="button" id="annot-text-cancel" class="btn-boxy px-3 py-1.5 bg-neutral-800 text-white text-xs font-black">Cancel</button>
        </div>

        <!-- Canvas Container -->
        <div class="boxy-card p-2 sm:p-4 overflow-auto flex justify-center bg-black/30 max-w-full" style="max-height: 550px;">
          <div id="annot-stage" class="relative inline-block border-3 border-black boxy-shadow rounded-lg overflow-hidden bg-white max-w-full" style="touch-action: none;">
            <canvas id="pdf-base-canvas" class="block max-w-full h-auto"></canvas>
            <canvas id="annot-overlay-canvas" class="absolute inset-0 cursor-crosshair touch-none w-full h-full" style="touch-action: none;"></canvas>
          </div>
        </div>
      `;
      container.appendChild(wrapper);

      setTimeout(() => {
        renderAnnotPage(annotCurrentPage);
      }, 30);
    }

    async function renderAnnotPage(pageNum) {
      const file = loadedFiles[0];
      if (!file || !file.bytes) return;

      const baseCanvas = document.getElementById('pdf-base-canvas');
      const overlayCanvas = document.getElementById('annot-overlay-canvas');
      if (!baseCanvas || !overlayCanvas) return;

      try {
        const pdf = await pdfjsLib.getDocument({ data: safePdfData(file.bytes) }).promise;
        const total = pdf.numPages || 1;
        const page = await pdf.getPage(pageNum);

        const stageParent = document.getElementById('annot-stage')?.parentElement;
        const containerWidth = stageParent ? stageParent.clientWidth - 32 : (window.innerWidth - 48);
        const unscaledVp = page.getViewport({ scale: 1.0 });
        const responsiveScale = Math.min(1.2, Math.max(0.45, containerWidth / unscaledVp.width));
        const viewport = page.getViewport({ scale: responsiveScale });

        baseCanvas.width = viewport.width;
        baseCanvas.height = viewport.height;
        overlayCanvas.width = viewport.width;
        overlayCanvas.height = viewport.height;

        await page.render({ canvasContext: baseCanvas.getContext('2d'), viewport }).promise;

        annotatorCanvas = window.annotatorCanvas = overlayCanvas;
        annotatorCtx = window.annotatorCtx = overlayCanvas.getContext('2d');
        setAnnotMode(annotMode);
        initAnnotatorListeners();

        // Restore saved annotations for this page safely (scoped canvas & scaled fit)
        const expectedCanvas = overlayCanvas;
        const expectedCtx = overlayCanvas.getContext('2d');
        const expectedPage = pageNum;
        if (annotPagesData[expectedPage]) {
          const img = new Image();
          img.onload = () => {
            if (window.annotatorCanvas === expectedCanvas && annotCurrentPage === expectedPage) {
              expectedCtx.drawImage(img, 0, 0, expectedCanvas.width, expectedCanvas.height);
            }
          };
          img.src = annotPagesData[expectedPage];
        }

        const pageNumEl = document.getElementById('annot-page-num');
        if (pageNumEl) pageNumEl.innerText = pageNum;
        const pageTotalEl = document.getElementById('annot-total-pages');
        if (pageTotalEl) pageTotalEl.innerText = total;
      } catch (e) {
        console.error("Annotator page render error:", e);
      }
    }

    async function changeAnnotPage(delta) {
      const file = loadedFiles[0];
      const total = (file && file.numPages) ? file.numPages : 1;
      if (annotatorCanvas) {
        annotPagesData[annotCurrentPage] = annotatorCanvas.toDataURL('image/png');
      }
      const nextP = Math.max(1, Math.min(total, annotCurrentPage + delta));
      if (nextP !== annotCurrentPage) {
        annotCurrentPage = nextP;
        await renderAnnotPage(annotCurrentPage);
      }
    }
    window.changeAnnotPage = changeAnnotPage;

    function drawArrow(ctx, fromX, fromY, toX, toY) {
      const headlen = 14;
      const angle = Math.atan2(toY - fromY, toX - fromX);
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(toX, toY);
      ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    }

    function initAnnotatorListeners() {
      if (!annotatorCanvas) return;
      if (annotAbortCtrl) annotAbortCtrl.abort();
      annotAbortCtrl = new AbortController();
      const sigOpt = { signal: annotAbortCtrl.signal };

      annotatorCtx.strokeStyle = annotColor;
      annotatorCtx.lineWidth = 3;
      annotatorCtx.lineCap = 'round';
      annotatorCtx.lineJoin = 'round';

      function getPos(e) {
        const rect = annotatorCanvas.getBoundingClientRect();
        const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
        const clientX = touch ? touch.clientX : e.clientX;
        const clientY = touch ? touch.clientY : e.clientY;
        const scaleX = annotatorCanvas.width / rect.width;
        const scaleY = annotatorCanvas.height / rect.height;
        return {
          x: (clientX - rect.left) * scaleX,
          y: (clientY - rect.top) * scaleY
        };
      }

      const openStampPopover = (pos) => {
        const pop = document.getElementById('annot-text-popover');
        const inp = document.getElementById('annot-text-input');
        const applyBtn = document.getElementById('annot-text-apply');
        const cancelBtn = document.getElementById('annot-text-cancel');
        if (!pop || !inp || !applyBtn || !cancelBtn) return;
        inp.value = annotDefaultText || 'APPROVED';
        pop.classList.remove('hidden');
        inp.focus();
        inp.select();

        const doStamp = () => {
          const val = inp.value.trim();
          if (val && annotatorCtx) {
            annotatorCtx.save();
            annotatorCtx.font = "bold 22px 'Space Grotesk', sans-serif";
            annotatorCtx.fillStyle = annotColor;
            annotatorCtx.fillText(val, pos.x, pos.y);
            annotatorCtx.restore();
            annotDirtyPages.add(annotCurrentPage);
            annotPagesData[annotCurrentPage] = annotatorCanvas.toDataURL('image/png');
          }
          pop.classList.add('hidden');
        };
        applyBtn.onclick = doStamp;
        cancelBtn.onclick = () => pop.classList.add('hidden');
        inp.onkeydown = (ev) => {
          if (ev.key === 'Enter') { ev.preventDefault(); doStamp(); }
          if (ev.key === 'Escape') { ev.preventDefault(); pop.classList.add('hidden'); }
        };
      };

      const handleStart = (e) => {
        if (e.cancelable) e.preventDefault();
        const pos = getPos(e);
        annotStartX = pos.x;
        annotStartY = pos.y;

        if (annotMode === 'text') {
          openStampPopover(pos);
          return;
        }

        isDrawingAnnot = true;
        annotDirtyPages.add(annotCurrentPage);
        if (annotMode === 'rect' || annotMode === 'arrow') {
          annotSnapshot = annotatorCtx.getImageData(0, 0, annotatorCanvas.width, annotatorCanvas.height);
        } else if (annotMode === 'eraser') {
          annotatorCtx.save();
          annotatorCtx.globalCompositeOperation = 'destination-out';
          annotatorCtx.beginPath();
          annotatorCtx.arc(pos.x, pos.y, 14, 0, Math.PI * 2);
          annotatorCtx.fill();
        } else {
          annotatorCtx.beginPath();
          annotatorCtx.moveTo(pos.x, pos.y);
          annotatorCtx.lineTo(pos.x + 0.01, pos.y + 0.01);
          annotatorCtx.stroke();
        }
      };

      const handleMove = (e) => {
        if (!isDrawingAnnot) return;
        if (e.cancelable) e.preventDefault();
        const pos = getPos(e);

        if (annotMode === 'rect') {
          if (annotSnapshot) annotatorCtx.putImageData(annotSnapshot, 0, 0);
          annotatorCtx.strokeRect(annotStartX, annotStartY, pos.x - annotStartX, pos.y - annotStartY);
        } else if (annotMode === 'arrow') {
          if (annotSnapshot) annotatorCtx.putImageData(annotSnapshot, 0, 0);
          drawArrow(annotatorCtx, annotStartX, annotStartY, pos.x, pos.y);
        } else if (annotMode === 'eraser') {
          annotatorCtx.beginPath();
          annotatorCtx.arc(pos.x, pos.y, 14, 0, Math.PI * 2);
          annotatorCtx.fill();
        } else {
          annotatorCtx.lineTo(pos.x, pos.y);
          annotatorCtx.stroke();
        }
      };

      const handleEnd = () => {
        if (isDrawingAnnot && annotMode === 'eraser') {
          annotatorCtx.restore();
        }
        if (isDrawingAnnot && annotatorCanvas) {
          annotDirtyPages.add(annotCurrentPage);
          annotPagesData[annotCurrentPage] = annotatorCanvas.toDataURL('image/png');
        }
        isDrawingAnnot = false;
      };

      annotatorCanvas.addEventListener('mousedown', handleStart, sigOpt);
      annotatorCanvas.addEventListener('mousemove', handleMove, sigOpt);
      window.addEventListener('mouseup', handleEnd, sigOpt);

      annotatorCanvas.addEventListener('touchstart', handleStart, { passive: false, signal: annotAbortCtrl.signal });
      annotatorCanvas.addEventListener('touchmove', handleMove, { passive: false, signal: annotAbortCtrl.signal });
      window.addEventListener('touchend', handleEnd, sigOpt);
      window.addEventListener('touchcancel', handleEnd, sigOpt);
    }

    function setAnnotMode(mode, btn) {
      window.setAnnotMode = setAnnotMode;
      annotMode = mode;
      document.querySelectorAll('.annot-tool-btn').forEach(b => {
        b.className = "annot-tool-btn btn-boxy px-3 py-1.5 bg-card-bg text-xs font-black flex items-center gap-1.5";
        b.style.backgroundColor = 'var(--card-bg)';
      });
      if (!btn) {
        btn = Array.from(document.querySelectorAll('.annot-tool-btn')).find(b => {
          const oc = b.getAttribute('onclick') || '';
          return oc.includes(`setAnnotMode('${mode}'`);
        });
      }
      if (btn) {
        btn.className = "annot-tool-btn btn-boxy px-3 py-1.5 bg-brand-yellow text-black text-xs font-black flex items-center gap-1.5";
        btn.style.backgroundColor = '';
      }

      if (annotatorCtx) {
        if (mode === 'highlight') {
          annotatorCtx.globalAlpha = 0.4;
          annotatorCtx.lineWidth = 18;
          annotatorCtx.strokeStyle = annotColor;
        } else if (mode === 'eraser') {
          annotatorCtx.globalAlpha = 1.0;
          annotatorCtx.lineWidth = 24;
        } else {
          annotatorCtx.globalAlpha = 1.0;
          annotatorCtx.lineWidth = 3;
          annotatorCtx.strokeStyle = annotColor;
        }
      }
    };

    function setAnnotColor(color, btn) {
      window.setAnnotColor = setAnnotColor;
      annotColor = color;
      if (annotatorCtx) annotatorCtx.strokeStyle = color;
      if (btn && btn.parentElement) {
        btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('ring-2', 'ring-brand-yellow'));
        btn.classList.add('ring-2', 'ring-brand-yellow');
      }
    };

    function setQuickStamp(stampText) {
      annotDefaultText = stampText;
      const textBtn = document.querySelector('button[onclick*="\'text\'"]');
      if (textBtn) setAnnotMode('text', textBtn);
      showToast(`Selected stamp: "${stampText}". Click anywhere on PDF page to stamp.`, "info");
    }
    window.setQuickStamp = setQuickStamp;

    function clearAnnotator() {
      window.clearAnnotator = clearAnnotator;
      if (annotatorCtx && annotatorCanvas) {
        annotatorCtx.clearRect(0, 0, annotatorCanvas.width, annotatorCanvas.height);
      }
      delete annotPagesData[annotCurrentPage];
      annotDirtyPages.delete(annotCurrentPage);
    };

    // 17. OCR CONTROLS
    function renderOcrControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-4 text-center py-8";
      wrapper.innerHTML = `
        <div class="w-16 h-16 rounded-2xl bg-brand-purple text-black border-3 border-black boxy-shadow flex items-center justify-center text-4xl mx-auto mb-2 font-black">
          ${kitIconHtml('document_scanner', 'w-10 h-10')}
        </div>
        <h4 class="text-xl font-black uppercase">Extract Unicode Text Layer</h4>
        <p class="text-xs text-neutral-300 font-bold max-w-md mx-auto">
          Scans all pages in the PDF for embedded unicode text, preserves reading order, and extracts to clipboard or a raw text document.
        </p>
      `;
      container.appendChild(wrapper);
    }

    // 18. PDF TO WORD CONTROLS
    function renderPdfToWordControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-4 text-center py-8";
      wrapper.innerHTML = `
        <div class="w-16 h-16 rounded-2xl bg-brand-cyan text-black border-3 border-black boxy-shadow flex items-center justify-center text-4xl mx-auto mb-2 font-black">
          ${kitIconHtml('description', 'w-10 h-10')}
        </div>
        <h4 class="text-xl font-black uppercase">Convert to Editable Word File (.docx)</h4>
        <p class="text-xs text-neutral-300 font-bold max-w-md mx-auto">
          Extracts headings, paragraph blocks, and tables from your PDF and generates a clean, downloadable Word (.docx) document.
        </p>
      `;
      container.appendChild(wrapper);
    }

    function sanitizeHtmlForPreview(rawHtml) {
      const doc = new DOMParser().parseFromString(String(rawHtml || ''), 'text/html');
      doc.querySelectorAll('script, iframe, object, embed, applet, meta, link, base, form').forEach(el => el.remove());
      doc.querySelectorAll('*').forEach(el => {
        Array.from(el.attributes).forEach(attr => {
          const name = attr.name.toLowerCase();
          const val = String(attr.value || '').trim().replace(/[\s\x00-\x1f]+/g, '').toLowerCase();
          if (name.startsWith('on')) {
            el.removeAttribute(attr.name);
          } else if (['href', 'src', 'xlink:href', 'action', 'formaction'].includes(name)) {
            if (/^(javascript|vbscript):/.test(val) || val.startsWith('data:text/html')) {
              el.removeAttribute(attr.name);
            }
          }
        });
      });
      return doc.head.innerHTML + doc.body.innerHTML;
    }

    function updateHtmlSandboxPreview(rawHtml) {
      const frame = document.getElementById('html-render-frame');
      if (!frame) return;
      const clean = sanitizeHtmlForPreview(rawHtml);
      frame.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:18px;background:#ffffff;color:#000000;font-family:Arial,sans-serif;}</style></head><body><div id="html-render-preview">${clean}</div></body></html>`;
    }

    // SPECIAL: HTML TO PDF EDITOR
    function initHtmlToPdfEditor() {
      document.getElementById('upload-step').classList.add('hidden');
      document.getElementById('config-step').classList.remove('hidden');

      const container = document.getElementById('dynamic-tool-controls');
      container.innerHTML = `
        <div class="boxy-card p-6 space-y-4" style="background-color: var(--card-bg)">
          <div class="flex items-center justify-between">
            <label class="text-sm font-black uppercase">HTML / Document Editor</label>
            <div class="flex gap-2">
              <button type="button" aria-label="Load invoice template" onclick="loadHtmlTemplate('invoice')" class="btn-boxy px-3 py-1 bg-brand-lime text-black text-xs font-black">Sample Invoice</button>
              <button type="button" aria-label="Load resume template" onclick="loadHtmlTemplate('resume')" class="btn-boxy px-3 py-1 bg-brand-pink text-white text-xs font-black">Sample Resume</button>
            </div>
          </div>
          <textarea id="html-source-input" rows="12" class="w-full bg-black/20 border-3 border-black rounded-xl p-4 text-xs font-mono outline-none font-bold"></textarea>
          
          <div class="border-t-3 border-black pt-4">
            <span class="text-xs font-black uppercase block mb-2">Isolated Live Render Canvas:</span>
            <iframe id="html-render-frame" sandbox="allow-same-origin" title="Isolated HTML Render Preview" class="w-full h-80 bg-white border-3 border-black rounded-2xl boxy-shadow"></iframe>
          </div>
        </div>
      `;

      loadHtmlTemplate('invoice');
      document.getElementById('html-source-input').addEventListener('input', (e) => {
        updateHtmlSandboxPreview(e.target.value);
      });
    }

    function loadHtmlTemplate(type) {
      window.loadHtmlTemplate = loadHtmlTemplate;
      const input = document.getElementById('html-source-input');
      let tpl = "";
      if (type === 'invoice') {
        tpl = `<div style="font-family: Arial, sans-serif; color: #000; border: 3px solid #000; padding: 20px; border-radius: 12px; box-shadow: 4px 4px 0 #000;">
  <div style="display: flex; justify-content: space-between; border-bottom: 3px solid #000; padding-bottom: 12px; margin-bottom: 20px;">
    <div>
      <h1 style="margin: 0; font-size: 28px; font-weight: 900;">INVOICE</h1>
      <p style="margin: 4px 0 0; font-size: 13px; font-weight: bold;">#INV-2026-BOXY-09</p>
    </div>
    <div style="text-align: right; font-size: 13px; font-weight: bold;">
      PDFZen Studios<br/>
      Date: October 29, 2026
    </div>
  </div>
  <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-top: 15px;">
    <thead>
      <tr style="background: #facc15; border-bottom: 2px solid #000; text-align: left;">
        <th style="padding: 10px;">Item</th>
        <th style="padding: 10px; text-align: right;">Qty</th>
        <th style="padding: 10px; text-align: right;">Price</th>
      </tr>
    </thead>
    <tbody>
      <tr style="border-bottom: 1px solid #ccc;">
        <td style="padding: 10px; font-weight: bold;">Neo-Brutalist Boxy Theme Redesign</td>
        <td style="padding: 10px; text-align: right;">1</td>
        <td style="padding: 10px; text-align: right;">$1,500.00</td>
      </tr>
    </tbody>
  </table>
</div>`;
      } else {
        tpl = `<div style="font-family: Arial, sans-serif; color: #000; border: 3px solid #000; padding: 20px; border-radius: 12px;">
  <h1 style="margin: 0 0 4px; font-size: 26px; font-weight: 900;">Taylor Morgan</h1>
  <p style="font-size: 14px; font-weight: bold; margin-bottom: 16px;">WebAssembly &amp; Frontend Architect</p>
  <hr style="border: 0; border-top: 2px solid #000; margin-bottom: 16px;"/>
  <h3 style="font-size: 16px; font-weight: 900; margin-bottom: 8px;">EXPERIENCE</h3>
  <p style="font-size: 13px; line-height: 1.5;">Built high-performance client-side document processing toolkits.</p>
</div>`;
      }
      input.value = tpl;
      updateHtmlSandboxPreview(tpl);
    };

    // 20. PDF TO POWERPOINT CONTROLS
    function renderPdfToPptxControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-5";
      wrapper.innerHTML = `
        <div class="flex items-center gap-4 pb-4 border-b-2 border-black/30">
          <div class="w-12 h-12 rounded-xl bg-brand-orange text-black border-2 border-black flex items-center justify-center text-2xl font-black">
            ${kitIconHtml('co_present', 'w-6 h-6')}
          </div>
          <div>
            <h4 class="text-lg font-black uppercase">PDF to PowerPoint Presentation (.pptx)</h4>
            <p class="text-xs text-neutral-300 font-bold">Generates authentic OpenXML PowerPoint presentation package with slide media and editable text frames.</p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-black uppercase mb-1">Slide Aspect Ratio</label>
            <select id="pptx-aspect-ratio" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="16:9" selected>16:9 Widescreen (12192000 × 6858000 EMU)</option>
              <option value="4:3">4:3 Standard (9144000 × 6858000 EMU)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Presentation Theme</label>
            <select id="pptx-theme" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="minimal" selected>Light Clean Minimal (Pure White)</option>
              <option value="dark">Dark High-Contrast (#141724)</option>
              <option value="boxy">Neo-Brutalist Multi-Color Accent</option>
            </select>
          </div>
        </div>
        <div class="p-3.5 rounded-xl bg-brand-orange/15 border-2 border-black text-xs font-mono font-bold flex items-center gap-2">
          ${kitIconHtml('verified', 'w-4 h-4 text-brand-orange')}
          <span>Each PDF page converts to an OpenXML slide with high-DPI raster background and extracted vector text boxes.</span>
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 21. PDF TO EXCEL CONTROLS
    function renderPdfToExcelControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-5";
      wrapper.innerHTML = `
        <div class="flex items-center gap-4 pb-4 border-b-2 border-black/30">
          <div class="w-12 h-12 rounded-xl bg-brand-lime text-black border-2 border-black flex items-center justify-center text-2xl font-black">
            ${kitIconHtml('table_chart', 'w-6 h-6')}
          </div>
          <div>
            <h4 class="text-lg font-black uppercase">PDF to Excel &amp; Spreadsheet Grid (.xlsx / .csv)</h4>
            <p class="text-xs text-neutral-300 font-bold">Extract coordinate-based table columns, rows, numbers, and financial statements directly in browser RAM.</p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-black uppercase mb-1">Export Format</label>
            <select id="excel-output-format" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="xlsx" selected>Excel OpenXML Workbook (.xlsx)</option>
              <option value="csv">Standard Comma-Separated Values (.csv)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Table Detection Sensitivity</label>
            <select id="excel-sensitivity" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="4" selected>Standard Alignment (4pt line tolerance)</option>
              <option value="2">Tight Line Clumping (2pt tolerance)</option>
              <option value="8">Loose Section Clumping (8pt tolerance)</option>
            </select>
          </div>
        </div>
        <div class="p-3.5 rounded-xl bg-brand-lime/15 border-2 border-black text-xs font-mono font-bold flex items-center gap-2">
          ${kitIconHtml('grid_on', 'w-4 h-4 text-brand-lime')}
          <span>PDF.js text transforms analyze horizontal coordinates to isolate spreadsheet columns without cloud upload.</span>
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 22. COMPARE PDF CONTROLS
    let compareDoc2 = null;
    async function renderComparePdfControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-4 sm:p-6 space-y-4 sm:space-y-5";
      
      const doc1 = loadedFiles[0];
      const doc2 = loadedFiles[1] || null;

      wrapper.innerHTML = `
        <div class="flex items-center gap-4 pb-4 border-b-2 border-black/30">
          <div class="w-12 h-12 rounded-xl bg-brand-cyan text-black border-2 border-black flex items-center justify-center text-2xl font-black">
            ${kitIconHtml('compare', 'w-6 h-6')}
          </div>
          <div>
            <h4 class="text-lg font-black uppercase">Compare PDF Revisions Side-by-Side</h4>
            <p class="text-xs text-neutral-300 font-bold">Inspect document diffs, modified lines, and visual variances between two PDF versions.</p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Document 1: Original -->
          <div class="p-4 rounded-xl border-2 border-brand-lime bg-brand-lime/10 space-y-2">
            <div class="flex items-center justify-between">
              <span class="sticker-badge px-2 py-0.5 rounded bg-brand-lime text-black text-[10px] font-black uppercase">Document A (Original)</span>
              <span class="text-xs font-mono font-black">${doc1 ? (doc1.numPages || 1) : 1} pages</span>
            </div>
            <div class="text-xs font-bold font-mono truncate">${escapeXml(doc1 ? doc1.name : 'Document 1')}</div>
          </div>

          <!-- Document 2: Modified -->
          <div class="p-4 rounded-xl border-2 ${doc2 ? 'border-brand-cyan bg-brand-cyan/10' : 'border-dashed border-neutral-600 bg-black/20'} space-y-2 flex flex-col justify-between">
            ${doc2 ? `
              <div class="flex items-center justify-between">
                <span class="sticker-badge px-2 py-0.5 rounded bg-brand-cyan text-black text-[10px] font-black uppercase">Document B (Revised)</span>
                <span class="text-xs font-mono font-black">${doc2.numPages || 1} pages</span>
              </div>
              <div class="text-xs font-bold font-mono truncate">${escapeXml(doc2.name)}</div>
            ` : `
              <div class="text-xs font-black uppercase text-neutral-400">Select Second PDF to Compare</div>
              <label class="btn-boxy px-3 py-1.5 bg-brand-cyan text-black text-xs font-black cursor-pointer text-center block">
                <span>Upload Revised PDF</span>
                <input type="file" id="compare-file2-input" accept=".pdf" class="hidden"/>
              </label>
            `}
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-black uppercase mb-1">Diff Display Mode</label>
            <select id="compare-mode" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="side-by-side" selected>Side-by-Side Dual Page Split</option>
              <option value="overlay">Visual Highlight Overlay (Red/Green Diff)</option>
              <option value="text">Text Revision Audit Log</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Comparison Scope</label>
            <select id="compare-scope" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="all" selected>All Matching Pages</option>
              <option value="first">First Page Only</option>
            </select>
          </div>
        </div>
        <div id="compare-preview-zone" class="p-4 rounded-xl bg-black/30 border-2 border-black min-h-[100px] flex items-center justify-center text-xs font-mono font-bold text-neutral-400">
          ${doc2 ? '✓ Both documents loaded. Click EXECUTE COMPARE PDF DIFF to build comparison report.' : 'Upload Document B above to generate side-by-side comparison.'}
        </div>
      `;
      container.appendChild(wrapper);

      const f2 = document.getElementById('compare-file2-input');
      if (f2) {
        f2.addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const ab = await file.arrayBuffer();
          const bytes = new Uint8Array(ab);
          let pDoc = null;
          let numPages = 1;
          try {
            pDoc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false });
            numPages = pDoc.getPageCount();
          } catch(err){}
          loadedFiles[1] = { file, name: file.name, size: file.size, bytes, doc: pDoc, numPages };
          buildToolControls();
        });
      }
    }

    // 23. REDACT CONTROLS
    let activeRedactions = [];
    let redactCurrentPage = 1;
    let redactPdfDoc = null;
    let redactKeywordsList = [];

    async function renderRedactControls(container) {
      activeRedactions = [];
      redactKeywordsList = [];
      redactCurrentPage = 1;
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-4 sm:p-6 space-y-4 sm:space-y-5";
      wrapper.innerHTML = `
        <div class="flex items-center gap-3.5 sm:gap-4 pb-3.5 sm:pb-4 border-b-2 border-black/30">
          <div class="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-brand-pink text-black border-2 border-black flex items-center justify-center text-2xl font-black shrink-0">
            ${kitIconHtml('ink_eraser', 'w-6 h-6')}
          </div>
          <div class="min-w-0">
            <h4 class="text-base sm:text-lg font-black uppercase">Permanent Redact &amp; Sanitize</h4>
            <p class="text-xs text-neutral-300 font-bold">Burn blackout rectangles into the underlying raster layer to physically eliminate confidential data from the PDF.</p>
          </div>
        </div>

        <div>
          <label class="block text-xs font-black uppercase mb-2">Automated Pattern Sanitize Presets</label>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="window.applyRedactPreset('ssn')" class="btn-boxy px-3 py-2 min-h-[38px] bg-brand-pink text-white text-xs font-black flex items-center gap-1">
              ${kitIconHtml('badge', 'w-4 h-4')}
              <span>SSN / Tax IDs</span>
            </button>
            <button type="button" onclick="window.applyRedactPreset('email')" class="btn-boxy px-3 py-2 min-h-[38px] bg-brand-cyan text-black text-xs font-black flex items-center gap-1">
              ${kitIconHtml('email', 'w-4 h-4')}
              <span>Email Addresses</span>
            </button>
            <button type="button" onclick="window.applyRedactPreset('phone')" class="btn-boxy px-3 py-2 min-h-[38px] bg-brand-lime text-black text-xs font-black flex items-center gap-1">
              ${kitIconHtml('phone', 'w-4 h-4')}
              <span>Phone Numbers</span>
            </button>
            <button type="button" onclick="window.applyRedactPreset('creditcard')" class="btn-boxy px-3 py-2 min-h-[38px] bg-brand-yellow text-black text-xs font-black flex items-center gap-1">
              ${kitIconHtml('credit_card', 'w-4 h-4')}
              <span>Credit Cards</span>
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-black uppercase mb-1">Custom Keyword Redaction</label>
          <div class="flex flex-col sm:flex-row gap-2">
            <input type="text" id="redact-keyword-input" placeholder="Enter keyword or name to blackout..." class="w-full min-h-[40px] bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono outline-none"/>
            <button type="button" onclick="window.applyKeywordRedact()" class="btn-boxy w-full sm:w-auto px-4 py-2 min-h-[40px] bg-brand-yellow text-black text-xs font-black shrink-0">Blackout All</button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-black uppercase mb-1">Redaction Style</label>
            <select id="redact-style" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="solid" selected>Solid Blackout Rectangle (#000000)</option>
              <option value="stamp">Blackout with White [CONFIDENTIAL] Stamp</option>
              <option value="redact-text">Blackout with White [REDACTED] Stamp</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Metadata Elimination</label>
            <label class="flex items-center gap-2 mt-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" id="redact-strip-metadata" checked class="rounded border-2 border-black text-brand-pink focus:ring-0"/>
              <span>Strip Document Metadata &amp; Author History</span>
            </label>
          </div>
        </div>

        <div id="redact-boxes-summary" class="p-3.5 rounded-xl bg-brand-pink/15 border-2 border-black text-xs font-mono font-bold flex items-center justify-between">
          <span id="redact-status-text">Click and drag on the interactive viewport below or apply a preset above.</span>
          <button type="button" onclick="window.clearActiveRedactions()" class="text-xs font-black underline text-brand-pink">Clear All</button>
        </div>

        <div class="border-2 border-black rounded-xl p-3 bg-black/40 flex flex-col items-center">
          <div class="flex items-center justify-between w-full mb-2 text-xs font-mono font-bold">
            <span>Page <span id="redact-page-num">1</span> of ${loadedFiles[0] ? (loadedFiles[0].numPages || 1) : 1}</span>
            <div class="flex gap-2">
              <button type="button" onclick="window.changeRedactPage(-1)" class="btn-boxy px-2 py-1 bg-neutral-800 text-white text-xs">&lt; Prev</button>
              <button type="button" onclick="window.changeRedactPage(1)" class="btn-boxy px-2 py-1 bg-neutral-800 text-white text-xs">Next &gt;</button>
            </div>
          </div>
          <div class="relative overflow-auto max-h-[420px] max-w-full border border-black rounded-lg bg-neutral-900 flex justify-center w-full" style="touch-action: none;">
            <canvas id="redact-canvas" class="cursor-crosshair shadow-lg block max-w-full h-auto touch-none" style="touch-action: none;"></canvas>
          </div>
        </div>
      `;
      container.appendChild(wrapper);

      window.initRedactCanvas();
    }

    window.initRedactCanvas = async function() {
      try {
        if (!loadedFiles[0]) return;
        redactPdfDoc = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
        renderRedactPageView(redactCurrentPage);
      } catch(err) {
        console.error("Redact preview error:", err);
      }
    };

    window.changeRedactPage = function(delta) {
      if (!redactPdfDoc) return;
      const next = redactCurrentPage + delta;
      if (next >= 1 && next <= redactPdfDoc.numPages) {
        redactCurrentPage = next;
        const pageEl = document.getElementById('redact-page-num');
        if (pageEl) pageEl.innerText = redactCurrentPage;
        renderRedactPageView(redactCurrentPage);
      }
    };

    async function renderRedactPageView(pageNumber) {
      if (!redactPdfDoc) return;
      const canvas = document.getElementById('redact-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const page = await redactPdfDoc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1.0 });

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({ canvasContext: ctx, viewport }).promise;

      activeRedactions.filter(b => b.page === pageNumber).forEach(box => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(box.x, box.y, box.w, box.h);
      });

      if (redactAbortCtrl) redactAbortCtrl.abort();
      redactAbortCtrl = new AbortController();
      const sigOpt = { signal: redactAbortCtrl.signal };

      let isDrawing = false;
      let startX = 0, startY = 0;

      const handleRedactStart = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        startX = (clientX - rect.left) * scaleX;
        startY = (clientY - rect.top) * scaleY;
        isDrawing = true;
      };

      const handleRedactEnd = (clientX, clientY) => {
        if (!isDrawing) return;
        isDrawing = false;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const endX = (clientX - rect.left) * scaleX;
        const endY = (clientY - rect.top) * scaleY;
        const x = Math.min(startX, endX);
        const y = Math.min(startY, endY);
        const w = Math.abs(endX - startX);
        const h = Math.abs(endY - startY);
        if (w > 5 && h > 5) {
          activeRedactions.push({ page: redactCurrentPage, x, y, w, h });
          renderRedactPageView(redactCurrentPage);
          const st = document.getElementById('redact-status-text');
          if (st) st.innerText = `${activeRedactions.length} manual redaction area(s) queued.`;
        }
      };

      canvas.addEventListener('mousedown', (e) => handleRedactStart(e.clientX, e.clientY), sigOpt);
      window.addEventListener('mouseup', (e) => handleRedactEnd(e.clientX, e.clientY), sigOpt);

      canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          e.preventDefault();
          handleRedactStart(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false, signal: redactAbortCtrl.signal });

      canvas.addEventListener('touchend', (e) => {
        if (e.changedTouches.length === 1) {
          e.preventDefault();
          handleRedactEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        }
      }, { passive: false, signal: redactAbortCtrl.signal });
    }

    window.applyRedactPreset = function(type) {
      if (!redactKeywordsList) redactKeywordsList = [];
      redactKeywordsList.push({ type });
      showToast(`Preset ${type.toUpperCase()} active: will scan and blackout on execution.`, "info");
      const st = document.getElementById('redact-status-text');
      if (st) st.innerText = `Active preset: ${type.toUpperCase()} scanning enabled across all pages.`;
    };

    window.applyKeywordRedact = function() {
      const kw = document.getElementById('redact-keyword-input')?.value.trim();
      if (!kw) return;
      if (!redactKeywordsList) redactKeywordsList = [];
      redactKeywordsList.push({ type: 'keyword', val: kw });
      showToast(`Keyword "${kw}" marked for permanent blackout.`, "info");
      const st = document.getElementById('redact-status-text');
      if (st) st.innerText = `Marked keyword "${kw}" across document.`;
      document.getElementById('redact-keyword-input').value = '';
    };

    window.clearActiveRedactions = function() {
      activeRedactions = [];
      redactKeywordsList = [];
      const st = document.getElementById('redact-status-text');
      if (st) st.innerText = "All redactions cleared.";
      renderRedactPageView(redactCurrentPage);
    };

    // 24. CROP CONTROLS
    function renderCropControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-5";
      wrapper.innerHTML = `
        <div class="flex items-center gap-4 pb-4 border-b-2 border-black/30">
          <div class="w-12 h-12 rounded-xl bg-brand-yellow text-black border-2 border-black flex items-center justify-center text-2xl font-black">
            ${kitIconHtml('crop', 'w-6 h-6')}
          </div>
          <div>
            <h4 class="text-lg font-black uppercase">Crop PDF Viewport &amp; Margins</h4>
            <p class="text-xs text-neutral-300 font-bold">Trim whitespace margins, header bars, or footers with lossless vector setCropBox coordinates.</p>
          </div>
        </div>

        <div>
          <label class="block text-xs font-black uppercase mb-2">Quick Crop Presets</label>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="window.setCropPreset(10, 10, 10, 10)" class="btn-boxy px-3 py-1.5 bg-brand-yellow text-black text-xs font-black">Trim 10% Margins</button>
            <button type="button" onclick="window.setCropPreset(15, 15, 5, 5)" class="btn-boxy px-3 py-1.5 bg-brand-orange text-black text-xs font-black">Header &amp; Footer (15%)</button>
            <button type="button" onclick="window.setCropPreset(5, 5, 12, 12)" class="btn-boxy px-3 py-1.5 bg-brand-lime text-black text-xs font-black">Trim Sides (12%)</button>
            <button type="button" onclick="window.setCropPreset(0, 0, 0, 0)" class="btn-boxy px-3 py-1.5 bg-neutral-800 text-white text-xs font-black">Reset (0%)</button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label class="block text-xs font-black uppercase mb-1">Top Margin (%)</label>
            <input type="number" id="crop-top" min="0" max="45" value="10" oninput="window.updateCropPreview()" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Bottom Margin (%)</label>
            <input type="number" id="crop-bottom" min="0" max="45" value="10" oninput="window.updateCropPreview()" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Left Margin (%)</label>
            <input type="number" id="crop-left" min="0" max="45" value="10" oninput="window.updateCropPreview()" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Right Margin (%)</label>
            <input type="number" id="crop-right" min="0" max="45" value="10" oninput="window.updateCropPreview()" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono"/>
          </div>
        </div>

        <div class="p-3 rounded-xl bg-black/25 border-2 border-black flex flex-col items-center gap-2">
          <div class="text-[11px] font-black uppercase text-brand-yellow">Live Crop Box Preview (Page 1)</div>
          <canvas id="crop-preview-canvas" class="max-h-72 rounded border-2 border-black bg-white shadow"></canvas>
        </div>

        <div>
          <label class="block text-xs font-black uppercase mb-1">Crop Application Scope</label>
          <select id="crop-scope" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
            <option value="all" selected>Apply to All Document Pages</option>
            <option value="first">Apply to First Page Only</option>
          </select>
        </div>

        <div class="p-3.5 rounded-xl bg-brand-yellow/15 border-2 border-black text-xs font-mono font-bold flex items-center gap-2">
          ${kitIconHtml('aspect_ratio', 'w-4 h-4 text-brand-yellow')}
          <span>Only visible page boundaries change. Hidden content remains recoverable. This is not redaction.</span>
        </div>
      `;
      container.appendChild(wrapper);
      setTimeout(() => window.updateCropPreview(true), 40);
    }

    let cropBasePageCanvas = null;
    window.updateCropPreview = async function(reloadPdf = false) {
      const canvas = document.getElementById('crop-preview-canvas');
      if (!canvas) return;
      if (reloadPdf || !cropBasePageCanvas) {
        try {
          const f = loadedFiles[0];
          if (!f || !f.bytes) return;
          const pdf = await pdfjsLib.getDocument({ data: safePdfData(f.bytes) }).promise;
          const page = await pdf.getPage(1);
          const vp = page.getViewport({ scale: 0.75 });
          cropBasePageCanvas = document.createElement('canvas');
          cropBasePageCanvas.width = vp.width;
          cropBasePageCanvas.height = vp.height;
          await page.render({ canvasContext: cropBasePageCanvas.getContext('2d'), viewport: vp }).promise;
        } catch (e) { return; }
      }
      canvas.width = cropBasePageCanvas.width;
      canvas.height = cropBasePageCanvas.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(cropBasePageCanvas, 0, 0);

      const topPct = Math.min(0.45, Math.max(0, (parseFloat(document.getElementById('crop-top')?.value || '0') || 0) / 100));
      const botPct = Math.min(0.45, Math.max(0, (parseFloat(document.getElementById('crop-bottom')?.value || '0') || 0) / 100));
      const leftPct = Math.min(0.45, Math.max(0, (parseFloat(document.getElementById('crop-left')?.value || '0') || 0) / 100));
      const rightPct = Math.min(0.45, Math.max(0, (parseFloat(document.getElementById('crop-right')?.value || '0') || 0) / 100));

      const x1 = canvas.width * leftPct;
      const y1 = canvas.height * topPct;
      const x2 = canvas.width * (1 - rightPct);
      const y2 = canvas.height * (1 - botPct);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(0, 0, canvas.width, y1);
      ctx.fillRect(0, y2, canvas.width, canvas.height - y2);
      ctx.fillRect(0, y1, x1, Math.max(0, y2 - y1));
      ctx.fillRect(x2, y1, canvas.width - x2, Math.max(0, y2 - y1));

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x1, y1, Math.max(4, x2 - x1), Math.max(4, y2 - y1));
    };

    window.setCropPreset = function(top, bottom, left, right) {
      const ct = document.getElementById('crop-top');
      const cb = document.getElementById('crop-bottom');
      const cl = document.getElementById('crop-left');
      const cr = document.getElementById('crop-right');
      if (ct) ct.value = top;
      if (cb) cb.value = bottom;
      if (cl) cl.value = left;
      if (cr) cr.value = right;
      window.updateCropPreview(false);
    };

    // 25. GRAYSCALE CONTROLS
    function renderGrayscaleControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-5";
      wrapper.innerHTML = `
        <div class="flex items-center gap-4 pb-4 border-b-2 border-black/30">
          <div class="w-12 h-12 rounded-xl bg-brand-purple text-black border-2 border-black flex items-center justify-center text-2xl font-black">
            ${kitIconHtml('monochrome_photos', 'w-6 h-6')}
          </div>
          <div>
            <h4 class="text-lg font-black uppercase">Grayscale &amp; Monochrome Conversion</h4>
            <p class="text-xs text-neutral-300 font-bold">Transforms multi-color graphics to clean monochrome using ITU-R BT.601 luminance weighing to save printer ink.</p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-black uppercase mb-1">Grayscale Algorithm Formula</label>
            <select id="grayscale-formula" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="bt601" selected>Standard BT.601 Luminance (0.299R + 0.587G + 0.114B)</option>
              <option value="threshold">High-Contrast B&amp;W Binary (Pure Black &amp; White)</option>
              <option value="eco">Eco-Saver Light Tone (40% Toner Reduction)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Render Resolution</label>
            <select id="grayscale-dpi" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono">
              <option value="150" selected>Standard Document Quality (150 DPI)</option>
              <option value="300">High-Fidelity Fine Print (300 DPI)</option>
              <option value="96">Compact Web Display (96 DPI)</option>
            </select>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <label class="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" id="grayscale-invert" class="rounded border-2 border-black text-brand-purple focus:ring-0"/>
            <span>Invert Colors (Dark Background to White for Toner Saving)</span>
          </label>
        </div>
        <div class="p-3.5 rounded-xl bg-brand-purple/15 border-2 border-black text-xs font-mono font-bold flex items-center gap-2">
          ${kitIconHtml('print', 'w-4 h-4 text-brand-purple')}
          <span>Reduces printer ink consumption, unifies presentation tone, and ensures archival compliance.</span>
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 26. METADATA CONTROLS
    async function renderMetadataControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-5";

      let title = '', author = '', subject = '', keywords = '', producer = '', creator = '';
      try {
        const doc = (loadedFiles[0] && loadedFiles[0].doc) || (loadedFiles[0] ? await PDFLib.PDFDocument.load(loadedFiles[0].bytes, { ignoreEncryption: false }) : null);
        if (doc) {
          title = doc.getTitle() || '';
          author = doc.getAuthor() || '';
          subject = doc.getSubject() || '';
          const rawKw = doc.getKeywords();
          keywords = Array.isArray(rawKw) ? rawKw.join(', ') : (rawKw || '');
          producer = doc.getProducer() || '';
          creator = doc.getCreator() || '';
        }
      } catch(err){}

      wrapper.innerHTML = `
        <div class="flex items-center gap-4 pb-4 border-b-2 border-black/30">
          <div class="w-12 h-12 rounded-xl bg-brand-cyan text-black border-2 border-black flex items-center justify-center text-2xl font-black">
            ${kitIconHtml('badge', 'w-6 h-6')}
          </div>
          <div>
            <h4 class="text-lg font-black uppercase">PDF Metadata &amp; Document Properties Editor</h4>
            <p class="text-xs text-neutral-300 font-bold">Inspect, edit, or eliminate embedded document properties, author tags, and surveillance footprints.</p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-black uppercase mb-1">Document Title</label>
            <input type="text" id="meta-title" value="${escapeXml(title)}" placeholder="Official Title..." class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono outline-none"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Author / Organization</label>
            <input type="text" id="meta-author" value="${escapeXml(author)}" placeholder="Author Name..." class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono outline-none"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Subject / Summary</label>
            <input type="text" id="meta-subject" value="${escapeXml(subject)}" placeholder="Document Subject..." class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono outline-none"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Keywords (Comma Separated)</label>
            <input type="text" id="meta-keywords" value="${escapeXml(keywords)}" placeholder="e.g. invoice, report, legal..." class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono outline-none"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Producer / PDF Engine</label>
            <input type="text" id="meta-producer" value="${escapeXml(producer)}" placeholder="Producer..." class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono outline-none"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Creator / Application</label>
            <input type="text" id="meta-creator" value="${escapeXml(creator)}" placeholder="Creator..." class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono outline-none"/>
          </div>
        </div>
        <div class="p-3.5 rounded-xl border-2 border-black bg-black/20">
          <label class="flex items-center gap-2 text-xs font-black uppercase cursor-pointer">
            <input type="checkbox" id="meta-strip-tracking" class="rounded border-2 border-black text-brand-cyan focus:ring-0"/>
            <span>Clear selected standard PDF information fields</span>
          </label>
          <p class="text-[11px] text-neutral-400 font-mono mt-1 ml-6">Clears Keywords, replaces Producer/Creator, and sets standard Info dates to epoch. Does not remove XMP streams, custom metadata, annotations, forms, or embedded attachments.</p>
        </div>
      `;
      container.appendChild(wrapper);
    }

    // 27. TEXT-TO-SPEECH READER CONTROLS
    let ttsUtterance = null;
    let ttsSentences = [];
    let ttsActiveIndex = 0;

    async function renderTtsControls(container) {
      const wrapper = document.createElement('div');
      wrapper.className = "boxy-card p-6 space-y-5";

      wrapper.innerHTML = `
        <div class="flex items-center gap-4 pb-4 border-b-2 border-black/30">
          <div class="w-12 h-12 rounded-xl bg-brand-orange text-black border-2 border-black flex items-center justify-center text-2xl font-black">
            ${kitIconHtml('volume_up', 'w-6 h-6')}
          </div>
          <div>
            <h4 class="text-lg font-black uppercase">In-Browser Text-to-Speech Voice Reader</h4>
            <p class="text-xs text-neutral-300 font-bold">Listen to your PDF documents with customizable voice synthesizer, speed, and real-time sentence highlighting.</p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-black uppercase mb-1">Synthesizer Voice</label>
            <select id="tts-voice-select" class="w-full bg-card-bg border-2 border-black rounded-xl p-2.5 text-xs font-bold font-mono"></select>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Reading Speed (<span id="tts-rate-val">1.0</span>x)</label>
            <input type="range" id="tts-rate" min="0.5" max="2.0" step="0.1" value="1.0" oninput="document.getElementById('tts-rate-val').innerText=this.value" class="w-full"/>
          </div>
          <div>
            <label class="block text-xs font-black uppercase mb-1">Pitch Tone (<span id="tts-pitch-val">1.0</span>)</label>
            <input type="range" id="tts-pitch" min="0.5" max="1.5" step="0.1" value="1.0" oninput="document.getElementById('tts-pitch-val').innerText=this.value" class="w-full"/>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="window.playTtsSpeech()" class="btn-boxy px-4 py-2 bg-brand-lime text-black text-xs font-black flex items-center gap-1.5">
            ${kitIconHtml('play_arrow', 'w-4 h-4')}
            <span>Play / Resume</span>
          </button>
          <button type="button" onclick="window.pauseTtsSpeech()" class="btn-boxy px-4 py-2 bg-brand-yellow text-black text-xs font-black flex items-center gap-1.5">
            ${kitIconHtml('pause', 'w-4 h-4')}
            <span>Pause</span>
          </button>
          <button type="button" onclick="window.stopTtsSpeech()" class="btn-boxy px-4 py-2 bg-brand-pink text-white text-xs font-black flex items-center gap-1.5">
            ${kitIconHtml('stop', 'w-4 h-4')}
            <span>Stop</span>
          </button>
          <button type="button" onclick="window.skipTtsSentence(1)" class="btn-boxy px-4 py-2 bg-neutral-800 text-white text-xs font-black flex items-center gap-1.5">
            ${kitIconHtml('skip_next', 'w-4 h-4')}
            <span>Skip Sentence</span>
          </button>
        </div>

        <div>
          <label class="block text-xs font-black uppercase mb-1">Spoken Script with Live Sentence Highlighting</label>
          <div id="tts-transcript-box" class="p-4 rounded-xl bg-black/30 border-2 border-black max-h-56 overflow-y-auto text-xs font-mono font-bold leading-relaxed space-y-1">
            <span class="text-neutral-400">Extracting text from PDF pages...</span>
          </div>
        </div>
      `;
      container.appendChild(wrapper);

      window.initTtsVoices();
      window.loadTtsDocumentText();
    }

    window.initTtsVoices = function() {
      const voiceSelect = document.getElementById('tts-voice-select');
      if (!voiceSelect || !window.speechSynthesis) return;
      const populate = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          voiceSelect.innerHTML = voices.map((v, i) => `<option value="${i}">${v.name} (${v.lang})</option>`).join('');
        } else {
          voiceSelect.innerHTML = '<option value="0">Default System Voice</option>';
        }
      };
      populate();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', populate);
      } else if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = populate;
      }
    };

    window.loadTtsDocumentText = async function() {
      try {
        if (!loadedFiles[0]) return;
        const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const tc = await page.getTextContent();
          fullText += tc.items.map(it => it.str).join(' ') + ' ';
        }
        ttsSentences = (fullText.match(/[^.!?]+[.!?]+|\S+/g) || [fullText]).map(s => s.trim()).filter(Boolean);
        ttsActiveIndex = 0;
        const box = document.getElementById('tts-transcript-box');
        if (box) {
          if (ttsSentences.length > 0) {
            box.innerHTML = ttsSentences.map((s, idx) => `<span id="tts-s-${idx}" class="transition-colors">${escapeXml(s)} </span>`).join('');
          } else {
            box.innerHTML = '<span class="text-neutral-400">No selectable text found in this PDF (it may be a scanned image). Use OCR first.</span>';
          }
        }
      } catch(err) {
        console.error("TTS extract notice:", err);
      }
    };

    window.playTtsSpeech = function() {
      if (!window.speechSynthesis || ttsSentences.length === 0) return false;
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        return true;
      }
      window.speechSynthesis.cancel();
      window.speakNextTtsSentence();
      return true;
    };

    window.speakNextTtsSentence = function() {
      if (ttsActiveIndex >= ttsSentences.length) {
        ttsActiveIndex = 0;
        return;
      }
      const text = ttsSentences[ttsActiveIndex];
      const utter = new SpeechSynthesisUtterance(text);
      const voiceSelect = document.getElementById('tts-voice-select');
      const voices = window.speechSynthesis.getVoices();
      if (voiceSelect && voices[voiceSelect.value]) {
        utter.voice = voices[voiceSelect.value];
      }
      utter.rate = parseFloat(document.getElementById('tts-rate')?.value || '1.0');
      utter.pitch = parseFloat(document.getElementById('tts-pitch')?.value || '1.0');

      document.querySelectorAll('#tts-transcript-box span').forEach(el => el.className = 'transition-colors');
      const activeEl = document.getElementById(`tts-s-${ttsActiveIndex}`);
      if (activeEl) {
        activeEl.className = 'bg-brand-yellow text-black px-1 rounded font-black';
        activeEl.scrollIntoView({ behavior: (window.prefersReducedMotion && window.prefersReducedMotion()) ? 'auto' : 'smooth', block: 'nearest' });
      }

      utter.onerror = (e) => {
        console.warn("TTS speech notice:", e);
        ttsActiveIndex = 0;
        document.querySelectorAll('#tts-transcript-box span').forEach(el => el.className = 'transition-colors');
      };

      utter.onend = () => {
        ttsActiveIndex++;
        window.speakNextTtsSentence();
      };
      window.speechSynthesis.speak(utter);
    };

    window.pauseTtsSpeech = function() {
      if (window.speechSynthesis) window.speechSynthesis.pause();
    };

    window.stopTtsSpeech = function() {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        ttsActiveIndex = 0;
        document.querySelectorAll('#tts-transcript-box span').forEach(el => el.className = 'transition-colors');
      }
    };

    window.skipTtsSentence = function(step = 1) {
      if (!ttsSentences.length) {
        showToast('No readable text is available.', 'error');
        return;
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        ttsActiveIndex = Math.min(ttsSentences.length - 1, Math.max(0, ttsActiveIndex + step));
        window.speakNextTtsSentence();
      }
    };

    // ==========================================
    // EXECUTION PIPELINE (27 Tools)
    // ==========================================
    async function executeCurrentTool() {
    window.executeCurrentTool = executeCurrentTool;
      const opMgr = (typeof window !== 'undefined' && window.pdfzenOpManager) ? window.pdfzenOpManager : null;
      const op = opMgr ? opMgr.start('core-' + (currentTool?.id || 'tool')) : null;
      const isCurrentOp = () => !opMgr || !op || opMgr.isCurrent(op);

      processedBlob = window.processedBlob = null;
      const oldDownload = document.getElementById('main-download-btn');
      if (oldDownload && oldDownload.href && oldDownload.href.startsWith('blob:')) URL.revokeObjectURL(oldDownload.href);
      if (oldDownload) oldDownload.removeAttribute('href');
      const errBanner = document.getElementById('tool-error-banner');
      if (errBanner) { errBanner.classList.add('hidden'); errBanner.innerHTML = ''; }
      document.getElementById('config-step').classList.add('hidden');
      document.getElementById('progress-step').classList.remove('hidden');
      updateProgress(15, "Starting local execution in RAM...");

      try {
        switch (currentTool.id) {
          case 'merge': await runMerge(); break;
          case 'split': await runSplit(); break;
          case 'organize': await runOrganize(); break;
          case 'remove-pages': await runRemovePages(); break;
          case 'extract-pages': await runExtractPages(); break;
          case 'compress': await runCompress(); break;
          case 'repair': await runRepair(); break;
          case 'jpg-to-pdf': await runJpgToPdf(); break;
          case 'pdf-to-jpg': await runPdfToJpg(); break;
          case 'html-to-pdf': await runHtmlToPdf(); break;
          case 'ocr-pdf': await runOcr(); break;
          case 'pdf-to-word': await runPdfToWord(); break;
          case 'rotate': await runRotate(); break;
          case 'page-numbers': await runPageNumbers(); break;
          case 'watermark': await runWatermark(); break;
          case 'protect': await runProtect(); break;
          case 'unlock': await runUnlock(); break;
          case 'sign': await runSign(); break;
          case 'edit': await runEdit(); break;
          case 'pdf-to-powerpoint': await runPdfToPptx(); break;
          case 'pdf-to-excel': await runPdfToExcel(); break;
          case 'compare-pdf': await runComparePdf(); break;
          case 'redact-pdf': await runRedact(); break;
          case 'crop-pdf': await runCrop(); break;
          case 'grayscale-pdf': await runGrayscale(); break;
          case 'metadata-pdf': await runMetadata(); break;
          case 'tts-reader': await runTts(); break;
          default: throw new Error("Tool pipeline not configured");
        }

        if (!isCurrentOp()) return;
        if (!(processedBlob instanceof Blob) || processedBlob.size === 0) {
          throw new Error('The operation produced no valid output.');
        }
        if (opMgr && op) opMgr.complete(op, processedBlob);
        updateProgress(100, "Done!");
        showDownloadStep();
        try { triggerConfetti(); } catch(e) {}

      } catch (err) {
        if (!isCurrentOp()) return;
        if (opMgr && op) opMgr.fail(op, err);
        console.error("Tool execution failed", err);
        showToast(`Error: ${err.message}`, "error");
        document.getElementById('progress-step').classList.add('hidden');
        document.getElementById('config-step').classList.remove('hidden');
        if (errBanner) {
          errBanner.innerHTML = `<div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="text-xs font-black uppercase text-red-400">Execution Failed</div><p class="text-xs font-mono font-bold mt-0.5 break-words"></p></div><button type="button" onclick="this.closest('#tool-error-banner').classList.add('hidden')" class="px-2 py-1 rounded border border-black text-[10px] font-black shrink-0">Dismiss</button></div>`;
          const p = errBanner.querySelector('p');
          if (p) p.innerText = err.message || 'Unexpected error';
          errBanner.classList.remove('hidden');
        }
        processedBlob = window.processedBlob = null;
        window.lastExecutionError = err;
        return;
      }
    }

    function updateProgress(percent, statusText) {
      const fill = document.getElementById('progress-bar-fill');
      if (fill) {
        fill.style.width = `${percent}%`;
        if (!fill.classList.contains('progress-shimmer')) fill.classList.add('progress-shimmer');
      }
      const pctEl = document.getElementById('progress-percentage');
      if (pctEl) pctEl.innerText = `${percent}%`;
      if (statusText) {
        const statEl = document.getElementById('progress-status');
        if (statEl) statEl.innerText = statusText;
      }
    }

    function renderDownloadBlobPreview(blob, filename, hostEl, url) {
      if (!hostEl || !blob) return;
      if (hostEl._previewUrl && hostEl._previewUrl !== url) {
        try { URL.revokeObjectURL(hostEl._previewUrl); } catch (e) {}
      }
      hostEl._previewUrl = url;
      const type = String(blob.type || '').toLowerCase();
      const fname = String(filename || '').toLowerCase();
      const isImg = /^image\//.test(type) || /\.(png|jpe?g|webp|gif|svg|bmp)$/.test(fname);
      const isPdf = /pdf/.test(type) || /\.pdf$/.test(fname);
      const isTxt = /^text\//.test(type) || /\.(txt|csv|json|html?|md)$/.test(fname);

      if (isImg) {
        hostEl.innerHTML = `<div class="kit-result-card boxy-card p-3 flex flex-col items-center gap-2"><img alt="Output preview" class="max-h-56 max-w-full rounded-xl border-2 border-black object-contain"/><div class="shell-img-meta text-[11px] font-mono opacity-80"></div></div>`;
        hostEl.querySelector('img').src = url;
        hostEl.querySelector('.shell-img-meta').innerText = `${filename} • ${formatBytes(blob.size)}`;
      } else if (isPdf) {
        hostEl.innerHTML = `
          <div class="kit-preview-pdf-card boxy-card p-3 flex items-center gap-4 flex-wrap">
            <div class="shell-pdf-thumb w-16 h-24 rounded-lg border-2 border-black bg-white text-black flex flex-col items-center justify-center shrink-0 overflow-hidden">
              ${kitIconHtml('picture_as_pdf', 'w-6 h-6 text-red-600')}
              <span class="text-[9px] font-mono font-black">PDF</span>
            </div>
            <div class="min-w-0 flex-1 space-y-1">
              <div class="text-xs font-black uppercase flex items-center gap-2 flex-wrap">
                <span class="truncate max-w-[260px]"></span>
                <span class="shell-pdf-pages sticker-badge px-2 py-0.5 rounded bg-brand-cyan text-black text-[10px]">PDF</span>
              </div>
              <div class="text-[11px] font-mono opacity-80">${formatBytes(blob.size)} • Ready locally</div>
            </div>
            <a target="_blank" rel="noopener" class="btn-boxy px-3.5 py-2 bg-card-bg text-xs font-black flex items-center gap-1" style="background:var(--card-bg);color:var(--fg)">
              ${kitIconHtml('open_in_new', 'w-4 h-4')}
              <span>Preview</span>
            </a>
          </div>`;
        hostEl.querySelector('span.truncate').innerText = filename;
        hostEl.querySelector('a').href = url;
        if (window.pdfjsLib) {
          blob.arrayBuffer().then(ab => window.pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise).then(async pdf => {
            if (!hostEl.isConnected) return;
            const pgEl = hostEl.querySelector('.shell-pdf-pages');
            if (pgEl) pgEl.innerText = `${pdf.numPages} Page${pdf.numPages === 1 ? '' : 's'}`;
            const thumb = hostEl.querySelector('.shell-pdf-thumb');
            if (thumb) {
              const p = await pdf.getPage(1);
              const vp0 = p.getViewport({ scale: 1 });
              const vp = p.getViewport({ scale: Math.min(1.0, Math.max(0.2, 80 / Math.max(1, vp0.width))) });
              const c = document.createElement('canvas');
              c.width = Math.max(36, Math.round(vp.width));
              c.height = Math.max(48, Math.round(vp.height));
              const ctx = c.getContext('2d');
              ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
              await p.render({ canvasContext: ctx, viewport: vp }).promise;
              if (!hostEl.isConnected) return;
              c.className = 'w-full h-full object-contain block';
              thumb.innerHTML = ''; thumb.appendChild(c);
            }
          }).catch(() => {});
        }
      } else if (isTxt && blob.size < 128 * 1024) {
        blob.text().then(txt => {
          if (!hostEl.isConnected) return;
          const sn = txt.length > 600 ? txt.slice(0, 600) + '\n...' : txt;
          hostEl.innerHTML = `<div class="kit-result-card boxy-card p-3 space-y-2"><div class="flex items-center justify-between text-xs font-black uppercase"><span>Output Preview</span><button type="button" class="shell-copy-txt sticker-badge px-2 py-0.5 rounded bg-brand-cyan text-black text-[10px]">Copy Text</button></div><pre class="p-2.5 rounded-xl bg-black/15 border border-black/25 font-mono text-[11px] max-h-40 overflow-auto whitespace-pre-wrap break-words"></pre></div>`;
          hostEl.querySelector('pre').innerText = sn;
          hostEl.querySelector('.shell-copy-txt').onclick = () => navigator.clipboard?.writeText(txt).then(() => showToast('Copied to clipboard!', 'success')).catch(() => {});
        }).catch(() => {});
      } else {
        hostEl.innerHTML = '';
      }
    }

    function showDownloadStep() {
      if (!processedBlob) return;
      document.getElementById('progress-step').classList.add('hidden');
      document.getElementById('download-step').classList.remove('hidden');

      if (!(processedBlob instanceof Blob)) {
        if (processedBlob instanceof Uint8Array || processedBlob instanceof ArrayBuffer) {
          processedBlob = new Blob([processedBlob], { type: 'application/pdf' });
        } else {
          return;
        }
      }

      const btn = document.getElementById('main-download-btn');
      if (btn && btn.href && btn.href.startsWith('blob:')) {
        try { URL.revokeObjectURL(btn.href); } catch (e) {}
      }
      const url = URL.createObjectURL(processedBlob);
      btn.href = url;
      btn.download = processedFilename;
      renderDownloadBlobPreview(processedBlob, processedFilename, document.getElementById('tool-result-preview'), url);
      announceA11y("Document processing complete. Ready to download.");
    }

    // 1. MERGE
    async function runMerge() {
      if (loadedFiles.length < 2) {
        throw new Error('Select at least two PDF documents to merge.');
      }
      updateProgress(35, "Combining document streams...");
      const mergedPdf = await PDFLib.PDFDocument.create();

      for (let i = 0; i < loadedFiles.length; i++) {
        updateProgress(35 + Math.floor((i / loadedFiles.length) * 50), `Adding file ${i + 1} of ${loadedFiles.length}...`);
        const srcDoc = await PDFLib.PDFDocument.load(loadedFiles[i].bytes);
        const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
        copiedPages.forEach(p => mergedPdf.addPage(p));
      }

      updateProgress(90, "Compiling binary...");
      const pdfBytes = await mergedPdf.save();
      processedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      processedFilename = `merged_${Date.now()}.pdf`;
      document.getElementById('download-info').innerText = `Merged ${loadedFiles.length} files (${formatBytes(processedBlob.size)}).`;
    }

    // 2. SPLIT
    async function runSplit() {
      const mode = document.querySelector('input[name="split-mode"]:checked')?.value || 'range';
      const srcDoc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes);
      const totalPages = srcDoc.getPageCount();

      if (mode === 'every') {
        updateProgress(40, "Creating ZIP archive...");
        const zip = new JSZip();

        for (let i = 0; i < totalPages; i++) {
          updateProgress(40 + Math.floor((i / totalPages) * 50), `Extracting page ${i + 1} of ${totalPages}...`);
          const singleDoc = await PDFLib.PDFDocument.create();
          const [copiedPage] = await singleDoc.copyPages(srcDoc, [i]);
          singleDoc.addPage(copiedPage);
          const bytes = await singleDoc.save();
          zip.file(`page_${i + 1}.pdf`, bytes);
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        processedBlob = zipBlob;
        processedFilename = `split_pages_${Date.now()}.zip`;
        document.getElementById('download-info').innerText = `Split into ${totalPages} individual PDF files in a ZIP archive.`;
      } else {
        const rangeStr = (document.getElementById('split-range-input')?.value || '').trim();
        if (!rangeStr) throw new Error("Enter at least one page or range (e.g., 1-3, 5).");
        const pageIndices = parsePageRanges(rangeStr, totalPages);
        if (pageIndices.length === 0) throw new Error("No valid pages in range.");

        updateProgress(60, `Extracting ${pageIndices.length} pages...`);
        const newDoc = await PDFLib.PDFDocument.create();
        const copied = await newDoc.copyPages(srcDoc, pageIndices);
        copied.forEach(p => newDoc.addPage(p));

        const bytes = await newDoc.save();
        processedBlob = new Blob([bytes], { type: 'application/pdf' });
        processedFilename = `split_range_${Date.now()}.pdf`;
        document.getElementById('download-info').innerText = `Extracted ${pageIndices.length} pages.`;
      }
    }

    // 3. ORGANIZE
    async function runOrganize() {
      updateProgress(40, "Re-sequencing pages...");
      const srcDoc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes);
      const newDoc = await PDFLib.PDFDocument.create();

      if (organizerState.status !== 'ready') {
        throw new Error('Please wait until the document preview finishes loading before exporting.');
      }
      syncOrganizerModelFromDom();
      const selected = organizerState.pages.filter(p => !p.removed);
      if (selected.length === 0) {
        throw new Error('At least one page must remain in the document.');
      }
      const order = selected.map(p => p.sourceIndex);
      const rotations = selected.map(p => p.rotation);

      for (let i = 0; i < order.length; i++) {
        const [copied] = await newDoc.copyPages(srcDoc, [order[i]]);
        if (rotations[i] !== 0) {
          const currentRot = copied.getRotation().angle;
          copied.setRotation(PDFLib.degrees((currentRot + rotations[i]) % 360));
        }
        newDoc.addPage(copied);
      }

      const bytes = await newDoc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `organized_${Date.now()}.pdf`;
      document.getElementById('download-info').innerText = `Reordered ${order.length} pages.`;
    }

    // 4. REMOVE PAGES
    async function runRemovePages() {
      const srcDoc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes);
      const totalPages = srcDoc.getPageCount();
      const removedIndices = new Set();

      document.querySelectorAll('#remove-grid .selected-remove').forEach(card => {
        removedIndices.add(parseInt(card.getAttribute('data-page-index')));
      });

      if (removedIndices.size === totalPages) throw new Error("Cannot delete all pages.");
      if (removedIndices.size === 0) {
        throw new Error("Please select at least one page to mark for removal.");
      }

      updateProgress(50, `Removing ${removedIndices.size} pages...`);
      const newDoc = await PDFLib.PDFDocument.create();
      const keepIndices = [];
      for (let i = 0; i < totalPages; i++) {
        if (!removedIndices.has(i)) keepIndices.push(i);
      }

      const copied = await newDoc.copyPages(srcDoc, keepIndices);
      copied.forEach(p => newDoc.addPage(p));

      const bytes = await newDoc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `trimmed_${Date.now()}.pdf`;
      document.getElementById('download-info').innerText = `Removed ${removedIndices.size} pages. New page count: ${keepIndices.length}.`;
    }

    // 5. EXTRACT PAGES
    async function runExtractPages() {
      const srcDoc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes);
      const total = srcDoc.getPageCount();
      const rangeStr = (document.getElementById('extract-range-input')?.value || '').trim();
      if (!rangeStr) throw new Error("Enter at least one page or range (e.g., 1-3, 5).");
      const indices = parsePageRanges(rangeStr, total);

      if (indices.length === 0) throw new Error("No valid pages selected.");

      updateProgress(50, `Extracting ${indices.length} pages...`);
      const newDoc = await PDFLib.PDFDocument.create();
      const copied = await newDoc.copyPages(srcDoc, indices);
      copied.forEach(p => newDoc.addPage(p));

      const bytes = await newDoc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `extracted_${Date.now()}.pdf`;
      document.getElementById('download-info').innerText = `Extracted ${indices.length} pages.`;
    }

    // 6. COMPRESS
    async function runCompress() {
      const level = document.querySelector('input[name="compress-level"]:checked')?.value || 'recommended';
      const origBytes = loadedFiles[0].bytes;
      const origSize = loadedFiles[0].size || origBytes.length;

      updateProgress(20, "Running lossless object-stream optimization...");
      let bestBytes = origBytes;
      let methodLabel = 'Original Kept (Already Optimal)';

      try {
        const cleanDoc = await PDFLib.PDFDocument.load(origBytes, { ignoreEncryption: false, updateMetadata: false });
        const losslessBytes = await cleanDoc.save({ useObjectStreams: true });
        if (losslessBytes.length < bestBytes.length) {
          bestBytes = losslessBytes;
          methodLabel = 'Lossless Stream Compaction';
        }
      } catch (e) {}

      if (level !== 'low') {
        let scale = 1.15;
        let quality = 0.65;
        if (level === 'extreme') { scale = 0.85; quality = 0.45; }

        updateProgress(40, "Evaluating JPEG stream re-encoding...");
        const pdf = await pdfjsLib.getDocument({ data: safePdfData(origBytes) }).promise;
        const newDoc = await PDFLib.PDFDocument.create();

        for (let i = 1; i <= pdf.numPages; i++) {
          updateProgress(40 + Math.floor((i / pdf.numPages) * 45), `Optimizing page ${i} of ${pdf.numPages}...`);
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;

          const imgBytes = dataUrlToBytes(canvas.toDataURL('image/jpeg', quality));
          releaseCanvas(canvas);
          const embeddedImg = await newDoc.embedJpg(imgBytes);
          const pdfPage = newDoc.addPage([viewport.width / scale, viewport.height / scale]);
          pdfPage.drawImage(embeddedImg, {
            x: 0,
            y: 0,
            width: viewport.width / scale,
            height: viewport.height / scale
          });
        }

        const rasterBytes = await newDoc.save({ useObjectStreams: true });
        if (rasterBytes.length < bestBytes.length) {
          bestBytes = rasterBytes;
          methodLabel = level === 'extreme' ? 'High Compression Downsample (Rasterized)' : 'Balanced Quality Downsample (Rasterized)';
        }
      }

      updateProgress(92, "Comparing smallest valid output...");
      if (methodLabel === 'Original Kept (Already Optimal)' || bestBytes.length >= origSize) throw new Error('No smaller PDF was produced. Keep your original file.');
      const verified = await PDFLib.PDFDocument.load(bestBytes);
      if (verified.getPageCount() !== loadedFiles[0].numPages) throw new Error('Output page count mismatch.');
      processedBlob = new Blob([bestBytes], { type: 'application/pdf' });
      const origBase = String(loadedFiles[0].name || 'document').replace(/\.pdf$/i, '');
      processedFilename = `compressed_${origBase}.pdf`;
      const savedPercent = ((1 - processedBlob.size / origSize) * 100).toFixed(2);
      const badgeText = `REDUCED BY ${savedPercent}% (${methodLabel})`;
      document.getElementById('download-info').innerHTML = `
        <span class="sticker-badge px-3 py-1 rounded bg-brand-lime text-black text-xs sm:text-sm font-black inline-block mb-2">${escapeXml(badgeText)}</span><br/>
        Original: ${formatBytes(origSize)} &rarr; Output: ${formatBytes(processedBlob.size)}
      `;
    }

    // 7. REPAIR
    async function runRepair() {
      updateProgress(35, "Inspecting PDF header, XRef table, and trailer...");
      const raw = loadedFiles[0].bytes;
      let doc = null;
      let wasTrimRepaired = false;

      try {
        doc = await PDFLib.PDFDocument.load(raw, {
          ignoreEncryption: false,
          updateMetadata: false
        });
      } catch (primaryErr) {
        // Attempt byte-level header/EOF repair without full-file JS string allocation
        const findAscii = (bytes, needle, fromLast = false) => {
          const n = needle.length;
          if (bytes.length < n) return -1;
          const codes = Array.from(needle, c => c.charCodeAt(0));
          if (fromLast) {
            for (let i = bytes.length - n; i >= 0; i--) {
              let ok = true;
              for (let j = 0; j < n; j++) if (bytes[i + j] !== codes[j]) { ok = false; break; }
              if (ok) return i;
            }
            return -1;
          }
          for (let i = 0; i <= bytes.length - n; i++) {
            let ok = true;
            for (let j = 0; j < n; j++) if (bytes[i + j] !== codes[j]) { ok = false; break; }
            if (ok) return i;
          }
          return -1;
        };
        const hdrIdx = findAscii(raw, '%PDF-', false);
        const eofIdx = findAscii(raw, '%%EOF', true);
        if (hdrIdx !== -1) {
          const endSlice = eofIdx > hdrIdx ? eofIdx + 5 : raw.length;
          const trimmed = raw.slice(hdrIdx, endSlice);
          try {
            doc = await PDFLib.PDFDocument.load(trimmed, { ignoreEncryption: false, updateMetadata: false });
            wasTrimRepaired = true;
          } catch (trimErr) {
            doc = null;
          }
        }
      }

      if (doc) {
        updateProgress(75, "Re-serializing valid object dictionaries...");
        const repairedBytes = await doc.save();
        processedBlob = new Blob([repairedBytes], { type: 'application/pdf' });
        processedFilename = `repaired_${loadedFiles[0].name}`;
        document.getElementById('download-info').innerText = wasTrimRepaired
          ? "Header/EOF markers trimmed and PDF re-serialized."
          : "Document parsed successfully with no corruption detected; re-saved cleanly.";
        return;
      }

      // Full fallback reconstruction via PDF.js tolerant parser
      updateProgress(55, "Header/XRef severely damaged — reconstructing pages cleanly via PDF.js...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(raw) }).promise;
      const rebuilt = await PDFLib.PDFDocument.create();
      for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(55 + Math.floor((i / pdf.numPages) * 35), `Recovering page ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const img = await rebuilt.embedPng(dataUrlToBytes(canvas.toDataURL('image/png')));
        const pg = rebuilt.addPage([vp.width / 1.5, vp.height / 1.5]);
        pg.drawImage(img, { x: 0, y: 0, width: vp.width / 1.5, height: vp.height / 1.5 });
      }
      const rebuiltBytes = await rebuilt.save();
      processedBlob = new Blob([rebuiltBytes], { type: 'application/pdf' });
      processedFilename = `repaired_${loadedFiles[0].name}`;
      document.getElementById('download-info').innerText = `Recovered ${pdf.numPages} page(s) from damaged PDF streams.`;
    }

    // 8. JPG TO PDF
    async function runJpgToPdf() {
      updateProgress(35, "Converting images to PDF pages...");
      const pdfDoc = await PDFLib.PDFDocument.create();
      const orient = document.getElementById('jpg-orient').value;
      const sizeMode = document.getElementById('jpg-size').value;
      const marginMode = document.getElementById('jpg-margin').value;

      const margin = marginMode === 'none' ? 0 : (marginMode === 'small' ? 20 : 40);

      for (let i = 0; i < loadedFiles.length; i++) {
        updateProgress(35 + Math.floor((i / loadedFiles.length) * 50), `Embedding image ${i + 1} of ${loadedFiles.length}...`);
        const item = loadedFiles[i];
        const mime = (item.file && item.file.type) || '';
        const name = (item.name || '').toLowerCase();
        const isPng = mime === 'image/png' || name.endsWith('.png');
        const isJpg = mime === 'image/jpeg' || mime === 'image/jpg' || name.endsWith('.jpg') || name.endsWith('.jpeg');

        let img;
        if (isPng) {
          try {
            img = await pdfDoc.embedPng(item.bytes);
          } catch (e) {
            const pngBytes = await imageBytesToPngBytes(item.bytes, mime || 'image/png');
            img = await pdfDoc.embedPng(pngBytes);
          }
        } else if (isJpg) {
          try {
            img = await pdfDoc.embedJpg(item.bytes);
          } catch (e) {
            const pngBytes = await imageBytesToPngBytes(item.bytes, mime || 'image/jpeg');
            img = await pdfDoc.embedPng(pngBytes);
          }
        } else {
          // WebP or other image format -> transcode to PNG
          const pngBytes = await imageBytesToPngBytes(item.bytes, mime || 'image/webp');
          img = await pdfDoc.embedPng(pngBytes);
        }

        let pageWidth = img.width + margin * 2;
        let pageHeight = img.height + margin * 2;

        if (sizeMode === 'a4') { pageWidth = 595.28; pageHeight = 841.89; }
        else if (sizeMode === 'letter') { pageWidth = 612.0; pageHeight = 792.0; }

        const wantLandscape = orient === 'landscape' || (orient === 'auto' && img.width > img.height);
        if (wantLandscape && pageWidth < pageHeight) {
          const temp = pageWidth; pageWidth = pageHeight; pageHeight = temp;
        } else if (orient === 'portrait' && pageWidth > pageHeight) {
          const temp = pageWidth; pageWidth = pageHeight; pageHeight = temp;
        }

        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        const availWidth = pageWidth - margin * 2;
        const availHeight = pageHeight - margin * 2;
        const scale = Math.min(availWidth / img.width, availHeight / img.height);
        const drawWidth = img.width * scale;
        const drawHeight = img.height * scale;
        const x = (pageWidth - drawWidth) / 2;
        const y = (pageHeight - drawHeight) / 2;

        page.drawImage(img, { x, y, width: drawWidth, height: drawHeight });
      }

      const bytes = await pdfDoc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `images_converted_${Date.now()}.pdf`;
      document.getElementById('download-info').innerText = `Compiled ${loadedFiles.length} image(s) into a multi-page PDF.`;
    }

    // 9. PDF TO JPG
    async function runPdfToJpg() {
      const format = document.getElementById('pdf2jpg-format').value;
      const scale = Number(document.getElementById('pdf2jpg-scale').value) / 72;
      const isPng = format === 'image/png';
      const ext = isPng ? 'png' : 'jpg';

      updateProgress(30, "Rendering PDF pages to canvas...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      const total = pdf.numPages;

      if (total === 1) {
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (!isPng) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport }).promise;

        const blob = await new Promise(r => canvas.toBlob(r, format, 0.92));
        processedBlob = blob;
        processedFilename = `page_1.${ext}`;
        document.getElementById('download-info').innerText = `Extracted high resolution ${ext.toUpperCase()} image.`;
      } else {
        const zip = new JSZip();
        for (let i = 1; i <= total; i++) {
          updateProgress(30 + Math.floor((i / total) * 60), `Rendering page ${i} of ${total}...`);
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          if (!isPng) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          await page.render({ canvasContext: ctx, viewport }).promise;

          const dataUrl = canvas.toDataURL(format, 0.92);
          const base64Data = dataUrl.split(',')[1];
          zip.file(`page_${i}.${ext}`, base64Data, { base64: true });
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        processedBlob = zipBlob;
        processedFilename = `pdf_images_${Date.now()}.zip`;
        document.getElementById('download-info').innerText = `Extracted ${total} pages as images bundled in a ZIP archive.`;
      }
    }

    // 10. HTML TO PDF
    async function runHtmlToPdf() {
      updateProgress(35, "Rasterizing isolated HTML document...");
      const rawHtml = document.getElementById('html-source-input')?.value || '<h1 style="color:#000;font-size:24px;">PDFZen HTML Document</h1><p>Rendered directly in client RAM.</p>';
      const frame = document.getElementById('html-render-frame');
      let targetEl = frame?.contentDocument?.getElementById('html-render-preview');
      let tempContainer = null;

      if (!targetEl || !targetEl.offsetWidth) {
        tempContainer = document.createElement('div');
        tempContainer.style.cssText = 'position:fixed;left:-9999px;top:0;width:760px;padding:24px;background:#ffffff;color:#000000;font-family:Arial,sans-serif;';
        tempContainer.innerHTML = sanitizeHtmlForPreview(rawHtml);
        document.body.appendChild(tempContainer);
        targetEl = tempContainer;
      }

      let canvas;
      try {
        canvas = await html2canvas(targetEl, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff'
        });
      } finally {
        if (tempContainer) tempContainer.remove();
      }

      updateProgress(75, "Paginating A4 PDF document...");
      const pdfDoc = await PDFLib.PDFDocument.create();
      const pageW = 595.28, pageH = 841.89, margin = 20;
      const drawW = pageW - margin * 2;
      const maxDrawH = pageH - margin * 2;

      if (!canvas || canvas.width < 2 || canvas.height < 2) {
        throw new Error('The document could not be rendered. No PDF was generated.');
      }

      // Slice tall canvases cleanly across multiple A4 pages instead of shrinking onto 1 page
      const pxPerPt = canvas.width / drawW;
      const slicePxH = Math.max(100, Math.floor(maxDrawH * pxPerPt));
      for (let sy = 0; sy < canvas.height; sy += slicePxH) {
        const sh = Math.min(slicePxH, canvas.height - sy);
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = sh;
        const sctx = sliceCanvas.getContext('2d');
        sctx.fillStyle = '#ffffff';
        sctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        sctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);

        const imgBytes = dataUrlToBytes(sliceCanvas.toDataURL('image/png'));
        const img = await pdfDoc.embedPng(imgBytes);
        const pg = pdfDoc.addPage([pageW, pageH]);
        const drawH = (sh / canvas.width) * drawW;
        pg.drawImage(img, {
          x: margin,
          y: pageH - drawH - margin,
          width: drawW,
          height: drawH
        });
      }

      const bytes = await pdfDoc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `rendered_${Date.now()}.pdf`;
      document.getElementById('download-info').innerText = `Successfully compiled HTML to ${pdfDoc.getPageCount()}-page PDF.`;
    }

    let currentOcrText = "";

    window.copyOcrText = async function() {
      if (!currentOcrText) return;
      try {
        await navigator.clipboard.writeText(currentOcrText);
        showToast('Copied text to clipboard!', 'success');
      } catch (err) {
        const textarea = document.createElement('textarea');
        textarea.value = currentOcrText;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('Copied text to clipboard!', 'success');
      }
    };

    // 11. OCR TEXT
    async function runOcr() {
      updateProgress(40, "Extracting text layers...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      let fullText = "";

      const blankPages = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(40 + Math.floor((i / pdf.numPages) * 50), `Extracting text from page ${i}...`);
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        if (!pageText.trim()) blankPages.push(i);
        fullText += `--- PAGE ${i} ---\n\n${pageText}\n\n`;
      }
      const total = pdf.numPages;
      await pdf.destroy();
      if (blankPages.length === total) throw new Error('No selectable text found. Scanned pages need OCR.');
      currentOcrText = fullText;
      processedBlob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
      processedFilename = `extracted_text_${Date.now()}.txt`;
      document.getElementById('download-info').innerHTML = `
        <span class="block mb-2 font-black uppercase">Text layer only. ${blankPages.length ? `No text on pages ${blankPages.join(', ')}` : `Read ${total} pages`}</span>
        <button type="button" aria-label="Copy extracted text to clipboard" onclick="copyOcrText()" class="btn-boxy px-4 py-2 bg-brand-yellow text-black text-xs font-black">
          Copy Text to Clipboard
        </button>
      `;
    }

    async function createOpenXmlDocxBlob(bodyXml, options = {}) {
      const zip = new JSZip();
      const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

      const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

      const isLandscape = options.orientation === 'landscape';
      let w = options.pageSize === 'letter' ? 12240 : 11906;
      let h = options.pageSize === 'letter' ? 15840 : 16838;
      if (isLandscape) {
        const tmp = w; w = h; h = tmp;
      }
      const pgSzXml = `<w:pgSz w:w="${w}" w:h="${h}"${isLandscape ? ' w:orient="landscape"' : ''}/>`;

      const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      ${pgSzXml}
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

      zip.file("[Content_Types].xml", contentTypesXml);
      zip.file("_rels/.rels", relsXml);
      zip.file("word/document.xml", docXml);

      return await zip.generateAsync({
        type: 'blob',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      });
    }

    function colToLetter(col) {
      let temp, letter = '';
      while (col > 0) {
        temp = (col - 1) % 26;
        letter = String.fromCharCode(65 + temp) + letter;
        col = Math.floor((col - temp - 1) / 26);
      }
      return letter || 'A';
    }

    async function createOpenXmlPptxBlob(slidesData, options = {}) {
      const zip = new JSZip();
      const numSlides = Math.max(1, slidesData.length);
      const isWidescreen = options.aspectRatio !== '4:3';
      const theme = options.theme || 'minimal';
      const isDark = theme === 'dark';
      const isBoxy = theme === 'boxy';
      const slideW = isWidescreen ? 12192000 : 9144000;
      const slideH = 6858000;

      let slideOverrides = '';
      let slideIdList = '';
      let slideRels = '';

      for (let i = 1; i <= numSlides; i++) {
        slideOverrides += `  <Override PartName="/ppt/slides/slide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>\n`;
        slideIdList += `    <p:sldId id="${255 + i}" r:id="rId${i}"/>\n`;
        slideRels += `  <Relationship Id="rId${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i}.xml"/>\n`;
      }

      const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
${slideOverrides}</Types>`;

      const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;

      const presentationXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldIdLst>
${slideIdList}  </p:sldIdLst>
  <p:sldSz cx="${slideW}" cy="${slideH}" type="custom"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

      const presRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${slideRels}</Relationships>`;

      zip.file("[Content_Types].xml", contentTypesXml);
      zip.file("_rels/.rels", relsXml);
      zip.file("ppt/presentation.xml", presentationXml);
      zip.file("ppt/_rels/presentation.xml.rels", presRelsXml);

      for (let i = 1; i <= numSlides; i++) {
        const slide = slidesData[i - 1] || { text: `Slide ${i}`, imageBytes: null };

        if (slide.imageBytes) {
          zip.file(`ppt/media/image${i}.png`, slide.imageBytes);
        }

        const slideRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${slide.imageBytes ? `<Relationship Id="rIdImg1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${i}.png"/>` : ''}
</Relationships>`;
        zip.file(`ppt/slides/_rels/slide${i}.xml.rels`, slideRelsXml);

        const imgW = Number(slide.imageWidth) || slideW;
        const imgH = Number(slide.imageHeight) || slideH;
        const fitScale = Math.min(slideW / imgW, slideH / imgH);
        const picW = Math.max(1, Math.round(imgW * fitScale));
        const picH = Math.max(1, Math.round(imgH * fitScale));
        const picX = Math.round((slideW - picW) / 2);
        const picY = Math.round((slideH - picH) / 2);
        const picXml = slide.imageBytes ? `
      <p:pic>
        <p:nvPicPr>
          <p:cNvPr id="2" name="Slide ${i} Visual Layer"/>
          <p:cNvPicPr>
            <a:picLocks noChangeAspect="1"/>
          </p:cNvPicPr>
          <p:nvPr/>
        </p:nvPicPr>
        <p:blipFill>
          <a:blip r:embed="rIdImg1"/>
          <a:stretch>
            <a:fillRect/>
          </a:stretch>
        </p:blipFill>
        <p:spPr>
          <a:xfrm>
            <a:off x="${picX}" y="${picY}"/>
            <a:ext cx="${picW}" cy="${picH}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
        </p:spPr>
      </p:pic>` : '';

        const bgShapeXml = !slide.imageBytes ? `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="100${i}" name="Background Shape ${i}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="0" y="0"/>
            <a:ext cx="${slideW}" cy="${slideH}"/>
          </a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${isDark ? '141724' : (isBoxy ? 'FAF5EE' : 'FFFFFF')}"/>
          </a:solidFill>
        </p:spPr>
      </p:sp>` : '';

        const textColor = isDark ? 'F8FAFC' : '0F172A';
        const rawText = slide.text || '';
        const paragraphs = rawText.split('\n').filter(Boolean);
        const fillAlpha = slide.imageBytes ? '<a:alpha val="0"/>' : '';
        const pTags = (paragraphs.length > 0 ? paragraphs : [rawText || `Slide ${i}`]).map(para => `
          <a:p>
            <a:pPr algn="l"/>
            <a:r>
              <a:rPr lang="en-US" sz="${slide.imageBytes ? '1200' : '1800'}" b="1">
                <a:solidFill>
                  <a:srgbClr val="${textColor}">${fillAlpha}</a:srgbClr>
                </a:solidFill>
              </a:rPr>
              <a:t>${escapeXml(para)}</a:t>
            </a:r>
          </a:p>`).join('');

        const textXml = rawText ? `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${i + 10}" name="Text Shape ${i}"/>
          <p:cNvSpPr txBox="1"/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="457200" y="457200"/>
            <a:ext cx="${slideW - 914400}" cy="${slideH - 914400}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:noFill/>
        </p:spPr>
        <p:txBody>
          <a:bodyPr rtlCol="0" anchor="t"/>
          <a:lstStyle/>
          ${pTags}
        </p:txBody>
      </p:sp>` : '';

        const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
      ${bgShapeXml}
      ${picXml}
      ${textXml}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr>
    <a:masterClrMapping/>
  </p:clrMapOvr>
</p:sld>`;
        zip.file(`ppt/slides/slide${i}.xml`, slideXml);
      }

      return await zip.generateAsync({
        type: 'blob',
        mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      });
    }

    async function createOpenXmlXlsxBlob(sheetRows, options = {}) {
      const zip = new JSZip();

      const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

      const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

      const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Sheet1" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

      const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`;

      let rowsXml = '';
      const inferNumbers = options.inferNumbers === true;
      (sheetRows || []).forEach((row, rIdx) => {
        const rowNum = rIdx + 1;
        let cellsXml = '';
        (row || []).forEach((cellVal, cIdx) => {
          const colRef = colToLetter(cIdx + 1);
          const cellRef = `${colRef}${rowNum}`;
          const rawStr = String(cellVal ?? '');
          const isExplicitNum = typeof cellVal === 'number' && Number.isFinite(cellVal);
          const trimmed = rawStr.trim();
          const safeInferredNum = inferNumbers && /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed) && !/\.\d*0$/.test(trimmed) && trimmed.replace(/[^0-9]/g, '').length <= 15 && Number.isFinite(Number(trimmed));
          if (isExplicitNum || safeInferredNum) {
            cellsXml += `<c r="${cellRef}"><v>${isExplicitNum ? cellVal : trimmed}</v></c>`;
          } else {
            cellsXml += `<c r="${cellRef}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(rawStr)}</t></is></c>`;
          }
        });
        rowsXml += `<row r="${rowNum}">${cellsXml}</row>\n`;
      });

      const worksheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
${rowsXml}  </sheetData>
</worksheet>`;

      zip.file("[Content_Types].xml", contentTypesXml);
      zip.file("_rels/.rels", relsXml);
      zip.file("xl/workbook.xml", workbookXml);
      zip.file("xl/_rels/workbook.xml.rels", wbRelsXml);
      zip.file("xl/worksheets/sheet1.xml", worksheetXml);

      return await zip.generateAsync({
        type: 'blob',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
    }

    // 12. PDF TO WORD
    async function runPdfToWord() {
      updateProgress(40, "Parsing layout blocks, headings, and paragraphs...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      const layoutMod = (typeof window !== 'undefined' && window.KitPdfTextLayout) ? window.KitPdfTextLayout : null;
      let bodyXml = "";
      let totalBlocks = 0;

      for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(40 + Math.floor((i / pdf.numPages) * 45), `Extracting structured layout from page ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();

        bodyXml += `
          <w:p>
            <w:pPr>
              <w:spacing w:before="240" w:after="120"/>
            </w:pPr>
            <w:r>
              <w:rPr>
                <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
                <w:b/>
                <w:sz w:val="28"/>
                <w:color w:val="0F172A"/>
              </w:rPr>
              <w:t xml:space="preserve">Page ${i}</w:t>
            </w:r>
          </w:p>
        `;

        if (layoutMod && typeof layoutMod.reconstructPdfPageLayout === 'function') {
          const layout = layoutMod.reconstructPdfPageLayout(textContent.items || [], { styles: textContent.styles });
          totalBlocks += layout.blocks.length;
          for (const blk of layout.blocks) {
            if (blk.type === 'h1' || blk.type === 'h2' || blk.type === 'h3') {
              const sz = blk.type === 'h1' ? 32 : (blk.type === 'h2' ? 28 : 24);
              bodyXml += `<w:p><w:pPr><w:spacing w:before="180" w:after="100" w:line="260" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${escapeXml(blk.text)}</w:t></w:r></w:p>`;
            } else if (blk.type === 'ul' || blk.type === 'ol') {
              blk.items.forEach((it, idx) => {
                const prefix = blk.type === 'ol' ? `${idx + 1}. ` : '• ';
                bodyXml += `<w:p><w:pPr><w:ind w:left="360"/><w:spacing w:before="0" w:after="80"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(prefix + it)}</w:t></w:r></w:p>`;
              });
            } else if (blk.type === 'pre') {
              blk.text.split('\n').forEach(ln => {
                bodyXml += `<w:p><w:pPr><w:spacing w:before="0" w:after="40"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/><w:sz w:val="19"/></w:rPr><w:t xml:space="preserve">${escapeXml(ln)}</w:t></w:r></w:p>`;
              });
            } else if (blk.type === 'table') {
              blk.rows.forEach(r => {
                bodyXml += `<w:p><w:pPr><w:spacing w:before="0" w:after="60"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${escapeXml(r.join('\t'))}</w:t></w:r></w:p>`;
              });
            } else {
              bodyXml += `<w:p><w:pPr><w:spacing w:before="0" w:after="140" w:line="260" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(blk.text)}</w:t></w:r></w:p>`;
            }
          }
        } else {
          const items = (textContent.items || []).filter(it => (it.str || '').trim());
          const fallbackText = items.map(it => it.str).join(' ').trim();
          if (fallbackText) {
            totalBlocks++;
            bodyXml += `<w:p><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(fallbackText)}</w:t></w:r></w:p>`;
          }
        }
      }

      if (totalBlocks === 0) {
        throw new Error('No extractable text layer found in this PDF. Scanned image-only PDFs require OCR (not yet bundled offline).');
      }

      updateProgress(90, "Assembling authentic OpenXML Word document...");
      processedBlob = await createOpenXmlDocxBlob(bodyXml);
      processedFilename = `${loadedFiles[0].name.replace(/\.pdf$/i, '')}.docx`;
      document.getElementById('download-info').innerText = "Successfully generated structured OpenXML Word (.docx) document.";
    }

    // 13. ROTATE
    async function runRotate() {
      const angle = parseInt(document.getElementById('selected-rotate-angle').value);
      updateProgress(50, `Rotating all pages by ${angle}°...`);

      const doc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes);
      const pages = doc.getPages();

      pages.forEach(page => {
        const currentRot = page.getRotation().angle;
        page.setRotation(PDFLib.degrees((currentRot + angle) % 360));
      });

      const bytes = await doc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `rotated_${loadedFiles[0].name}`;
      document.getElementById('download-info').innerText = `Rotated ${pages.length} pages by ${angle} degrees.`;
    }

    // 14. PAGE NUMBERS
    async function runPageNumbers() {
      updateProgress(40, "Stamping formatted page numbers...");
      const doc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes);
      const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;

      const format = document.getElementById('pgnum-format').value;
      const pos = document.getElementById('pgnum-pos').value;
      const startEl = document.getElementById('pgnum-start');
      if (startEl && !startEl.checkValidity()) {
        throw new Error('Starting page number must be a valid non-negative integer.');
      }
      const rawStartNum = startEl ? startEl.valueAsNumber : 1;
      if (!Number.isInteger(rawStartNum) || rawStartNum < 1) {
        throw new Error('Starting page number must be an integer >= 1.');
      }
      const startNum = rawStartNum;
      const displayTotal = startNum + total - 1;
      const size = parseInt(document.getElementById('pgnum-size').value, 10) || 11;

      for (let i = 0; i < total; i++) {
        const page = pages[i];
        const num = startNum + i;
        let text = "";
        if (format === 'n-of-total') text = `Page ${num} of ${displayTotal}`;
        else if (format === 'slash') text = `${num} / ${displayTotal}`;
        else text = `${num}`;
        text = sanitizeWinAnsi(text, false);

        const textWidth = font.widthOfTextAtSize(text, size);
        const box = page.getCropBox() || page.getMediaBox() || { x: 0, y: 0, ...page.getSize() };
        const bx = box.x || 0;
        const by = box.y || 0;
        const bw = box.width || page.getSize().width;
        const bh = box.height || page.getSize().height;
        const rot = (((page.getRotation()?.angle || 0) % 360) + 360) % 360;
        const isSideways = rot === 90 || rot === 270;
        const visW = isSideways ? bh : bw;
        const visH = isSideways ? bw : bh;

        let vx = visW - textWidth - 30;
        let vy = 25;
        if (pos.includes('left')) vx = 30;
        else if (pos.includes('center')) vx = (visW - textWidth) / 2;
        if (pos.includes('top')) vy = visH - 30;

        let x = bx + vx;
        let y = by + vy;
        let drawRot = 0;
        if (rot === 90) {
          x = bx + bw - vy;
          y = by + vx;
          drawRot = 90;
        } else if (rot === 180) {
          x = bx + bw - vx;
          y = by + bh - vy;
          drawRot = 180;
        } else if (rot === 270) {
          x = bx + vy;
          y = by + bh - vx;
          drawRot = 270;
        }

        page.drawText(text, {
          x, y,
          size,
          font,
          rotate: PDFLib.degrees(drawRot),
          color: PDFLib.rgb(0.1, 0.1, 0.1)
        });
      }

      const bytes = await doc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `numbered_${loadedFiles[0].name}`;
      document.getElementById('download-info').innerText = `Stamped page numbers across all ${total} pages.`;
    }

    // 15. WATERMARK
    async function runWatermark() {
      const rawWatermark = document.getElementById('watermark-text').value.trim();
      if (!rawWatermark) throw new Error('Enter watermark text before applying.');
      warnWinAnsiLossIfAny(rawWatermark, 'Watermark');
      const text = sanitizeWinAnsi(rawWatermark, false);
      const opacity = parseFloat(document.getElementById('watermark-opacity').value);
      const angle = parseFloat(document.getElementById('watermark-angle').value);
      const size = parseFloat(document.getElementById('watermark-size').value);

      updateProgress(45, "Stamping watermark across document...");
      const doc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes);
      const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const pages = doc.getPages();

      pages.forEach(page => {
        const box = page.getCropBox() || page.getMediaBox() || { x: 0, y: 0, ...page.getSize() };
        const textWidth = font.widthOfTextAtSize(text, size);
        const textHeight = size * 0.72;
        const rad = (angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const cx = (box.x || 0) + (box.width || page.getSize().width) / 2;
        const cy = (box.y || 0) + (box.height || page.getSize().height) / 2;
        const x = cx - (textWidth / 2) * cos + (textHeight / 2) * sin;
        const y = cy - (textWidth / 2) * sin - (textHeight / 2) * cos;

        page.drawText(text, {
          x,
          y,
          size: size,
          font: font,
          color: PDFLib.rgb(0.9, 0.2, 0.4),
          opacity: opacity,
          rotate: PDFLib.degrees(angle)
        });
      });

      const bytes = await doc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `watermarked_${loadedFiles[0].name}`;
      document.getElementById('download-info').innerText = `Stamped "${text}" watermark across ${pages.length} pages.`;
    }

    // 16. PROTECT
    async function runProtect() {
      const pass = document.getElementById('protect-pass').value;
      const confirm = document.getElementById('protect-pass-confirm').value;
      const mode = document.getElementById('protect-mode')?.value || 'encrypt';
      const allowPrint = document.getElementById('protect-allow-print')?.checked !== false;
      const allowCopy = document.getElementById('protect-allow-copy')?.checked === true;

      if (!pass) throw new Error("Password cannot be blank.");
      if (pass !== confirm) throw new Error("Passwords do not match.");
      if (!window.PdfSecurity) throw new Error("PDF encryption module is not loaded yet.");

      updateProgress(35, "Sanitizing tracking metadata & author tags...");
      const doc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes, { ignoreEncryption: false });

      doc.setTitle('');
      doc.setAuthor('');
      doc.setSubject('');
      doc.setKeywords([]);
      doc.setProducer('PDFZen Privacy Shield');
      doc.setCreator('PDFZen Client-Side Security Suite');
      doc.setCreationDate(new Date(0));
      doc.setModificationDate(new Date(0));

      if (mode === 'confidential') {
        updateProgress(55, "Stamping confidential headers...");
        const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        const pages = doc.getPages();
        pages.forEach((page, i) => {
          const { width, height } = page.getSize();
          page.drawRectangle({
            x: 0,
            y: height - 20,
            width: width,
            height: 20,
            color: PDFLib.rgb(0.95, 0.95, 0.95),
            borderColor: PDFLib.rgb(0.8, 0.8, 0.8),
            borderWidth: 1
          });
          const protectHeader = sanitizeWinAnsi(`SECURE & CONFIDENTIAL DOCUMENT — PROTECTED (P. ${i + 1}/${pages.length})`, false);
          page.drawText(protectHeader, {
            x: 16,
            y: height - 14,
            size: 8,
            font: font,
            color: PDFLib.rgb(0.3, 0.3, 0.35)
          });
        });
      }

      updateProgress(78, "Encrypting PDF streams & strings (ISO 32000-1 RC4-128)...");
      const flatBytes = await doc.save({ useObjectStreams: false });
      const encryptedBytes = await window.PdfSecurity.encryptPdfWithPdfLib(flatBytes, {
        userPassword: pass,
        ownerPassword: pass,
        allowPrint,
        allowCopy,
        allowModify: allowCopy
      }, PDFLib);

      processedBlob = new Blob([encryptedBytes], { type: 'application/pdf' });
      processedFilename = `protected_${loadedFiles[0].name}`;
      document.getElementById('download-info').innerHTML = `
        <span class="sticker-badge px-3 py-1 rounded bg-brand-lime text-black text-xs font-black uppercase inline-block mb-2">RC4-128 ENCRYPTED</span><br/>
        Password-locked in local browser RAM (Print: ${allowPrint ? 'Allowed' : 'Blocked'}, Copy: ${allowCopy ? 'Allowed' : 'Blocked'}).
      `;
    }

    // 17. UNLOCK
    async function runUnlock() {
      const pass = document.getElementById('unlock-pass').value;
      updateProgress(30, "Testing PDF encryption status...");

      let isEncrypted = false;
      let pdf;

      // Step 1: Check if the file is encrypted
      try {
        pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      } catch (err) {
        if (err.name === 'PasswordException' || String(err).toLowerCase().includes('password')) {
          isEncrypted = true;
        } else {
          throw err;
        }
      }

      if (isEncrypted) {
        if (!pass) {
          throw new Error("This document is password-protected. Please enter the password above to unlock.");
        }
        updateProgress(50, "Authenticating decryption key...");
        try {
          // pdfjsLib.getDocument({ data: loadedFiles[0].bytes, password: pass })
          pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes), password: pass }).promise;
        } catch (err) {
          if (err.name === 'PasswordException' || String(err).toLowerCase().includes('password')) {
            throw new Error("Incorrect password. Please verify the password and try again.");
          }
          throw err;
        }
      } else {
        // Document is not encrypted: save directly with PDF-Lib to preserve 100% vector fidelity
        updateProgress(75, "Sanitizing permissions & re-saving unencrypted vector document...");
        const doc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes, { ignoreEncryption: false });
        const bytes = await doc.save();
        processedBlob = new Blob([bytes], { type: 'application/pdf' });
        processedFilename = `unlocked_${loadedFiles[0].name}`;
        document.getElementById('download-info').innerText = "Document was already unencrypted. Clean unrestricted PDF compiled with full vector quality.";
        return;
      }

      // Step 2: Now reconstruct clean unlocked PDF from authenticated decrypted instance
      updateProgress(65, `Rendering ${pdf.numPages} unlocked pages...`);
      const newDoc = await PDFLib.PDFDocument.create();

      for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(65 + Math.floor((i / pdf.numPages) * 30), `Decoupling page ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 });

        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        const imgDataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const imgBytes = dataUrlToBytes(imgDataUrl);
        const embeddedImg = await newDoc.embedJpg(imgBytes);

        const pdfPage = newDoc.addPage([viewport.width / 2.0, viewport.height / 2.0]);
        pdfPage.drawImage(embeddedImg, {
          x: 0,
          y: 0,
          width: viewport.width / 2.0,
          height: viewport.height / 2.0
        });
      }

      const bytes = await newDoc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `unlocked_${loadedFiles[0].name}`;
      document.getElementById('download-info').innerText = "Password verified! Successfully decrypted and produced unrestricted PDF.";
    }

    // 18. SIGN
    async function runSign() {
      if (!sigPadCanvas) {
        sigPadCanvas = window.sigPadCanvas = document.getElementById('sig-canvas');
        if (sigPadCanvas) sigPadCtx = window.sigPadCtx = sigPadCanvas.getContext('2d');
      }
      if (!sigPadCanvas) throw new Error("Signature pad not initialized.");
      if (!isSignatureDirty) throw new Error("Please draw your signature on the pad first.");

      updateProgress(40, "Encoding electronic signature...");
      const sigDataUrl = sigPadCanvas.toDataURL('image/png');
      const sigBytes = dataUrlToBytes(sigDataUrl);

      const doc = await PDFLib.PDFDocument.load(safePdfData(loadedFiles[0].bytes));
      const sigImg = await doc.embedPng(sigBytes);

      const pageTarget = document.getElementById('sig-page-select').value;
      const posTarget = document.getElementById('sig-pos-select').value;
      const pages = doc.getPages();

      let targetPages = [];
      if (pageTarget === 'last') targetPages = [pages[pages.length - 1]];
      else if (pageTarget === 'first') targetPages = [pages[0]];
      else targetPages = pages;

      const sigWidth = 150;
      const sigHeight = (sigImg.height / sigImg.width) * sigWidth;

      targetPages.forEach(page => {
        const { width, height } = page.getSize();
        let x = width - sigWidth - 40;
        let y = 40;

        if (posTarget === 'bottom-left') x = 40;
        else if (posTarget === 'bottom-center') x = (width - sigWidth) / 2;

        page.drawImage(sigImg, { x, y, width: sigWidth, height: sigHeight });
      });

      const bytes = await doc.save();
      processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = `signed_${loadedFiles[0].name}`;
      document.getElementById('download-info').innerText = "Signature stamped permanently onto document.";
    }

    // 19. EDIT ANNOTATOR
    async function runEdit() {
      updateProgress(35, "Compiling multi-page annotations onto vector PDF...");
      if (annotatorCanvas && annotDirtyPages.has(annotCurrentPage)) {
        annotPagesData[annotCurrentPage] = annotatorCanvas.toDataURL('image/png');
      }

      const doc = await PDFLib.PDFDocument.load(safePdfData(loadedFiles[0].bytes));
      const pages = doc.getPages();
      let annotatedCount = 0;
      const failedPages = [];

      for (let i = 0; i < pages.length; i++) {
        const pageNum = i + 1;
        if (!annotDirtyPages.has(pageNum)) continue;
        const pageDataUrl = annotPagesData[pageNum];
        if (!pageDataUrl) {
          failedPages.push(pageNum);
          continue;
        }
        const annotBytes = dataUrlToBytes(pageDataUrl);
        if (!annotBytes || annotBytes.length === 0) {
          failedPages.push(pageNum);
          continue;
        }
        try {
          const annotImg = await doc.embedPng(annotBytes);
          const { width, height } = pages[i].getSize();
          pages[i].drawImage(annotImg, { x: 0, y: 0, width, height });
          annotatedCount++;
        } catch (err) {
          console.error("Failed embedding annotation for page", pageNum, err);
          failedPages.push(pageNum);
        }
      }
      if (failedPages.length > 0) {
        throw new Error(`Annotations could not be saved on page(s): ${failedPages.join(', ')}. Your original document has not been changed.`);
      }

      updateProgress(85, "Serializing annotated document...");
      const bytes = await doc.save();
      processedBlob = window.processedBlob = new Blob([bytes], { type: 'application/pdf' });
      processedFilename = window.processedFilename = `edited_${loadedFiles[0].name}`;
      document.getElementById('download-info').innerText = annotatedCount > 0
        ? `Applied annotations across ${annotatedCount} page(s) successfully.`
        : "Document saved with vector layout preserved.";
    }

    // 20. PDF TO POWERPOINT
    async function runPdfToPptx() {
      updateProgress(20, "Analyzing presentation layout via PDF.js...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      const aspectRatio = document.getElementById('pptx-aspect-ratio')?.value || '16:9';
      const theme = document.getElementById('pptx-theme')?.value || 'minimal';
      const slidesData = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(20 + Math.floor((i / pdf.numPages) * 65), `Rendering slide ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const slideText = textContent.items.map(it => it.str).join(' ').trim();

        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        const pngBlob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        const imgW = canvas.width;
        const imgH = canvas.height;
        releaseCanvas(canvas);
        const pngBuf = await pngBlob.arrayBuffer();

        slidesData.push({
          text: slideText,
          imageBytes: new Uint8Array(pngBuf),
          imageWidth: imgW,
          imageHeight: imgH
        });
      }

      updateProgress(90, "Packaging OpenXML PowerPoint visual slides...");
      processedBlob = await createOpenXmlPptxBlob(slidesData, { aspectRatio, theme });
      const baseName = loadedFiles[0].name.replace(/\.pdf$/i, '');
      processedFilename = `${baseName}.pptx`;
      document.getElementById('download-info').innerText = `Created PowerPoint (.pptx) with ${slidesData.length} visual-image slide(s) preserving aspect ratio. Extracted text is placed in a hidden layer for search; native editable shapes/charts are not reconstructed.`;
    }

    // 21. PDF TO EXCEL
    async function runPdfToExcel() {
      updateProgress(25, "Extracting coordinate text layers from PDF...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      const allRows = [];
      const sensitivity = parseFloat(document.getElementById('excel-sensitivity')?.value || '4');

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        updateProgress(25 + Math.floor((pageNum / pdf.numPages) * 55), `Analyzing tabular rows on page ${pageNum}...`);
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const items = textContent.items;
        if (!items || items.length === 0) continue;

        const lineBuckets = [];
        const sortedItems = [...items].sort((a, b) => b.transform[5] - a.transform[5]);

        for (const item of sortedItems) {
          const text = (item.str || '').trim();
          if (!text) continue;
          const x = item.transform[4];
          const y = item.transform[5];
          let matchedBucket = lineBuckets.find(b => Math.abs(b.y - y) <= sensitivity);
          if (!matchedBucket) {
            matchedBucket = { y, items: [] };
            lineBuckets.push(matchedBucket);
          }
          matchedBucket.items.push({ x, text, width: item.width || 0 });
        }

        lineBuckets.sort((a, b) => b.y - a.y);

        for (const bucket of lineBuckets) {
          bucket.items.sort((a, b) => a.x - b.x);
          const rowCells = [];
          let currentCell = '';
          let prevX = null;
          let prevW = 0;

          for (const it of bucket.items) {
            if (prevX === null) {
              currentCell = it.text;
            } else {
              const gap = it.x - (prevX + prevW);
              if (gap > 12) {
                rowCells.push(currentCell);
                currentCell = it.text;
              } else {
                currentCell += ' ' + it.text;
              }
            }
            prevX = it.x;
            prevW = it.width || 0;
          }
          if (currentCell) rowCells.push(currentCell);
          if (rowCells.length > 0) allRows.push(rowCells);
        }
      }

      if (allRows.length === 0) {
        throw new Error('No extractable text/table rows found in this PDF. Scanned documents require OCR.');
      }

      const exportFmt = document.getElementById('excel-output-format')?.value || 'xlsx';
      const baseName = loadedFiles[0].name.replace(/\.pdf$/i, '');

      if (exportFmt === 'csv') {
        updateProgress(90, "Assembling CSV spreadsheet...");
        const csvContent = allRows.map(r => 
          r.map(c => {
            const str = String(c ?? '');
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
              return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
          }).join(',')
        ).join('\r\n');
        processedBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
        processedFilename = `${baseName}.csv`;
      } else {
        updateProgress(90, "Packaging genuine OpenXML Excel (.xlsx)...");
        processedBlob = await createOpenXmlXlsxBlob(allRows);
        processedFilename = `${baseName}.xlsx`;
      }

      document.getElementById('download-info').innerText = `Extracted ${allRows.length} tabular rows from PDF into ${processedFilename}.`;
    }

    // 22. COMPARE PDF DIFF
    async function runComparePdf() {
      if (loadedFiles.length !== 2) {
        throw new Error("Please upload exactly two PDF versions (Original and Modified) to run comparison diff.");
      }
      const scope = document.getElementById('compare-scope')?.value || 'all';
      const mode = document.getElementById('compare-mode')?.value || 'side-by-side';

      updateProgress(20, "Loading both document revisions in client RAM...");
      const pdf1 = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      const pdf2 = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[1].bytes) }).promise;
      const totalPages = Math.max(pdf1.numPages, pdf2.numPages);
      const maxPages = scope === 'first' ? 1 : totalPages;

      updateProgress(35, `Comparing ${maxPages} page(s) [Mode: ${mode.toUpperCase()}]...`);
      const newDoc = await PDFLib.PDFDocument.create();

      for (let p = 1; p <= maxPages; p++) {
        updateProgress(35 + Math.floor((p / maxPages) * 50), `Diffing page ${p} of ${maxPages}...`);
        
        let c1 = null, c2 = null;
        let text1 = '', text2 = '';

        if (p <= pdf1.numPages) {
          const pg1 = await pdf1.getPage(p);
          const vp1 = pg1.getViewport({ scale: 1.2 });
          c1 = document.createElement('canvas');
          c1.width = vp1.width; c1.height = vp1.height;
          const ctx1 = c1.getContext('2d');
          ctx1.fillStyle = '#ffffff'; ctx1.fillRect(0, 0, c1.width, c1.height);
          await pg1.render({ canvasContext: ctx1, viewport: vp1 }).promise;
          const tc1 = await pg1.getTextContent();
          text1 = tc1.items.map(it => it.str).join(' ');
        }

        if (p <= pdf2.numPages) {
          const pg2 = await pdf2.getPage(p);
          const vp2 = pg2.getViewport({ scale: 1.2 });
          c2 = document.createElement('canvas');
          c2.width = vp2.width; c2.height = vp2.height;
          const ctx2 = c2.getContext('2d');
          ctx2.fillStyle = '#ffffff'; ctx2.fillRect(0, 0, c2.width, c2.height);
          await pg2.render({ canvasContext: ctx2, viewport: vp2 }).promise;
          const tc2 = await pg2.getTextContent();
          text2 = tc2.items.map(it => it.str).join(' ');
        }

        let compW, compH, compCanvas, compCtx;

        if (mode === 'overlay') {
          compW = Math.max(c1 ? c1.width : 600, c2 ? c2.width : 600) + 40;
          compH = Math.max(c1 ? c1.height : 800, c2 ? c2.height : 800) + 120;
          compCanvas = document.createElement('canvas');
          compCanvas.width = compW; compCanvas.height = compH;
          compCtx = compCanvas.getContext('2d');
          compCtx.fillStyle = '#0f172a'; compCtx.fillRect(0, 0, compW, compH);

          // Real pixel-by-pixel visual delta composite
          const diffW = Math.max(c1 ? c1.width : 1, c2 ? c2.width : 1);
          const diffH = Math.max(c1 ? c1.height : 1, c2 ? c2.height : 1);
          const diffCanvas = document.createElement('canvas');
          diffCanvas.width = diffW; diffCanvas.height = diffH;
          const dCtx = diffCanvas.getContext('2d');

          const getBuf = (c) => {
            if (!c) return null;
            const tc = document.createElement('canvas');
            tc.width = diffW; tc.height = diffH;
            const tctx = tc.getContext('2d');
            tctx.fillStyle = '#ffffff'; tctx.fillRect(0, 0, diffW, diffH);
            tctx.drawImage(c, 0, 0);
            return tctx.getImageData(0, 0, diffW, diffH).data;
          };

          const b1 = getBuf(c1);
          const b2 = getBuf(c2);
          const outImg = dCtx.createImageData(diffW, diffH);
          const od = outImg.data;
          let changedPixels = 0;
          for (let px = 0; px < od.length; px += 4) {
            const r1 = b1 ? b1[px] : 255, g1 = b1 ? b1[px + 1] : 255, b1v = b1 ? b1[px + 2] : 255;
            const r2 = b2 ? b2[px] : 255, g2 = b2 ? b2[px + 1] : 255, b2v = b2 ? b2[px + 2] : 255;
            const delta = Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1v - b2v);
            if (delta > 36) {
              changedPixels++;
              od[px] = 239; od[px + 1] = 35; od[px + 2] = 60; od[px + 3] = 255;
            } else {
              const lum = Math.round(0.299 * r1 + 0.587 * g1 + 0.114 * b1v);
              const dim = Math.min(255, Math.round(lum * 0.72 + 70));
              od[px] = dim; od[px + 1] = dim; od[px + 2] = dim; od[px + 3] = 255;
            }
          }
          dCtx.putImageData(outImg, 0, 0);
          const pctChanged = ((changedPixels / Math.max(1, diffW * diffH)) * 100).toFixed(2);

          compCtx.fillStyle = '#f43f5e';
          compCtx.font = 'bold 20px sans-serif';
          compCtx.fillText(`PDFZen Pixel Overlay Diff — Page ${p} of ${maxPages} (${pctChanged}% changed)`, 20, 36);

          compCtx.fillStyle = '#ffffff';
          compCtx.font = '14px monospace';
          const diffNotice = (changedPixels === 0 && text1 === text2)
            ? '✓ IDENTICAL RENDER & TEXT'
            : `Changed pixels: ${changedPixels.toLocaleString()} | Text A: ${text1.length} chars vs B: ${text2.length} chars`;
          compCtx.fillText(diffNotice, 20, 64);
          compCtx.drawImage(diffCanvas, 20, 90);
          compCtx.strokeStyle = '#f43f5e';
          compCtx.lineWidth = 3;
          compCtx.strokeRect(20, 90, diffW, diffH);
        } else if (mode === 'text') {
          // Exact full word-level diff using common prefix/suffix trimming + LCS on differing window
          const words1 = text1.trim() ? text1.trim().split(/\s+/) : [];
          const words2 = text2.trim() ? text2.trim().split(/\s+/) : [];
          let prefix = 0;
          while (prefix < words1.length && prefix < words2.length && words1[prefix] === words2[prefix]) prefix++;
          let suffix = 0;
          while (
            suffix < words1.length - prefix &&
            suffix < words2.length - prefix &&
            words1[words1.length - 1 - suffix] === words2[words2.length - 1 - suffix]
          ) suffix++;
          const a = words1.slice(prefix, words1.length - suffix);
          const b = words2.slice(prefix, words2.length - suffix);
          const ops = [];
          for (let k = 0; k < prefix; k++) ops.push({ t: '=', w: words1[k] });
          if (a.length * b.length <= 2_500_000) {
            const dp = Array.from({ length: a.length + 1 }, () => new Int32Array(b.length + 1));
            for (let i = a.length - 1; i >= 0; i--) {
              for (let j = b.length - 1; j >= 0; j--) {
                dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
              }
            }
            let i = 0, j = 0;
            while (i < a.length && j < b.length) {
              if (a[i] === b[j]) { ops.push({ t: '=', w: a[i] }); i++; j++; }
              else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ t: '-', w: a[i] }); i++; }
              else { ops.push({ t: '+', w: b[j] }); j++; }
            }
            while (i < a.length) ops.push({ t: '-', w: a[i++] });
            while (j < b.length) ops.push({ t: '+', w: b[j++] });
          } else {
            // Very large differing window: emit explicit removed/added blocks without dropping words
            a.forEach(w => ops.push({ t: '-', w }));
            b.forEach(w => ops.push({ t: '+', w }));
          }
          for (let k = words1.length - suffix; k < words1.length; k++) ops.push({ t: '=', w: words1[k] });

          // Group consecutive runs of identical diff tag into wrapped lines
          const diffLines = [];
          let curTag = ops[0]?.t || '=';
          let curLine = '';
          for (const op of ops) {
            if (op.t !== curTag || (curLine + ' ' + op.w).length > 88) {
              if (curLine) diffLines.push({ t: curTag, s: curLine });
              curTag = op.t;
              curLine = op.w;
            } else {
              curLine += (curLine ? ' ' : '') + op.w;
            }
          }
          if (curLine) diffLines.push({ t: curTag, s: curLine });

          const linesPerPage = 34;
          const totalTextPages = Math.max(1, Math.ceil(diffLines.length / linesPerPage));
          for (let tp = 0; tp < totalTextPages; tp++) {
            const slice = diffLines.slice(tp * linesPerPage, (tp + 1) * linesPerPage);
            const cW = 900, cH = 800;
            const c = document.createElement('canvas');
            c.width = cW; c.height = cH;
            const cx = c.getContext('2d');
            cx.fillStyle = '#0f172a'; cx.fillRect(0, 0, cW, cH);
            cx.fillStyle = '#06b6d4'; cx.font = 'bold 18px sans-serif';
            cx.fillText(`PDFZen LCS Text Diff — Page ${p}${totalTextPages > 1 ? ` (Part ${tp + 1}/${totalTextPages})` : ''}`, 24, 38);
            cx.fillStyle = '#94a3b8'; cx.font = '12px monospace';
            cx.fillText(`[-] Removed from A (${words1.length} words)   [+] Added in B (${words2.length} words)`, 24, 62);

            let ly = 96;
            cx.font = '13px monospace';
            for (const dl of slice) {
              const prefix = dl.t === '+' ? '+ ' : dl.t === '-' ? '- ' : '  ';
              if (dl.t === '+') { cx.fillStyle = 'rgba(163,230,53,0.16)'; cx.fillRect(20, ly - 14, cW - 40, 19); cx.fillStyle = '#a3e635'; }
              else if (dl.t === '-') { cx.fillStyle = 'rgba(244,63,94,0.18)'; cx.fillRect(20, ly - 14, cW - 40, 19); cx.fillStyle = '#fb7185'; }
              else { cx.fillStyle = '#cbd5e1'; }
              cx.fillText(prefix + dl.s, 26, ly);
              ly += 20;
            }
            const pngBlob = await new Promise(res => c.toBlob(res, 'image/png'));
            const embeddedImg = await newDoc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
            const newPage = newDoc.addPage([cW * 0.75, cH * 0.75]);
            newPage.drawImage(embeddedImg, { x: 0, y: 0, width: cW * 0.75, height: cH * 0.75 });
          }
          continue;
        } else {
          compW = (c1 ? c1.width : 600) + (c2 ? c2.width : 600) + 40;
          compH = Math.max(c1 ? c1.height : 800, c2 ? c2.height : 800) + 120;
          compCanvas = document.createElement('canvas');
          compCanvas.width = compW; compCanvas.height = compH;
          compCtx = compCanvas.getContext('2d');
          compCtx.fillStyle = '#0f172a'; compCtx.fillRect(0, 0, compW, compH);

          compCtx.fillStyle = '#a3e635';
          compCtx.font = 'bold 20px sans-serif';
          compCtx.fillText(`PDFZen Side-by-Side Diff — Page ${p} of ${maxPages}`, 20, 36);

          compCtx.fillStyle = '#ffffff';
          compCtx.font = '14px monospace';
          const diffNotice = text1 === text2 ? '✓ TEXT CONTENT IDENTICAL' : `⚠️ TEXT VARIANCE DETECTED (Original: ${text1.length} chars | Revised: ${text2.length} chars)`;
          compCtx.fillText(diffNotice, 20, 64);

          if (c1) {
            compCtx.drawImage(c1, 15, 90);
            compCtx.strokeStyle = '#a3e635';
            compCtx.lineWidth = 4;
            compCtx.strokeRect(15, 90, c1.width, c1.height);
            compCtx.fillStyle = '#a3e635';
            compCtx.font = 'bold 14px sans-serif';
            compCtx.fillText(`[A] ORIGINAL: ${loadedFiles[0].name.slice(0, 35)}`, 20, 115);
          }

          if (c2) {
            const rightX = (c1 ? c1.width : 600) + 25;
            compCtx.drawImage(c2, rightX, 90);
            compCtx.strokeStyle = '#06b6d4';
            compCtx.lineWidth = 4;
            compCtx.strokeRect(rightX, 90, c2.width, c2.height);
            compCtx.fillStyle = '#06b6d4';
            compCtx.font = 'bold 14px sans-serif';
            compCtx.fillText(`[B] REVISED: ${loadedFiles[1].name.slice(0, 35)}`, rightX + 5, 115);
          }
        }

        const pngBlob = await new Promise(res => compCanvas.toBlob(res, 'image/png'));
        const pngBuf = await pngBlob.arrayBuffer();
        const embeddedImg = await newDoc.embedPng(new Uint8Array(pngBuf));
        const newPage = newDoc.addPage([compW * 0.75, compH * 0.75]);
        newPage.drawImage(embeddedImg, { x: 0, y: 0, width: compW * 0.75, height: compH * 0.75 });
      }

      updateProgress(95, "Finalizing comparison report PDF...");
      const pdfBytes = await newDoc.save();
      processedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      const name1 = (loadedFiles[0]?.name || 'docA').replace(/\.pdf$/i, '');
      const name2 = (loadedFiles[1]?.name || 'docB').replace(/\.pdf$/i, '');
      processedFilename = `${name1}_vs_${name2}_diff.pdf`;
      document.getElementById('download-info').innerText = `Generated comparison report (${mode.toUpperCase()}) for ${maxPages} page(s).`;
    }

    // 23. REDACT & SANITIZE
    async function runRedact() {
      updateProgress(20, "Scanning document for redaction areas...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      const newDoc = await PDFLib.PDFDocument.create();
      const style = document.getElementById('redact-style')?.value || 'solid';
      const stripMeta = document.getElementById('redact-strip-metadata')?.checked !== false;

      const activeRegexes = [];
      (redactKeywordsList || []).forEach(item => {
        if (item.type === 'ssn') activeRegexes.push(/\b\d{3}-\d{2}-\d{4}\b/g);
        if (item.type === 'email') activeRegexes.push(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g);
        if (item.type === 'phone') activeRegexes.push(/\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g);
        if (item.type === 'creditcard') activeRegexes.push(/\b(?:\d{4}[-\s]?){3}\d{4}\b/g);
        if (item.type === 'keyword' && item.val) {
          activeRegexes.push(new RegExp(item.val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'));
        }
      });

      for (let p = 1; p <= pdf.numPages; p++) {
        updateProgress(20 + Math.floor((p / pdf.numPages) * 70), `Burning permanent redactions on page ${p} of ${pdf.numPages}...`);
        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        if (activeRegexes.length > 0) {
          const tc = await page.getTextContent();
          for (const item of tc.items) {
            const text = item.str || '';
            if (!text) continue;
            const totalLen = text.length;
            const itemW = item.width || (totalLen * 6);
            const itemH = Math.abs(item.height || item.transform?.[3] || 12);
            const tx = item.transform[4];
            const ty = item.transform[5];
            for (const rx of activeRegexes) {
              const globalRx = new RegExp(rx.source, rx.flags.includes('g') ? rx.flags : rx.flags + 'g');
              let m;
              while ((m = globalRx.exec(text)) !== null) {
                const startFrac = m.index / totalLen;
                const matchFrac = Math.max(1 / totalLen, m[0].length / totalLen);
                const xPdfStart = tx + startFrac * itemW;
                const xPdfEnd = tx + (startFrac + matchFrac) * itemW;
                const p1 = viewport.convertToViewportPoint(xPdfStart, ty);
                const p2 = viewport.convertToViewportPoint(xPdfEnd, ty + itemH);
                const bx = Math.min(p1[0], p2[0]) - 2;
                const by = Math.min(p1[1], p2[1]) - 2;
                const bw = Math.max(8, Math.abs(p2[0] - p1[0]) + 4);
                const bh = Math.max(10, Math.abs(p2[1] - p1[1]) + 4);
                ctx.fillStyle = '#000000';
                ctx.fillRect(bx, by, bw, bh);
                if (m[0].length === 0) globalRx.lastIndex++;
              }
            }
          }
        }

        (activeRedactions || []).filter(b => b.page === p).forEach(box => {
          const bx = box.x * 2.0;
          const by = box.y * 2.0;
          const bw = box.w * 2.0;
          const bh = box.h * 2.0;

          ctx.fillStyle = '#000000';
          ctx.fillRect(bx, by, bw, bh);

          if (style === 'stamp' || style === 'redact-text') {
            const stampText = style === 'stamp' ? 'CONFIDENTIAL' : 'REDACTED';
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(stampText, bx + bw / 2, by + bh / 2);
          }
        });

        const pngBlob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        const pngBuf = await pngBlob.arrayBuffer();
        const embeddedImg = await newDoc.embedPng(new Uint8Array(pngBuf));
        const originalVp = page.getViewport({ scale: 1.0 });
        const newPage = newDoc.addPage([originalVp.width, originalVp.height]);
        newPage.drawImage(embeddedImg, { x: 0, y: 0, width: originalVp.width, height: originalVp.height });
      }

      if (stripMeta) {
        newDoc.setProducer('PDFZen Permanent Redaction Sanitizer');
        newDoc.setCreator('PDFZen');
        newDoc.setCreationDate(new Date(0));
        newDoc.setModificationDate(new Date(0));
      }

      updateProgress(95, "Generating sanitized PDF...");
      const pdfBytes = await newDoc.save();
      processedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      const baseName = loadedFiles[0].name.replace(/\.pdf$/i, '');
      processedFilename = `${baseName}_sanitized_redacted.pdf`;
      document.getElementById('download-info').innerText = "Permanently sanitized PDF. Underlying text layers and vector markers are physically eliminated.";
    }

    // 24. CROP PDF
    async function runCrop() {
      updateProgress(30, "Re-computing page viewport coordinates in pdf-lib...");
      const doc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes, { ignoreEncryption: false });

      let topPct = Math.max(0, (parseFloat(document.getElementById('crop-top')?.value || '0') || 0) / 100);
      let bottomPct = Math.max(0, (parseFloat(document.getElementById('crop-bottom')?.value || '0') || 0) / 100);
      let leftPct = Math.max(0, (parseFloat(document.getElementById('crop-left')?.value || '0') || 0) / 100);
      let rightPct = Math.max(0, (parseFloat(document.getElementById('crop-right')?.value || '0') || 0) / 100);
      if (leftPct + rightPct >= 0.95) throw new Error('Combined left and right crop margins must be less than 95%.');
      if (topPct + bottomPct >= 0.95) throw new Error('Combined top and bottom crop margins must be less than 95%.');
      const scope = document.getElementById('crop-scope')?.value || 'all';

      const pagesToCrop = scope === 'first' ? [doc.getPage(0)] : doc.getPages();

      pagesToCrop.forEach((page) => {
        const box = page.getCropBox() || page.getMediaBox() || { x: 0, y: 0, ...page.getSize() };
        const origX = box.x || 0;
        const origY = box.y || 0;
        const origW = box.width || page.getSize().width;
        const origH = box.height || page.getSize().height;

        const cropL = origW * leftPct;
        const cropR = origW * rightPct;
        const cropT = origH * topPct;
        const cropB = origH * bottomPct;

        const newX = origX + cropL;
        const newY = origY + cropB;
        const newW = Math.max(20, origW - cropL - cropR);
        const newH = Math.max(20, origH - cropT - cropB);

        page.setCropBox(newX, newY, newW, newH);
        page.setMediaBox(newX, newY, newW, newH);
      });

      updateProgress(85, "Saving vector-lossless cropped PDF...");
      const pdfBytes = await doc.save();
      processedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      const baseName = loadedFiles[0].name.replace(/\.pdf$/i, '');
      processedFilename = `${baseName}_cropped.pdf`;
      document.getElementById('download-info').innerText = `Cropped ${pagesToCrop.length} page(s). Note: cropping adjusts visible page bounds and is not permanent redaction.`;
    }

    // 25. GRAYSCALE / B&W
    async function runGrayscale() {
      updateProgress(20, "Rendering document pages to luminance canvas...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      const newDoc = await PDFLib.PDFDocument.create();

      const formula = document.getElementById('grayscale-formula')?.value || 'bt601';
      const dpi = parseInt(document.getElementById('grayscale-dpi')?.value || '150');
      const isInvert = document.getElementById('grayscale-invert')?.checked === true;
      const scale = dpi / 72;

      for (let p = 1; p <= pdf.numPages; p++) {
        updateProgress(20 + Math.floor((p / pdf.numPages) * 70), `Applying monochrome filter to page ${p} of ${pdf.numPages}...`);
        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;

        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          let gray = 0.299 * r + 0.587 * g + 0.114 * b;

          if (formula === 'threshold') {
            gray = gray < 135 ? 0 : 255;
          } else if (formula === 'eco') {
            gray = Math.min(255, gray + 45);
          }

          if (isInvert) {
            gray = 255 - gray;
          }

          d[i] = gray;
          d[i + 1] = gray;
          d[i + 2] = gray;
        }
        ctx.putImageData(imgData, 0, 0);

        let embeddedImg;
        if (formula === 'threshold') {
          const pngBlob = await new Promise(res => canvas.toBlob(res, 'image/png'));
          const pngBuf = await pngBlob.arrayBuffer();
          embeddedImg = await newDoc.embedPng(new Uint8Array(pngBuf));
        } else {
          const jpgBlob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.92));
          const jpgBuf = await jpgBlob.arrayBuffer();
          embeddedImg = await newDoc.embedJpg(new Uint8Array(jpgBuf));
        }
        const origVp = page.getViewport({ scale: 1.0 });
        const newPage = newDoc.addPage([origVp.width, origVp.height]);
        newPage.drawImage(embeddedImg, { x: 0, y: 0, width: origVp.width, height: origVp.height });
      }

      updateProgress(95, "Compiling monochrome PDF document...");
      const pdfBytes = await newDoc.save();
      processedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      const baseName = loadedFiles[0].name.replace(/\.pdf$/i, '');
      processedFilename = `${baseName}_grayscale.pdf`;
      const modeLabel = formula === 'threshold' ? 'High-Contrast Threshold B&W' : (formula === 'eco' ? 'Eco Toner-Saver Grayscale' : 'BT.601 luminance weighting');
      document.getElementById('download-info').innerText = `Created monochrome document (${pdf.numPages} pages) with ${modeLabel}${isInvert ? ' (inverted)' : ''}.`;
    }

    // 26. METADATA EDITOR
    async function runMetadata() {
      updateProgress(35, "Reading document dictionary and info tags...");
      const doc = await PDFLib.PDFDocument.load(loadedFiles[0].bytes, { ignoreEncryption: false });

      const title = document.getElementById('meta-title')?.value || '';
      const author = document.getElementById('meta-author')?.value || '';
      const subject = document.getElementById('meta-subject')?.value || '';
      const kwStr = document.getElementById('meta-keywords')?.value || '';
      const producer = document.getElementById('meta-producer')?.value || '';
      const creator = document.getElementById('meta-creator')?.value || '';
      const stripTracking = document.getElementById('meta-strip-tracking')?.checked === true;

      updateProgress(65, "Updating PDF document information dictionary...");

      if (stripTracking) {
        doc.setTitle(title || '');
        doc.setAuthor(author || '');
        doc.setSubject(subject || '');
        doc.setKeywords([]);
        doc.setProducer('PDFZen Clean Privacy Engine');
        doc.setCreator('PDFZen');
        doc.setCreationDate(new Date(0));
        doc.setModificationDate(new Date(0));
      } else {
        doc.setTitle(title);
        doc.setAuthor(author);
        doc.setSubject(subject);
        const keywords = kwStr.split(',').map(s => s.trim()).filter(Boolean);
        doc.setKeywords(keywords);
        doc.setProducer(producer);
        doc.setCreator(creator);
        doc.setModificationDate(new Date());
      }

      updateProgress(90, "Saving vector PDF with updated metadata tags...");
      const pdfBytes = await doc.save();
      processedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      const baseName = loadedFiles[0].name.replace(/\.pdf$/i, '');
      processedFilename = `${baseName}_metadata.pdf`;
      document.getElementById('download-info').innerText = stripTracking
        ? "Updated standard PDF Info dictionary (Keywords cleared; Producer/Creator replaced; dates set to epoch). XMP, custom metadata, annotations, forms, and embedded attachments were NOT processed."
        : "Updated standard PDF Info dictionary (title, author, subject, keywords, producer, creator, modification date).";
    }

    // 27. TEXT-TO-SPEECH
    async function runTts() {
      updateProgress(30, "Extracting full text and streaming to synthesizer...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(loadedFiles[0].bytes) }).promise;
      let fullTranscript = '';

      let hasAnyText = false;
      for (let i = 1; i <= pdf.numPages; i++) {
        updateProgress(30 + Math.floor((i / pdf.numPages) * 50), `Extracting text from page ${i}...`);
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        const pageTxt = tc.items.map(it => it.str).join(' ').trim();
        if (pageTxt) {
          hasAnyText = true;
          fullTranscript += `\n--- PAGE ${i} ---\n` + pageTxt + '\n';
        }
      }
      if (!hasAnyText) {
        throw new Error('No selectable text found in this PDF to read aloud. Scanned pages require OCR.');
      }

        if (typeof window.playTtsSpeech === 'function') {
          const started = window.playTtsSpeech();
          document.getElementById('download-info').innerText = started
            ? "Speech synthesis requested in browser. Extracted transcript ready for download."
            : "Extracted transcript ready for download. Live browser speech playback is unavailable or no sentences are queued in the player.";
        }
    }

    // ==========================================
    // UTILITIES
    // ==========================================
    function parsePageRanges(str, maxPages) {
      const indices = [];
      for (const part of str.split(',')) {
        const match = /^\s*([1-9]\d*)\s*(?:-\s*([1-9]\d*))?\s*$/.exec(part);
        if (!match) throw new Error('Invalid page number or range.');
        const start = Number(match[1]), end = Number(match[2] || match[1]);
        if (end < start || end > maxPages) throw new Error(`Choose ascending ranges within 1–${maxPages}.`);
        if (indices.length + end - start + 1 > 10000) throw new Error('Too many page selections (maximum 10,000).');
        for (let i = start; i <= end; i++) indices.push(i - 1);
      }
      return indices;
    }

    function formatBytes(bytes, decimals = 1) {
      if (!bytes || bytes === 0) return '0 B';
      const k = 1024;
      const dm = decimals < 0 ? 0 : decimals;
      const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
      const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
      return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      if (!container) return;

      // Coalesce repeated or transient "Loading..." toasts and cap active stack on small viewports
      const existing = Array.from(container.children);
      if (type === 'info' && /^Loading\s/i.test(String(message || ''))) {
        existing.forEach(el => { if (el.dataset.toastTransient === '1') el.remove(); });
      }
      const maxVisible = window.innerWidth < 768 ? 2 : 3;
      while (container.children.length >= maxVisible) {
        container.firstElementChild?.remove();
      }

      const toast = document.createElement('div');
      toast.dataset.toastTransient = (type === 'info' && /^Loading\s/i.test(String(message || ''))) ? '1' : '0';

      let bg = 'bg-brand-cyan text-black';
      let svgPath = '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>';
      if (type === 'success') {
        bg = 'bg-brand-lime text-black';
        svgPath = '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>';
      }
      if (type === 'error') {
        bg = 'bg-red-500 text-white';
        svgPath = '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>';
      }

      toast.className = `toast-item-anim pointer-events-auto p-3 sm:p-4 rounded-xl border-3 border-black boxy-shadow ${bg} flex items-center gap-2.5 sm:gap-3 text-xs sm:text-sm font-black transition-all duration-300 w-full sm:w-auto max-w-full`;
      toast.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 shrink-0" aria-hidden="true">${svgPath}</svg>`;
      const msgEl = document.createElement('span');
      msgEl.className = 'min-w-0 flex-1 break-words leading-snug';
      msgEl.textContent = String(message ?? '');
      toast.appendChild(msgEl);
      container.appendChild(toast);

      const duration = window.innerWidth < 768 ? 2800 : 3800;
      setTimeout(() => {
        toast.style.transform = 'translateY(16px) scale(0.95)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
      }, duration);
    }

    function triggerConfetti() {
      if (window.prefersReducedMotion && window.prefersReducedMotion()) return;
      if (window.confetti) {
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#a3e635', '#f43f5e', '#06b6d4', '#facc15', '#fb923c', '#c084fc']
        });
      }
    }

    function announceA11y(msg) {
      const announcer = document.getElementById('a11y-announcer');
      if (announcer) announcer.innerText = msg;
    }

    // ==========================================
    // THEME & SEARCH MODAL
    // ==========================================
    function initTheme() {
      const mode = localStorage.getItem('pdfzen_theme_mode');
      const legacy = localStorage.getItem('pdfzen-theme');
      const targetTheme = mode || (legacy === 'light' ? 'colorful-light' : legacy === 'dark' ? 'colorful-dark' : 'nothing-colorful');
      const isLight = targetTheme.endsWith('-light');
      document.documentElement.setAttribute('data-theme', targetTheme);
      document.documentElement.classList.toggle('light', isLight);
      document.documentElement.classList.toggle('dark', !isLight);
    }

    function toggleTheme() {
      if (typeof window._kitToggleTheme === 'function') {
        return window._kitToggleTheme();
      }
      const isDark = document.documentElement.classList.contains('dark');
      const nextTheme = isDark ? 'colorful-light' : 'nothing-colorful';
      document.documentElement.setAttribute('data-theme', nextTheme);
      document.documentElement.classList.toggle('light', isDark);
      document.documentElement.classList.toggle('dark', !isDark);
      const icon = document.getElementById('theme-icon');
      const dockIcon = document.getElementById('dock-theme-icon');
      if (window.KitIcons) {
        const ic = isDark ? 'moon' : 'sun';
        if (icon) window.KitIcons.set(icon, ic);
        if (dockIcon) window.KitIcons.set(dockIcon, ic);
      }
      try {
        localStorage.setItem('pdfzen_theme_mode', nextTheme);
        localStorage.setItem('pdfzen-theme', isDark ? 'light' : 'dark');
      } catch (e) {}
    }

    let searchActiveIdx = 0;
    let searchPtrX = -1;
    let searchPtrY = -1;
    let searchHoverLockX = null;
    let searchHoverLockY = null;

    document.addEventListener('mousemove', (e) => {
      searchPtrX = e.clientX;
      searchPtrY = e.clientY;
    }, { passive: true });

    function lockSearchHoverToPointer() {
      searchHoverLockX = searchPtrX;
      searchHoverLockY = searchPtrY;
      document.getElementById('search-results')?.classList.add('keyboard-nav');
    }
    window.lockSearchHoverToPointer = lockSearchHoverToPointer;

    function handleSearchItemHover(idx, ev) {
      if (!ev) return;
      if (searchHoverLockX !== null && ev.clientX === searchHoverLockX && ev.clientY === searchHoverLockY) {
        return;
      }
      searchHoverLockX = null;
      searchHoverLockY = null;
      document.getElementById('search-results')?.classList.remove('keyboard-nav');
      syncSearchModalHighlight(idx, false);
    }
    window.handleSearchItemHover = handleSearchItemHover;

    function syncSearchModalHighlight(newIdx, shouldScroll = true) {
      const items = Array.from(document.querySelectorAll('#search-results .search-result-item'));
      if (!items.length) { searchActiveIdx = -1; return; }
      const len = items.length;
      searchActiveIdx = ((newIdx % len) + len) % len;
      items.forEach((el, i) => {
        const active = i === searchActiveIdx;
        el.classList.toggle('search-result-active', active);
        el.setAttribute('aria-selected', active ? 'true' : 'false');
        if (active && shouldScroll) {
          el.scrollIntoView({ block: 'nearest' });
        }
      });
    }
    window.syncSearchModalHighlight = syncSearchModalHighlight;

    function clearModalSearch() {
      const input = document.getElementById('tool-search-input');
      if (input) {
        input.value = '';
        input.focus();
      }
      if (typeof window.filterToolsInModal === 'function') window.filterToolsInModal('');
    }
    window.clearModalSearch = clearModalSearch;

    let lastSearchTriggerEl = null;

    function openSearchModal() {
      const modal = document.getElementById('search-modal');
      if (!modal) return;
      lastSearchTriggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      const dialog = modal.querySelector('.modal-spring-box');
      if (dialog) {
        dialog.classList.remove('modal-spring-box');
        void dialog.offsetWidth;
        dialog.classList.add('modal-spring-box');
      }
      const input = document.getElementById('tool-search-input');
      if (input) {
        input.value = '';
        input.focus();
      }
      if (typeof window.filterToolsInModal === 'function') window.filterToolsInModal('');
    }

    function closeSearchModal() {
      const modal = document.getElementById('search-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      if (lastSearchTriggerEl && document.contains(lastSearchTriggerEl)) {
        try { lastSearchTriggerEl.focus(); } catch (_) {}
      }
      lastSearchTriggerEl = null;
    }

    function initSearchBackdrop() {
      const searchModal = document.getElementById('search-modal');
      if (searchModal) {
        searchModal.addEventListener('click', (e) => {
          if (e.target === searchModal) {
            closeSearchModal();
          }
        });
      }
    }
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', initSearchBackdrop);
    } else {
      initSearchBackdrop();
    }

    // Floating scroll-to-top pill visibility & card keyboard activation
    (function setupShellScrollAndCards() {
      let ticking = false;
      const updateScrollTopBtn = () => {
        ticking = false;
        const btn = document.getElementById('scroll-top-btn');
        if (btn) btn.classList.toggle('visible', window.scrollY > 360);
      };
      window.addEventListener('scroll', () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateScrollTopBtn);
        }
      }, { passive: true });
    })();

    document.addEventListener('keydown', (e) => {
      const modal = document.getElementById('search-modal');
      const isModalOpen = modal && !modal.classList.contains('hidden');
      const drawer = document.getElementById('mobile-cat-drawer');
      const isDrawerOpen = drawer && drawer.classList.contains('open');

      if (e.key === 'Escape' && isModalOpen) {
        e.preventDefault();
        closeSearchModal();
        return;
      }

      if (e.key === 'Escape' && isDrawerOpen) {
        e.preventDefault();
        if (window.closeMobileDrawer) window.closeMobileDrawer();
        return;
      }

      if (isModalOpen) {
        if (e.key === 'Tab') {
          const focusable = Array.from(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
            .filter(el => el.offsetParent !== null);
          if (focusable.length) {
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          lockSearchHoverToPointer();
          syncSearchModalHighlight(searchActiveIdx + 1, true);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          lockSearchHoverToPointer();
          syncSearchModalHighlight(searchActiveIdx - 1, true);
          return;
        }
        if (e.key === 'Home') {
          e.preventDefault();
          lockSearchHoverToPointer();
          syncSearchModalHighlight(0, true);
          return;
        }
        if (e.key === 'End') {
          e.preventDefault();
          lockSearchHoverToPointer();
          const items = document.querySelectorAll('#search-results .search-result-item');
          if (items.length) syncSearchModalHighlight(items.length - 1, true);
          return;
        }
        if (e.key === 'Enter') {
          const items = document.querySelectorAll('#search-results .search-result-item');
          const targetItem = items[searchActiveIdx] || items[0];
          if (targetItem) {
            e.preventDefault();
            targetItem.click();
          }
          return;
        }
      }

      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isInputActive = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (isModalOpen) closeSearchModal();
        else openSearchModal();
        return;
      }

      if (e.key === '/' && !isInputActive && !isModalOpen) {
        e.preventDefault();
        openSearchModal();
        return;
      }

      if ((e.key === 'Enter' || e.key === ' ') && !e.defaultPrevented && !isInputActive && !isModalOpen) {
        const cardBtn = document.activeElement?.closest?.('[role="button"][tabindex="0"]');
        if (cardBtn && cardBtn === document.activeElement) {
          e.preventDefault();
          cardBtn.click();
        }
      }
    });

    function filterToolsInModal(query) {
      const container = document.getElementById('search-results');
      const clearBtn = document.getElementById('modal-search-clear');
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', !query);
        clearBtn.classList.toggle('flex', !!query);
      }
      const q = query.toLowerCase().trim();
      const matches = TOOLS_DATABASE.filter(t => t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q));

      let omniHtml = '';
      if (['word', 'doc', 'docx', 'convert', 'universal', 'omni'].some(k => q.includes(k) || k.includes(q))) {
        omniHtml = `
          <div role="option" onclick="closeSearchModal(); router.navigate('universal')" class="search-result-item p-3.5 rounded-xl border-2 border-black bg-brand-pink/20 hover:bg-brand-pink hover:text-white flex items-center justify-between cursor-pointer transition-colors group mb-2">
            <div class="flex items-center gap-3">
              ${kitIconHtml('all_inclusive', 'w-5 h-5 text-brand-pink group-hover:text-white shrink-0')}
              <div>
                <span class="text-sm font-black uppercase">OmniConvert Universal Converter (Word ➔ PDF, etc.)</span>
                <p class="text-xs font-bold opacity-80 line-clamp-1">Exact 1:1 conversion for Word (.docx), Excel, PowerPoint, Images, Text, and HTML</p>
              </div>
            </div>
            <span class="sticker-badge px-2 py-0.5 rounded bg-brand-pink text-white text-[10px] uppercase font-black">Universal</span>
          </div>`;
      }

      if (matches.length === 0 && !omniHtml) {
        container.innerHTML = `<div class="py-6 text-center text-xs font-bold text-neutral-400">No matching tools found</div>`;
        searchActiveIdx = -1;
        return;
      }

      const listHtml = matches.map(t => `
        <div role="option" onclick="closeSearchModal(); router.navigate('${t.id}')" class="search-result-item p-3.5 rounded-xl border-2 border-black hover:bg-brand-lime hover:text-black flex items-center justify-between cursor-pointer transition-colors group">
          <div class="flex items-center gap-3">
            ${kitIconHtml(t.icon, 'w-5 h-5 shrink-0')}
            <div>
              <span class="text-sm font-black uppercase">${escapeXml(t.name)}</span>
              <p class="text-xs font-bold opacity-80 line-clamp-1">${escapeXml(t.desc)}</p>
            </div>
          </div>
          <span class="sticker-badge px-2 py-0.5 rounded bg-black text-white text-[10px] uppercase">${escapeXml(t.category)}</span>
        </div>
      `).join('');

      container.innerHTML = omniHtml + listHtml;
      syncSearchModalHighlight(0);
    }

    function showPrivacyModal() {
      showToast("All PDF computations execute in client memory via WebAssembly.", "success");
    }

    // ==========================================
    // UNIVERSAL FORMAT CONVERTER ("OMNICONVERT")
    // ==========================================
    let univState = window.univState = {
      file: null,
      bytes: null,
      sourceFormat: null,
      targetFormat: null,
      convertedBlob: null,
      convertedFilename: 'converted_output',
      downloadUrl: null
    };

    function initUniversalDropZone() {
      const dropZone = document.getElementById('univ-drop-zone');
      const fileInput = document.getElementById('univ-file-input');
      if (!dropZone || !fileInput) return;

      if (!dropZone.dataset.initialized) {
        dropZone.dataset.initialized = 'true';

        ['dragenter', 'dragover'].forEach(eventName => {
          dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.add('dragover');
          });
        });

        ['dragleave', 'drop'].forEach(eventName => {
          dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('dragover');
          });
        });

        dropZone.addEventListener('drop', (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropZone.classList.remove('dragover');
          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleUniversalFileInput(e.dataTransfer.files[0]);
          }
        });

        dropZone.addEventListener('click', (e) => {
          if (e.target !== fileInput && !e.target.closest('button')) {
            fileInput.click();
          }
        });

        fileInput.addEventListener('change', (e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleUniversalFileInput(e.target.files[0]);
          }
        });
      }
    }

    function resetUniversalWorkspace() {
      if (univState && univState.downloadTimer) {
        try { clearTimeout(univState.downloadTimer); } catch (e) {}
      }
      if (univState && univState.downloadUrl) {
        try { URL.revokeObjectURL(univState.downloadUrl); } catch (e) {}
      }
      if (univState) {
        univState.file = null;
        univState.bytes = null;
        univState.convertedBlob = null;
        univState.downloadUrl = null;
        univState.downloadTimer = null;
      }
      univState = window.univState = {
        file: null,
        bytes: null,
        sourceFormat: null,
        targetFormat: null,
        convertedBlob: null,
        convertedFilename: 'converted_output',
        downloadUrl: null,
        downloadTimer: null
      };
      const fileInput = document.getElementById('univ-file-input');
      if (fileInput) fileInput.value = '';

      document.getElementById('univ-upload-step')?.classList.remove('hidden');
      document.getElementById('univ-config-step')?.classList.add('hidden');
      document.getElementById('univ-progress-step')?.classList.add('hidden');
      document.getElementById('univ-download-step')?.classList.add('hidden');
      const errBanner = document.getElementById('univ-error-banner');
      if (errBanner) { errBanner.classList.add('hidden'); errBanner.innerHTML = ''; }
      const resPreview = document.getElementById('univ-result-preview');
      if (resPreview) { resPreview._previewUrl = null; resPreview.innerHTML = ''; }
    }

    function detectFileFormat(filename) {
      const ext = (filename.split('.').pop() || '').toLowerCase();
      switch (ext) {
        case 'pdf': return 'pdf';
        case 'jpg':
        case 'jpeg': return 'jpg';
        case 'png': return 'png';
        case 'webp': return 'webp';
        case 'svg': return 'svg';
        case 'bmp':
        case 'gif': return 'image';
        case 'docx':
        case 'doc': return 'docx';
        case 'pptx':
        case 'ppt': return 'pptx';
        case 'xlsx':
        case 'xls': return 'xlsx';
        case 'csv': return 'csv';
        case 'json': return 'json';
        case 'txt': return 'txt';
        case 'md':
        case 'markdown': return 'md';
        case 'html':
        case 'htm': return 'html';
        default: return 'txt';
      }
    }

    function getFormatDisplayName(fmt) {
      switch (fmt) {
        case 'pdf': return 'PDF Document (.pdf)';
        case 'pptx': return 'PowerPoint Presentation (.pptx)';
        case 'xlsx': return 'Excel Spreadsheet (.xlsx)';
        case 'jpg': return 'JPEG Image (.jpg)';
        case 'png': return 'PNG Image (.png)';
        case 'webp': return 'WebP Image (.webp)';
        case 'svg': return 'SVG Vector (.svg)';
        case 'image': return 'Raster Image (.png/.jpg)';
        case 'docx': return 'Word Document (.docx)';
        case 'csv': return 'CSV Spreadsheet (.csv)';
        case 'json': return 'JSON Data (.json)';
        case 'txt': return 'Plain Text (.txt)';
        case 'md': return 'Markdown (.md)';
        case 'html': return 'HTML Webpage (.html)';
        default: return fmt.toUpperCase();
      }
    }

    function getUniversalTargets(src) {
      window.getUniversalTargets = getUniversalTargets;
      let targets;
      if (src === 'pdf') {
        targets = [
          { id: 'docx', name: 'Word Document (.docx)', ext: 'docx', icon: 'description', color: 'bg-brand-cyan', desc: 'Editable Microsoft Word / Google Docs file' },
          { id: 'pptx', name: 'PowerPoint Slides (.pptx)', ext: 'pptx', icon: 'co_present', color: 'bg-brand-orange', desc: 'Editable OpenXML PowerPoint presentation' },
          { id: 'xlsx', name: 'Excel Spreadsheet (.xlsx)', ext: 'xlsx', icon: 'table_chart', color: 'bg-brand-lime', desc: 'Structured spreadsheet table data' },
          { id: 'jpg', name: 'JPEG Images (.jpg / .zip)', ext: 'zip', icon: 'image', color: 'bg-brand-yellow', desc: 'Crystal clear rendered JPG pages' },
          { id: 'png', name: 'PNG Images (.png / .zip)', ext: 'zip', icon: 'image', color: 'bg-brand-lime', desc: 'High fidelity lossless page renders' },
          { id: 'webp', name: 'WebP Images (.webp / .zip)', ext: 'zip', icon: 'image', color: 'bg-brand-pink', desc: 'Next-gen compact compressed images' },
          { id: 'txt', name: 'Plain Text (.txt)', ext: 'txt', icon: 'article', color: 'bg-brand-purple', desc: 'Clean extracted document text' },
          { id: 'html', name: 'HTML Webpage (.html)', ext: 'html', icon: 'code', color: 'bg-brand-orange', desc: 'Responsive web layout with styling' }
        ];
      } else if (src === 'pptx') {
        targets = [
          { id: 'pdf', name: 'PDF Presentation (.pdf)', ext: 'pdf', icon: 'picture_as_pdf', color: 'bg-brand-lime', desc: 'Fixed layout PDF slide deck' },
          { id: 'txt', name: 'Slide Notes & Text (.txt)', ext: 'txt', icon: 'article', color: 'bg-brand-yellow', desc: 'Extracted slide text transcripts' },
          { id: 'html', name: 'HTML Presentation (.html)', ext: 'html', icon: 'code', color: 'bg-brand-orange', desc: 'Responsive web slide deck' }
        ];
      } else if (src === 'xlsx') {
        targets = [
          { id: 'pdf', name: 'Styled Table Report (.pdf)', ext: 'pdf', icon: 'table_view', color: 'bg-brand-lime', desc: 'Professional tabular PDF with headers & zebra rows' },
          { id: 'csv', name: 'CSV Spreadsheet (.csv)', ext: 'csv', icon: 'grid_on', color: 'bg-brand-yellow', desc: 'Standard comma-delimited tabular data' },
          { id: 'json', name: 'JSON Data (.json)', ext: 'json', icon: 'data_object', color: 'bg-brand-pink', desc: 'Structured JSON objects array' },
          { id: 'docx', name: 'Word Table (.docx)', ext: 'docx', icon: 'description', color: 'bg-brand-cyan', desc: 'Word document with formatted table grid' }
        ];
      } else if (['jpg', 'png', 'webp', 'svg', 'image'].includes(src)) {
        targets = [
          { id: 'pdf', name: 'PDF Document (.pdf)', ext: 'pdf', icon: 'picture_as_pdf', color: 'bg-brand-lime', desc: 'Standard vector PDF with crisp image embedding' },
          { id: 'png', name: 'Lossless PNG (.png)', ext: 'png', icon: 'image', color: 'bg-brand-cyan', colorName: 'cyan', desc: 'Lossless transparency and fidelity' },
          { id: 'jpg', name: 'JPEG Photo (.jpg)', ext: 'jpg', icon: 'image', color: 'bg-brand-yellow', desc: 'Optimized web photo compression' },
          { id: 'webp', name: 'WebP Next-Gen (.webp)', ext: 'webp', icon: 'image', color: 'bg-brand-pink', desc: 'Small file size with high visual quality' }
        ];
      } else if (src === 'docx') {
        targets = [
          { id: 'pdf', name: 'Visual PDF Document (.pdf)', ext: 'pdf', icon: 'picture_as_pdf', color: 'bg-brand-lime', desc: 'Rendered visual PDF preserving layout closely (image-based pages; text fallback on opt-in)' },
          { id: 'pptx', name: 'PowerPoint Presentation (.pptx)', ext: 'pptx', icon: 'co_present', color: 'bg-brand-orange', desc: 'Convert headings into presentation slides' },
          { id: 'txt', name: 'Plain Text (.txt)', ext: 'txt', icon: 'article', color: 'bg-brand-yellow', desc: 'Clean extracted text paragraphs' },
          { id: 'html', name: 'HTML Webpage (.html)', ext: 'html', icon: 'code', color: 'bg-brand-orange', desc: 'Structured web page document' }
        ];
      } else if (['txt', 'md', 'html'].includes(src)) {
        targets = [
          { id: 'pdf', name: 'PDF Document (.pdf)', ext: 'pdf', icon: 'picture_as_pdf', color: 'bg-brand-lime', desc: 'Styled multi-page PDF with margins and pagination' },
          { id: 'docx', name: 'Word Document (.docx)', ext: 'docx', icon: 'description', color: 'bg-brand-cyan', desc: 'Editable Microsoft Word document' },
          { id: 'html', name: 'HTML Webpage (.html)', ext: 'html', icon: 'code', color: 'bg-brand-orange', desc: 'Semantic web layout' },
          { id: 'txt', name: 'Plain Text (.txt)', ext: 'txt', icon: 'article', color: 'bg-brand-yellow', desc: 'Raw text file' }
        ];
      } else if (['csv', 'json'].includes(src)) {
        targets = [
          { id: 'xlsx', name: 'Excel Spreadsheet (.xlsx)', ext: 'xlsx', icon: 'table_chart', color: 'bg-brand-lime', desc: 'Microsoft Excel OpenXML spreadsheet' },
          { id: 'pdf', name: 'Styled Table Report (.pdf)', ext: 'pdf', icon: 'table_view', color: 'bg-brand-lime', desc: 'Professional tabular PDF with headers & zebra rows' },
          { id: 'docx', name: 'Word Table (.docx)', ext: 'docx', icon: 'description', color: 'bg-brand-cyan', desc: 'Word document with formatted table grid' },
          { id: 'csv', name: 'CSV Spreadsheet (.csv)', ext: 'csv', icon: 'grid_on', color: 'bg-brand-yellow', desc: 'Standard comma-delimited tabular data' },
          { id: 'json', name: 'JSON Data (.json)', ext: 'json', icon: 'data_object', color: 'bg-brand-pink', desc: 'Structured JSON objects array' }
        ];
      } else {
        targets = [
          { id: 'pdf', name: 'PDF Document (.pdf)', ext: 'pdf', icon: 'picture_as_pdf', color: 'bg-brand-lime', desc: 'Standard PDF file' },
          { id: 'txt', name: 'Plain Text (.txt)', ext: 'txt', icon: 'article', color: 'bg-brand-yellow', desc: 'Plain text file' }
        ];
      }
      return targets.filter(t => t.id !== src && !(window.PDFZEN_POLICY && window.PDFZEN_POLICY.isConversionHeld(src, t.id)));
    }

    async function handleUniversalFileInput(file) {
      if (!file) return;
      if (!file.size || !/\.(pdf|docx|pptx|xlsx|csv|txt|md|markdown|html?|jpe?g|png|webp|svg|json|bmp|gif|doc|xls|ppt)$/i.test(file.name)) {
        resetUniversalWorkspace();
        showToast('Empty or unsupported file. Choose a listed format.', 'error');
        return;
      }
      if (file.size > 150 * 1024 * 1024) {
        showToast(`Loading large file (${formatBytes(file.size)}) into local RAM... hardware acceleration active`, "info");
      }

      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      const isOle2Magic = bytes.length >= 4 && bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11 && bytes[3] === 0xE0;
      const errBanner = document.getElementById('univ-error-banner');
      if (isOle2Magic || ext === 'doc' || ext === 'xls' || ext === 'ppt') {
        const msg = `Legacy binary Office files (.${ext || 'doc/xls/ppt'}) use binary OLE2 format rather than OpenXML ZIP. Please save as .docx, .xlsx, or .pptx first.`;
        showToast(msg, "error");
        const fi = document.getElementById('univ-file-input');
        if (fi) fi.value = '';
        if (errBanner) {
          errBanner.innerHTML = `<div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="text-xs font-black uppercase text-red-400">Unsupported Legacy Format</div><p class="text-xs font-mono font-bold mt-0.5 break-words"></p></div><button type="button" onclick="this.closest('#univ-error-banner').classList.add('hidden')" class="px-2 py-1 rounded border border-black text-[10px] font-black shrink-0">Dismiss</button></div>`;
          const p = errBanner.querySelector('p');
          if (p) p.innerText = msg;
          errBanner.classList.remove('hidden');
        }
        return;
      }
      if (errBanner) { errBanner.classList.add('hidden'); errBanner.innerHTML = ''; }

      univState.file = file;
      univState.bytes = bytes;
      univState.sourceFormat = detectFileFormat(file.name);

      // Populate file strip
      document.getElementById('univ-file-name').innerText = file.name;
      document.getElementById('univ-file-size').innerText = formatBytes(file.size);
      document.getElementById('univ-source-badge').innerText = univState.sourceFormat.toUpperCase();
      document.getElementById('univ-source-label').innerText = getFormatDisplayName(univState.sourceFormat);

      // Icons
      const iconMap = {
        pdf: 'picture_as_pdf',
        pptx: 'co_present',
        xlsx: 'table_chart',
        jpg: 'image',
        png: 'image',
        webp: 'image',
        svg: 'image',
        docx: 'description',
        csv: 'grid_on',
        json: 'data_object',
        txt: 'article',
        md: 'article',
        html: 'code'
      };
      const univIconEl = document.getElementById('univ-file-icon');
      const univIconKey = iconMap[univState.sourceFormat] || 'description';
      if (univIconEl) {
        if (window.KitIcons && typeof window.KitIcons.set === 'function') {
          window.KitIcons.set(univIconEl, univIconKey, { className: 'w-6 h-6' });
        } else {
          univIconEl.innerText = univIconKey;
        }
      }

      // Switch view steps
      document.getElementById('univ-upload-step').classList.add('hidden');
      document.getElementById('univ-config-step').classList.remove('hidden');

      // Populate targets
      renderUniversalTargets(univState.sourceFormat);
    }

    function renderUniversalTargets(sourceFormat) {
      const container = document.getElementById('univ-targets-grid');
      container.innerHTML = '';

      const targets = getUniversalTargets(sourceFormat);
      targets.forEach((target, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'univ-target-btn p-4 rounded-2xl border-3 border-black text-left transition-all flex flex-col justify-between hover:bg-black/10';
        btn.style.backgroundColor = 'var(--card-bg)';
        btn.style.color = 'var(--fg)';
        btn.style.boxShadow = '4px 4px 0px #000';
        btn.setAttribute('data-target-id', target.id);
        btn.setAttribute('data-target-ext', target.ext);
        btn.setAttribute('data-target-name', target.name);
        btn.setAttribute('aria-pressed', index === 0 ? 'true' : 'false');

        btn.innerHTML = `
          <div class="flex items-center justify-between mb-2">
            <div class="w-10 h-10 rounded-xl ${target.color} text-black border-2 border-black flex items-center justify-center font-black">
              <span class="kit-icon-slot text-xl font-black" aria-hidden="true">${window.KitIcons ? window.KitIcons.svg(target.icon, 'w-5 h-5') : target.icon}</span>
            </div>
            <span class="sticker-badge px-2 py-0.5 rounded bg-black text-white text-[10px] uppercase font-black">.${target.ext}</span>
          </div>
          <div>
            <div class="text-sm font-black uppercase">${target.name}</div>
            <p class="text-[11px] opacity-80 font-bold mt-0.5 line-clamp-1">${target.desc}</p>
          </div>
        `;

        btn.onclick = () => selectUniversalTarget(target, btn);
        container.appendChild(btn);
      });

      if (targets.length > 0) {
        selectUniversalTarget(targets[0], container.children[0]);
      }
    }

    function selectUniversalTarget(target, btnElement) {
      if (typeof target === 'string') {
        const targets = getUniversalTargets(univState.sourceFormat) || [];
        target = targets.find(t => t.id === target) || { id: target, name: target.toUpperCase(), ext: target };
      }
      if (!target) return;

      univState.targetFormat = target.id;
      const targetLabel = document.getElementById('univ-target-label');
      if (targetLabel) targetLabel.innerText = target.name || target.id.toUpperCase();
      const execText = document.getElementById('univ-execute-text');
      if (execText) execText.innerText = `Convert to ${target.id.toUpperCase()} Now`;

      if (!btnElement) {
        btnElement = document.querySelector(`.univ-target-btn[data-target-id="${target.id}"]`);
      }

      if (btnElement) {
        document.querySelectorAll('.univ-target-btn').forEach(b => {
          b.className = 'univ-target-btn p-4 rounded-2xl border-3 border-black text-left transition-all flex flex-col justify-between hover:bg-black/10';
          b.style.backgroundColor = 'var(--card-bg)';
          b.style.color = 'var(--fg)';
          b.style.boxShadow = '4px 4px 0px #000';
          b.setAttribute('aria-pressed', 'false');
        });
        btnElement.className = 'univ-target-btn p-4 rounded-2xl border-3 border-black text-left transition-all flex flex-col justify-between bg-brand-yellow text-black ring-3 ring-black font-black';
        btnElement.style.backgroundColor = '';
        btnElement.style.color = '#000000';
        btnElement.style.boxShadow = '6px 6px 0px #000';
        btnElement.setAttribute('aria-pressed', 'true');
      }

      renderUniversalContextSettings(univState.sourceFormat, target.id);
    }
    window.selectUniversalTarget = selectUniversalTarget;
    window.handleUniversalFileInput = handleUniversalFileInput;
    window.resetUniversalWorkspace = resetUniversalWorkspace;
    window.executeUniversalConversion = executeUniversalConversion;

    function renderUniversalContextSettings(sourceFmt, targetFmt) {
      const container = document.getElementById('univ-context-settings');
      container.innerHTML = '';

      const wrapper = document.createElement('div');
      wrapper.className = 'boxy-card p-5 bg-card-bg border-3 border-black space-y-4';
      wrapper.style.backgroundColor = 'var(--card-bg)';

      const docDefaultTitle = univState.file ? univState.file.name.replace(/\.[^/.]+$/, "") : "Document";

      if (targetFmt === 'pdf') {
        const isTable = ['csv', 'json'].includes(sourceFmt);
        const isDocx = sourceFmt === 'docx';
        wrapper.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 font-black text-xs uppercase text-brand-lime">
              <span class="kit-icon-slot text-base font-black" aria-hidden="true">${window.KitIcons ? window.KitIcons.svg(isDocx ? 'description' : 'settings', 'w-4 h-4') : (isDocx ? 'description' : 'settings')}</span>
              <span>${isDocx ? 'Visual Word Document Rendering (Best-Effort)' : 'PDF Output Settings'}</span>
            </div>
            ${isDocx ? '<span class="sticker-badge px-2.5 py-1 rounded bg-brand-yellow text-black text-[11px] font-black uppercase">Image-Based Visual PDF • Non-Selectable Text</span>' : ''}
          </div>
          ${isDocx ? '<label class="flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" id="univ-opt-docx-text-fallback" class="rounded border-2 border-black"/><span>Allow plain-text fallback if visual render fails (loses layout/images)</span></label>' : ''}
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Document Title</label>
              <input type="text" id="univ-opt-doc-title" value="${escapeXml(docDefaultTitle)}" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)"/>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Font Family</label>
              <select id="univ-opt-doc-font" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="Helvetica">Helvetica (Standard Sans)</option>
                <option value="Times New Roman">Times New Roman (Serif)</option>
                <option value="Courier New">Courier (Monospace)</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Page Orientation</label>
              <select id="univ-opt-orientation" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="auto">Auto (Detect)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Page Size</label>
              <select id="univ-opt-pagesize" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="a4">Standard A4</option>
                <option value="letter">US Letter</option>
                <option value="fit">Fit Content Exactly</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">${isTable ? 'Table Theme' : 'Accent Theme'}</label>
              <select id="univ-opt-theme" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="lime">Neo-Brutalist Lime</option>
                <option value="yellow">Cyber Yellow</option>
                <option value="cyan">Digital Cyan</option>
                <option value="clean">Clean Minimalist</option>
              </select>
            </div>
            <div class="space-y-1.5 flex items-center gap-3 pt-6">
              <label class="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input type="checkbox" id="univ-opt-grayscale" class="rounded border-2 border-black text-brand-lime focus:ring-0"/>
                <span>Grayscale / Monochrome</span>
              </label>
            </div>
          </div>
        `;
        container.appendChild(wrapper);
      } else if (['jpg', 'png', 'webp'].includes(targetFmt)) {
        wrapper.innerHTML = `
          <div class="flex items-center gap-2 font-black text-xs uppercase text-brand-yellow">
            <span class="kit-icon-slot text-base font-black" aria-hidden="true">${window.KitIcons ? window.KitIcons.svg('photo_camera', 'w-4 h-4') : 'photo_camera'}</span>
            <span>Image Rendering Quality</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Resolution Scale</label>
              <select id="univ-opt-scale" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="1.0" selected>Native Resolution (1.0x)</option>
                <option value="1.5">High Definition (1.5x)</option>
                <option value="2.0">2.0x Upscale (Subject to 16 MP guard)</option>
              </select>
            </div>
            ${targetFmt !== 'png' ? `<div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Compression Quality</label>
              <select id="univ-opt-quality" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="0.92">High Quality (92%)</option>
                <option value="1.0">Maximum Fidelity (100%)</option>
                <option value="0.80">Compact Web (80%)</option>
              </select>
            </div>` : '<div class="text-xs font-bold opacity-75 flex items-center">PNG is lossless (no compression quality slider needed).</div>'}
          </div>
        `;
        container.appendChild(wrapper);
      } else if (targetFmt === 'docx') {
        const isTable = ['csv', 'json'].includes(sourceFmt);
        wrapper.innerHTML = `
          <div class="flex items-center gap-2 font-black text-xs uppercase text-brand-cyan">
            <span class="kit-icon-slot text-base font-black" aria-hidden="true">${window.KitIcons ? window.KitIcons.svg('article', 'w-4 h-4') : 'article'}</span>
            <span>Word (.docx) Formatting</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Document Title</label>
              <input type="text" id="univ-opt-doc-title" value="${escapeXml(docDefaultTitle)}" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)"/>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Font Family</label>
              <select id="univ-opt-doc-font" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="Calibri">Calibri (Standard)</option>
                <option value="Arial">Arial Clean</option>
                <option value="Times New Roman">Times New Roman (Academic)</option>
                <option value="Courier New">Courier (Monospace)</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Page Orientation</label>
              <select id="univ-opt-orientation" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Page Size</label>
              <select id="univ-opt-pagesize" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="a4">Standard A4</option>
                <option value="letter">US Letter</option>
              </select>
            </div>
            ${isTable ? `
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Table Theme</label>
              <select id="univ-opt-theme" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="lime">Neo-Brutalist Lime</option>
                <option value="yellow">Cyber Yellow</option>
                <option value="cyan">Digital Cyan</option>
                <option value="clean">Clean Minimalist</option>
              </select>
            </div>
            ` : ''}
          </div>
        `;
        container.appendChild(wrapper);
      } else if (targetFmt === 'pptx') {
        wrapper.innerHTML = `
          <div class="flex items-center gap-2 font-black text-xs uppercase text-brand-orange">
            <span class="kit-icon-slot text-base font-black" aria-hidden="true">${window.KitIcons ? window.KitIcons.svg('co_present', 'w-4 h-4') : 'co_present'}</span>
            <span>PowerPoint (.pptx) Slide Presentation</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Slide Aspect Ratio</label>
              <select id="univ-opt-pptx-aspect" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="16:9" selected>16:9 Widescreen (Modern Displays)</option>
                <option value="4:3">4:3 Standard (Classic Displays)</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Presentation Theme</label>
              <select id="univ-opt-pptx-theme" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="minimal" selected>Light Clean Minimal (Pure White)</option>
                <option value="dark">Dark High-Contrast (#141724)</option>
                <option value="boxy">Neo-Brutalist Multi-Color Accent</option>
              </select>
            </div>
          </div>
        `;
        container.appendChild(wrapper);
      } else if (targetFmt === 'xlsx') {
        wrapper.innerHTML = `
          <div class="flex items-center gap-2 font-black text-xs uppercase text-brand-lime">
            <span class="kit-icon-slot text-base font-black" aria-hidden="true">${window.KitIcons ? window.KitIcons.svg('table_chart', 'w-4 h-4') : 'table_chart'}</span>
            <span>Excel Spreadsheet Settings</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Export Format</label>
              <select id="univ-opt-xlsx-format" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="xlsx" selected>Excel OpenXML Workbook (.xlsx)</option>
                <option value="csv">Comma-Separated Values (.csv)</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-black uppercase">Document Title</label>
              <input type="text" id="univ-opt-doc-title" value="${escapeXml(docDefaultTitle)}" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)"/>
            </div>
          </div>
        `;
        container.appendChild(wrapper);
      } else if (targetFmt === 'html' && sourceFmt === 'pdf') {
        wrapper.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 font-black text-xs uppercase text-brand-cyan">
              ${kitIconHtml('html', 'w-4 h-4')}
              <span>PDF &rarr; HTML Export Mode</span>
            </div>
            <span class="sticker-badge px-2 py-0.5 rounded bg-brand-lime text-black text-[10px] font-black uppercase">100% Offline • Zero External Fonts</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5 sm:col-span-2">
              <label for="univ-opt-html-mode" class="text-xs font-black uppercase">Conversion Mode</label>
              <select id="univ-opt-html-mode" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="semantic" selected>Semantic Text Mode (Selectable HTML — headings, paragraphs, lists, code, tables)</option>
                <option value="visual">Visual Page Layout Mode (Embedded page images — preserves exact layout &amp; charts, non-selectable text)</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label for="univ-opt-scale" class="text-xs font-black uppercase">Visual Mode Resolution</label>
              <select id="univ-opt-scale" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)">
                <option value="1.25">Compact (1.25x — smaller HTML)</option>
                <option value="1.5" selected>Balanced (1.5x)</option>
                <option value="2.0">Sharp (2.0x — larger HTML)</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <label for="univ-opt-doc-title" class="text-xs font-black uppercase">Document Title</label>
              <input type="text" id="univ-opt-doc-title" value="${escapeXml(docDefaultTitle)}" class="w-full bg-black/10 border-2 border-black rounded-lg p-2 text-xs font-bold outline-none" style="color: var(--fg)"/>
            </div>
          </div>
          <p class="text-[11px] font-bold opacity-80">Semantic mode reconstructs lines, paragraphs, headings, lists, and code blocks offline. Scanned image-only PDFs require Visual mode (or OCR).</p>
        `;
        container.appendChild(wrapper);
      }
    }

    function updateUnivProgress(pct, statusText, subText) {
      const fill = document.getElementById('univ-progress-bar-fill');
      const text = document.getElementById('univ-progress-percentage');
      const status = document.getElementById('univ-progress-status');
      const sub = document.getElementById('univ-progress-substatus');

      if (fill) {
        fill.style.width = `${pct}%`;
        if (!fill.classList.contains('progress-shimmer')) fill.classList.add('progress-shimmer');
      }
      if (text) text.innerText = `${pct}%`;
      if (status && statusText) status.innerText = statusText;
      if (sub && subText) sub.innerText = subText;
    }

    // ==========================================
    // EXECUTE UNIVERSAL CONVERSION PIPELINES
    // ==========================================
    async function executeUniversalConversion() {
      if (!univState.file || !univState.bytes) {
        showToast("Please drop or choose a file first.", "error");
        return;
      }

      const uErrBanner = document.getElementById('univ-error-banner');
      if (uErrBanner) { uErrBanner.classList.add('hidden'); uErrBanner.innerHTML = ''; }
      document.getElementById('univ-config-step').classList.add('hidden');
      document.getElementById('univ-progress-step').classList.remove('hidden');
      updateUnivProgress(15, "Reading file bytes...", "Allocating memory buffers in browser RAM");

      const src = univState.sourceFormat;
      const tgt = univState.targetFormat;
      const baseName = univState.file.name.replace(/\.[^/.]+$/, "");

      if (window.PDFZEN_POLICY && window.PDFZEN_POLICY.isConversionHeld(src, tgt)) {
        const capMsg = `${src.toUpperCase()} -> ${tgt.toUpperCase()} is temporarily unavailable under review hold until isolated rendering is verified.`;
        showToast(capMsg, "error");
        document.getElementById('univ-progress-step').classList.add('hidden');
        document.getElementById('univ-config-step').classList.remove('hidden');
        if (uErrBanner) {
          const p = document.createElement('p');
          p.className = 'text-xs font-mono font-bold text-red-400';
          p.textContent = capMsg;
          uErrBanner.appendChild(p);
          uErrBanner.classList.remove('hidden');
        }
        return;
      }

      const opMgr = (typeof window !== 'undefined' && window.pdfzenOpManager) ? window.pdfzenOpManager : null;
      const op = opMgr ? opMgr.start(`univ-${src}-${tgt}`) : null;
      const isCurrentOp = () => !opMgr || !op || opMgr.isCurrent(op);

      try {
        // --- 1. PDF ➔ TARGET ---
        if (src === 'pdf') {
          if (tgt === 'docx') {
            await runUnivPdfToDocx(baseName);
          } else if (tgt === 'pptx') {
            await runUnivPdfToPptx(baseName);
          } else if (tgt === 'xlsx') {
            await runUnivPdfToXlsx(baseName);
          } else if (['jpg', 'png', 'webp'].includes(tgt)) {
            await runUnivPdfToImages(tgt, baseName);
          } else if (tgt === 'txt') {
            await runUnivPdfToTxt(baseName);
          } else if (tgt === 'html') {
            await runUnivPdfToHtml(baseName);
          } else {
            throw new Error(`Conversion from PDF to ${tgt} is not supported.`);
          }
        }
        // --- 2. IMAGES ➔ TARGET ---
        else if (['jpg', 'png', 'webp', 'svg', 'image'].includes(src)) {
          if (tgt === 'pdf') {
            await runUnivImageToPdf(baseName);
          } else if (['jpg', 'png', 'webp'].includes(tgt)) {
            await runUnivImageTranscode(tgt, baseName);
          } else {
            throw new Error(`Conversion from ${src} to ${tgt} is not supported.`);
          }
        }
        // --- 3. DOCX ➔ TARGET ---
        else if (src === 'docx') {
          if (tgt === 'pdf') {
            await runUnivDocxToPdf(baseName);
          } else if (tgt === 'pptx') {
            await runUnivDocxToPptx(baseName);
          } else if (tgt === 'txt') {
            await runUnivDocxToTxt(baseName);
          } else if (tgt === 'html') {
            await runUnivDocxToHtml(baseName);
          } else {
            throw new Error(`Conversion from DOCX to ${tgt} is not supported.`);
          }
        }
        // --- 4. PPTX ➔ TARGET ---
        else if (src === 'pptx') {
          if (tgt === 'pdf') {
            await runUnivPptxToPdf(baseName);
          } else if (tgt === 'txt') {
            await runUnivPptxToTxt(baseName);
          } else if (tgt === 'html') {
            await runUnivPptxToHtml(baseName);
          } else {
            throw new Error(`Conversion from PPTX to ${tgt} is not supported.`);
          }
        }
        // --- 5. XLSX ➔ TARGET ---
        else if (src === 'xlsx') {
          if (tgt === 'pdf') {
            await runUnivXlsxToPdf(baseName);
          } else if (tgt === 'csv') {
            await runUnivXlsxToCsv(baseName);
          } else if (tgt === 'json') {
            await runUnivXlsxToJson(baseName);
          } else if (tgt === 'docx') {
            await runUnivXlsxToDocx(baseName);
          } else {
            throw new Error(`Conversion from XLSX to ${tgt} is not supported.`);
          }
        }
        // --- 6. SPREADSHEET & DATA (CSV / JSON) ➔ TARGET ---
        else if (['csv', 'json'].includes(src)) {
          if (tgt === 'xlsx') {
            await runUnivDataToXlsx(src, baseName);
          } else if (tgt === 'pdf') {
            await runUnivDataToPdf(src, baseName);
          } else if (tgt === 'docx') {
            await runUnivDataToDocx(src, baseName);
          } else if (tgt === 'csv') {
            await runUnivDataToCsv(src, baseName);
          } else if (tgt === 'json') {
            await runUnivDataToJson(src, baseName);
          } else {
            throw new Error(`Conversion from ${src} to ${tgt} is not supported.`);
          }
        }
        // --- 7. TEXT / MARKDOWN / HTML ➔ TARGET ---
        else if (['txt', 'md', 'html'].includes(src)) {
          if (tgt === 'pdf') {
            await runUnivTextToPdf(src, baseName);
          } else if (tgt === 'docx') {
            await runUnivTextToDocx(src, baseName);
          } else if (tgt === 'html') {
            await runUnivTextToHtml(src, baseName);
          } else if (tgt === 'txt') {
            await runUnivTextToTxt(src, baseName);
          } else {
            throw new Error(`Conversion from ${src} to ${tgt} is not supported.`);
          }
        } else {
          throw new Error(`Format ${src} conversion pipeline not recognized.`);
        }

        if (!isCurrentOp()) return;
        if (!univState.convertedBlob?.size) throw new Error('No output was produced.');
        if (opMgr && op) opMgr.complete(op, univState.convertedBlob);
        updateUnivProgress(100, "Done!", "Conversion successful!");
        if (univState.downloadTimer) clearTimeout(univState.downloadTimer);
        univState.downloadTimer = setTimeout(() => {
          if (op && op.signal.aborted) return;
          if (opMgr && opMgr.current && opMgr.current !== op) return;
          showUnivDownloadStep();
          triggerConfetti();
        }, 300);

      } catch (err) {
        if (!isCurrentOp()) return;
        if (opMgr && op) opMgr.fail(op, err);
        univState.convertedBlob = null;
        showToast(`Conversion failed: ${err.message}`, "error");
        document.getElementById('univ-progress-step').classList.add('hidden');
        document.getElementById('univ-config-step').classList.remove('hidden');
        const uErrBanner = document.getElementById('univ-error-banner');
        if (uErrBanner) {
          uErrBanner.innerHTML = `<div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="text-xs font-black uppercase text-red-400">Conversion Failed</div><p class="text-xs font-mono font-bold mt-0.5 break-words"></p></div><button type="button" onclick="this.closest('#univ-error-banner').classList.add('hidden')" class="px-2 py-1 rounded border border-black text-[10px] font-black shrink-0">Dismiss</button></div>`;
          const p = uErrBanner.querySelector('p');
          if (p) p.innerText = err.message || 'Conversion error';
          uErrBanner.classList.remove('hidden');
        }
      }
    }

    function showUnivDownloadStep() {
      if (!univState || !univState.convertedBlob) return;
      document.getElementById('univ-progress-step')?.classList.add('hidden');
      document.getElementById('univ-download-step')?.classList.remove('hidden');

      if (!(univState.convertedBlob instanceof Blob)) {
        if (univState.convertedBlob instanceof Uint8Array || univState.convertedBlob instanceof ArrayBuffer) {
          univState.convertedBlob = new Blob([univState.convertedBlob], { type: 'application/octet-stream' });
        } else {
          return;
        }
      }

      if (univState.downloadUrl) {
        try { URL.revokeObjectURL(univState.downloadUrl); } catch (e) {}
      }
      const url = URL.createObjectURL(univState.convertedBlob);
      univState.downloadUrl = url;

      const btn = document.getElementById('univ-main-download-btn');
      if (btn) {
        btn.href = url;
        btn.download = univState.convertedFilename;
      }

      const btnText = document.getElementById('univ-download-btn-text');
      if (btnText) btnText.innerText = `DOWNLOAD ${univState.convertedFilename.toUpperCase()}`;

      const info = document.getElementById('univ-download-info');
      if (info) {
        const sizeStr = univState.convertedBlob ? formatBytes(univState.convertedBlob.size) : '0 B';
        info.innerText = `Created ${univState.convertedFilename} (${sizeStr}) in client memory.`;
      }
      renderDownloadBlobPreview(univState.convertedBlob, univState.convertedFilename, document.getElementById('univ-result-preview'), url);
      announceA11y(`Conversion finished. ${univState.convertedFilename} is ready to download.`);
    }

    function showUniversalDownloadStep() {
      return showUnivDownloadStep();
    }
    window.showUniversalDownloadStep = showUniversalDownloadStep;
    window.showUnivDownloadStep = showUnivDownloadStep;

    // --- PIPELINE IMPLEMENTATIONS ---

    // PDF to PowerPoint (.pptx)
    async function runUnivPdfToPptx(baseName) {
      updateUnivProgress(40, "Parsing PDF slides...", "Rendering canvas layers and extracting text");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(univState.bytes) }).promise;
      const slidesData = [];
      const userAspect = document.getElementById('univ-opt-pptx-aspect')?.value;
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'landscape';
      const aspectRatio = userAspect || (orientation === 'portrait' ? '4:3' : '16:9');
      const theme = document.getElementById('univ-opt-pptx-theme')?.value || 'minimal';

      for (let i = 1; i <= pdf.numPages; i++) {
        updateUnivProgress(40 + Math.floor((i / pdf.numPages) * 50), `Rendering slide ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const slideText = textContent.items.map(it => it.str).join(' ').trim();

        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width; canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        const pngBlob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        const pngBuf = await pngBlob.arrayBuffer();

        slidesData.push({ text: slideText, imageBytes: new Uint8Array(pngBuf) });
      }

      updateUnivProgress(90, "Packaging OpenXML PowerPoint presentation...", "Writing OpenXML ZIP presentationML");
      univState.convertedBlob = await createOpenXmlPptxBlob(slidesData, { aspectRatio, theme });
      univState.convertedFilename = `${baseName}.pptx`;
    }

    // PDF to Excel (.xlsx)
    async function runUnivPdfToXlsx(baseName) {
      updateUnivProgress(40, "Extracting table rows from PDF...", "Analyzing coordinate text layers");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(univState.bytes) }).promise;
      const allRows = [];

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const items = textContent.items;
        if (!items || items.length === 0) continue;

        const lineBuckets = [];
        const sortedItems = [...items].sort((a, b) => b.transform[5] - a.transform[5]);

        for (const item of sortedItems) {
          const text = (item.str || '').trim();
          if (!text) continue;
          const x = item.transform[4];
          const y = item.transform[5];
          let matchedBucket = lineBuckets.find(b => Math.abs(b.y - y) <= 4);
          if (!matchedBucket) {
            matchedBucket = { y, items: [] };
            lineBuckets.push(matchedBucket);
          }
          matchedBucket.items.push({ x, text, width: item.width || 0 });
        }

        lineBuckets.sort((a, b) => b.y - a.y);

        for (const bucket of lineBuckets) {
          bucket.items.sort((a, b) => a.x - b.x);
          const rowCells = [];
          let currentCell = '';
          let prevX = null;
          let prevW = 0;

          for (const it of bucket.items) {
            if (prevX === null) {
              currentCell = it.text;
            } else {
              const gap = it.x - (prevX + prevW);
              if (gap > 12) {
                rowCells.push(currentCell);
                currentCell = it.text;
              } else {
                currentCell += ' ' + it.text;
              }
            }
            prevX = it.x;
            prevW = it.width || 0;
          }
          if (currentCell) rowCells.push(currentCell);
          if (rowCells.length > 0) allRows.push(rowCells);
        }
      }

      if (allRows.length === 0) {
        throw new Error('No extractable text/table rows found in this PDF. Scanned documents require OCR.');
      }

      const exportFmt = document.getElementById('univ-opt-xlsx-format')?.value || 'xlsx';
      if (exportFmt === 'csv') {
        const csvContent = allRows.map(r => r.map(c => {
          const s = String(c ?? '');
          return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
        }).join(',')).join('\r\n');
        univState.convertedBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
        univState.convertedFilename = `${baseName}.csv`;
      } else {
        updateUnivProgress(90, "Generating OpenXML Excel (.xlsx)...", "Packaging spreadsheetML workbook");
        univState.convertedBlob = await createOpenXmlXlsxBlob(allRows);
        univState.convertedFilename = `${baseName}.xlsx`;
      }
    }

    async function parsePptxSlidesText(zip) {
      let slideFiles = [];
      try {
        const presXml = await zip.file('ppt/presentation.xml')?.async('text');
        const relsXml = await zip.file('ppt/_rels/presentation.xml.rels')?.async('text');
        if (presXml && relsXml) {
          const relMap = {};
          for (const rm of relsXml.matchAll(/<Relationship\b[^>]*>/gi)) {
            const tag = rm[0];
            const idM = tag.match(/\bId="([^"]+)"/i);
            const tgtM = tag.match(/\bTarget="([^"]+)"/i);
            if (idM && tgtM) {
              const target = tgtM[1].replace(/^\/+/, '').replace(/^ppt\//i, '');
              relMap[idM[1]] = `ppt/${target}`;
            }
          }
          for (const sm of presXml.matchAll(/<p:sldId\b[^>]*r:id="([^"]+)"/gi)) {
            const f = relMap[sm[1]];
            if (f && zip.file(f)) slideFiles.push(f);
          }
        }
      } catch (_) {}
      if (!slideFiles.length) {
        slideFiles = Object.keys(zip.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/i.test(f));
        slideFiles.sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));
      }

      const slides = [];
      for (const sf of slideFiles) {
        const xml = await zip.file(sf)?.async('text');
        if (!xml) continue;
        const pMatches = xml.match(/<a:p\b[^>]*>(.*?)<\/a:p>/gs) || [];
        const paragraphs = [];
        for (const p of pMatches) {
          const tMatches = p.match(/<a:t(?:\s+[^>]*)?>(.*?)<\/a:t>/gs) || [];
          if (tMatches.length > 0) {
            const pText = tMatches.map(t => unescapeXml(t.replace(/<[^>]+>/g, ''))).join('').trim();
            if (pText) paragraphs.push(pText);
          }
        }
        if (paragraphs.length === 0) {
          const textMatches = xml.match(/<a:t(?:\s+[^>]*)?>(.*?)<\/a:t>/gs) || [];
          const fallback = textMatches.map(m => unescapeXml(m.replace(/<[^>]+>/g, '')).trim()).filter(Boolean).join(' ');
          slides.push(fallback || '(Blank slide)');
        } else {
          slides.push(paragraphs.join('\n'));
        }
      }
      return slides.length > 0 ? slides : ['(No slide content found)'];
    }

    // PPTX to PDF
    async function runUnivPptxToPdf(baseName) {
      updateUnivProgress(40, "Unpacking PPTX presentation package...", "Reading presentationML slides");
      const zip = await JSZip.loadAsync(univState.bytes);
      const slides = await parsePptxSlidesText(zip);

      updateUnivProgress(70, "Synthesizing PDF presentation slides...", "Rendering vector slide cards");
      const doc = await PDFLib.PDFDocument.create();
      const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const bodyFont = await doc.embedFont(PDFLib.StandardFonts.Helvetica);

      slides.forEach((rawSlideText, idx) => {
        const text = sanitizeWinAnsi(rawSlideText, true);
        const makeSlidePage = (partNum) => {
          const pg = doc.addPage([842, 595]);
          pg.drawRectangle({ x: 0, y: 0, width: 842, height: 595, color: PDFLib.rgb(0.96, 0.97, 0.98) });
          pg.drawRectangle({ x: 40, y: 40, width: 762, height: 515, color: PDFLib.rgb(1, 1, 1), borderColor: PDFLib.rgb(0, 0, 0), borderWidth: 3 });
          const heading = partNum > 1 ? `SLIDE ${idx + 1} (cont. ${partNum})` : `SLIDE ${idx + 1}`;
          pg.drawText(sanitizeWinAnsi(heading, false), { x: 60, y: 515, size: 22, font, color: PDFLib.rgb(0.06, 0.09, 0.16) });
          return pg;
        };

        let partNum = 1;
        let page = makeSlidePage(partNum);
        const lines = text.split('\n');
        let curY = 460;
        const emitLine = (ln, step) => {
          if (curY < 72) {
            partNum++;
            page = makeSlidePage(partNum);
            curY = 460;
          }
          page.drawText(sanitizeWinAnsi(ln, false), { x: 60, y: curY, size: 14, font: bodyFont, color: PDFLib.rgb(0.2, 0.25, 0.3) });
          curY -= step;
        };
        for (const para of lines) {
          const words = para.split(/\s+/).filter(Boolean);
          let curLine = '';
          for (const w of words) {
            const candidate = (curLine + ' ' + w).trim();
            if (bodyFont.widthOfTextAtSize(sanitizeWinAnsi(candidate, false), 14) > 720 && curLine) {
              emitLine(curLine, 22);
              curLine = w;
            } else {
              curLine = candidate;
            }
          }
          if (curLine) emitLine(curLine, 26);
        }
      });

      const pdfBytes = await doc.save();
      univState.convertedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      univState.convertedFilename = `${baseName}.pdf`;
    }

    // PPTX to Plain Text
    async function runUnivPptxToTxt(baseName) {
      updateUnivProgress(50, "Extracting presentation notes & slide text...", "Scanning OpenXML slides");
      const zip = await JSZip.loadAsync(univState.bytes);
      const slides = await parsePptxSlidesText(zip);
      const txt = slides.map((s, i) => `=== SLIDE ${i + 1} ===\n${s}\n`).join('\n');
      univState.convertedBlob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      univState.convertedFilename = `${baseName}.txt`;
    }

    // PPTX to HTML
    async function runUnivPptxToHtml(baseName) {
      updateUnivProgress(50, "Generating HTML presentation deck...", "Building responsive offline slide views");
      const zip = await JSZip.loadAsync(univState.bytes);
      const slides = await parsePptxSlidesText(zip);
      if (!slides.length) {
        throw new Error('No slides found in this PowerPoint file.');
      }
      const layoutMod = (typeof window !== 'undefined' && window.KitPdfTextLayout) ? window.KitPdfTextLayout : null;
      const esc = layoutMod ? layoutMod.escapeHtmlSafe : escapeXml;
      const slidesHtml = slides.map((s, i) => {
        const body = String(s || '').trim()
          ? String(s).split(/\r?\n/).filter(Boolean).map(ln => `<p>${esc(ln)}</p>`).join('\n')
          : '<p style="opacity:0.75;font-style:italic;">No extractable text found on this slide (it may contain only images, charts, or shapes).</p>';
        return `<section class="slide"><div class="page-label">Slide ${i + 1} of ${slides.length}</div>${body}</section>`;
      }).join('\n');

      const html = layoutMod
        ? layoutMod.buildStandaloneHtmlDoc({
            title: `${baseName} — Presentation`,
            subtitle: `${slides.length} slide(s) exported locally (offline, self-contained HTML)`,
            bodyHtml: slidesHtml,
            darkDeck: true
          })
        : `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><title>${esc(baseName)} — Presentation</title></head><body><h1>${esc(baseName)}</h1>${slidesHtml}</body></html>`;

      univState.convertedBlob = new Blob([html], { type: 'text/html;charset=utf-8' });
      univState.convertedFilename = `${baseName}.html`;
    }

    async function parseXlsxSheets(bytesOrZip) {
      const zip = (bytesOrZip && typeof bytesOrZip.file === 'function')
        ? bytesOrZip
        : await JSZip.loadAsync(bytesOrZip);

      const parseXmlDoc = (xmlStr) => {
        if (typeof DOMParser !== 'undefined') {
          try {
            const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
            if (doc && !doc.querySelector('parsererror')) return doc;
          } catch (e) {}
        }
        return null;
      };

      const sharedStrings = [];
      const sstXml = await zip.file('xl/sharedStrings.xml')?.async('text');
      if (sstXml) {
        const sstDoc = parseXmlDoc(sstXml);
        if (sstDoc) {
          const sis = sstDoc.getElementsByTagNameNS('*', 'si').length
            ? sstDoc.getElementsByTagNameNS('*', 'si')
            : sstDoc.getElementsByTagName('si');
          for (let i = 0; i < sis.length; i++) {
            const ts = sis[i].getElementsByTagNameNS('*', 't').length
              ? sis[i].getElementsByTagNameNS('*', 't')
              : sis[i].getElementsByTagName('t');
            let txt = '';
            for (let j = 0; j < ts.length; j++) txt += ts[j].textContent || '';
            sharedStrings.push(txt);
          }
        } else {
          const siMatches = sstXml.match(/<si\b[^>]*>(.*?)<\/si>/gs) || [];
          for (const si of siMatches) {
            const tMatches = si.match(/<t(?:\s+[^>]*)?>(.*?)<\/t>/gs) || [];
            sharedStrings.push(tMatches.map(t => unescapeXml(t.replace(/<[^>]+>/g, ''))).join(''));
          }
        }
      }

      const relMap = {};
      const wbRelsXml = await zip.file('xl/_rels/workbook.xml.rels')?.async('text');
      if (wbRelsXml) {
        const relDoc = parseXmlDoc(wbRelsXml);
        if (relDoc) {
          const rels = relDoc.getElementsByTagName('Relationship');
          for (let i = 0; i < rels.length; i++) {
            const rid = rels[i].getAttribute('Id');
            let tgt = rels[i].getAttribute('Target') || '';
            tgt = tgt.replace(/^\/+/, '');
            if (!tgt.startsWith('xl/')) tgt = 'xl/' + tgt.replace(/^\.\//, '');
            if (rid) relMap[rid] = tgt;
          }
        }
      }

      const sheetEntries = [];
      const wbXml = await zip.file('xl/workbook.xml')?.async('text');
      if (wbXml) {
        const wbDoc = parseXmlDoc(wbXml);
        if (wbDoc) {
          const shNodes = wbDoc.getElementsByTagNameNS('*', 'sheet').length
            ? wbDoc.getElementsByTagNameNS('*', 'sheet')
            : wbDoc.getElementsByTagName('sheet');
          for (let i = 0; i < shNodes.length; i++) {
            const name = shNodes[i].getAttribute('name') || `Sheet${i + 1}`;
            const rid = shNodes[i].getAttribute('r:id') || shNodes[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
            const path = (rid && relMap[rid] && zip.file(relMap[rid])) ? relMap[rid] : `xl/worksheets/sheet${i + 1}.xml`;
            if (zip.file(path)) sheetEntries.push({ name, path });
          }
        }
      }
      if (!sheetEntries.length) {
        Object.keys(zip.files)
          .filter(f => /^xl\/worksheets\/sheet\d+\.xml$/i.test(f))
          .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10))
          .forEach((path, i) => sheetEntries.push({ name: `Sheet${i + 1}`, path }));
      }

      const sheets = [];
      for (const entry of sheetEntries) {
        const sheetXml = await zip.file(entry.path)?.async('text');
        if (!sheetXml) continue;
        const rows = [];
        const sDoc = parseXmlDoc(sheetXml);
        if (sDoc) {
          const rowNodes = sDoc.getElementsByTagNameNS('*', 'row').length
            ? sDoc.getElementsByTagNameNS('*', 'row')
            : sDoc.getElementsByTagName('row');
          for (let r = 0; r < rowNodes.length; r++) {
            const rowCells = [];
            const cNodes = rowNodes[r].getElementsByTagNameNS('*', 'c').length
              ? rowNodes[r].getElementsByTagNameNS('*', 'c')
              : rowNodes[r].getElementsByTagName('c');
            for (let c = 0; c < cNodes.length; c++) {
              const cell = cNodes[c];
              const ref = cell.getAttribute('r') || '';
              const colMatch = ref.match(/^([A-Z]+)/i);
              const colIdx = colMatch ? letterToCol(colMatch[1]) : c;
              const type = cell.getAttribute('t') || '';
              const vNode = (cell.getElementsByTagNameNS('*', 'v')[0] || cell.getElementsByTagName('v')[0]);
              const vText = vNode ? (vNode.textContent ?? '') : '';
              let val = '';
              if (type === 's') {
                val = sharedStrings[parseInt(vText, 10)] ?? '';
              } else if (type === 'inlineStr') {
                const ts = cell.getElementsByTagNameNS('*', 't').length
                  ? cell.getElementsByTagNameNS('*', 't')
                  : cell.getElementsByTagName('t');
                for (let k = 0; k < ts.length; k++) val += ts[k].textContent || '';
              } else if (type === 'b') {
                val = vText === '1' ? 'TRUE' : 'FALSE';
              } else {
                val = vText;
              }
              while (rowCells.length < colIdx) rowCells.push('');
              rowCells[colIdx] = val;
            }
            if (rowCells.some(x => String(x).trim() !== '')) rows.push(rowCells);
          }
        } else {
          const rowMatches = sheetXml.match(/<row\b[^>]*>(.*?)<\/row>/gs) || [];
          for (const rMatch of rowMatches) {
            const rowCells = [];
            const cellMatches = rMatch.match(/<c\b[^>]*>(.*?)<\/c>|<c\b[^>]*\/>/gs) || [];
            for (const cMatch of cellMatches) {
              const rAttr = cMatch.match(/\br="([A-Z]+)(\d+)"/i);
              const targetColIdx = rAttr ? letterToCol(rAttr[1]) : -1;
              const tAttr = cMatch.match(/\bt="([^"]+)"/)?.[1] || '';
              const valMatch = cMatch.match(/<v>(.*?)<\/v>/s);
              let cellText = '';
              if (tAttr === 's' && valMatch) {
                cellText = sharedStrings[parseInt(valMatch[1], 10)] ?? '';
              } else if (tAttr === 'inlineStr') {
                const tMatches = cMatch.match(/<t(?:\s+[^>]*)?>(.*?)<\/t>/gs) || [];
                cellText = tMatches.map(t => unescapeXml(t.replace(/<[^>]+>/g, ''))).join('');
              } else if (tAttr === 'b' && valMatch) {
                cellText = valMatch[1] === '1' ? 'TRUE' : 'FALSE';
              } else if (valMatch) {
                cellText = unescapeXml(valMatch[1]);
              }
              if (targetColIdx >= 0) {
                while (rowCells.length < targetColIdx) rowCells.push('');
                rowCells[targetColIdx] = cellText;
              } else {
                rowCells.push(cellText);
              }
            }
            if (rowCells.some(c => c !== '')) rows.push(rowCells);
          }
        }
        sheets.push({ name: entry.name, rows });
      }
      return sheets.length ? sheets : [];
    }
    window.parseXlsxSheets = parseXlsxSheets;

    async function parseXlsxSheetRows(zip) {
      const sheets = await parseXlsxSheets(zip);
      return sheets[0]?.rows || [];
    }

    // XLSX to PDF
    async function runUnivXlsxToPdf(baseName) {
      updateUnivProgress(40, "Unpacking Excel workbook...", "Reading all worksheet tables");
      const zip = await JSZip.loadAsync(univState.bytes);
      const sheets = await parseXlsxSheets(zip);

      updateUnivProgress(70, `Generating styled tabular PDF (${sheets.length} sheet${sheets.length > 1 ? 's' : ''})...`, "Formatting tables & zebra bands");
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'auto';
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'a4';
      const theme = document.getElementById('univ-opt-theme')?.value || 'lime';
      const font = document.getElementById('univ-opt-doc-font')?.value || 'Helvetica';
      const docTitle = document.getElementById('univ-opt-doc-title')?.value || baseName;

      const merged = await PDFLib.PDFDocument.create();
      for (const sh of sheets) {
        const headers = sh.rows.length > 0 ? sh.rows[0] : ["Col 1"];
        const dataRows = sh.rows.slice(1);
        const title = sheets.length > 1 ? `${docTitle} — ${sh.name}` : docTitle;
        const sb = await generateTablePdf(headers, dataRows, { title, orientation, pageSize, theme, font });
        const sdoc = await PDFLib.PDFDocument.load(sb);
        (await merged.copyPages(sdoc, sdoc.getPageIndices())).forEach(p => merged.addPage(p));
      }
      const pdfBytes = await merged.save();
      univState.convertedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      univState.convertedFilename = `${baseName}.pdf`;
    }

    // XLSX to CSV
    async function runUnivXlsxToCsv(baseName) {
      updateUnivProgress(50, "Converting Excel workbook to CSV...", "Reading rows and cell vectors");
      const zip = await JSZip.loadAsync(univState.bytes);
      const sheets = await parseXlsxSheets(zip);
      const nonEmpty = sheets.filter(s => s.rows.length > 0);
      if (!nonEmpty.length) throw new Error('Workbook contains no data rows to export.');
      const toCsvRows = (rows) => rows.map(r => r.map(c => {
        const s = String(c ?? '');
        return s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r') ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(',')).join('\r\n');
      if (nonEmpty.length === 1) {
        univState.convertedBlob = new Blob([toCsvRows(nonEmpty[0].rows)], { type: 'text/csv;charset=utf-8' });
        univState.convertedFilename = `${baseName}.csv`;
      } else {
        const outZip = new JSZip();
        const used = new Set();
        nonEmpty.forEach((s, idx) => {
          let stem = String(s.name || `Sheet${idx + 1}`).replace(/[^\w\-]+/g, '_') || `Sheet${idx + 1}`;
          let cand = `${stem}.csv`, n = 2;
          while (used.has(cand.toLowerCase())) cand = `${stem}_${n++}.csv`;
          used.add(cand.toLowerCase());
          outZip.file(cand, toCsvRows(s.rows));
        });
        univState.convertedBlob = await outZip.generateAsync({ type: 'blob' });
        univState.convertedFilename = `${baseName}_sheets_csv.zip`;
      }
    }

    function disambiguateHeaders(headers) {
      const seen = new Map();
      return headers.map((raw, idx) => {
        const base = String(raw ?? '').trim() || `col_${idx + 1}`;
        const count = (seen.get(base) || 0) + 1;
        seen.set(base, count);
        return count === 1 ? base : `${base}_${count}`;
      });
    }

    // XLSX to JSON
    async function runUnivXlsxToJson(baseName) {
      updateUnivProgress(50, "Converting Excel workbook to JSON...", "Structuring records across sheets");
      const zip = await JSZip.loadAsync(univState.bytes);
      const sheets = await parseXlsxSheets(zip);
      if (!sheets.length) throw new Error('Workbook contains no worksheets.');
      const rowsToObjs = (rows) => {
        if (!rows.length) return [];
        const headers = disambiguateHeaders(rows[0]);
        return rows.slice(1).map(row => {
          const obj = {};
          headers.forEach((h, idx) => {
            obj[h] = row[idx] ?? '';
          });
          return obj;
        });
      };
      const payload = sheets.length === 1
        ? rowsToObjs(sheets[0].rows)
        : Object.fromEntries(sheets.map(s => [s.name, rowsToObjs(s.rows)]));
      univState.convertedBlob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      univState.convertedFilename = `${baseName}.json`;
    }

    // XLSX to Word Table (.docx)
    async function runUnivXlsxToDocx(baseName) {
      updateUnivProgress(50, "Converting Excel to Word Table (.docx)...", "Assembling OpenXML table grids");
      const zip = await JSZip.loadAsync(univState.bytes);
      const sheets = await parseXlsxSheets(zip);
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'portrait';
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'a4';
      const docTitle = document.getElementById('univ-opt-doc-title')?.value || baseName;

      let bodyXml = `<w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t xml:space="preserve">${escapeXml(docTitle)}</w:t></w:r></w:p>`;
      for (const sh of sheets) {
        const headers = sh.rows[0] || [];
        const dataRows = sh.rows.slice(1);
        if (sheets.length > 1) {
          bodyXml += `<w:p><w:pPr><w:spacing w:before="200" w:after="100"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">${escapeXml(sh.name)}</w:t></w:r></w:p>`;
        }
        let tableXml = `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="8" w:space="0" w:color="0F172A"/><w:left w:val="single" w:sz="8" w:space="0" w:color="0F172A"/><w:bottom w:val="single" w:sz="8" w:space="0" w:color="0F172A"/><w:right w:val="single" w:sz="8" w:space="0" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/></w:tblBorders></w:tblPr>`;
        tableXml += `<w:tr><w:trPr><w:tblHeader/></w:trPr>${headers.map(h => `<w:tc><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="0F172A"/></w:tcPr><w:p><w:r><w:rPr><w:b/><w:color w:val="FFFFFF"/></w:rPr><w:t xml:space="preserve">${escapeXml(h)}</w:t></w:r></w:p></w:tc>`).join('')}</w:tr>`;
        dataRows.forEach((row, rIdx) => {
          const bg = rIdx % 2 === 1 ? 'F1F5F9' : 'FFFFFF';
          tableXml += `<w:tr>${headers.map((_, cIdx) => `<w:tc><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="${bg}"/></w:tcPr><w:p><w:r><w:t xml:space="preserve">${escapeXml(row[cIdx] ?? '')}</w:t></w:r></w:p></w:tc>`).join('')}</w:tr>`;
        });
        tableXml += `</w:tbl>`;
        bodyXml += tableXml;
      }

      univState.convertedBlob = await createOpenXmlDocxBlob(bodyXml, { orientation, pageSize });
      univState.convertedFilename = `${baseName}.docx`;
    }

    // Data (CSV / JSON) to Excel (.xlsx) or CSV
    async function runUnivDataToXlsx(srcFormat, baseName) {
      updateUnivProgress(40, "Parsing tabular data...", "Extracting records");
      let rows = [];
      const text = new TextDecoder().decode(univState.bytes);
      const parsed = srcFormat === 'csv' ? parseCSV(text) : parseJSONData(text);
      if (parsed.headers.length > 0) {
        rows = [parsed.headers, ...parsed.rows];
      }

      const exportFmt = document.getElementById('univ-opt-xlsx-format')?.value || 'xlsx';
      if (exportFmt === 'csv') {
        const csvStr = rows.map(r => r.map(c => {
          const s = String(c ?? '');
          return s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r') ? `"${s.replace(/"/g, '""')}"` : s;
        }).join(',')).join('\r\n');
        univState.convertedBlob = new Blob([csvStr], { type: 'text/csv;charset=utf-8' });
        univState.convertedFilename = `${baseName}.csv`;
        return;
      }

      updateUnivProgress(80, "Writing OpenXML Excel workbook (.xlsx)...", "Packaging spreadsheetML archive");
      univState.convertedBlob = await createOpenXmlXlsxBlob(rows);
      univState.convertedFilename = `${baseName}.xlsx`;
    }

    // Word (.docx) to PowerPoint (.pptx)
    async function runUnivDocxToPptx(baseName) {
      updateUnivProgress(40, "Parsing Word document paragraphs...", "Reading OpenXML documentML");
      const zip = await JSZip.loadAsync(univState.bytes);
      const docXml = await zip.file("word/document.xml")?.async("text");
      const paragraphs = extractDocxParagraphs(docXml);

      const slidesData = [];
      for (let i = 0; i < paragraphs.length; i += 3) {
        const chunk = paragraphs.slice(i, i + 3).join('\n\n');
        slidesData.push({ text: chunk, imageBytes: null });
      }
      if (slidesData.length === 0) slidesData.push({ text: baseName, imageBytes: null });

      updateUnivProgress(85, "Generating PowerPoint presentation slides...", "Packaging presentationML ZIP");
      const aspectRatio = document.getElementById('univ-opt-pptx-aspect')?.value || '16:9';
      const theme = document.getElementById('univ-opt-pptx-theme')?.value || 'minimal';
      univState.convertedBlob = await createOpenXmlPptxBlob(slidesData, { aspectRatio, theme });
      univState.convertedFilename = `${baseName}.pptx`;
    }

    // PDF to Word (.docx)
    async function runUnivPdfToDocx(baseName) {
      updateUnivProgress(40, "Parsing layout & text layers...", "Extracting structured Unicode text content via PDF.js");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(univState.bytes) }).promise;
      const layoutMod = (typeof window !== 'undefined' && window.KitPdfTextLayout) ? window.KitPdfTextLayout : null;
      const font = document.getElementById('univ-opt-doc-font')?.value || 'Calibri';
      const docTitle = document.getElementById('univ-opt-doc-title')?.value || baseName;
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'portrait';
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'a4';

      let bodyXml = `
        <w:p>
          <w:pPr><w:spacing w:before="0" w:after="240"/></w:pPr>
          <w:r>
            <w:rPr>
              <w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}"/>
              <w:b/><w:sz w:val="32"/><w:color w:val="0F172A"/>
            </w:rPr>
            <w:t xml:space="preserve">${escapeXml(docTitle)}</w:t>
          </w:r>
        </w:p>
      `;

      let extractedBlocks = 0;
      for (let i = 1; i <= pdf.numPages; i++) {
        updateUnivProgress(40 + Math.floor((i / pdf.numPages) * 45), `Reading page ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        if (layoutMod && typeof layoutMod.reconstructPdfPageLayout === 'function') {
          const layout = layoutMod.reconstructPdfPageLayout(textContent.items || [], { styles: textContent.styles });
          if (layout.hasText) {
            extractedBlocks += layout.blocks.length;
            bodyXml += `<w:p><w:pPr><w:spacing w:before="200" w:after="80"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}"/><w:b/><w:sz w:val="22"/><w:color w:val="64748B"/></w:rPr><w:t xml:space="preserve">Page ${i} of ${pdf.numPages}</w:t></w:r></w:p>`;
            for (const blk of layout.blocks) {
              if (blk.type === 'h1' || blk.type === 'h2' || blk.type === 'h3') {
                const sz = blk.type === 'h1' ? 30 : (blk.type === 'h2' ? 26 : 24);
                bodyXml += `<w:p><w:pPr><w:spacing w:before="140" w:after="80"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}"/><w:b/><w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${escapeXml(blk.text)}</w:t></w:r></w:p>`;
              } else if (blk.type === 'ul' || blk.type === 'ol') {
                blk.items.forEach((it, idx) => {
                  const prefix = blk.type === 'ol' ? `${idx + 1}. ` : '• ';
                  bodyXml += `<w:p><w:pPr><w:ind w:left="360"/><w:spacing w:after="60"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(prefix + it)}</w:t></w:r></w:p>`;
                });
              } else if (blk.type === 'pre') {
                blk.text.split('\n').forEach(ln => {
                  bodyXml += `<w:p><w:pPr><w:spacing w:after="30"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/><w:sz w:val="19"/></w:rPr><w:t xml:space="preserve">${escapeXml(ln)}</w:t></w:r></w:p>`;
                });
              } else if (blk.type === 'table') {
                blk.rows.forEach(r => {
                  bodyXml += `<w:p><w:pPr><w:spacing w:after="50"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${escapeXml(r.join('\t'))}</w:t></w:r></w:p>`;
                });
              } else {
                bodyXml += `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(blk.text)}</w:t></w:r></w:p>`;
              }
            }
          }
        } else {
          const pageText = (textContent.items || []).map(item => item.str).join(' ').trim();
          if (pageText) {
            extractedBlocks++;
            bodyXml += `<w:p><w:r><w:rPr><w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}"/><w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">${escapeXml(pageText)}</w:t></w:r></w:p>`;
          }
        }
      }

      if (extractedBlocks === 0) {
        throw new Error('No extractable text layer found in this PDF. Scanned image-only PDFs require OCR (not yet bundled offline).');
      }

      updateUnivProgress(90, "Assembling Word (.docx) archive...", "Writing OpenXML structure");
      const docxBlob = await createOpenXmlDocxBlob(bodyXml, { orientation, pageSize });
      univState.convertedBlob = docxBlob;
      univState.convertedFilename = `${baseName}.docx`;
    }

    // PDF to Images (JPG / PNG / WebP)
    async function runUnivPdfToImages(format, baseName) {
      updateUnivProgress(30, "Rasterizing document pages...", "Rendering vector display list to Canvas");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(univState.bytes) }).promise;
      const total = pdf.numPages;
      const scale = parseFloat(document.getElementById('univ-opt-scale')?.value || '2.0');
      const quality = parseFloat(document.getElementById('univ-opt-quality')?.value || '0.92');

      const mimeType = format === 'jpg' ? 'image/jpeg' : (format === 'webp' ? 'image/webp' : 'image/png');
      const ext = format === 'jpg' ? 'jpg' : format;

      if (total === 1) {
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (format === 'jpg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport }).promise;

        const blob = await new Promise(resolve => canvas.toBlob(resolve, mimeType, quality));
        releaseCanvas(canvas);
        univState.convertedBlob = blob;
        univState.convertedFilename = `${baseName}_page_1.${ext}`;
      } else {
        const zip = new JSZip();
        for (let i = 1; i <= total; i++) {
          updateUnivProgress(30 + Math.floor((i / total) * 60), `Rendering page ${i} of ${total}...`);
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          if (format === 'jpg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          await page.render({ canvasContext: ctx, viewport }).promise;

          const pageBlob = await new Promise(resolve => canvas.toBlob(resolve, mimeType, quality));
          releaseCanvas(canvas);
          zip.file(`page_${i}.${ext}`, pageBlob);
        }
        updateUnivProgress(95, "Packaging ZIP archive...");
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        univState.convertedBlob = zipBlob;
        univState.convertedFilename = `${baseName}_${format}_images.zip`;
      }
    }

    // PDF to Plain Text (.txt)
    async function runUnivPdfToTxt(baseName) {
      updateUnivProgress(40, "Extracting structured text layers...");
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(univState.bytes) }).promise;
      const layoutMod = (typeof window !== 'undefined' && window.KitPdfTextLayout) ? window.KitPdfTextLayout : null;
      const sections = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        updateUnivProgress(40 + Math.floor((i / pdf.numPages) * 50), `Extracting page ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        let pageText = '';
        if (layoutMod && typeof layoutMod.reconstructPdfPageLayout === 'function') {
          const layout = layoutMod.reconstructPdfPageLayout(textContent.items || [], { styles: textContent.styles });
          pageText = layoutMod.layoutToPlainText(layout.blocks);
        } else {
          pageText = (textContent.items || []).map(item => item.str + (item.hasEOL ? '\n' : '')).join('').trim();
        }
        if (pageText) {
          sections.push(`=== PAGE ${i} OF ${pdf.numPages} ===\n\n${pageText}`);
        }
      }

      if (!sections.length) {
        throw new Error('No extractable text layer found in this PDF. Scanned image-only PDFs require OCR (not yet bundled offline).');
      }

      univState.convertedBlob = new Blob([sections.join('\n\n') + '\n'], { type: 'text/plain;charset=utf-8' });
      univState.convertedFilename = `${baseName}.txt`;
    }

    // PDF to HTML (.html) — Semantic Text Mode or Visual Page Layout Mode (100% Offline)
    async function runUnivPdfToHtml(baseName) {
      const mode = document.getElementById('univ-opt-html-mode')?.value || 'semantic';
      const titleInput = (document.getElementById('univ-opt-doc-title')?.value || '').trim() || baseName;
      const layoutMod = (typeof window !== 'undefined' && window.KitPdfTextLayout) ? window.KitPdfTextLayout : null;
      const esc = layoutMod ? layoutMod.escapeHtmlSafe : escapeXml;
      const pdf = await pdfjsLib.getDocument({ data: safePdfData(univState.bytes) }).promise;
      let pagesHtml = '';

      if (mode === 'visual') {
        const scale = Math.min(2.5, Math.max(0.75, parseFloat(document.getElementById('univ-opt-scale')?.value || '1.5') || 1.5));
        updateUnivProgress(30, "Rendering visual layout pages...", `Embedding ${pdf.numPages} page(s) at ${scale}x scale`);
        for (let i = 1; i <= pdf.numPages; i++) {
          updateUnivProgress(30 + Math.floor((i / pdf.numPages) * 60), `Rendering page ${i} of ${pdf.numPages}...`);
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;
          const imgDataUri = canvas.toDataURL('image/jpeg', 0.88);
          releaseCanvas(canvas);
          pagesHtml += `
    <section class="pdf-page" data-page="${i}" style="padding:14px;">
      <div class="page-label">Page ${i} of ${pdf.numPages}</div>
      <img src="${imgDataUri}" alt="Page ${i} of ${esc(titleInput)}" style="width:100%;height:auto;border:1px solid var(--border);"/>
    </section>`;
        }
        const htmlContent = layoutMod
          ? layoutMod.buildStandaloneHtmlDoc({
              title: titleInput,
              subtitle: `${pdf.numPages} page(s) • Visual Page Layout Mode (offline self-contained HTML)`,
              notice: 'Visual Page Layout Mode preserves exact layout, tables, charts, and styling by embedding rendered page images. Text inside visual page images is not selectable; choose Semantic Text Mode for selectable text.',
              bodyHtml: pagesHtml
            })
          : `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><title>${esc(titleInput)}</title></head><body><h1>${esc(titleInput)}</h1>${pagesHtml}</body></html>`;
        univState.convertedBlob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        univState.convertedFilename = `${baseName}.html`;
        return;
      }

      // Semantic Text Mode (default)
      updateUnivProgress(35, "Reconstructing headings, paragraphs, lists & code blocks...");
      let pagesWithText = 0;
      for (let i = 1; i <= pdf.numPages; i++) {
        updateUnivProgress(35 + Math.floor((i / pdf.numPages) * 55), `Processing page ${i} of ${pdf.numPages}...`);
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        if (layoutMod && typeof layoutMod.reconstructPdfPageLayout === 'function') {
          const layout = layoutMod.reconstructPdfPageLayout(textContent.items || [], { styles: textContent.styles });
          if (layout.hasText && layout.blocks.length) {
            pagesWithText++;
            pagesHtml += `
    <section class="pdf-page" data-page="${i}">
      <div class="page-label">Page ${i} of ${pdf.numPages}</div>
      ${layoutMod.layoutToHtml(layout.blocks, esc)}
    </section>`;
          }
        } else {
          const raw = (textContent.items || []).map(item => item.str + (item.hasEOL ? '\n' : '')).join('').trim();
          if (raw) {
            pagesWithText++;
            const paras = raw.split(/\n{2,}/).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br/>')}</p>`).join('\n');
            pagesHtml += `<section class="pdf-page" data-page="${i}"><div class="page-label">Page ${i} of ${pdf.numPages}</div>${paras}</section>`;
          }
        }
      }

      if (pagesWithText === 0) {
        throw new Error('This PDF contains no selectable text layer (it appears empty or scanned-image only). Scanned PDFs require OCR to extract text — switch to "Visual Page Layout Mode" to export page images into HTML.');
      }

      const htmlContent = layoutMod
        ? layoutMod.buildStandaloneHtmlDoc({
            title: titleInput,
            subtitle: `${pagesWithText} of ${pdf.numPages} page(s) with selectable text • Semantic Text Mode (offline self-contained HTML)`,
            bodyHtml: pagesHtml
          })
        : `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><title>${esc(titleInput)}</title></head><body><h1>${esc(titleInput)}</h1>${pagesHtml}</body></html>`;

      univState.convertedBlob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      univState.convertedFilename = `${baseName}.html`;
    }

    // Image (JPG/PNG/WebP/SVG) to PDF
    async function runUnivImageToPdf(baseName) {
      updateUnivProgress(40, "Embedding image into PDF document...");
      const pdfDoc = await PDFLib.PDFDocument.create();
      let img;

      const src = univState.sourceFormat;
      const isGrayscale = document.getElementById('univ-opt-grayscale')?.checked;
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'auto';
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'fit';

      let pngBytes;
      if (isGrayscale || src === 'webp' || src === 'svg' || src === 'image') {
        pngBytes = await imageBytesToPngBytes(univState.bytes, univState.file?.type || 'image/png', isGrayscale);
        img = await pdfDoc.embedPng(pngBytes);
      } else if (src === 'jpg') {
        try {
          img = await pdfDoc.embedJpg(univState.bytes);
        } catch (e) {
          pngBytes = await imageBytesToPngBytes(univState.bytes, 'image/jpeg', isGrayscale);
          img = await pdfDoc.embedPng(pngBytes);
        }
      } else if (src === 'png') {
        try {
          img = await pdfDoc.embedPng(univState.bytes);
        } catch (e) {
          pngBytes = await imageBytesToPngBytes(univState.bytes, 'image/png', isGrayscale);
          img = await pdfDoc.embedPng(pngBytes);
        }
      } else {
        pngBytes = await imageBytesToPngBytes(univState.bytes, univState.file?.type || 'image/png', isGrayscale);
        img = await pdfDoc.embedPng(pngBytes);
      }

      let pageW = img.width;
      let pageH = img.height;
      if (pageSize === 'a4' || pageSize === 'letter') {
        let baseW = pageSize === 'letter' ? 612.0 : 595.28;
        let baseH = pageSize === 'letter' ? 792.0 : 841.89;
        const wantLandscape = orientation === 'landscape' || (orientation === 'auto' && img.width > img.height);
        pageW = wantLandscape ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
        pageH = wantLandscape ? Math.min(baseW, baseH) : Math.max(baseW, baseH);

        const margin = 36;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const drawX = (pageW - drawW) / 2;
        const drawY = (pageH - drawH) / 2;

        const page = pdfDoc.addPage([pageW, pageH]);
        page.drawImage(img, {
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH
        });
      } else {
        const page = pdfDoc.addPage([pageW, pageH]);
        page.drawImage(img, {
          x: 0,
          y: 0,
          width: pageW,
          height: pageH
        });
      }

      updateUnivProgress(85, "Saving PDF binary...");
      const pdfBytes = await pdfDoc.save();
      univState.convertedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      univState.convertedFilename = `${baseName}.pdf`;
    }

    function prepareSvgBlob(rawBytesOrBlob, fallbackMime) {
      const mime = fallbackMime || 'image/png';
      if (mime === 'image/svg+xml' || (rawBytesOrBlob instanceof Uint8Array && new TextDecoder().decode(rawBytesOrBlob.subarray(0, 256)).trim().startsWith('<'))) {
        let svgText = rawBytesOrBlob instanceof Uint8Array ? new TextDecoder().decode(rawBytesOrBlob) : '';
        if (svgText.includes('<svg')) {
          const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
          if (!doc.querySelector('parsererror') && doc.documentElement && doc.documentElement.nodeName.toLowerCase() === 'svg') {
            const svgEl = doc.documentElement;
            if (!svgEl.hasAttribute('width') || !svgEl.hasAttribute('height')) {
              const vb = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
              let w = (vb.length === 4 && vb[2] > 0) ? vb[2] : (parseFloat(svgEl.getAttribute('width') || '') || 800);
              let h = (vb.length === 4 && vb[3] > 0) ? vb[3] : (parseFloat(svgEl.getAttribute('height') || '') || 600);
              if (w < 128 && h < 128) {
                const s = Math.ceil(512 / Math.max(w, h));
                w = Math.round(w * s);
                h = Math.round(h * s);
              }
              if (!svgEl.hasAttribute('width')) svgEl.setAttribute('width', String(Math.round(w)));
              if (!svgEl.hasAttribute('height')) svgEl.setAttribute('height', String(Math.round(h)));
            }
            svgText = new XMLSerializer().serializeToString(doc);
          }
          return new Blob([svgText], { type: 'image/svg+xml' });
        }
      }
      return new Blob([rawBytesOrBlob], { type: mime });
    }

    // Image to Image Transcode (e.g. PNG ➔ WebP, JPG ➔ PNG, etc.)
    async function runUnivImageTranscode(targetFmt, baseName) {
      updateUnivProgress(45, `Transcoding image to ${targetFmt.toUpperCase()}...`);
      const mimeType = targetFmt === 'jpg' ? 'image/jpeg' : (targetFmt === 'webp' ? 'image/webp' : 'image/png');
      const quality = parseFloat(document.getElementById('univ-opt-quality')?.value || '0.92');

      const blob = prepareSvgBlob(univState.bytes, univState.file.type || (univState.sourceFormat === 'svg' ? 'image/svg+xml' : 'image/png'));
      const img = new Image();
      const url = URL.createObjectURL(blob);

      const scaleRaw = parseFloat(document.getElementById('univ-opt-scale')?.value || '1');
      const scale = Number.isFinite(scaleRaw) && scaleRaw > 0 ? Math.min(4, scaleRaw) : 1;

      const transBlob = await new Promise((resolve, reject) => {
        img.onload = () => {
          URL.revokeObjectURL(url);
          const baseW = Math.max(1, img.naturalWidth || img.width || 800);
          const baseH = Math.max(1, img.naturalHeight || img.height || 600);
          let outW = Math.max(1, Math.round(baseW * scale));
          let outH = Math.max(1, Math.round(baseH * scale));
          if (outW * outH > 16_777_216) {
            return reject(new Error(`Scaled image (${outW}×${outH}) exceeds the 16 megapixel browser canvas limit. Reduce output scale.`));
          }
          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          if (targetFmt === 'jpg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(b => {
            if (b) resolve(b);
            else reject(new Error("Transcoding failed."));
          }, mimeType, quality);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Could not decode image for transcoding."));
        };
        img.src = url;
      });

      univState.convertedBlob = transBlob;
      univState.convertedFilename = `${baseName}.${targetFmt}`;
    }

    // DOCX to PDF (High Fidelity Exact Document Rendering + OpenXML Fallback)
    async function runUnivDocxToPdf(baseName) {
      updateUnivProgress(15, "Initializing High-Fidelity Word Rendering Engine...");

      // Ensure docx-preview is loaded
      if (typeof window.docx === 'undefined' || typeof window.docx.renderAsync !== 'function') {
        try {
          updateUnivProgress(20, "Loading document typography and layout modules...");
          await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'docx-preview.min.js';
            s.onload = resolve;
            s.onerror = () => reject(new Error('The local document conversion module (/docx-preview.min.js) could not be loaded. Reload the page or try another workflow.'));
            document.head.appendChild(s);
          });
        } catch (loadErr) {
          console.warn("Could not dynamically load docx-preview:", loadErr);
        }
      }

      // 1. Exact 1:1 High-Fidelity Document Rendering (preserves fonts, styles, tables, borders, colors, images, geometry)
      if (typeof window.docx !== 'undefined' && typeof window.docx.renderAsync === 'function') {
        let stageContainer = null;
        try {
          updateUnivProgress(30, "Rendering exact typography, tables, fonts & graphics...");
          stageContainer = document.createElement('div');
          stageContainer.id = 'docx-render-stage';
          stageContainer.style.position = 'fixed';
          stageContainer.style.left = '-9999px';
          stageContainer.style.top = '0';
          stageContainer.style.width = '1000px';
          stageContainer.style.background = '#ffffff';
          stageContainer.style.zIndex = '-9999';
          document.body.appendChild(stageContainer);

          await window.docx.renderAsync(univState.bytes, stageContainer, null, {
            className: 'docx-rendered',
            inWrapper: true,
            ignoreWidth: false,
            ignoreHeight: false
          });

          let sections = stageContainer.querySelectorAll('section');
          if (!sections || sections.length === 0) {
            sections = [stageContainer];
          }

          updateUnivProgress(50, `Synthesizing ${sections.length} exact page(s)...`);
          const pdfDoc = await PDFLib.PDFDocument.create();

          const stdA4WidthPt = 595.28;
          const stdA4HeightPt = 841.89;

          for (let sIdx = 0; sIdx < sections.length; sIdx++) {
            const section = sections[sIdx];
            const pct = 50 + Math.round(((sIdx + 1) / sections.length) * 40);
            updateUnivProgress(pct, `Rasterizing page ${sIdx + 1} of ${sections.length} in high fidelity...`);

            const canvas = await html2canvas(section, {
              scale: 2,
              useCORS: true,
              logging: false,
              backgroundColor: '#ffffff'
            });

            const sectionWidthPx = section.offsetWidth || 794;
            const pageHeightPx = Math.round(sectionWidthPx * (stdA4HeightPt / stdA4WidthPt));
            const totalHeightPx = section.offsetHeight;

            if (totalHeightPx <= pageHeightPx * 1.15) {
              const imgData = canvas.toDataURL('image/jpeg', 0.96);
              const imgBytes = Uint8Array.from(atob(imgData.split(',')[1]), c => c.charCodeAt(0));
              const embeddedImg = await pdfDoc.embedJpg(imgBytes);

              const ptW = Math.max(200, sectionWidthPx * 0.75);
              const ptH = Math.max(200, totalHeightPx * 0.75);
              const pdfPage = pdfDoc.addPage([ptW, ptH]);
              pdfPage.drawImage(embeddedImg, { x: 0, y: 0, width: ptW, height: ptH });
            } else {
              // Multi-page continuous vertical slice
              const scale = canvas.width / sectionWidthPx;
              const sliceHeightPx = Math.round(pageHeightPx * scale);
              let currentY = 0;

              while (currentY < canvas.height) {
                const currentSliceH = Math.min(sliceHeightPx, canvas.height - currentY);
                if (currentSliceH <= 15) break;

                const pageCanvas = document.createElement('canvas');
                pageCanvas.width = canvas.width;
                pageCanvas.height = currentSliceH;
                const pCtx = pageCanvas.getContext('2d');
                pCtx.fillStyle = '#ffffff';
                pCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);

                pCtx.drawImage(
                  canvas,
                  0, currentY, canvas.width, currentSliceH,
                  0, 0, canvas.width, currentSliceH
                );

                const imgData = pageCanvas.toDataURL('image/jpeg', 0.96);
                const imgBytes = Uint8Array.from(atob(imgData.split(',')[1]), c => c.charCodeAt(0));
                const embeddedImg = await pdfDoc.embedJpg(imgBytes);

                const ptW = stdA4WidthPt;
                const ptH = (currentSliceH / scale) * 0.75;
                const pdfPage = pdfDoc.addPage([ptW, ptH]);
                pdfPage.drawImage(embeddedImg, { x: 0, y: 0, width: ptW, height: ptH });

                currentY += sliceHeightPx;
                pageCanvas.width = 1;
                pageCanvas.height = 1;
              }
            }

            canvas.width = 1;
            canvas.height = 1;
          }

          stageContainer.remove();
          stageContainer = null;

          updateUnivProgress(95, "Finalizing exact PDF document...");
          const pdfBytes = await pdfDoc.save();
          univState.convertedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
          univState.convertedFilename = `${baseName}.pdf`;
          return;
        } catch (renderErr) {
          console.warn("Visual docx rendering encountered an issue:", renderErr);
          if (stageContainer) {
            stageContainer.remove();
            stageContainer = null;
          }
          const allowFallback = document.getElementById('univ-opt-docx-text-fallback')?.checked === true;
          if (!allowFallback) {
            throw new Error(`Visual Word rendering failed (${renderErr?.message || 'unknown error'}). Enable "Allow plain-text fallback" above if you want an unformatted text-only PDF.`);
          }
        }
      } else {
        const allowFallback = document.getElementById('univ-opt-docx-text-fallback')?.checked === true;
        if (!allowFallback) {
          throw new Error('The local visual Word renderer (/docx-preview.min.js) is unavailable. Enable "Allow plain-text fallback" to export text only.');
        }
      }

      // 2. OpenXML Extraction Fallback
      updateUnivProgress(40, "Decompressing Word XML archive...");
      const zip = await JSZip.loadAsync(univState.bytes);
      const docXmlFile = zip.file("word/document.xml");
      if (!docXmlFile) throw new Error("Invalid .docx file: word/document.xml missing.");
      const docXml = await docXmlFile.async("text");

      const paragraphs = extractDocxParagraphs(docXml).map(p => sanitizeWinAnsi(p, true));
      if (!paragraphs.length) throw new Error('No readable text paragraphs found in Word document.');
      updateUnivProgress(60, "Formatting paragraphs into PDF layout...");
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'auto';
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'a4';
      const theme = document.getElementById('univ-opt-theme')?.value || 'clean';
      const docTitle = sanitizeWinAnsi(document.getElementById('univ-opt-doc-title')?.value || baseName, false);
      const font = document.getElementById('univ-opt-doc-font')?.value || 'Helvetica';

      const pdfBytes = await generateTextPdf(paragraphs.join('\n\n'), { 
        title: docTitle,
        orientation,
        pageSize,
        theme,
        font
      });

      univState.convertedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      univState.convertedFilename = `${baseName}.pdf`;
    }

    async function runUnivDocxToTxt(baseName) {
      updateUnivProgress(40, "Extracting text from DOCX OpenXML...");
      const zip = await JSZip.loadAsync(univState.bytes);
      const docXmlFile = zip.file("word/document.xml");
      if (!docXmlFile) throw new Error("Invalid .docx file.");
      const docXml = await docXmlFile.async("text");
      const paragraphs = extractDocxParagraphs(docXml);
      if (!paragraphs.length) throw new Error('No readable text paragraphs found in Word document.');

      univState.convertedBlob = new Blob([paragraphs.join('\n\n')], { type: 'text/plain;charset=utf-8' });
      univState.convertedFilename = `${baseName}.txt`;
    }

    async function runUnivDocxToHtml(baseName) {
      updateUnivProgress(40, "Transforming DOCX structure to offline HTML...");
      const zip = await JSZip.loadAsync(univState.bytes);
      const docXmlFile = zip.file("word/document.xml");
      if (!docXmlFile) throw new Error("Invalid .docx file.");
      const docXml = await docXmlFile.async("text");
      const layoutMod = (typeof window !== 'undefined' && window.KitPdfTextLayout) ? window.KitPdfTextLayout : null;
      const esc = layoutMod ? layoutMod.escapeHtmlSafe : escapeXml;

      let innerHtml = '';
      if (layoutMod && typeof layoutMod.extractDocxBlocks === 'function') {
        const blocks = layoutMod.extractDocxBlocks(docXml);
        if (!blocks.length) throw new Error('No readable content found in Word document.');
        innerHtml = `<article class="doc-card">${layoutMod.layoutToHtml(blocks, esc)}</article>`;
      } else {
        const paragraphs = extractDocxParagraphs(docXml);
        if (!paragraphs.length) throw new Error('No readable text paragraphs found in Word document.');
        innerHtml = `<article class="doc-card">${paragraphs.map(p => `<p>${esc(p)}</p>`).join('\n')}</article>`;
      }

      const html = layoutMod
        ? layoutMod.buildStandaloneHtmlDoc({
            title: baseName,
            subtitle: 'Exported from Word (.docx) • Offline self-contained HTML',
            bodyHtml: innerHtml
          })
        : `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><title>${esc(baseName)}</title></head><body><h1>${esc(baseName)}</h1>${innerHtml}</body></html>`;

      univState.convertedBlob = new Blob([html], { type: 'text/html;charset=utf-8' });
      univState.convertedFilename = `${baseName}.html`;
    }

    // Spreadsheet & Data (CSV / JSON) to PDF (Styled Table Report)
    async function runUnivDataToPdf(srcFormat, baseName) {
      updateUnivProgress(35, "Parsing tabular data structures...");
      const text = new TextDecoder().decode(univState.bytes);
      let parsed;

      if (srcFormat === 'csv') {
        parsed = parseCSV(text);
      } else {
        parsed = parseJSONData(text);
      }

      if (parsed.headers.length === 0) throw new Error("No data headers found to render table.");

      updateUnivProgress(60, `Formatting styled PDF table (${parsed.rows.length} rows)...`);
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'auto';
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'a4';
      const theme = document.getElementById('univ-opt-theme')?.value || 'lime';
      const docTitle = sanitizeWinAnsi(document.getElementById('univ-opt-doc-title')?.value || `${baseName} Report`, false);
      const font = document.getElementById('univ-opt-doc-font')?.value || 'Helvetica';

      const pdfBytes = await generateTablePdf(parsed.headers, parsed.rows, {
        title: docTitle,
        orientation,
        pageSize,
        theme,
        font
      });

      univState.convertedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      univState.convertedFilename = `${baseName}_table.pdf`;
    }

    // Data (CSV / JSON) to Word Document (.docx)
    async function runUnivDataToDocx(srcFormat, baseName) {
      updateUnivProgress(40, "Building OpenXML Word document table...");
      const text = new TextDecoder().decode(univState.bytes);
      const parsed = srcFormat === 'csv' ? parseCSV(text) : parseJSONData(text);

      const font = document.getElementById('univ-opt-doc-font')?.value || 'Calibri';
      const docTitle = document.getElementById('univ-opt-doc-title')?.value || baseName;
      const theme = document.getElementById('univ-opt-theme')?.value || 'lime';
      const orientation = document.getElementById('univ-opt-orientation')?.value || (parsed.headers.length > 5 ? 'landscape' : 'portrait');
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'a4';

      let headerBgHex = 'A3E635'; // Lime
      if (theme === 'yellow') headerBgHex = 'FACC15';
      else if (theme === 'cyan') headerBgHex = '06B6D4';
      else if (theme === 'clean') headerBgHex = 'E2E8F0';

      let bodyXml = `
        <w:p>
          <w:pPr>
            <w:spacing w:before="0" w:after="240"/>
          </w:pPr>
          <w:r>
            <w:rPr>
              <w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>
              <w:b/>
              <w:sz w:val="32"/>
              <w:color w:val="0F172A"/>
            </w:rPr>
            <w:t xml:space="preserve">${escapeXml(docTitle)}</w:t>
          </w:r>
        </w:p>
      `;

      const headerCellsXml = parsed.headers.map(h => `
        <w:tc>
          <w:tcPr>
            <w:shd w:val="clear" w:color="auto" w:fill="${headerBgHex}"/>
            <w:tcMar>
              <w:top w:w="120" w:type="dxa"/>
              <w:left w:w="140" w:type="dxa"/>
              <w:bottom w:w="120" w:type="dxa"/>
              <w:right w:w="140" w:type="dxa"/>
            </w:tcMar>
          </w:tcPr>
          <w:p>
            <w:r>
              <w:rPr>
                <w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>
                <w:b/>
                <w:sz w:val="20"/>
                <w:color w:val="000000"/>
              </w:rPr>
              <w:t xml:space="preserve">${escapeXml(h)}</w:t>
            </w:r>
          </w:p>
        </w:tc>
      `).join('');

      const rowXmls = parsed.rows.map((row, rIdx) => {
        const isEven = rIdx % 2 === 0;
        const fillHex = isEven ? 'F8FAFC' : 'FFFFFF';
        const cellsXml = row.map(cell => `
          <w:tc>
            <w:tcPr>
              <w:shd w:val="clear" w:color="auto" w:fill="${fillHex}"/>
              <w:tcMar>
                <w:top w:w="100" w:type="dxa"/>
                <w:left w:w="140" w:type="dxa"/>
                <w:bottom w:w="100" w:type="dxa"/>
                <w:right w:w="140" w:type="dxa"/>
              </w:tcMar>
            </w:tcPr>
            <w:p>
              <w:r>
                <w:rPr>
                  <w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>
                  <w:sz w:val="18"/>
                  <w:color w:val="1E293B"/>
                </w:rPr>
                <w:t xml:space="preserve">${escapeXml(cell)}</w:t>
              </w:r>
            </w:p>
          </w:tc>
        `).join('');

        return `<w:tr>${cellsXml}</w:tr>`;
      }).join('');

      const tableXml = `
        <w:tbl>
          <w:tblPr>
            <w:tblW w:w="0" w:type="auto"/>
            <w:tblBorders>
              <w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/>
              <w:left w:val="none"/>
              <w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/>
              <w:right w:val="none"/>
              <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
              <w:insideV w:val="none"/>
            </w:tblBorders>
          </w:tblPr>
          <w:tr>
            <w:trPr><w:tblHeader/></w:trPr>
            ${headerCellsXml}
          </w:tr>
          ${rowXmls}
        </w:tbl>
      `;

      bodyXml += tableXml;

      updateUnivProgress(85, "Assembling OpenXML Word package...");
      const docxBlob = await createOpenXmlDocxBlob(bodyXml, { orientation, pageSize });
      univState.convertedBlob = docxBlob;
      univState.convertedFilename = `${baseName}.docx`;
    }

    // Data to CSV
    async function runUnivDataToCsv(srcFormat, baseName) {
      const text = new TextDecoder().decode(univState.bytes);
      let csvOutput = text;
      if (srcFormat === 'json') {
        updateUnivProgress(50, "Serializing JSON array to CSV format...");
        csvOutput = jsonToCsv(text);
      }
      univState.convertedBlob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8' });
      univState.convertedFilename = `${baseName}.csv`;
    }

    // Data to JSON
    async function runUnivDataToJson(srcFormat, baseName) {
      const text = new TextDecoder().decode(univState.bytes);
      let jsonOutput = text;
      if (srcFormat === 'csv') {
        updateUnivProgress(50, "Parsing CSV into JSON objects...");
        jsonOutput = csvToJson(text);
      }
      univState.convertedBlob = new Blob([jsonOutput], { type: 'application/json;charset=utf-8' });
      univState.convertedFilename = `${baseName}.json`;
    }

    // Text / Markdown / HTML to PDF
    async function runUnivTextToPdf(srcFormat, baseName) {
      if (srcFormat === 'html') {
        let htmlFrame = null;
        try {
          updateUnivProgress(30, "Rendering styled HTML layout in isolated sandbox...");
          const rawHtml = new TextDecoder().decode(univState.bytes);
          const sanitizedHtml = sanitizeHtmlForPreview(rawHtml);

          htmlFrame = document.createElement('iframe');
          htmlFrame.setAttribute('sandbox', 'allow-same-origin');
          htmlFrame.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:1200px;border:0;background:#ffffff;';
          document.body.appendChild(htmlFrame);

          await new Promise((resolve) => {
            htmlFrame.onload = resolve;
            const doc = htmlFrame.contentDocument;
            doc.open();
            doc.write(sanitizedHtml);
            doc.close();
            setTimeout(resolve, 120);
          });

          const fDoc = htmlFrame.contentDocument;
          const targetBody = fDoc.body || fDoc.documentElement;
          targetBody.style.margin = targetBody.style.margin || '0';
          targetBody.style.padding = targetBody.style.padding || '24px';
          targetBody.style.background = '#ffffff';
          targetBody.style.width = '800px';
          htmlFrame.style.height = `${Math.max(800, targetBody.scrollHeight + 48)}px`;

          updateUnivProgress(60, "Rasterizing HTML to high-definition vector canvas...");
          const canvas = await html2canvas(targetBody, {
            scale: 2,
            useCORS: false,
            logging: false,
            backgroundColor: '#ffffff'
          });

          const stdA4WidthPt = 595.28;
          const stdA4HeightPt = 841.89;
          const stageW = targetBody.offsetWidth || 800;
          const scale = canvas.width / stageW;
          const pageHeightPx = Math.round(stageW * (stdA4HeightPt / stdA4WidthPt));
          const sliceHeightPx = Math.round(pageHeightPx * scale);

          const pdfDoc = await PDFLib.PDFDocument.create();

          if (canvas.height <= sliceHeightPx * 1.15) {
            const imgData = canvas.toDataURL('image/jpeg', 0.96);
            const imgBytes = Uint8Array.from(atob(imgData.split(',')[1]), c => c.charCodeAt(0));
            const embeddedImg = await pdfDoc.embedJpg(imgBytes);

            const ptW = Math.max(200, stageW * 0.75);
            const ptH = Math.max(200, (canvas.height / scale) * 0.75);
            const pdfPage = pdfDoc.addPage([ptW, ptH]);
            pdfPage.drawImage(embeddedImg, { x: 0, y: 0, width: ptW, height: ptH });
          } else {
            let currentY = 0;
            while (currentY < canvas.height) {
              const currentSliceH = Math.min(sliceHeightPx, canvas.height - currentY);
              if (currentSliceH <= 15) break;

              const pageCanvas = document.createElement('canvas');
              pageCanvas.width = canvas.width;
              pageCanvas.height = currentSliceH;
              const pCtx = pageCanvas.getContext('2d');
              pCtx.fillStyle = '#ffffff';
              pCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
              pCtx.drawImage(canvas, 0, currentY, canvas.width, currentSliceH, 0, 0, canvas.width, currentSliceH);

              const sliceData = pageCanvas.toDataURL('image/jpeg', 0.96);
              const sliceBytes = Uint8Array.from(atob(sliceData.split(',')[1]), c => c.charCodeAt(0));
              const sliceImg = await pdfDoc.embedJpg(sliceBytes);

              const ptW = stdA4WidthPt;
              const ptH = (currentSliceH / scale) * 0.75;
              const pdfPage = pdfDoc.addPage([ptW, ptH]);
              pdfPage.drawImage(sliceImg, { x: 0, y: 0, width: ptW, height: ptH });

              currentY += sliceHeightPx;
              pageCanvas.width = 1;
              pageCanvas.height = 1;
            }
          }

          htmlFrame.remove();
          canvas.width = 1;
          canvas.height = 1;

          updateUnivProgress(95, "Finalizing high-fidelity HTML PDF...");
          const pdfBytes = await pdfDoc.save();
          univState.convertedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
          univState.convertedFilename = `${baseName}.pdf`;
          return;
        } catch (err) {
          console.warn("High-fidelity HTML rendering encountered issue, falling back to text:", err);
          if (htmlFrame) htmlFrame.remove();
        }
      }

      updateUnivProgress(40, "Calculating typographic margins & pagination...");
      const rawText = new TextDecoder().decode(univState.bytes);
      const text = sanitizeWinAnsi(rawText, true);
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'auto';
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'a4';
      const theme = document.getElementById('univ-opt-theme')?.value || 'clean';
      const docTitle = sanitizeWinAnsi(document.getElementById('univ-opt-doc-title')?.value || baseName, false);
      const font = document.getElementById('univ-opt-doc-font')?.value || 'Helvetica';

      const pdfBytes = await generateTextPdf(text, { 
        title: docTitle,
        orientation,
        pageSize,
        theme,
        font
      });
      univState.convertedBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      univState.convertedFilename = `${baseName}.pdf`;
    }

    // Text / Markdown to Word (.docx)
    function readConversionText(src) {
      let text = new TextDecoder('utf-8', { fatal: true }).decode(univState.bytes);
      if (text.includes('\0')) throw new Error('Expected a UTF-8 text file.');
      if (src === 'html') {
        const template = document.createElement('template');
        template.innerHTML = text;
        const tree = template.content;
        tree.querySelectorAll('head,title,style,script,template,noscript,iframe,object,svg,[hidden]').forEach(n => n.remove());
        tree.querySelectorAll('br,p,li,div,tr,h1,h2,h3,h4,h5,h6,section,article').forEach(n => n.after('\n'));
        tree.querySelectorAll('td,th').forEach(n => n.after('\t'));
        text = tree.textContent.trim();
      }
      if (!text.trim()) throw new Error('No readable text found.');
      return text;
    }

    async function runUnivTextToDocx(srcFormat, baseName) {
      updateUnivProgress(40, "Packaging text paragraphs into Word (.docx)...");
      const text = readConversionText(srcFormat);
      const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);

      const font = document.getElementById('univ-opt-doc-font')?.value || 'Calibri';
      const docTitle = document.getElementById('univ-opt-doc-title')?.value || baseName;
      const orientation = document.getElementById('univ-opt-orientation')?.value || 'portrait';
      const pageSize = document.getElementById('univ-opt-pagesize')?.value || 'a4';

      let bodyXml = `
        <w:p>
          <w:pPr>
            <w:spacing w:before="0" w:after="240"/>
          </w:pPr>
          <w:r>
            <w:rPr>
              <w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>
              <w:b/>
              <w:sz w:val="32"/>
              <w:color w:val="0F172A"/>
            </w:rPr>
            <w:t xml:space="preserve">${escapeXml(docTitle)}</w:t>
          </w:r>
        </w:p>
      `;

      bodyXml += lines.map(line => `
        <w:p>
          <w:r>
            <w:rPr>
              <w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>
              <w:sz w:val="24"/>
            </w:rPr>
            <w:t xml:space="preserve">${escapeXml(line)}</w:t>
          </w:r>
        </w:p>
      `).join('');

      const docxBlob = await createOpenXmlDocxBlob(bodyXml, { orientation, pageSize });
      univState.convertedBlob = docxBlob;
      univState.convertedFilename = `${baseName}.docx`;
    }

    // Text / Markdown / HTML to self-contained offline HTML
    async function runUnivTextToHtml(srcFormat, baseName) {
      updateUnivProgress(40, "Converting text to offline styled HTML...");
      const text = new TextDecoder().decode(univState.bytes);
      const layoutMod = (typeof window !== 'undefined' && window.KitPdfTextLayout) ? window.KitPdfTextLayout : null;
      const esc = layoutMod ? layoutMod.escapeHtmlSafe : escapeXml;
      let bodyHtml = '';

      if (srcFormat === 'md' && typeof window !== 'undefined' && window.KitParsers && typeof window.KitParsers.markdownToHtml === 'function') {
        bodyHtml = `<article class="doc-card">${window.KitParsers.markdownToHtml(text)}</article>`;
      } else if (srcFormat === 'html') {
        // Export source safely escaped so untrusted scripts cannot execute when opened
        bodyHtml = `<article class="doc-card"><p class="page-label">Escaped HTML Source (Safe Preview)</p><pre><code>${esc(text)}</code></pre></article>`;
      } else {
        const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/)
          .map(p => p.trim())
          .filter(Boolean)
          .map(p => `<p>${esc(p).replace(/\n/g, '<br/>')}</p>`)
          .join('\n');
        bodyHtml = `<article class="doc-card">${blocks || '<p>(Empty document)</p>'}</article>`;
      }

      const fullHtml = layoutMod
        ? layoutMod.buildStandaloneHtmlDoc({
            title: baseName,
            subtitle: `Exported from ${String(srcFormat || 'txt').toUpperCase()} • Offline self-contained HTML`,
            bodyHtml
          })
        : `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><title>${esc(baseName)}</title></head><body><h1>${esc(baseName)}</h1>${bodyHtml}</body></html>`;

      univState.convertedBlob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
      univState.convertedFilename = `${baseName}.html`;
    }

    // Text to Text
    async function runUnivTextToTxt(srcFormat, baseName) {
      univState.convertedBlob = new Blob([readConversionText(srcFormat)], { type: 'text/plain;charset=utf-8' });
      univState.convertedFilename = `${baseName}.txt`;
    }

    // --- REUSABLE UTILITY ENGINES ---

    function escapeXml(str) {
      return String(str ?? '')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    }

    function unescapeXml(str) {
      return String(str ?? '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
    }

    function letterToCol(letters) {
      let col = 0;
      const upper = String(letters || '').toUpperCase();
      for (let i = 0; i < upper.length; i++) {
        col = col * 26 + (upper.charCodeAt(i) - 64);
      }
      return col - 1;
    }

    // --- UNICODE TO WINANSI SANITIZATION ENGINE ---
    // Standard PDF-Lib fonts (Helvetica, TimesRoman, Courier) strictly require WinAnsi (Windows-1252: 218 code points).
    // Text containing arrows (e.g. "→" 0x2192), typographic quotes, bullets, dashes, math symbols, or emojis
    // will throw "WinAnsi cannot encode ..." when measured with font.widthOfTextAtSize or drawn with page.drawText.

    const WIN_ANSI_SET = new Uint8Array(65536);
    for (let i = 32; i <= 126; i++) WIN_ANSI_SET[i] = 1;
    for (let i = 160; i <= 255; i++) WIN_ANSI_SET[i] = 1;
    const WIN_ANSI_EXTRAS = [
      338, 339, 352, 353, 376, 381, 382, 402, 710, 732,
      8211, 8212, 8216, 8217, 8218, 8220, 8221, 8222, 8224, 8225,
      8226, 8230, 8240, 8249, 8250, 8364, 8482
    ];
    for (let i = 0; i < WIN_ANSI_EXTRAS.length; i++) WIN_ANSI_SET[WIN_ANSI_EXTRAS[i]] = 1;

    const UNICODE_TO_WINANSI_MAP = {
      // Right arrows
      '→': '->', '⟶': '->', '➔': '->', '➜': '->', '➝': '->', '➞': '->', '➟': '->',
      '⇢': '->', '⇨': '->', '⇾': '->', '↳': '->', '↵': '->', '↘': '->', '↗': '->',
      '⇒': '=>', '⟹': '=>', '⇛': '>>', '►': '>', '▶': '>', '▸': '>', '▹': '>', '↦': '|->',
      // Left arrows
      '←': '<-', '⟵': '<-', '⇠': '<-', '⇦': '<-', '⇽': '<-', '↰': '<-', '↩': '<-',
      '↙': '<-', '↖': '<-', '⇐': '<=', '⟸': '<=', '⇚': '<<', '◄': '<', '◀': '<', '◂': '<', '◃': '<',
      // Bidirectional, vertical & diagonal arrows
      '↔': '<->', '⟷': '<->', '⇄': '<->', '⇆': '<->', '⇔': '<=>', '⟺': '<=>',
      '↕': '^v', '⇕': '^v', '↑': '^', '⇑': '^', '▲': '^', '▴': '^',
      '↓': 'v', '⇓': 'v', '▼': 'v', '▾': 'v',
      // Typographic quotes & apostrophes
      '“': '"', '”': '"', '„': '"', '‟': '"', '″': '"', '‶': '"',
      '‘': "'", '’': "'", '‚': "'", '‛': "'", '′': "'", '‵': "'",
      '«': '"', '»': '"', '‹': '<', '›': '>',
      // Dashes, hyphens & horizontal bars
      '—': '--', '–': '-', '―': '--', '‒': '-', '‑': '-', '−': '-', '∼': '~',
      // Bullets, geometric icons & list markers
      '•': '*', '‣': '*', '◦': '*', '⁃': '-', '■': '*', '▪': '*', '▫': '*',
      '●': '*', '○': '*', '◆': '*', '◇': '*', '✓': '[v]', '✔': '[v]', '☑': '[v]',
      '✗': '[x]', '✘': '[x]', '☒': '[x]', '✕': '[x]', '✖': '[x]',
      '□': '[ ]', '◻': '[ ]', '☐': '[ ]', '★': '*', '☆': '*', '✦': '*', '✧': '*',
      // Mathematical operators & logic
      '≤': '<=', '≥': '>=', '≠': '!=', '≈': '~=', '≡': '===', '±': '+/-', '∓': '-+',
      '×': '*', '÷': '/', '⁄': '/', '∞': 'inf', '∑': 'sum', '∏': 'prod', '√': 'sqrt',
      '∫': 'int', '∂': 'd', '∇': 'grad', '∈': 'in', '∉': 'not in', '⊂': 'subset',
      '⊃': 'supset', '⊆': 'subset=', '⊇': 'supset=', '∧': 'AND', '∨': 'OR', '¬': 'NOT',
      '…': '...', '·': '.', '°': ' deg',
      // Currencies
      '₹': 'Rs.', '₽': 'RUB ', '₩': 'KRW ', '₿': 'BTC ', '₺': 'TRY ', '¢': 'c',
      '¥': 'JPY ', '£': 'GBP ',
      // Ligatures
      'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl', 'ﬅ': 'ft', 'ﬆ': 'st',
      'æ': 'ae', 'œ': 'oe', 'Æ': 'AE', 'Œ': 'OE',
      // Fractions
      '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8',
      // Superscripts & Subscripts
      '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
      '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
      '⁺': '+', '⁻': '-', '⁼': '=', '⁽': '(', '⁾': ')',
      '₊': '+', '₋': '-', '₌': '=', '₍': '(', '₎': ')',
      // Special Latin
      'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ø': 'o', 'Ø': 'O', 'ß': 'ss',
      // Common Emojis
      '⚠️': '[!]', '❌': '[X]', '✔️': '[V]', '❤️': '<3', '⭐': '*', '💡': '[i]'
    };

    function sanitizeWinAnsi(str, preserveNewlines = true) {
      if (str == null) return '';
      let s = String(str);
      if (!s) return '';

      // Normalize newlines and convert tabs to spaces
      s = s.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      s = s.replace(/\t/g, '    ');

      // Strip zero-width, invisible formatting, and BOM
      s = s.replace(/[\u200B-\u200D\uFEFF\u2060\u00AD\u200E\u200F]/g, '');

      // Replace Unicode spaces with standard space
      s = s.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ');

      // Convert fullwidth ASCII (0xFF01-0xFF5E)
      s = s.replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));

      // Fast dictionary transliteration for mapped Unicode characters
      for (const [key, val] of Object.entries(UNICODE_TO_WINANSI_MAP)) {
        if (s.includes(key)) {
          s = s.split(key).join(val);
        }
      }

      // Strip unmapped surrogate pairs (emojis)
      s = s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '');

      // Decompose accents and strip combining diacritics
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

      // Final pass: ensure every code point is strictly encodable by WinAnsi
      let out = '';
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === '\n') {
          out += preserveNewlines ? '\n' : ' ';
          continue;
        }
        const code = ch.charCodeAt(0);
        if (code < 32) continue; // Skip unprintable control codes
        if (WIN_ANSI_SET[code]) {
          out += ch;
        } else {
          out += '?'; // Safe fallback for unencodable characters
        }
      }
      return out;
    }

    function detectWinAnsiLoss(str) {
      if (str == null) return [];
      const s = String(str);
      const lost = new Set();
      for (const ch of s) {
        if (ch === '\n' || ch === '\r' || ch === '\t') continue;
        const code = ch.codePointAt(0);
        if (code < 32) continue;
        if (code > 255 || !WIN_ANSI_SET[code]) {
          lost.add(ch);
          if (lost.size >= 8) break;
        }
      }
      return Array.from(lost);
    }

    function warnWinAnsiLossIfAny(str, contextLabel = 'PDF export') {
      const lost = detectWinAnsiLoss(str);
      if (!lost.length) return false;
      const sample = lost.join(' ');
      const msg = `${contextLabel}: Standard PDF fonts cannot embed non-Latin/Unicode glyphs (${sample}). They will be transliterated or replaced with "?".`;
      try {
        if (typeof showToast === 'function') showToast(msg, 'error');
      } catch (_) {}
      return true;
    }

    // Defensive protection: patch PDFLib.PDFPage.prototype.drawText and PDFLib.PDFFont.prototype.widthOfTextAtSize
    function installPdfLibWinAnsiProtection() {
      try {
        if (typeof window !== 'undefined' && window.PDFLib) {
          if (window.PDFLib.PDFFont && window.PDFLib.PDFFont.prototype && !window.PDFLib.PDFFont.prototype.__winAnsiPatched) {
            const origWidth = window.PDFLib.PDFFont.prototype.widthOfTextAtSize;
            window.PDFLib.PDFFont.prototype.widthOfTextAtSize = function(text, size) {
              const safeText = sanitizeWinAnsi(text, false);
              return origWidth.call(this, safeText, size);
            };
            window.PDFLib.PDFFont.prototype.__winAnsiPatched = true;
          }
          if (window.PDFLib.PDFPage && window.PDFLib.PDFPage.prototype && !window.PDFLib.PDFPage.prototype.__winAnsiPatched) {
            const origDrawText = window.PDFLib.PDFPage.prototype.drawText;
            window.PDFLib.PDFPage.prototype.drawText = function(text, options) {
              const safeText = sanitizeWinAnsi(text, true);
              return origDrawText.call(this, safeText, options);
            };
            window.PDFLib.PDFPage.prototype.__winAnsiPatched = true;
          }
        }
      } catch (e) {
        console.warn("Could not patch PDFLib prototypes:", e);
      }
    }
    installPdfLibWinAnsiProtection();
    if (typeof document !== 'undefined') {
      document.addEventListener('DOMContentLoaded', installPdfLibWinAnsiProtection);
    }

    function extractDocxParagraphs(docXml) {
      if (!docXml || typeof docXml !== 'string') {
        return [];
      }
      const paragraphs = [];
      const pRegex = /<w:p(?:\s+[^>]*)?>(.*?)<\/w:p>/gs;
      let pMatch;
      while ((pMatch = pRegex.exec(docXml)) !== null) {
        const tokenRegex = /<w:t(?:\s+[^>]*)?>(.*?)<\/w:t>|<w:tab(?:\s+[^>]*)?\/>|<w:br(?:\s+[^>]*)?\/>|<w:cr(?:\s+[^>]*)?\/>/gs;
        let tokenMatch;
        let pText = '';
        while ((tokenMatch = tokenRegex.exec(pMatch[1])) !== null) {
          if (tokenMatch[0].startsWith('<w:tab')) {
            pText += ' ';
          } else if (tokenMatch[0].startsWith('<w:br') || tokenMatch[0].startsWith('<w:cr')) {
            pText += '\n';
          } else if (tokenMatch[1] !== undefined) {
            pText += typeof unescapeXml === 'function' ? unescapeXml(tokenMatch[1]) : tokenMatch[1]
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&quot;/g, '"')
              .replace(/&apos;/g, "'")
              .replace(/&#39;/g, "'")
              .replace(/&amp;/g, '&');
          }
        }
        if (pText.trim()) paragraphs.push(pText.trim());
      }
      return paragraphs;
    }

    function parseCSV(text) {
      if (window.KitParsers && typeof window.KitParsers.parseCsv === 'function') {
        const rows = window.KitParsers.parseCsv(text).filter(r => r.some(c => String(c || '').trim().length > 0));
        if (!rows.length) return { headers: [], rows: [] };
        return { headers: rows[0].map(c => String(c ?? '').trim()), rows: rows.slice(1) };
      }
      const rows = [];
      let row = [], cur = '', inQ = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '"') {
          if (inQ && text[i + 1] === '"') { cur += '"'; i++; }
          else inQ = !inQ;
        } else if (ch === ',' && !inQ) {
          row.push(cur.trim()); cur = '';
        } else if ((ch === '\n' || ch === '\r') && !inQ) {
          if (ch === '\r' && text[i + 1] === '\n') i++;
          row.push(cur.trim());
          if (row.some(c => c.length > 0)) rows.push(row);
          row = []; cur = '';
        } else {
          cur += ch;
        }
      }
      if (cur.length > 0 || row.length > 0) {
        row.push(cur.trim());
        if (row.some(c => c.length > 0)) rows.push(row);
      }
      if (!rows.length) return { headers: [], rows: [] };
      return { headers: rows[0], rows: rows.slice(1) };
    }

    function parseJSONData(text) {
      const data = JSON.parse(text);
      if (Array.isArray(data)) {
        if (data.length === 0) return { headers: [], rows: [] };
        if (data.some(item => typeof item === 'object' && item !== null && !Array.isArray(item))) {
          const hasNonObject = data.some(item => item === null || typeof item !== 'object' || Array.isArray(item));
          const keySet = new Set();
          data.forEach(item => {
            if (item && typeof item === 'object' && !Array.isArray(item)) {
              Object.keys(item).forEach(k => keySet.add(k));
            }
          });
          if (hasNonObject) keySet.add('_value');
          const headers = Array.from(keySet);
          const rows = data.map(item => headers.map(h => {
            if (item === null || typeof item !== 'object' || Array.isArray(item)) {
              return h === '_value' ? (item === null || item === undefined ? '' : (Array.isArray(item) ? JSON.stringify(item) : String(item))) : '';
            }
            const v = item[h];
            if (v === null || v === undefined) return '';
            return typeof v === 'object' ? JSON.stringify(v) : String(v);
          }));
          return { headers, rows };
        } else {
          return { headers: ['Value'], rows: data.map(v => [typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '')]) };
        }
      } else if (typeof data === 'object' && data !== null) {
        const headers = ['Key', 'Value'];
        const rows = Object.entries(data).map(([k, v]) => [k, typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '')]);
        return { headers, rows };
      }
      return { headers: ['Data'], rows: [[String(data)]] };
    }

    function csvToJson(csvText) {
      const { headers, rows } = parseCSV(csvText);
      const uniqueHeaders = disambiguateHeaders(headers);
      const arr = rows.map(r => {
        const obj = {};
        uniqueHeaders.forEach((h, i) => {
          obj[h] = r[i] ?? '';
        });
        return obj;
      });
      return JSON.stringify(arr, null, 2);
    }

    function jsonToCsv(jsonText) {
      const { headers, rows } = parseJSONData(jsonText);
      const escapeCell = (val) => {
        const str = String(val ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };
      const headerLine = headers.map(escapeCell).join(',');
      const rowLines = rows.map(r => r.map(escapeCell).join(','));
      return [headerLine, ...rowLines].join('\n');
    }

    async function imageBytesToPngBytes(bytes, mimeType, grayscale = false) {
      const blob = typeof prepareSvgBlob === 'function'
        ? prepareSvgBlob(bytes, mimeType || 'image/png')
        : new Blob([bytes], { type: mimeType || 'image/png' });
      const img = new Image();
      const url = URL.createObjectURL(blob);
      return new Promise((resolve, reject) => {
        img.onload = () => {
          URL.revokeObjectURL(url);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, img.naturalWidth || img.width || 800);
          canvas.height = Math.max(1, img.naturalHeight || img.height || 600);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          if (grayscale) {
            try {
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const d = imgData.data;
              for (let i = 0; i < d.length; i += 4) {
                const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
                d[i] = lum;
                d[i + 1] = lum;
                d[i + 2] = lum;
              }
              ctx.putImageData(imgData, 0, 0);
            } catch (e) {}
          }
          canvas.toBlob(async b => {
            if (b) resolve(new Uint8Array(await b.arrayBuffer()));
            else reject(new Error("Image conversion failed."));
          }, 'image/png');
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Could not decode image format."));
        };
        img.src = url;
      });
    }

    function wrapPdfCellText(text, font, fontSize, maxWidth) {
      const safe = sanitizeWinAnsi(String(text ?? ''), false);
      if (!safe) return [''];
      const words = safe.split(/\s+/);
      const lines = [];
      let cur = '';
      for (const word of words) {
        const cand = cur ? `${cur} ${word}` : word;
        if (font.widthOfTextAtSize(cand, fontSize) <= maxWidth) {
          cur = cand;
        } else {
          if (cur) lines.push(cur);
          if (font.widthOfTextAtSize(word, fontSize) <= maxWidth) {
            cur = word;
          } else {
            let slice = '';
            for (const ch of word) {
              if (font.widthOfTextAtSize(slice + ch, fontSize) > maxWidth && slice) {
                lines.push(slice);
                slice = ch;
              } else {
                slice += ch;
              }
            }
            cur = slice;
          }
        }
      }
      if (cur) lines.push(cur);
      return lines.length ? lines : [''];
    }

    async function generateTablePdf(headers, rows, options = {}) {
      const doc = await PDFLib.PDFDocument.create();
      let fontChoice = options.font || 'Helvetica';
      let fontStd = PDFLib.StandardFonts.Helvetica;
      let fontBoldStd = PDFLib.StandardFonts.HelveticaBold;
      if (fontChoice === 'Times New Roman' || fontChoice === 'times') {
        fontStd = PDFLib.StandardFonts.TimesRoman;
        fontBoldStd = PDFLib.StandardFonts.TimesRomanBold;
      } else if (fontChoice === 'Courier New' || fontChoice === 'courier') {
        fontStd = PDFLib.StandardFonts.Courier;
        fontBoldStd = PDFLib.StandardFonts.CourierBold;
      }
      const font = await doc.embedFont(fontStd);
      const fontBold = await doc.embedFont(fontBoldStd);

      const isLandscape = options.orientation === 'landscape' ? true : (options.orientation === 'portrait' ? false : (headers.length > 4));
      let baseW = options.pageSize === 'letter' ? 612.0 : (options.pageSize === 'fit' ? Math.max(595.28, headers.length * 110 + 80) : 595.28);
      let baseH = options.pageSize === 'letter' ? 792.0 : 841.89;
      const pageWidth = isLandscape ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
      const pageHeight = isLandscape ? Math.min(baseW, baseH) : Math.max(baseW, baseH);

      const margin = 40;
      const tableWidth = pageWidth - (margin * 2);
      const colCount = Math.max(1, headers.length);
      const colWidth = tableWidth / colCount;
      const innerCellW = Math.max(16, colWidth - 10);

      const wrappedHeaders = headers.map(h => wrapPdfCellText(h, fontBold, 8.5, innerCellW));
      const maxHeaderLines = Math.max(1, ...wrappedHeaders.map(lines => lines.length));
      const headerHeight = Math.max(26, maxHeaderLines * 11 + 12);

      let headerColor = PDFLib.rgb(0.64, 0.9, 0.21);
      if (options.theme === 'yellow') headerColor = PDFLib.rgb(0.98, 0.8, 0.08);
      if (options.theme === 'cyan') headerColor = PDFLib.rgb(0.02, 0.71, 0.83);
      if (options.theme === 'clean') headerColor = PDFLib.rgb(0.9, 0.92, 0.95);

      let currentPage = doc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin - 25;

      currentPage.drawText(sanitizeWinAnsi(options.title || "Data Table Report", false), {
        x: margin,
        y: pageHeight - margin - 15,
        size: 15,
        font: fontBold,
        color: PDFLib.rgb(0.08, 0.1, 0.16)
      });

      function drawTableHeader(page, atY) {
        page.drawRectangle({
          x: margin,
          y: atY - headerHeight,
          width: tableWidth,
          height: headerHeight,
          color: headerColor,
          borderColor: PDFLib.rgb(0, 0, 0),
          borderWidth: 2
        });
        wrappedHeaders.forEach((lines, i) => {
          const colX = margin + (i * colWidth) + 5;
          lines.forEach((ln, li) => {
            page.drawText(ln, {
              x: colX,
              y: atY - 14 - (li * 11),
              size: 8.5,
              font: fontBold,
              color: PDFLib.rgb(0, 0, 0)
            });
          });
        });
      }

      drawTableHeader(currentPage, y);
      y -= headerHeight;

      const maxBodyHeight = Math.max(40, pageHeight - margin - headerHeight - (margin + 15));
      const maxLinesPerChunk = Math.max(1, Math.floor((maxBodyHeight - 10) / 10));

      for (let r = 0; r < rows.length; r++) {
        const row = rows[r] || [];
        const wrappedCells = [];
        let maxLines = 1;
        for (let c = 0; c < colCount; c++) {
          const lines = wrapPdfCellText(row[c] ?? '', font, 8, innerCellW);
          wrappedCells.push(lines);
          if (lines.length > maxLines) maxLines = lines.length;
        }

        // Split extra-tall rows cleanly across continuation pages instead of overflowing bottom margin
        for (let startLine = 0; startLine < maxLines; startLine += maxLinesPerChunk) {
          const chunkLines = Math.min(maxLinesPerChunk, maxLines - startLine);
          const rowH = Math.max(20, chunkLines * 10 + 10);

          if (y - rowH < margin + 15) {
            currentPage = doc.addPage([pageWidth, pageHeight]);
            y = pageHeight - margin - 15;
            drawTableHeader(currentPage, y);
            y -= headerHeight;
          }

          const isEven = r % 2 === 0;
          currentPage.drawRectangle({
            x: margin,
            y: y - rowH,
            width: tableWidth,
            height: rowH,
            color: isEven ? PDFLib.rgb(0.97, 0.98, 1.0) : PDFLib.rgb(1, 1, 1),
            borderColor: PDFLib.rgb(0.85, 0.85, 0.88),
            borderWidth: 1
          });

          for (let c = 0; c < colCount; c++) {
            const cellX = margin + (c * colWidth) + 5;
            const slice = wrappedCells[c].slice(startLine, startLine + chunkLines);
            slice.forEach((ln, li) => {
              currentPage.drawText(ln, {
                x: cellX,
                y: y - 12 - (li * 10),
                size: 8,
                font,
                color: PDFLib.rgb(0.1, 0.1, 0.15)
              });
            });
          }
          y -= rowH;
        }
      }

      return await doc.save();
    }
    window.generateTablePdf = generateTablePdf;

    async function generateTextPdf(text, options = {}) {
      const doc = await PDFLib.PDFDocument.create();
      let fontChoice = options.font || 'Helvetica';
      let fontStd = PDFLib.StandardFonts.Helvetica;
      let fontBoldStd = PDFLib.StandardFonts.HelveticaBold;
      if (fontChoice === 'Times New Roman' || fontChoice === 'times') {
        fontStd = PDFLib.StandardFonts.TimesRoman;
        fontBoldStd = PDFLib.StandardFonts.TimesRomanBold;
      } else if (fontChoice === 'Courier New' || fontChoice === 'courier') {
        fontStd = PDFLib.StandardFonts.Courier;
        fontBoldStd = PDFLib.StandardFonts.CourierBold;
      }
      const font = await doc.embedFont(fontStd);
      const fontBold = await doc.embedFont(fontBoldStd);
      
      const isLandscape = options.orientation === 'landscape';
      let baseW = options.pageSize === 'letter' ? 612.0 : (options.pageSize === 'Letter' ? 612.0 : 595.28);
      let baseH = options.pageSize === 'letter' ? 792.0 : (options.pageSize === 'Letter' ? 792.0 : 841.89);

      const pageWidth = isLandscape ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
      const pageHeight = isLandscape ? Math.min(baseW, baseH) : Math.max(baseW, baseH);
      const margin = 48;
      const maxLineWidth = pageWidth - (margin * 2);
      const baseSize = Math.min(28, Math.max(8, parseInt(options.fontSize || '10', 10) || 10));
      const lineHeight = Math.round(baseSize * 1.55);

      function createPage() {
        const page = doc.addPage([pageWidth, pageHeight]);
        if (options.theme && options.theme !== 'clean') {
          let accent = PDFLib.rgb(0.64, 0.9, 0.21);
          if (options.theme === 'yellow') accent = PDFLib.rgb(0.98, 0.8, 0.08);
          if (options.theme === 'cyan') accent = PDFLib.rgb(0.02, 0.71, 0.83);
          page.drawRectangle({
            x: 0,
            y: pageHeight - 6,
            width: pageWidth,
            height: 6,
            color: accent
          });
        }
        return page;
      }
      
      let currentPage = createPage();
      let y = pageHeight - margin;
      
      if (options.title) {
        const cleanTitle = sanitizeWinAnsi(options.title, false);
        currentPage.drawText(cleanTitle, {
          x: margin,
          y: y - 10,
          size: 16,
          font: fontBold,
          color: PDFLib.rgb(0, 0, 0)
        });
        y -= 35;
      }

      const safeText = sanitizeWinAnsi(text, true);
      const lines = safeText.split(/\r?\n/);
      
      for (let rawLine of lines) {
        const isHeader = rawLine.startsWith('#');
        const cleanLine = sanitizeWinAnsi(rawLine.replace(/^#+\s*/, ''), false);
        const currentFont = isHeader ? fontBold : font;
        const currentSize = isHeader ? Math.max(13, baseSize + 3) : baseSize;
        const currentLineHeight = isHeader ? Math.round(currentSize * 1.6) : lineHeight;
        
        const words = cleanLine.split(' ');
        let currentLine = '';
        
        for (let word of words) {
          const testLine = currentLine ? `${currentLine} ${word}` : word;
          const width = currentFont.widthOfTextAtSize(testLine, currentSize);
          if (width > maxLineWidth && currentLine) {
            if (y - currentLineHeight < margin) {
              currentPage = createPage();
              y = pageHeight - margin;
            }
            currentPage.drawText(currentLine, {
              x: margin,
              y: y - currentSize,
              size: currentSize,
              font: currentFont,
              color: isHeader ? PDFLib.rgb(0.05, 0.05, 0.1) : PDFLib.rgb(0.2, 0.2, 0.25)
            });
            y -= currentLineHeight;
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        }
        
        if (currentLine) {
          if (y - currentLineHeight < margin) {
            currentPage = createPage();
            y = pageHeight - margin;
          }
          currentPage.drawText(currentLine, {
            x: margin,
            y: y - currentSize,
            size: currentSize,
            font: currentFont,
            color: isHeader ? PDFLib.rgb(0.05, 0.05, 0.1) : PDFLib.rgb(0.2, 0.2, 0.25)
          });
          y -= currentLineHeight;
        }
      }
      
      return await doc.save();
    }
    window.generateTextPdf = generateTextPdf;

    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
