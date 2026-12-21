#!/usr/bin/env node
/**
 * PDFZen SEO Generator
 * - Builds js/seo-manifest.json for dynamic SSR meta/schema injection in server.js
 * - Generates sitemap.xml, robots.txt, and llms.txt covering all 572+ unique tools & OmniConvert
 * - Supports GOOGLE_SITE_VERIFICATION and BING_SITE_VERIFICATION env vars when set
 * - With --dist: compiles static deployable ./dist/ with pre-rendered /<slug>.html pages
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const rawSite = process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
  || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
  || 'https://pdfzen.org';
const SITE_URL = rawSite.replace(/\/+$/, '');
const WRITE_DIST = process.argv.includes('--dist');
const INDEXNOW_KEY = 'pdfzen9f4a8c2e7b1d4059a6e3c8b2d1f0';

const CATEGORY_SEO_META = {
  organize: {
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Restructure pages directly in local memory without uploading sensitive contracts or financial records.',
    faqQ2: 'Does PDFZen preserve original page vectors and fonts?',
    faqA2: 'Yes. Lossless page manipulation keeps native vector geometry, embedded fonts, and hyperlinks intact.'
  },
  optimize: {
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Shrink PDF file sizes and recover malformed streams locally on your own CPU.',
    faqQ2: 'Is there any file size limit or watermark added?',
    faqA2: 'No watermarks are ever added, and general optimization runs in browser RAM with zero server upload caps.'
  },
  convert: {
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Convert between PDF, Word, Excel, PowerPoint, images, and structured text offline in seconds.',
    faqQ2: 'Are converted files ever stored on a cloud server?',
    faqA2: 'Never. Conversion engines parse and compile files entirely inside your browser session memory.'
  },
  edit: {
    schemaCategory: 'DesignApplication',
    benefit: 'Annotate, rotate, crop, number, watermark, and sign documents with pixel-accurate HTML5 canvas tools.',
    faqQ2: 'Does editing or signing work smoothly on phones and tablets?',
    faqA2: 'Yes. Touch gestures, finger signatures, and responsive mobile canvases work cleanly on iOS, Android, and tablets.'
  },
  secure: {
    schemaCategory: 'SecurityApplication',
    benefit: 'Encrypt, unlock, inspect, or permanently redact confidential records via WebCrypto and raster burn-in.',
    faqQ2: 'How does PDFZen ensure zero-knowledge document security?',
    faqA2: 'No bytes leave your device. Redaction permanently rasterizes and strips metadata directly in local RAM.'
  },
  pdf: {
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Process PDFs instantaneously with pdf-lib and PDF.js compiled inside your browser.',
    faqQ2: 'Can I use this PDF utility offline after loading the page?',
    faqA2: 'Yes. All libraries are self-hosted with zero external processing dependencies.'
  },
  images: {
    schemaCategory: 'MultimediaApplication',
    benefit: 'Transform, resize, filter, compress, and convert images at full resolution via local HTML5 Canvas.',
    faqQ2: 'Does client-side image processing degrade EXIF privacy?',
    faqA2: 'Images stay strictly on your device, preventing third-party tracking or EXIF leaks on remote servers.'
  },
  developer: {
    schemaCategory: 'DeveloperApplication',
    benefit: 'Format, minify, test, debug, and encode developer payloads cleanly without pasting secrets into web forms.',
    faqQ2: 'Is it safe to paste production JSON, SQL, or tokens here?',
    faqA2: 'Yes. Zero telemetry or payload logging occurs — all parsing executes locally inside JavaScript memory.'
  },
  data: {
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Convert CSV, JSON, YAML, XML, SQL, and spreadsheet data tables in real time.',
    faqQ2: 'How are large datasets handled in the browser?',
    faqA2: 'Data transforms execute synchronously in RAM with zero API timeouts or server row restrictions.'
  },
  text: {
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Analyze, format, clean, diff, and render typography, Markdown, or LaTeX expressions locally.',
    faqQ2: 'Can I copy or download processed output in one tap?',
    faqA2: 'Yes. Every text and typography workspace includes instant Copy and Download actions.'
  },
  media: {
    schemaCategory: 'MultimediaApplication',
    benefit: 'Synthesize, analyze, visualize, trim, and transcode audio and video streams via WebAudio and Canvas.',
    faqQ2: 'Does media processing require uploading large video or audio clips?',
    faqA2: 'No. Decoding, spectrogram analysis, and synthesis run directly in your browser using hardware APIs.'
  },
  security: {
    schemaCategory: 'SecurityApplication',
    benefit: 'Hash, encrypt, verify JWTs, inspect headers, and derive keys locally with native WebCrypto APIs.',
    faqQ2: 'Are encryption keys or passwords ever transmitted over HTTP?',
    faqA2: 'Never. SubtleCrypto cryptographic routines execute 100% locally with zero network egress.'
  },
  business: {
    schemaCategory: 'BusinessApplication',
    benefit: 'Generate print-ready invoices, quotes, calculators, and business PDFs right in your browser.',
    faqQ2: 'Can generated business documents be exported cleanly as PDFs?',
    faqA2: 'Yes. PDFZen compiles crisp vector PDF outputs formatted for immediate sharing or printing.'
  },
  design: {
    schemaCategory: 'DesignApplication',
    benefit: 'Build SVG shapes, WCAG contrast audits, gradients, and CSS generators with live visual previews.',
    faqQ2: 'Can I export clean SVG or CSS production code directly?',
    faqA2: 'Yes. Design tools output copy-ready CSS/SVG code and downloadable assets cleanly.'
  },
  utilities: {
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Run fast everyday calculators, QR/barcode generators, timers, and unit converters with zero bloat.',
    faqQ2: 'Why use PDFZen instead of ad-heavy utility sites?',
    faqA2: 'Zero popups, zero tracking pixels, zero daily quotas, and mobile-ready instant controls.'
  }
};

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escXml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function injectVerificationMetas(htmlStr) {
  let out = htmlStr;
  const tags = [];
  const gVer = (process.env.GOOGLE_SITE_VERIFICATION || '').trim();
  const bVer = (process.env.BING_SITE_VERIFICATION || '').trim();
  if (gVer && !/google-site-verification/i.test(out)) {
    tags.push(`<meta name="google-site-verification" content="${escHtml(gVer)}"/>`);
  }
  if (bVer && !/msvalidate\.01/i.test(out)) {
    tags.push(`<meta name="msvalidate.01" content="${escHtml(bVer)}"/>`);
  }
  if (tags.length) {
    out = out.replace('</head>', `  ${tags.join('\n  ')}\n</head>`);
  }
  return out;
}

const POLICY = require('../js/utils/capabilities.js');
const HOLDS_SET = new Set(POLICY.HOLDS);
if (!HOLDS_SET.size) {
  throw new Error('Refusing to build SEO with empty PDFZEN_HOLDS policy list.');
}

function injectSeoIntoHtml(baseHtml, routeEntry, originUrl = SITE_URL) {
  if (!routeEntry) return injectVerificationMetas(baseHtml);
  const baseOrigin = originUrl.replace(/\/+$/, '');
  const canonicalUrl = `${baseOrigin}/${routeEntry.canonicalSlug}`;
  const ogImg = `${baseOrigin}/assets/og-preview.png`;
  const catMeta = CATEGORY_SEO_META[routeEntry.category] || CATEGORY_SEO_META.utilities;

  let out = baseHtml.replace(/https:\/\/pdfzen\.org/g, baseOrigin);
  out = injectVerificationMetas(out);
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(routeEntry.title)}</title>`);
  out = out.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escHtml(routeEntry.description)}"/>`);
  out = out.replace(/<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i, `<meta name="keywords" content="${escHtml(routeEntry.keywords)}"/>`);
  out = out.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escHtml(canonicalUrl)}"/>`);
  out = out.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escHtml(routeEntry.title)}"/>`);
  out = out.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escHtml(routeEntry.description)}"/>`);
  out = out.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escHtml(canonicalUrl)}"/>`);
  out = out.replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escHtml(ogImg)}"/>`);
  out = out.replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escHtml(routeEntry.title)}"/>`);
  out = out.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escHtml(routeEntry.description)}"/>`);
  out = out.replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${escHtml(ogImg)}"/>`);

  const q1 = `How does ${routeEntry.name} work without uploading files?`;
  const a1 = `${routeEntry.name} runs directly inside local browser RAM using client-side WebAssembly, WebCrypto, or HTML5 Canvas APIs so your data never touches external servers.`;
  const q2 = routeEntry.faqQ2 || catMeta.faqQ2;
  const a2 = routeEntry.faqA2 || catMeta.faqA2;

  const toolLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: routeEntry.name,
        url: canonicalUrl,
        applicationCategory: catMeta.schemaCategory,
        operatingSystem: 'Any (Web Browser)',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: routeEntry.description
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'PDFZen', item: `${baseOrigin}/` },
          { '@type': 'ListItem', position: 2, name: routeEntry.categoryName || 'Browser Tools', item: `${baseOrigin}/#tools` },
          { '@type': 'ListItem', position: 3, name: routeEntry.name, item: canonicalUrl }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: q1, acceptedAnswer: { '@type': 'Answer', text: a1 } },
          { '@type': 'Question', name: q2, acceptedAnswer: { '@type': 'Answer', text: a2 } }
        ]
      }
    ]
  };
  const jsonSafe = JSON.stringify(toolLd).replace(/</g, '\\u003c');
  out = out.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">\n${jsonSafe}\n  </script>`
  );

  if (HOLDS_SET.has(routeEntry.canonicalSlug) || HOLDS_SET.has(routeEntry.id)) {
    const holdTitle = `${routeEntry.name} — Temporarily Unavailable | PDFZen`;
    const holdDesc = `${routeEntry.name} is temporarily disabled under review hold until verification completes.`;
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(holdTitle)}</title>`);
    out = out.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escHtml(holdDesc)}"/>`);
    if (/name="robots"/i.test(out)) {
      out = out.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, '<meta name="robots" content="noindex, follow"/>');
    } else {
      out = out.replace('</head>', `  <meta name="robots" content="noindex, follow"/>\n</head>`);
    }
    out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i, '');
    return out;
  }

  // Visible semantic overview & crawlable internal links (single H1 policy preserved)
  const relLinks = (routeEntry.related || [])
    .map(r => `<a href="/${escHtml(r.id)}" class="underline hover:text-brand-yellow">${escHtml(r.name)}</a>`)
    .join(' &bull; ');

  const seoGuide = `
  <section id="seo-route-guide" class="max-w-5xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 py-6 text-xs text-neutral-400 space-y-3" aria-label="Tool Documentation and FAQ">
    <div class="boxy-card p-4 sm:p-5 space-y-2.5" style="background-color: var(--card-bg); color: var(--fg)">
      <h2 class="text-sm sm:text-base font-black uppercase">${escHtml(routeEntry.name)} &mdash; Free Browser Guide</h2>
      <p class="opacity-85 leading-relaxed">${escHtml(routeEntry.description)}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div><strong class="block font-black">${escHtml(q1)}</strong><span class="opacity-80">${escHtml(a1)}</span></div>
        <div><strong class="block font-black">${escHtml(q2)}</strong><span class="opacity-80">${escHtml(a2)}</span></div>
      </div>
      <nav aria-label="Related Tools" class="pt-2 border-t border-black/20 flex flex-wrap gap-2">
        <a href="/" class="underline font-bold">All 572 Tools</a> &bull;
        <a href="/universal" class="underline font-bold">OmniConvert Any-to-Any</a>${relLinks ? ' &bull; ' + relLinks : ''}
      </nav>
    </div>
  </section>`;

  out = out.replace('</main>', `${seoGuide}\n  </main>`);
  return out;
}

if (require.main === module) {
  // 1. Read real tool registries cleanly (single source of truth)
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const coreAppPath = path.join(ROOT, 'js', 'core', 'app-core.js');
  const coreSource = fs.existsSync(coreAppPath) ? fs.readFileSync(coreAppPath, 'utf8') : indexHtml;
  const toolsDbMatch = coreSource.match(/const TOOLS_DATABASE = (\[[\s\S]*?\r?\n\s*\]);/);
  if (!toolsDbMatch) throw new Error('TOOLS_DATABASE not found in js/core/app-core.js or index.html');

  const sandbox = { window: {} };
  vm.createContext(sandbox);
  const coreTools = vm.runInContext('(' + toolsDbMatch[1] + ')', sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/catalog-registry.js'), 'utf8'), sandbox);

  const extTools = sandbox.window.KIT_REGISTRY || [];
  const aliases = sandbox.window.TOOL_ALIASES || {};
  const catsMeta = sandbox.window.CATEGORIES_META || [];
  const allTools = [...coreTools.map(t => ({ ...t, extCategory: 'pdf', isCore: true })), ...extTools];

  const relatedByCat = new Map();
  for (const t of allTools) {
    const cat = t.category || 'utilities';
    if (!relatedByCat.has(cat)) relatedByCat.set(cat, []);
    relatedByCat.get(cat).push({ id: t.id, name: t.name, desc: t.desc });
  }

  // 2. Build SEO Manifest (all 572 unique tools + OmniConvert + alias canonicals)
  const routes = {};

  routes['universal'] = {
    id: 'universal',
    canonicalSlug: 'universal',
    name: 'OmniConvert Universal File Converter',
    category: 'convert',
    categoryName: 'File Conversion',
    badge: 'ANY-TO-ANY',
    title: 'OmniConvert Universal File Converter (Free, No Upload) — PDFZen',
    description: 'Convert PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), CSV, Markdown, HTML, JSON, and images cleanly inside local browser memory with zero server uploads.',
    keywords: 'universal file converter, docx to pdf free, pdf to docx, xlsx to pdf, csv to json, offline file converter',
    faqQ2: 'Which document and image conversions work completely offline?',
    faqA2: 'PDF to Word/Images, DOCX to PDF, Excel/CSV to PDF Table, JPG/PNG/WebP transcoding, Markdown, HTML, and JSON all execute offline in browser memory.',
    related: [
      { id: 'merge', name: 'Merge PDF' },
      { id: 'compress', name: 'Compress PDF' },
      { id: 'docx-to-pdf', name: 'DOCX to PDF' },
      { id: 'pdf-to-word', name: 'PDF to Word' },
      { id: 'image-convert', name: 'Image Converter' },
      { id: 'csv-to-json', name: 'CSV to JSON' }
    ]
  };

  for (const t of allTools) {
    const catKey = t.category || 'utilities';
    const catObj = CATEGORY_SEO_META[catKey] || CATEGORY_SEO_META.utilities;
    const catLabel = (catsMeta.find(c => c.id === catKey)?.name || catKey || 'Browser Tools').replace(/&/g, 'and');
    const sibs = (relatedByCat.get(catKey) || []).filter(x => x.id !== t.id).slice(0, 6);
    const title = `${t.name} Online Free — No Upload ${catLabel} Tool | PDFZen`;
    const baseDesc = String(t.desc || '').replace(/\.$/, '');
    const description = `${baseDesc}. ${catObj.benefit}`;
    routes[t.id] = {
      id: t.id,
      canonicalSlug: t.id,
      name: t.name,
      category: catKey,
      categoryName: catLabel,
      badge: t.badge || 'LOCAL TOOL',
      title,
      description,
      keywords: `${t.name.toLowerCase()}, ${t.id.replace(/-/g, ' ')}, free online ${t.name.toLowerCase()}, no upload ${catLabel.toLowerCase()}`,
      faqQ2: catObj.faqQ2,
      faqA2: catObj.faqA2,
      related: sibs.map(x => ({ id: x.id, name: x.name }))
    };
  }

  for (const [aliasSlug, targetId] of Object.entries(aliases)) {
    if (!routes[aliasSlug] && routes[targetId]) {
      routes[aliasSlug] = {
        ...routes[targetId],
        aliasOf: targetId,
        canonicalSlug: targetId
      };
    }
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    siteUrl: SITE_URL,
    totalUniqueTools: allTools.length,
    routes
  };

  fs.writeFileSync(path.join(ROOT, 'js', 'seo-manifest.json'), JSON.stringify(manifest), 'utf8');
  console.log(`Generated js/seo-manifest.json (${Object.keys(routes).length} routes for ${allTools.length} tools).`);

  // 3. Generate search-engine & AI-crawler friendly robots.txt
  const robotsTxt = `# PDFZen Search Engine & AI Search Crawl Policy
User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: DuckDuckBot
Allow: /

User-agent: Applebot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), robotsTxt, 'utf8');
  console.log('Generated robots.txt');

  // 4. Generate sitemap.xml covering homepage, universal, and ACTIVE (non-held) tools only
  const today = new Date().toISOString().slice(0, 10);
  const activeTools = allTools.filter(t => !HOLDS_SET.has(t.id));
  const urlEntries = [
    { loc: `${SITE_URL}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${SITE_URL}/universal`, priority: '0.95', changefreq: 'weekly' },
    ...activeTools.map(t => ({
      loc: `${SITE_URL}/${encodeURIComponent(t.id)}`,
      priority: t.isCore ? '0.9' : '0.8',
      changefreq: 'monthly'
    }))
  ];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries.map(u => `  <url>
    <loc>${escXml(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemapXml, 'utf8');
  console.log(`Generated sitemap.xml (${urlEntries.length} canonical URLs).`);

  // 5. Generate llms.txt for AI search discovery (active tools only, honest privacy claim)
  const llmsLines = [
    '# PDFZen — Privacy-First Client-Side Browser Tools (Public Beta)',
    `> Website: ${SITE_URL}/`,
    `> Catalog: ${activeTools.length} active tools (+${HOLDS_SET.size} temporarily held under review) and OmniConvert.`,
    '> Privacy: Supported workflows process documents locally in your browser. Limits depend on device memory; features requiring external resources or hardware permissions are disclosed.',
    '',
    '## Flagship Hubs',
    `- [All Active Browser Tools (${activeTools.length})](${SITE_URL}/)`,
    `- [OmniConvert File Converter](${SITE_URL}/universal): Convert between supported document, table, text, and image formats locally.`,
    '',
    '## Active Core PDF Tools',
    ...coreTools.filter(t => !HOLDS_SET.has(t.id)).map(t => `- [${t.name}](${SITE_URL}/${t.id}): ${t.desc}`),
    '',
    '## Category Highlights',
    ...catsMeta.filter(c => c.id !== 'all').map(c => {
      const top = (relatedByCat.get(c.id) || []).filter(x => !HOLDS_SET.has(x.id)).slice(0, 6).map(x => `[${x.name}](${SITE_URL}/${x.id})`).join(', ');
      return `- **${c.name}**: ${top}`;
    })
  ];
  fs.writeFileSync(path.join(ROOT, 'llms.txt'), llmsLines.join('\n') + '\n', 'utf8');
  console.log('Generated llms.txt');

  // 6. Static Dist Pre-Render (--dist for Vercel Edge CDN / Nginx / Caddy)
  if (WRITE_DIST) {
    const DIST = path.join(ROOT, 'dist');
    fs.rmSync(DIST, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
    fs.mkdirSync(DIST, { recursive: true });

    const copyDir = (src, dest) => {
      if (!fs.existsSync(src)) return;
      fs.mkdirSync(dest, { recursive: true });
      for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
        if (ent.name === 'pdf-security.js') continue; // Exclude experimental module from public dist/
        const sPath = path.join(src, ent.name);
        const dPath = path.join(dest, ent.name);
        if (ent.isDirectory()) copyDir(sPath, dPath);
        else fs.copyFileSync(sPath, dPath);
      }
    };

    for (const dir of ['assets', 'css', 'js', 'vendor']) {
      copyDir(path.join(ROOT, dir), path.join(DIST, dir));
    }
    for (const file of ['docx-preview.min.js', 'sw.js', 'robots.txt', 'sitemap.xml', 'llms.txt', `${INDEXNOW_KEY}.txt`, 'manifest.webmanifest', 'favicon.ico']) {
      const p = path.join(ROOT, file);
      if (fs.existsSync(p)) fs.copyFileSync(p, path.join(DIST, file));
    }

    // Add real crawlable anchor directory on static dist homepage for Bing/Google/DuckDuckGo bots
    const dirLinks = [
      `<a href="/universal" class="hover:underline">OmniConvert</a>`,
      ...coreTools.slice(0, 12).map(t => `<a href="/${escHtml(t.id)}" class="hover:underline">${escHtml(t.name)}</a>`),
      ...extTools.slice(0, 24).map(t => `<a href="/${escHtml(t.id)}" class="hover:underline">${escHtml(t.name)}</a>`)
    ].join(' &bull; ');

    let homeHtml = injectVerificationMetas(indexHtml.replace(/https:\/\/pdfzen\.org/g, SITE_URL));
    const crawlNav = `
    <nav aria-label="Popular Browser Tools Directory" class="max-w-7xl 2xl:max-w-[90vw] mx-auto px-4 sm:px-6 pb-8 text-[11px] text-neutral-400">
      <div class="boxy-card p-3.5 sm:p-4 flex flex-wrap items-center gap-x-2 gap-y-1" style="background-color: var(--card-bg)">
        <span class="font-black uppercase text-brand-yellow mr-1">Quick Tool Links:</span>
        ${dirLinks}
      </div>
    </nav>`;
    homeHtml = homeHtml.replace('</main>', `${crawlNav}\n  </main>`);
    fs.writeFileSync(path.join(DIST, 'index.html'), homeHtml, 'utf8');

    let preRendered = 0;
    for (const [slug, entry] of Object.entries(routes)) {
      fs.writeFileSync(path.join(DIST, `${slug}.html`), injectSeoIntoHtml(indexHtml, entry, SITE_URL), 'utf8');
      preRendered++;
    }
    const notFoundHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="robots" content="noindex"/>
  <title>404 — Page Not Found | PDFZen</title>
  <link rel="stylesheet" href="/css/tailwind.min.css"/>
</head>
<body style="background:#050507;color:#f5f5f7;font-family:system-ui,sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;">
  <main style="max-width:460px;width:100%;border:3px solid #000;background:#101015;padding:32px;border-radius:16px;box-shadow:6px 6px 0 #a3e635;text-align:center;">
    <p style="font-size:12px;font-weight:900;letter-spacing:0.15em;color:#facc15;text-transform:uppercase;margin:0 0 8px;">HTTP 404</p>
    <h1 style="font-size:28px;font-weight:900;margin:0 0 12px;">Page Not Found</h1>
    <p style="font-size:14px;color:#b4b4be;margin:0 0 24px;">That PDFZen tool or route does not exist. Browse active client-side tools from the homepage.</p>
    <a href="/" style="display:inline-block;background:#a3e635;color:#000;font-weight:900;padding:12px 24px;border-radius:10px;border:2px solid #000;text-decoration:none;">Back to PDFZen</a>
  </main>
</body>
</html>`;
    fs.writeFileSync(path.join(DIST, '404.html'), notFoundHtml, 'utf8');
    console.log(`Pre-rendered ${preRendered} static SEO pages + 404.html inside ./dist/`);
  }
}

module.exports = { injectSeoIntoHtml };
