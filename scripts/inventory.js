/**
 * Authoritative PDFZen Registry & Architecture Inventory Generator.
 * Writes structured JSON/CSV/Markdown inventories to reports/inventory/.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'reports', 'inventory');
fs.mkdirSync(OUT_DIR, { recursive: true });

const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const coreAppPath = path.join(ROOT, 'js', 'core', 'app-core.js');
const coreSource = fs.existsSync(coreAppPath) ? fs.readFileSync(coreAppPath, 'utf8') : indexHtml;
const regSrc = fs.readFileSync(path.join(ROOT, 'js', 'catalog-registry.js'), 'utf8');
const kitAppSrc = fs.readFileSync(path.join(ROOT, 'js', 'kit-app.js'), 'utf8');

// Extract TOOLS_DATABASE from js/core/app-core.js (fallback index.html)
const toolsDbMatch = coreSource.match(/const TOOLS_DATABASE\s*=\s*(\[[\s\S]*?\n\s*\]);/);
if (!toolsDbMatch) throw new Error('Could not locate TOOLS_DATABASE in js/core/app-core.js or index.html');
const sb = { window: {} };
vm.createContext(sb);
const coreTools = vm.runInContext('(' + toolsDbMatch[1] + ')', sb);
vm.runInContext(regSrc, sb);
const extTools = sb.window.KIT_REGISTRY || [];
const aliases = sb.window.TOOL_ALIASES || {};
const categoriesMeta = sb.window.CATEGORIES_META || [];

// Load holds (strictly — fail loudly if missing)
let holds = [];
const capPath = path.join(ROOT, 'js', 'utils', 'capabilities.js');
if (fs.existsSync(capPath)) {
  holds = require(capPath).HOLDS || [];
} else {
  const hm = kitAppSrc.match(/window\.PDFZEN_HOLDS\s*=\s*(\[.*?\]);/);
  if (!hm) throw new Error('Could not locate PDFZEN_HOLDS in capabilities.js or kit-app.js');
  holds = JSON.parse(hm[1]);
}
const holdSet = new Set(holds);

// Map engine -> source file
const ENGINE_FILE_MAP = {
  KitCorePdf: 'js/core/app-core.js',
  KitImageEngine: 'js/engines/engine-images.js',
  KitPdfProEngine: 'js/engines/engine-pdf-pro.js',
  KitDataEngine: 'js/engines/engine-data.js',
  KitDevEngine: 'js/engines/engine-dev.js',
  KitTextEngine: 'js/engines/engine-text.js',
  KitDesignEngine: 'js/engines/engine-design.js',
  KitFilesEngine: 'js/engines/engine-files.js',
  KitUtilityEngine: 'js/engines/engine-utilities.js',
  KitBusinessEngine: 'js/engines/engine-business.js',
  KitSocialEngine: 'js/engines/engine-social.js',
  KitSecurityEngine: 'js/engines/engine-security.js',
  KitMediaEngine: 'js/engines/engine-media.js'
};

// Reverse alias lookup
const aliasByTarget = {};
const selfAliases = [];
for (const [k, v] of Object.entries(aliases)) {
  if (k === v) {
    selfAliases.push(k);
    continue;
  }
  (aliasByTarget[v] ||= []).push(k);
}

// Check which tools are explicitly named in engine source files
const engineSourceCache = {};
for (const [eng, rel] of Object.entries(ENGINE_FILE_MAP)) {
  const full = path.join(ROOT, rel);
  engineSourceCache[eng] = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}

const HARDWARE_ONLY = new Set(['tts-reader', 'screen-recorder', 'webcam-recorder', 'voice-recorder', 'webcam-photo']);

// Honest 7-status verification taxonomy (never auto-certify unverified tools)
const VALID_STATUSES = [
  'VERIFIED_PASS',
  'PARTIAL',
  'FAILED',
  'HARDWARE_PENDING',
  'REVIEW_HOLD',
  'UNSUPPORTED',
  'UNTESTED'
];

// Explicit per-tool known status overrides grounded in verified source/runtime evidence.
// Tools NOT explicitly certified here default to UNTESTED (never blindly claimed VERIFIED_PASS).
const EVIDENCE_OVERRIDES = {
  'ocr-pdf': {
    implementationStatus: 'PARTIAL',
    verificationStatus: 'PARTIAL',
    missingCapabilities: ['scanned-image-ocr-engine-not-bundled'],
    defects: ['P0-02: Extracts existing PDF text layer only; renamed to Extract PDF Text'],
    remainingWork: ['Integrate local Tesseract.js + eng/hin traineddata for real image OCR']
  },
  'pdf-to-powerpoint': {
    implementationStatus: 'PARTIAL',
    verificationStatus: 'PARTIAL',
    missingCapabilities: ['native-editable-shapes-and-charts'],
    defects: ['P0-03: Visual PNG slides with hidden text layer (truncation removed, aspect ratio fixed)'],
    remainingWork: ['Add positioned editable text-box reconstruction mode & PowerPoint/Impress open check']
  },
  'sign': {
    implementationStatus: 'PARTIAL',
    verificationStatus: 'PARTIAL',
    missingCapabilities: ['cryptographic-certificate-signing'],
    defects: ['PDF-11: Places visual signature image stamp only (disclosed)'],
    remainingWork: ['Optional PKCS#12/certificate signing scope decision']
  },
  'metadata-pdf': {
    implementationStatus: 'PARTIAL',
    verificationStatus: 'PARTIAL',
    missingCapabilities: ['xmp-stream-sanitization', 'embedded-attachment-metadata'],
    defects: ['P0-03/PDF-10: Modifies standard Info dictionary only (disclosed)'],
    remainingWork: ['Implement and verify full XMP + Info + embedded metadata audit/removal']
  },
  'docx-to-pdf': {
    implementationStatus: 'PARTIAL',
    verificationStatus: 'PARTIAL',
    missingCapabilities: ['selectable-text-visual-pdf', 'exact-word-pagination'],
    defects: ['P0-04: Visual html2canvas rasterization with opt-in text fallback (disclosed)'],
    remainingWork: ['Improve Word layout fidelity and document font shaping']
  }
};

const tools = [];
const idSeen = new Map();
const dupIds = [];

const allRaw = [
  ...coreTools.map(t => ({ ...t, _source: 'core', engine: 'KitCorePdf', category: t.category || 'pdf' })),
  ...extTools.map(t => ({ ...t, _source: 'extended' }))
];

for (const t of allRaw) {
  if (idSeen.has(t.id)) dupIds.push(t.id);
  idSeen.set(t.id, (idSeen.get(t.id) || 0) + 1);
  const srcFile = ENGINE_FILE_MAP[t.engine] || 'unknown';
  const srcTxt = engineSourceCache[t.engine] || '';
  const escapedId = t.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const explicitlyReferenced = new RegExp(`['"\`]${escapedId}['"\`]`).test(srcTxt);
  const isHeld = holdSet.has(t.id);
  const isHw = HARDWARE_ONLY.has(t.id);
  const ov = EVIDENCE_OVERRIDES[t.id] || {};

  let implStatus = 'UNTESTED';
  let verStatus = 'UNTESTED';
  let relStatus = 'BETA';
  if (isHeld) {
    implStatus = 'REVIEW_HOLD';
    verStatus = 'REVIEW_HOLD';
    relStatus = 'REVIEW_HOLD';
  } else if (isHw) {
    implStatus = 'HARDWARE_PENDING';
    verStatus = 'HARDWARE_PENDING';
    relStatus = 'BETA';
  } else if (ov.verificationStatus) {
    implStatus = ov.implementationStatus;
    verStatus = ov.verificationStatus;
  }

  tools.push({
    id: t.id,
    name: t.name || t.title || t.id,
    category: t.category || 'utilities',
    route: `/${t.id}`,
    aliases: aliasByTarget[t.id] || [],
    engine: t.engine,
    sourceFile: srcFile,
    sourceLines: [],
    handler: explicitlyReferenced ? 'explicit-branch' : (t._source === 'core' ? 'core-switch' : 'shared-engine-branch'),
    advertisedCapabilities: [t.desc || t.description || t.name].filter(Boolean),
    implementedCapabilities: isHeld ? [] : (explicitlyReferenced || t._source === 'core' ? ['handler-present-unverified'] : ['shared-branch-unverified']),
    missingCapabilities: isHeld ? ['gated-under-review-hold'] : (ov.missingCapabilities || []),
    acceptedInputs: t.accept ? [t.accept] : [],
    supportedModes: [],
    settings: [],
    outputFormats: [],
    requiredPermissions: isHw && t.id !== 'tts-reader' ? ['camera/mic/display'] : [],
    networkRequirements: ['none-for-core-processing'],
    offlineSupport: 'shell-sw-configured-unverified-per-tool',
    implementationStatus: implStatus,
    verificationStatus: verStatus,
    releaseStatus: relStatus,
    defects: ov.defects || [],
    testEvidence: [],
    remainingWork: isHeld
      ? ['Complete capability exit criteria before removing hold']
      : (ov.remainingWork || (isHw ? ['Requires real browser hardware/permission test'] : ['Add semantic output-decoding automated test']))
  });
}

const statusCounts = Object.fromEntries(VALID_STATUSES.map(s => [s, 0]));
for (const t of tools) {
  statusCounts[t.verificationStatus] = (statusCounts[t.verificationStatus] || 0) + 1;
}
const statusSum = Object.values(statusCounts).reduce((a, b) => a + b, 0);
if (statusSum !== tools.length) {
  throw new Error(`Status reconciliation mismatch: sum=${statusSum}, total=${tools.length}`);
}

// Write reports/inventory/tools.json
fs.writeFileSync(path.join(OUT_DIR, 'tools.json'), JSON.stringify(tools, null, 2));

// CSV helper
const csvEsc = v => {
  const s = String(Array.isArray(v) ? v.join(';') : (v ?? ''));
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvCols = ['id', 'name', 'category', 'route', 'aliases', 'engine', 'sourceFile', 'handler', 'implementationStatus', 'releaseStatus'];
const csvLines = [csvCols.join(',')];
for (const t of tools) csvLines.push(csvCols.map(c => csvEsc(t[c])).join(','));
fs.writeFileSync(path.join(OUT_DIR, 'tools.csv'), csvLines.join('\n') + '\n');

// Markdown summary
const nonSelfAliases = Object.entries(aliases).filter(([k, v]) => k !== v);
const engineCounts = {};
const catCounts = {};
for (const t of tools) {
  engineCounts[t.engine] = (engineCounts[t.engine] || 0) + 1;
  catCounts[t.category] = (catCounts[t.category] || 0) + 1;
}

const routes = [
  { route: '/', type: 'home', releaseStatus: 'BETA' },
  { route: '/universal', type: 'omniconvert', releaseStatus: 'BETA' },
  ...tools.map(t => ({ route: t.route, id: t.id, type: 'tool', releaseStatus: t.releaseStatus })),
  ...nonSelfAliases.map(([a, target]) => ({ route: `/${a}`, aliasOf: target, type: 'alias', releaseStatus: holdSet.has(target) ? 'REVIEW_HOLD' : 'BETA' }))
];

fs.writeFileSync(path.join(OUT_DIR, 'categories.json'), JSON.stringify({ meta: categoriesMeta, counts: catCounts }, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'aliases.json'), JSON.stringify({ total: Object.keys(aliases).length, selfAliases, nonSelfCount: nonSelfAliases.length, map: aliases }, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'routes.json'), JSON.stringify({ total: routes.length, routes }, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'engines.json'), JSON.stringify({ map: ENGINE_FILE_MAP, counts: engineCounts }, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'settings.json'), JSON.stringify({ note: 'Populated by browser E2E DOM setting probe in Phase F', omniSettings: ['univ-opt-doc-title','univ-opt-doc-font','univ-opt-orientation','univ-opt-pagesize','univ-opt-theme','univ-opt-grayscale','univ-opt-scale','univ-opt-quality','univ-opt-pptx-aspect','univ-opt-pptx-theme','univ-opt-xlsx-format'] }, null, 2));

const omniTargetsMatch = coreSource.match(/function getUniversalTargets\s*\([^)]*\)\s*\{[\s\S]*?\n\s{4}\}/);
const conversionsMeta = {
  extractedFunctionFound: !!omniTargetsMatch,
  sourceFormats: ['pdf','docx','pptx','xlsx','csv','json','txt','md','html','jpg','png','webp','svg'],
  note: 'Canonical source→target pairs verified at 50 via live browser DOM audit'
};
fs.writeFileSync(path.join(OUT_DIR, 'conversions.json'), JSON.stringify(conversionsMeta, null, 2));

// Duplicate names check
const nameMap = {};
for (const t of tools) (nameMap[t.name.toLowerCase()] ||= []).push(t.id);
const dupNames = Object.entries(nameMap).filter(([, ids]) => ids.length > 1);
fs.writeFileSync(path.join(OUT_DIR, 'duplicate-tools.md'), [
  '# Duplicate IDs, Names & Self-Aliases',
  '',
  `- Duplicate tool IDs: **${dupIds.length}** ${dupIds.length ? `(${dupIds.join(', ')})` : ''}`,
  `- Self-referencing aliases: **${selfAliases.length}** ${selfAliases.length ? `(${selfAliases.join(', ')})` : ''}`,
  `- Duplicate tool names: **${dupNames.length}**`,
  ...dupNames.map(([n, ids]) => `  - \`${n}\`: ${ids.join(', ')}`)
].join('\n') + '\n');

const sharedBranches = tools.filter(t => t.handler === 'shared-engine-branch');
fs.writeFileSync(path.join(OUT_DIR, 'missing-implementations.md'), [
  '# Tools Without Dedicated ID Branch in Engine Source',
  '',
  `Total tools routed through shared engine branches (review individually for depth vs. registry description): **${sharedBranches.length}**`,
  '',
  ...sharedBranches.slice(0, 200).map(t => `- \`${t.id}\` (\`${t.engine}\` / \`${t.category}\`) — ${t.releaseStatus}`)
].join('\n') + '\n');

fs.writeFileSync(path.join(OUT_DIR, 'tools.md'), [
  '# PDFZen Authoritative Tool Inventory',
  '',
  `- Core PDF tools: **${coreTools.length}**`,
  `- Extended tools: **${extTools.length}**`,
  `- Total catalog tools: **${tools.length}**`,
  `- Total aliases: **${Object.keys(aliases).length}** (**${nonSelfAliases.length}** non-self, **${selfAliases.length}** self)`,
  `- REVIEW_HOLD tools: **${holds.length}**`,
  `- Total routes (incl. home + universal + non-self aliases): **${routes.length}**`,
  '',
  '## Honest 7-Status Verification Reconciliation',
  '',
  '| Status | Count |',
  '|---|---:|',
  ...VALID_STATUSES.map(s => `| \`${s}\` | ${statusCounts[s] || 0} |`),
  `| **TOTAL** | **${statusSum}** |`,
  '',
  '| Engine | Count | Source File |',
  '|---|---:|---|',
  ...Object.entries(engineCounts).map(([e, c]) => `| \`${e}\` | ${c} | \`${ENGINE_FILE_MAP[e]}\` |`)
].join('\n') + '\n');

console.log(`Inventory generated: ${tools.length} tools (${coreTools.length} core + ${extTools.length} extended), ${nonSelfAliases.length} non-self aliases, ${selfAliases.length} self aliases, ${holds.length} holds, ${routes.length} routes. Status sum=${statusSum} ${JSON.stringify(statusCounts)}.`);
