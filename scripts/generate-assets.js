const fs = require('fs');
const path = require('path');
const lucide = require('lucide');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
if (!fs.existsSync(ASSETS_DIR)) fs.mkdirSync(ASSETS_DIR, { recursive: true });

const toPascal = (k) => k.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');

const ICON_KEYS = [
  'menu', 'search', 'sun', 'moon', 'x', 'arrow-down', 'arrow-up', 'arrow-left', 'arrow-right', 'arrow-up-right',
  'chevron-down', 'chevron-right', 'star', 'sparkles', 'flame', 'zap', 'shield-check', 'shield', 'lock', 'unlock',
  'wifi-off', 'wallet', 'layout-dashboard', 'layout-grid', 'infinity', 'panel-left-close', 'panel-left-open',
  'rotate-ccw', 'rotate-cw', 'refresh-cw', 'check-circle-2', 'check', 'alert-circle', 'upload-cloud', 'folder-open',
  'folder', 'plus', 'download', 'copy', 'external-link', 'play', 'pause', 'square', 'skip-forward', 'trash-2',
  'grip-vertical', 'printer', 'maximize-2', 'minimize-2', 'tag', 'sliders-horizontal', 'settings', 'badge-check',
  'combine', 'scissors', 'layers', 'file-output', 'wrench', 'images', 'image-plus', 'camera', 'code-2', 'scan-text',
  'file-text', 'file-plus', 'list-ordered', 'stamp', 'file-pen-line', 'pen-tool', 'presentation', 'file-spreadsheet',
  'git-compare-arrows', 'eraser', 'crop', 'contrast', 'id-card', 'volume-2', 'braces', 'terminal', 'binary', 'regex',
  'key-round', 'fingerprint', 'hash', 'link-2', 'database', 'cpu', 'globe', 'server', 'clock', 'calendar', 'timer',
  'calculator', 'ruler', 'compass', 'scale', 'percent', 'banknote', 'qr-code', 'scan-line', 'scan-barcode', 'music',
  'audio-waveform', 'mic', 'video', 'film', 'clapperboard', 'gauge', 'radio', 'headphones', 'palette', 'pipette',
  'shapes', 'wand-sparkles', 'paintbrush', 'type', 'align-left', 'book-open', 'languages', 'quote', 'receipt',
  'briefcase', 'credit-card', 'package', 'clipboard-list', 'share-2', 'message-square', 'at-sign', 'trending-up',
  'award', 'archive', 'folder-archive', 'files', 'copy-check', 'file-search', 'eye', 'eye-off', 'droplet', 'filter',
  'flip-horizontal', 'monitor-smartphone', 'tablet', 'laptop', 'bookmark', 'home', 'table-2', 'columns-2', 'rows-2',
  'smile', 'file-check-2', 'file-code-2', 'file-image', 'file-lock-2', 'file-up', 'activity', 'bar-chart-2',
  'pie-chart', 'git-branch', 'network', 'workflow', 'bot', 'mail', 'phone', 'list-filter', 'keyboard'
];

const ATTRS = (attrs) => Object.entries(attrs || {})
  .filter(([k]) => k !== 'key')
  .map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`)
  .join(' ');

const ICON_DATA = {};
for (const key of [...new Set(ICON_KEYS)]) {
  const pascal = toPascal(key);
  const nodes = lucide[pascal];
  if (!Array.isArray(nodes)) {
    throw new Error(`Missing Lucide icon "${key}" (${pascal})`);
  }
  ICON_DATA[key] = nodes.map(([tag, attrs]) => `<${tag} ${ATTRS(attrs)}/>`).join('');
}

// 1. Write js/utils/icons.js
const MATERIAL_MAP = {
  menu: 'menu',
  picture_as_pdf: 'file-text',
  transform: 'infinity',
  search: 'search',
  light_mode: 'sun',
  dark_mode: 'moon',
  arrow_downward: 'arrow-down',
  arrow_upward: 'arrow-up',
  arrow_forward: 'arrow-right',
  arrow_back: 'arrow-left',
  arrow_outward: 'arrow-up-right',
  close: 'x',
  dashboard: 'layout-dashboard',
  all_inclusive: 'infinity',
  star: 'star',
  star_outline: 'star',
  dock_to_right: 'panel-left-close',
  dock_to_left: 'panel-left-open',
  lock: 'lock',
  lock_open: 'unlock',
  offline_bolt: 'wifi-off',
  money_off: 'wallet',
  category: 'layout-grid',
  call_merge: 'combine',
  call_split: 'scissors',
  grid_view: 'layers',
  delete_sweep: 'trash-2',
  tab_unselected: 'file-output',
  compress: 'minimize-2',
  build: 'wrench',
  build_circle: 'wrench',
  image: 'images',
  photo_library: 'images',
  photo_camera: 'camera',
  add_photo_alternate: 'image-plus',
  code: 'code-2',
  document_scanner: 'scan-text',
  description: 'file-text',
  article: 'file-text',
  rotate_right: 'rotate-cw',
  rotate_left: 'rotate-ccw',
  screen_rotation: 'rotate-cw',
  format_list_numbered: 'list-ordered',
  branding_watermark: 'stamp',
  edit_document: 'file-pen-line',
  edit: 'file-pen-line',
  signature: 'pen-tool',
  co_present: 'presentation',
  smart_display: 'presentation',
  table_chart: 'file-spreadsheet',
  table_view: 'table-2',
  grid_on: 'table-2',
  view_column: 'columns-2',
  compare: 'git-compare-arrows',
  ink_eraser: 'eraser',
  ink_highlighter: 'pen-tool',
  backspace: 'eraser',
  crop: 'crop',
  crop_square: 'crop',
  aspect_ratio: 'maximize-2',
  monochrome_photos: 'contrast',
  contrast: 'contrast',
  badge: 'id-card',
  contact_page: 'id-card',
  volume_up: 'volume-2',
  record_voice_over: 'mic',
  audiotrack: 'music',
  graphic_eq: 'audio-waveform',
  waves: 'audio-waveform',
  movie: 'film',
  vpn_lock: 'shield-check',
  verified_user: 'shield-check',
  verified: 'badge-check',
  shield: 'shield',
  bolt: 'zap',
  sentiment_very_satisfied: 'smile',
  expand_more: 'chevron-down',
  sync_saved_locally: 'upload-cloud',
  cloud_upload: 'upload-cloud',
  upload_file: 'file-up',
  folder_open: 'folder-open',
  folder_zip: 'folder-archive',
  restart_alt: 'rotate-ccw',
  refresh: 'refresh-cw',
  sync: 'refresh-cw',
  check_circle: 'check-circle-2',
  download_done: 'check-circle-2',
  download: 'download',
  replay: 'rotate-ccw',
  add: 'plus',
  home: 'home',
  apps: 'layout-grid',
  drag_indicator: 'grip-vertical',
  delete: 'trash-2',
  title: 'type',
  text_fields: 'type',
  email: 'mail',
  phone: 'phone',
  credit_card: 'credit-card',
  print: 'printer',
  play_arrow: 'play',
  pause: 'pause',
  stop: 'square',
  skip_next: 'skip-forward',
  open_in_new: 'external-link',
  content_copy: 'copy',
  search_off: 'search',
  error: 'alert-circle',
  settings: 'settings',
  analytics: 'bar-chart-2',
  terminal: 'terminal',
  palette: 'palette',
  calculate: 'calculator',
  receipt_long: 'receipt',
  share: 'share-2',
  schema: 'workflow',
  data_object: 'braces',
  settings_ethernet: 'network',
  hub: 'git-branch',
  schedule: 'clock',
  storage: 'database',
  qr_code_2: 'qr-code',
  password: 'key-round'
};

const iconsJs = `/**
 * Open-Source Geometric SVG Icon Engine (Lucide MIT Icons)
 * Replaces repeated/bloated icon font glyphs & emojis with crisp inline 24x24 vector SVGs.
 */
(function () {
  const SVG_PATHS = ${JSON.stringify(ICON_DATA)};

  const LEGACY_MAP = ${JSON.stringify(MATERIAL_MAP)};

  const KEYWORD_RULES = [
    [/compress|minify|squeeze|flatten|optimizer/, 'minimize-2'],
    [/crop|trim|slice|cutter/, 'crop'],
    [/resize|scale|dimension|resolution/, 'maximize-2'],
    [/rotate|flip|orientation|straighten/, 'rotate-cw'],
    [/merge|combine|join|concat|interleave/, 'combine'],
    [/split|burst|separator|explode/, 'scissors'],
    [/delete|remove|strip|eraser|redact|mute/, 'eraser'],
    [/watermark|stamp|signature|sign/, 'pen-tool'],
    [/grayscale|monochrome|contrast|invert|color-blind/, 'contrast'],
    [/blur|vignette|filter|effect|grain|hue|saturation|sepia/, 'sparkles'],
    [/palette|gradient|color|hex|rgb|hsl|oklch|swatch|eyedropper/, 'palette'],
    [/favicon|bookmark|tag|badge|meta/, 'bookmark'],
    [/qr|scan-qr/, 'qr-code'],
    [/barcode|upc|ean/, 'scan-barcode'],
    [/ocr|scan|extract-text|readability|word-count/, 'scan-text'],
    [/encrypt|decrypt|aes|rsa|ed25519|hmac|hash|sha|md5|bcrypt|crc|password|secret|pin|token|key/, 'key-round'],
    [/jwt|auth|totp|2fa|otp|certificate|pgp|privacy|shield|audit/, 'shield-check'],
    [/json|yaml|toml|ini|xml|graphql|ast/, 'braces'],
    [/sql|csv|tsv|excel|xlsx|sheet|table|matrix|pivot|data/, 'table-2'],
    [/html|css|js|ts|jsx|svg|regex|diff|lint|code|curl|http|fetch/, 'code-2'],
    [/terminal|cli|chmod|cron|port|cidr|subnet|ip|dns|mac|user-agent/, 'terminal'],
    [/pdf|doc|word|markdown|latex|booklet|n-up|bates|page|letter|resume/, 'file-text'],
    [/pptx|slide|presentation/, 'presentation'],
    [/invoice|receipt|quote|bill|expense|packing|purchase|proforma|credit|tax|roi|margin|loan|mortgage|interest|currency/, 'receipt'],
    [/calc|math|percent|bmi|bmr|calorie|age|grade|gpa|fraction|prime|roman|random|dice|coin|ratio/, 'calculator'],
    [/time|clock|timer|stopwatch|countdown|pomodoro|timezone|epoch|unix|iso-8601|duration|date|week|calendar/, 'clock'],
    [/audio|wav|sound|pitch|tempo|speed|equalizer|reverb|echo|fade|reverse-audio|normalize|silence/, 'audio-waveform'],
    [/tone|noise|sweep|binaural|dtmf|metronome|bpm|music|synth|chord/, 'music'],
    [/voice|speech|tts|mic|record/, 'mic'],
    [/video|gif|frame|thumbnail/, 'film'],
    [/zip|archive|tar|bundle|folder|file-compare|duplicate/, 'folder-archive'],
    [/hex|binary|octal|ascii|utf|magic|checksum/, 'binary'],
    [/mockup|frame|browser|phone|laptop|screenshot/, 'monitor-smartphone'],
    [/twitter|tweet|instagram|linkedin|youtube|tiktok|reddit|og-|social|bio|hashtag|caption/, 'share-2'],
    [/regex|find|replace|search|diff|compare/, 'git-compare-arrows'],
    [/slug|case|lorem|text|word|char|line|fancy|unicode|morse|nato|cipher|rot13|title|sentence/, 'type'],
    [/viewer|inspect|preview|analyzer|structure/, 'eye'],
    [/unit|convert|universal|omni/, 'infinity']
  ];

  const CATEGORY_FALLBACK = {
    pdf: 'file-text',
    images: 'images',
    developer: 'terminal',
    utilities: 'sliders-horizontal',
    text: 'type',
    media: 'audio-waveform',
    design: 'palette',
    data: 'bar-chart-2',
    business: 'briefcase',
    security: 'shield-check',
    social: 'share-2',
    files: 'folder-archive',
    all: 'layout-grid'
  };

  function resolve(name, toolId, category) {
    if (name && SVG_PATHS[name]) return name;
    if (name && LEGACY_MAP[name] && SVG_PATHS[LEGACY_MAP[name]]) return LEGACY_MAP[name];
    const idStr = String(toolId || '').toLowerCase();
    for (const [rx, iconKey] of KEYWORD_RULES) {
      if (rx.test(idStr) && SVG_PATHS[iconKey]) return iconKey;
    }
    if (category && CATEGORY_FALLBACK[category]) return CATEGORY_FALLBACK[category];
    return 'zap';
  }

  function svg(name, extraClass = '', opts = {}) {
    const key = resolve(name, opts.toolId, opts.category);
    const body = SVG_PATHS[key] || SVG_PATHS['zap'];
    const fill = opts.filled ? 'currentColor' : 'none';
    const sw = opts.strokeWidth || 2;
    const cls = ['kit-svg', extraClass].filter(Boolean).join(' ');
    return \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="\${fill}" stroke="currentColor" stroke-width="\${sw}" stroke-linecap="round" stroke-linejoin="round" class="\${cls}" data-icon="\${key}" aria-hidden="true">\${body}</svg>\`;
  }

  function set(target, name, opts = {}) {
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return;
    const key = resolve(name, opts.toolId, opts.category);
    el.setAttribute('data-icon', key);
    el.setAttribute('aria-hidden', 'true');
    el.classList.remove('material-symbols-outlined');
    el.classList.add('kit-icon-slot');
    el.innerHTML = svg(key, opts.className || 'w-[1em] h-[1em]', opts);
  }

  function hydrate(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const nodes = scope.querySelectorAll('.material-symbols-outlined');
    nodes.forEach((el) => {
      if (el.querySelector('svg.kit-svg') && el.childNodes.length === 1) return;
      const rawName = (el.getAttribute('data-icon') || el.textContent || '').trim();
      if (!rawName || rawName.includes('$')) return;
      const filled = rawName === 'star';
      const key = resolve(rawName);
      el.setAttribute('data-icon', key);
      el.setAttribute('aria-hidden', 'true');
      el.classList.remove('material-symbols-outlined');
      el.classList.add('kit-icon-slot');
      el.innerHTML = svg(key, 'w-[1em] h-[1em]', { filled });
    });
  }

  let obsStarted = false;
  function startObserver() {
    if (obsStarted || typeof MutationObserver === 'undefined' || !document.body) return;
    obsStarted = true;
    hydrate(document);
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        hydrate(document);
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  window.KitIcons = { SVG_PATHS, LEGACY_MAP, CATEGORY_FALLBACK, resolve, svg, set, hydrate };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserver);
    } else {
      startObserver();
    }
  }
})();
`;

fs.writeFileSync(path.join(ROOT, 'js', 'utils', 'icons.js'), iconsJs, 'utf8');
console.log('Wrote js/utils/icons.js with', Object.keys(ICON_DATA).length, 'Lucide SVG icons.');

// 2. Crisp Minimal Geometric SVG Favicon & Brand Mark (Nothing OS Dot-Matrix x Swiss Prism)
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <rect x="2" y="2" width="60" height="60" rx="16" fill="#09090b" stroke="#a3e635" stroke-width="3"/>
  <circle cx="14" cy="14" r="3" fill="#D71921"/>
  <circle cx="50" cy="50" r="2.2" fill="#06b6d4" opacity="0.9"/>
  <path d="M19 18h17c6.5 0 11 4.2 11 10.2C47 34.4 42.5 38.5 36 38.5H27V47h-8V18zm8 7.2v6.2h8.2c2.4 0 3.9-1.2 3.9-3.1s-1.5-3.1-3.9-3.1H27z" fill="#fafafa"/>
  <path d="M36 41h12v6H36z" fill="#facc15"/>
</svg>
`;
fs.writeFileSync(path.join(ASSETS_DIR, 'favicon.svg'), faviconSvg, 'utf8');
fs.writeFileSync(path.join(ASSETS_DIR, 'logo-mark.svg'), faviconSvg, 'utf8');

// 3. Render PNG Favicons, App Icons & 1200x630 OpenGraph Social Card via Headless Chrome
(async () => {
  const chromePath = 'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe';
  if (!fs.existsSync(chromePath)) {
    console.warn('Chrome not found, skipping PNG icon/OG generation');
    return;
  }
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage();

  // Render square icon PNGs cleanly from geometric SVG
  const renderIconSize = async (size, outFile) => {
    await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
    await page.setContent(`<!DOCTYPE html><html><body style="margin:0;padding:0;background:transparent;width:${size}px;height:${size}px;overflow:hidden;">${faviconSvg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: outFile, omitBackground: true });
    return fs.readFileSync(outFile);
  };

  await renderIconSize(16, path.join(ASSETS_DIR, 'favicon-16.png'));
  const png32 = await renderIconSize(32, path.join(ASSETS_DIR, 'favicon-32.png'));
  await renderIconSize(180, path.join(ASSETS_DIR, 'apple-touch-icon.png'));
  await renderIconSize(192, path.join(ASSETS_DIR, 'icon-192.png'));
  await renderIconSize(512, path.join(ASSETS_DIR, 'icon-512.png'));

  // Build valid PNG-wrapped favicon.ico (32x32)
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0);
  icoHeader.writeUInt16LE(1, 2);
  icoHeader.writeUInt16LE(1, 4);
  const icoEntry = Buffer.alloc(16);
  icoEntry.writeUInt8(32, 0);
  icoEntry.writeUInt8(32, 1);
  icoEntry.writeUInt8(0, 2);
  icoEntry.writeUInt8(0, 3);
  icoEntry.writeUInt16LE(1, 4);
  icoEntry.writeUInt16LE(32, 6);
  icoEntry.writeUInt32LE(png32.length, 8);
  icoEntry.writeUInt32LE(22, 12);
  fs.writeFileSync(path.join(ROOT, 'favicon.ico'), Buffer.concat([icoHeader, icoEntry, png32]));

  // Render crisp 1200x630 OpenGraph Social Card
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await page.setContent(`<!DOCTYPE html>
  <html><body style="margin:0;padding:0;width:1200px;height:630px;background:#050507;color:#f5f5f7;font-family:'Segoe UI',system-ui,sans-serif;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;">
    <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,0.12) 1.5px,transparent 1.5px);background-size:24px 24px;"></div>
    <div style="position:relative;z-index:2;width:1060px;padding:54px 60px;border-radius:32px;background:#0e0e13;border:4px solid #a3e635;box-shadow:14px 14px 0 #D71921;display:flex;flex-direction:column;gap:26px;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:18px;">
          <div style="width:68px;height:68px;">${faviconSvg.replace('<svg ', '<svg width="68" height="68" ')}</div>
          <div>
            <div style="font-size:38px;font-weight:900;letter-spacing:-0.02em;">PDF<span style="color:#f43f5e;">ZEN</span></div>
            <div style="font-size:13px;font-family:monospace;letter-spacing:0.22em;color:#a1a1aa;font-weight:700;">NOTHING OS × BOXY EDITION</div>
          </div>
        </div>
        <div style="display:flex;gap:12px;">
          <span style="padding:10px 18px;border-radius:999px;background:#D71921;color:#fff;font-weight:900;font-size:15px;letter-spacing:0.06em;">100% IN-BROWSER</span>
          <span style="padding:10px 18px;border-radius:999px;background:#a3e635;color:#000;font-weight:900;font-size:15px;letter-spacing:0.06em;">ZERO UPLOADS</span>
        </div>
      </div>
      <div style="font-size:66px;font-weight:900;line-height:1.03;letter-spacing:-0.03em;text-transform:uppercase;">
        572+ Free Privacy Tools.<br/><span style="color:#facc15;">Zero Server Limits.</span>
      </div>
      <div style="font-size:23px;color:#d4d4d8;font-weight:600;max-width:900px;line-height:1.4;">
        Merge, Split, Sign & Compress PDFs • Image & Audio/Video Studios • Dev Formatters • Cryptography • OmniConvert Any-to-Any
      </div>
      <div style="display:flex;gap:14px;padding-top:10px;">
        <span style="padding:8px 16px;border-radius:10px;background:#18181f;border:2px solid #27272a;font-family:monospace;font-size:15px;font-weight:800;color:#a3e635;">PDF SUITE (68)</span>
        <span style="padding:8px 16px;border-radius:10px;background:#18181f;border:2px solid #27272a;font-family:monospace;font-size:15px;font-weight:800;color:#06b6d4;">DEV & DATA (122)</span>
        <span style="padding:8px 16px;border-radius:10px;background:#18181f;border:2px solid #27272a;font-family:monospace;font-size:15px;font-weight:800;color:#facc15;">IMAGES & DESIGN (124)</span>
        <span style="padding:8px 16px;border-radius:10px;background:#18181f;border:2px solid #27272a;font-family:monospace;font-size:15px;font-weight:800;color:#f43f5e;">AUDIO · VIDEO · SEC</span>
      </div>
    </div>
  </body></html>`);
  await page.screenshot({ path: path.join(ASSETS_DIR, 'og-preview.png') });
  await browser.close();
  console.log('Generated SVG, ICO, PNG favicons, Apple Touch Icon, and 1200x630 og-preview.png cleanly.');
})();
