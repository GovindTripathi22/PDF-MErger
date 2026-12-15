const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const INITIAL_PORT = parseInt(process.env.PORT, 10) || 3000;
const ROOT_DIR = __dirname;
const MAX_PORT_ATTEMPTS = 20;

// Global process error handlers to ensure 100% server uptime
process.on('uncaughtException', (err) => {
  console.error('⚠️ Caught unhandled process exception:', err.message);
});
process.on('unhandledRejection', (reason) => {
  console.error('⚠️ Caught unhandled promise rejection:', reason);
});

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

let seoManifest = null;
function loadSeoManifest() {
  if (seoManifest !== null) return seoManifest;
  try {
    const raw = fs.readFileSync(path.join(ROOT_DIR, 'js', 'seo-manifest.json'), 'utf8');
    seoManifest = JSON.parse(raw);
  } catch (e) {
    seoManifest = { siteUrl: 'https://pdfzen.org', routes: {} };
  }
  return seoManifest;
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function injectRouteSeo(htmlStr, routeEntry, req) {
  if (!routeEntry) return htmlStr;
  const host = (req && req.headers && req.headers.host) || '';
  const proto = (req && req.headers && req.headers['x-forwarded-proto']) || 'https';
  const manifestOrigin = loadSeoManifest().siteUrl || 'https://pdfzen.org';
  const origin = host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')
    ? `${proto}://${host}`
    : manifestOrigin;
  const canonicalUrl = `${origin.replace(/\/+$/, '')}/${routeEntry.canonicalSlug}`;
  const ogImg = `${origin.replace(/\/+$/, '')}/assets/og-preview.png`;

  let out = htmlStr;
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
          { '@type': 'ListItem', position: 1, name: 'PDFZen', item: `${origin.replace(/\/+$/, '')}/` },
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

  const relLinks = (routeEntry.related || [])
    .map(r => `<a href="/${escHtml(r.id)}">${escHtml(r.name)}</a>`)
    .join(' ');
  const seoBlock = `<section class="sr-only" aria-label="Tool Overview"><h1>${escHtml(routeEntry.name)} — Free Online In-Browser Tool</h1><p>${escHtml(routeEntry.description)}</p><nav aria-label="Related Tools"><a href="/">All 572 Tools</a> <a href="/universal">OmniConvert</a> ${relLinks}</nav></section>`;
  out = out.replace('<main id="main-content"', `${seoBlock}\n    <main id="main-content"`);
  return out;
}

function sendPayload(req, res, contentType, payload, cacheControl) {
  const headers = {
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
  const acceptEnc = String((req && req.headers && req.headers['accept-encoding']) || '');
  const compressible = /text\/|javascript|json|xml|svg\+xml|manifest/.test(contentType);
  if (compressible && acceptEnc.includes('gzip') && Buffer.byteLength(payload) > 1024) {
    zlib.gzip(payload, (zErr, gzBuf) => {
      if (!zErr && gzBuf) {
        headers['Content-Encoding'] = 'gzip';
        headers['Vary'] = 'Accept-Encoding';
        res.writeHead(200, headers);
        res.end(gzBuf);
      } else {
        res.writeHead(200, headers);
        res.end(payload);
      }
    });
    return;
  }
  res.writeHead(200, headers);
  res.end(payload);
}

function handleRequest(req, res) {
  try {
    if (typeof req.on === 'function') {
      req.on('error', (err) => {
        console.warn('⚠️ Incoming request socket error:', err.message);
      });
    }
    if (typeof res.on === 'function') {
      res.on('error', (err) => {
        console.warn('⚠️ Outgoing response socket error:', err.message);
      });
    }

    // Normalize request URL
    let parsedUrl;
    try {
      parsedUrl = new URL(req.url, `http://${(req.headers && req.headers.host) || 'localhost'}`);
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('400 Bad Request');
      return;
    }

    let pathname = parsedUrl.pathname;
    if (pathname === '/' || pathname === '') {
      pathname = '/index.html';
    }

    // Protect against null bytes and path traversal
    if (pathname.includes('\0')) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('400 Bad Request');
      return;
    }

    const cleanSlug = pathname.replace(/^\/+|\/+$/g, '').replace(/^tools?\//, '').toLowerCase();
    const safeSuffix = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
    let filePath = path.join(ROOT_DIR, safeSuffix);
    let isSpaFallback = false;

    try {
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        const dirIndex = path.join(filePath, 'index.html');
        if (fs.existsSync(dirIndex)) filePath = dirIndex;
        else {
          filePath = path.join(ROOT_DIR, 'index.html');
          isSpaFallback = true;
        }
      } else if (!fs.existsSync(filePath)) {
        filePath = path.join(ROOT_DIR, 'index.html');
        isSpaFallback = true;
      }
    } catch (e) {
      filePath = path.join(ROOT_DIR, 'index.html');
      isSpaFallback = true;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isStaticAsset = ['.css', '.js', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.ico', '.woff', '.woff2', '.ttf'].includes(ext);
    const cacheControl = isStaticAsset
      ? 'public, max-age=3600, stale-while-revalidate=86400'
      : 'no-cache, must-revalidate';

    fs.readFile(filePath, (err, content) => {
      if (err) {
        if (err.code === 'ENOENT') {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('404 Not Found');
        } else {
          res.writeHead(500, { 'Content-Type': 'text/plain' });
          res.end(`500 Server Error: ${err.code}`);
        }
        return;
      }

      if ((isSpaFallback || filePath.endsWith('index.html')) && cleanSlug && cleanSlug !== 'index.html') {
        const routeEntry = loadSeoManifest().routes?.[cleanSlug];
        if (routeEntry) {
          const injected = injectRouteSeo(content.toString('utf8'), routeEntry, req);
          sendPayload(req, res, contentType, injected, cacheControl);
          return;
        }
      }

      sendPayload(req, res, contentType, content, cacheControl);
    });
  } catch (outerErr) {
    console.error('⚠️ Unexpected error handling request:', outerErr);
    try {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('500 Internal Server Error');
    } catch (e) {}
  }
}

function startServer(port, attemptsLeft = MAX_PORT_ATTEMPTS, callback) {
  const server = http.createServer(handleRequest);

  server.on('clientError', (err, socket) => {
    if (err.code === 'ECONNRESET' || !socket || !socket.writable) return;
    try {
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    } catch (e) {}
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.warn(`⚠️ Port ${port} is in use, trying port ${port + 1}...`);
      try { server.close(); } catch (e) {}
      startServer(port + 1, attemptsLeft - 1, callback);
    } else {
      console.error(`❌ Server error:`, err);
    }
  });

  server.listen(port, () => {
    console.log(`\n=================================================`);
    console.log(`🚀 PDFZen Server Running!`);
    console.log(`👉 Local:   http://localhost:${port}`);
    console.log(`👉 Network: http://127.0.0.1:${port}`);
    console.log(`⚡ 100% Client-Side In-Browser Processing`);
    console.log(`=================================================\n`);
    if (typeof callback === 'function') {
      callback(server, port);
    }
  });

  return server;
}

if (require.main === module) {
  startServer(INITIAL_PORT);
  setInterval(() => {}, 1000 * 60 * 60);
}

function vercelHandler(req, res) {
  return handleRequest(req, res);
}
vercelHandler.startServer = startServer;
vercelHandler.handleRequest = handleRequest;
vercelHandler.INITIAL_PORT = INITIAL_PORT;
vercelHandler.MIME_TYPES = MIME_TYPES;

module.exports = vercelHandler;
