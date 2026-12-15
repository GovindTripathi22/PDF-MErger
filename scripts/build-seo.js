#!/usr/bin/env node
/**
 * PDFZen SEO Generator
 * - Builds js/seo-manifest.json for dynamic SSR meta/schema injection in server.js
 * - Generates sitemap.xml & robots.txt covering all 572+ unique tools & OmniConvert
 * - With --dist: compiles static deployable ./dist/ with pre-rendered /<slug>/index.html pages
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

// 1. Read real tool registries cleanly (single source of truth)
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const toolsDbMatch = indexHtml.match(/const TOOLS_DATABASE = (\[[\s\S]*?\r?\n\s*\]);/);
if (!toolsDbMatch) throw new Error('TOOLS_DATABASE not found in index.html');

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
  badge: 'ANY-TO-ANY',
  title: 'OmniConvert Universal File Converter (Free, No Upload) — PDFZen',
  description: 'Convert PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), CSV, Markdown, HTML, JSON, and images cleanly inside local browser memory with zero server uploads.',
  keywords: 'universal file converter, docx to pdf free, pdf to docx, xlsx to pdf, csv to json, offline file converter',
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
  const catLabel = (catsMeta.find(c => c.id === t.category)?.name || t.category || 'Browser').replace(/&/g, 'and');
  const sibs = (relatedByCat.get(t.category || 'utilities') || []).filter(x => x.id !== t.id).slice(0, 6);
  const title = `${t.name} Online Free (No Upload, In-Browser) — PDFZen`;
  const description = `${t.desc} Runs 100% client-side in browser RAM with zero server uploads, zero watermarks, and instant privacy.`;
  routes[t.id] = {
    id: t.id,
    canonicalSlug: t.id,
    name: t.name,
    category: t.category || 'utilities',
    categoryName: catLabel,
    badge: t.badge || 'LOCAL TOOL',
    title,
    description,
    keywords: `${t.name.toLowerCase()}, ${t.id.replace(/-/g, ' ')}, free online ${t.name.toLowerCase()}, no upload ${t.category || 'browser'} tool`,
    related: sibs.map(x => ({ id: x.id, name: x.name }))
  };
}

for (const [aliasSlug, targetId] of Object.entries(aliases)) {
  if (!routes[aliasSlug] && routes[targetId]) {
    routes[aliasSlug] = {
      ...routes[targetId],
      aliasOf: aliasSlug,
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

// 3. Generate robots.txt
const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(ROOT, 'robots.txt'), robotsTxt, 'utf8');
console.log('Generated robots.txt');

// 4. Generate sitemap.xml covering homepage, universal, and all 572 unique tools
const today = new Date().toISOString().slice(0, 10);
const urlEntries = [
  { loc: `${SITE_URL}/`, priority: '1.0', changefreq: 'weekly' },
  { loc: `${SITE_URL}/universal`, priority: '0.95', changefreq: 'weekly' },
  ...allTools.map(t => ({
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

function injectSeoIntoHtml(baseHtml, routeEntry, originUrl = SITE_URL) {
  if (!routeEntry) return baseHtml;
  const canonicalUrl = `${originUrl.replace(/\/+$/, '')}/${routeEntry.canonicalSlug}`;
  const ogImg = `${originUrl.replace(/\/+$/, '')}/assets/og-preview.png`;

  let out = baseHtml;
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

  const toolLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: routeEntry.name,
        url: canonicalUrl,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any (Web Browser)',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: routeEntry.description
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'PDFZen', item: `${originUrl.replace(/\/+$/, '')}/` },
          { '@type': 'ListItem', position: 2, name: routeEntry.name, item: canonicalUrl }
        ]
      }
    ]
  };
  const jsonSafe = JSON.stringify(toolLd).replace(/</g, '\\u003c');
  out = out.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">\n${jsonSafe}\n  </script>`
  );

  // Add semantic crawlable sr-only summary block with internal links for search crawlers
  const relLinks = (routeEntry.related || [])
    .map(r => `<a href="/${escHtml(r.id)}">${escHtml(r.name)}</a>`)
    .join(' ');
  const seoBlock = `<section class="sr-only" aria-label="Tool Overview"><h1>${escHtml(routeEntry.name)} — Free Online In-Browser Tool</h1><p>${escHtml(routeEntry.description)}</p><nav aria-label="Related Tools"><a href="/">All 572 Tools</a> <a href="/universal">OmniConvert</a> ${relLinks}</nav></section>`;
  out = out.replace('<main id="main-content"', `${seoBlock}\n    <main id="main-content"`);
  return out;
}

// 5. Optional Static Dist Pre-Render (--dist for Nginx / Caddy static deployment on Oracle Cloud Free)
if (WRITE_DIST) {
  const DIST = path.join(ROOT, 'dist');
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const copyDir = (src, dest) => {
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(dest, { recursive: true });
    for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
      const sPath = path.join(src, ent.name);
      const dPath = path.join(dest, ent.name);
      if (ent.isDirectory()) copyDir(sPath, dPath);
      else fs.copyFileSync(sPath, dPath);
    }
  };

  for (const dir of ['assets', 'css', 'js', 'vendor']) {
    copyDir(path.join(ROOT, dir), path.join(DIST, dir));
  }
  for (const file of ['docx-preview.min.js', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'favicon.ico']) {
    const p = path.join(ROOT, file);
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(DIST, file));
  }

  const homeHtml = indexHtml.replace(/https:\/\/pdfzen\.org/g, SITE_URL);
  fs.writeFileSync(path.join(DIST, 'index.html'), homeHtml, 'utf8');

  let preRendered = 0;
  for (const [slug, entry] of Object.entries(routes)) {
    fs.writeFileSync(path.join(DIST, `${slug}.html`), injectSeoIntoHtml(indexHtml, entry, SITE_URL), 'utf8');
    preRendered++;
  }
  console.log(`Pre-rendered ${preRendered} static SEO pages inside ./dist/`);
}

module.exports = { injectSeoIntoHtml };
