/**
 * Portable cross-platform static lint & hygiene checker for PDFZen.
 * Runs on Windows, Linux, and macOS with zero POSIX shell assumptions.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const errors = [];
const warnings = [];

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === 'dist' || ent.name === '.git' || ent.name === 'vendor') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function rel(p) {
  return path.relative(ROOT, p).replace(/\\/g, '/');
}

// 1. JS syntax check via `node --check` on authored JS files
const jsFiles = [
  'server.js',
  'sw.js',
  'test_suite.js',
  'test_universal_page.js',
  'browser_full_audit.js',
  'test_every_single_tool_e2e.js',
  'test_all_572_tools_e2e.js'
].map(f => path.join(ROOT, f)).filter(fs.existsSync);

for (const sub of ['scripts', 'js', 'tests']) {
  for (const f of walkFiles(path.join(ROOT, sub))) {
    if (f.endsWith('.js') && !f.endsWith('.min.js')) jsFiles.push(f);
  }
}

for (const f of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`JS syntax error in ${rel(f)}: ${(err.stderr || err.message).toString().trim()}`);
  }
}

// 2. JSON & webmanifest syntax check
const jsonFiles = ['package.json', 'vercel.json', 'manifest.webmanifest', 'js/seo-manifest.json'];
for (const jf of jsonFiles) {
  const full = path.join(ROOT, jf);
  if (!fs.existsSync(full)) continue;
  try {
    JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${jf}: ${err.message}`);
  }
}

// 3. Inline <script> syntax + HTML hygiene in index.html
const indexPath = path.join(ROOT, 'index.html');
if (fs.existsSync(indexPath)) {
  const html = fs.readFileSync(indexPath, 'utf8');
  const scriptRe = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  let scriptIdx = 0;
  while ((m = scriptRe.exec(html)) !== null) {
    scriptIdx++;
    const attrs = m[1] || '';
    const body = m[2] || '';
    const lineNum = html.slice(0, m.index).split(/\r?\n/).length;
    if (/application\/ld\+json/i.test(attrs)) {
      try {
        JSON.parse(body);
      } catch (err) {
        errors.push(`Invalid JSON-LD <script> #${scriptIdx} at index.html:${lineNum}: ${err.message}`);
      }
      continue;
    }
    if (/\btype\s*=\s*["']module["']/i.test(attrs)) continue;
    try {
      new vm.Script(body, { filename: `index.html#inline-script-${scriptIdx}` });
    } catch (err) {
      errors.push(`Inline <script> #${scriptIdx} syntax error at index.html:${lineNum}: ${err.message}`);
    }
  }

  // Strip script/style blocks for HTML tag checks
  const htmlNoScript = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (s) => s.replace(/[^\n]/g, ' '))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (s) => s.replace(/[^\n]/g, ' '))
    .replace(/<!--[\s\S]*?-->/g, (s) => s.replace(/[^\n]/g, ' '));

  // Duplicate attributes check on opening tags
  const dupAttrRe = /<[a-zA-Z][\w:-]*\s+[^>]*>/g;
  while ((m = dupAttrRe.exec(htmlNoScript)) !== null) {
    const tag = m[0];
    const line = htmlNoScript.slice(0, m.index).split(/\r?\n/).length;
    const seen = new Set();
    const attrRe = /\s([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;
    let am;
    while ((am = attrRe.exec(tag)) !== null) {
      const name = am[1].toLowerCase();
      if (seen.has(name)) {
        errors.push(`Duplicate attribute "${name}" at index.html:${line}`);
      }
      seen.add(name);
    }
  }

  // Specific check for broken unescaped quotes in aria-label (e.g. e.g. "CONFIDENTIAL")
  const ariaBadRe = /aria-label="[^"]*"\s+(?!(?:onclick|onkeydown|tabindex|role|class|id|style|data-|aria-|type|href|title|target|rel|disabled|value|name|for|placeholder|accept|multiple|checked|selected|readonly|required|min|max|step|width|height|alt|src)\b)[A-Za-z0-9_]+/g;
  while ((m = ariaBadRe.exec(htmlNoScript)) !== null) {
    const line = htmlNoScript.slice(0, m.index).split(/\r?\n/).length;
    errors.push(`Likely broken quote in aria-label at index.html:${line}: ${m[0]}`);
  }

  // Duplicate static IDs check
  const idCounts = new Map();
  const idRe = /\bid\s*=\s*"([^"]+)"/g;
  while ((m = idRe.exec(htmlNoScript)) !== null) {
    const id = m[1];
    idCounts.set(id, (idCounts.get(id) || 0) + 1);
  }
  for (const [id, count] of idCounts.entries()) {
    if (count > 1) errors.push(`Duplicate static id="${id}" (${count} occurrences) in index.html`);
  }

  // Check nested <label> inside static HTML and engine template files
  const labelCheckFiles = [indexPath, ...walkFiles(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))];
  for (const f of labelCheckFiles) {
    const content = fs.readFileSync(f, 'utf8');
    const lblStack = [];
    const lblTokRe = /<(\/?)label\b[^>]*>/gi;
    let lm;
    while ((lm = lblTokRe.exec(content)) !== null) {
      const isClose = lm[1] === '/';
      if (!isClose) {
        if (lblStack.length > 0) {
          const line = content.slice(0, lm.index).split(/\r?\n/).length;
          errors.push(`Nested <label> detected in ${rel(f)}:${line}`);
        }
        lblStack.push(lm.index);
      } else if (lblStack.length > 0) {
        lblStack.pop();
      }
    }
  }
}

// 4. External brand hygiene check across authored files (exclude docs/node_modules/dist)
const forbiddenRe = new RegExp(['jel' + 'lykit', 'jel' + 'ikit', 'abh' + 'inav'].join('|'), 'i');
const scanTargets = [
  ...jsFiles,
  indexPath,
  path.join(ROOT, 'README.md'),
  path.join(ROOT, 'llms.txt'),
  path.join(ROOT, 'robots.txt'),
  path.join(ROOT, 'manifest.webmanifest'),
  path.join(ROOT, 'src/tailwind.css'),
  path.join(ROOT, 'css/themes.css')
].filter(fs.existsSync);

for (const f of scanTargets) {
  const txt = fs.readFileSync(f, 'utf8');
  if (forbiddenRe.test(txt)) {
    const lines = txt.split(/\r?\n/);
    const hitLine = lines.findIndex(l => forbiddenRe.test(l)) + 1;
    errors.push(`Forbidden external brand reference in ${rel(f)}:${hitLine}`);
  }
}

// Report warnings for known soft patterns (non-fatal telemetry)
const engineDir = path.join(ROOT, 'js', 'engines');
for (const f of walkFiles(engineDir)) {
  if (!f.endsWith('.js')) continue;
  const txt = fs.readFileSync(f, 'utf8');
  if (/default\s*:\s*return\s+a\s*;/.test(txt)) {
    warnings.push(`${rel(f)} contains silent "default: return a;" passthrough`);
  }
}

console.log(`Lint checked ${jsFiles.length} JS files, ${jsonFiles.length} JSON files, index.html inline scripts & markup.`);
if (warnings.length) {
  console.log(`Warnings (${warnings.length}):`);
  for (const w of warnings) console.log(`  WARN: ${w}`);
}
if (errors.length) {
  console.error(`Lint FAILED (${errors.length} error(s)):`);
  for (const e of errors) console.error(`  ERROR: ${e}`);
  process.exit(1);
}
console.log('Lint PASSED (0 errors).');
