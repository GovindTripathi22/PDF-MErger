#!/usr/bin/env node
/**
 * Submit all canonical PDFZen URLs to Microsoft Bing, Yandex, Naver & Seznam via IndexNow.
 * Usage:
 *   SITE_URL=https://yourdomain.com node scripts/submit-indexnow.js
 *   (or npm run seo:indexnow after configuring SITE_URL)
 */
const fs = require('fs');
const path = require('path');

const INDEXNOW_KEY = 'pdfzen9f4a8c2e7b1d4059a6e3c8b2d1f0';
const ROOT = path.resolve(__dirname, '..');
const rawSite = process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
  || 'https://pdfzen.org';
const siteUrl = rawSite.replace(/\/+$/, '');
const host = new URL(siteUrl).host;

const sitemapPath = path.join(ROOT, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error('sitemap.xml not found. Run `npm run build` first.');
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const rawLocs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
const urlList = rawLocs.map(u => {
  const parsed = new URL(u);
  return `${siteUrl}${parsed.pathname}`;
});

(async () => {
  console.log(`Submitting ${urlList.length} URLs for ${host} to IndexNow (Microsoft Bing / Yandex)...`);
  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `${siteUrl}/${INDEXNOW_KEY}.txt`,
    urlList: urlList.slice(0, 10000)
  };
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  });
  const body = await res.text();
  console.log(`IndexNow response HTTP ${res.status}: ${body || '(Accepted / Queued)'}`);
  if (!res.ok) process.exit(1);
})();
