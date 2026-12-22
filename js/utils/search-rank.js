/**
 * PDFZen Search Relevance & Synonym Ranker (UMD: browser + Node unit tests)
 * Ranks tools cleanly by exact ID/name, prefix, alias, word boundary, token match, and synonym match.
 */
(function (root) {
  const SYNONYM_GROUPS = [
    ['pdf', 'document', 'doc'],
    ['merge', 'combine', 'join', 'stitch', 'append', 'concat'],
    ['split', 'separate', 'burst', 'divide', 'slice'],
    ['compress', 'shrink', 'reduce', 'smaller', 'optimize', 'minify'],
    ['convert', 'export', 'transform', 'turn', 'change'],
    ['image', 'photo', 'pic', 'picture', 'img'],
    ['remove', 'delete', 'strip', 'erase', 'clean'],
    ['metadata', 'exif', 'gps', 'tags', 'properties'],
    ['password', 'encrypt', 'lock', 'protect', 'secure'],
    ['unlock', 'decrypt', 'unprotect'],
    ['sign', 'signature', 'autograph', 'esign'],
    ['zip', 'archive', 'bundle', 'compress', 'extract', 'unzip'],
    ['csv', 'excel', 'spreadsheet', 'sheet', 'xlsx', 'table'],
    ['word', 'docx', 'doc'],
    ['ppt', 'pptx', 'powerpoint', 'slides'],
    ['qr', 'qrcode', 'barcode'],
    ['audio', 'sound', 'music', 'mp3', 'wav'],
    ['video', 'movie', 'clip', 'mp4', 'webm'],
    ['text', 'writing', 'string', 'word'],
    ['json', 'payload', 'api'],
    ['yaml', 'yml', 'toml', 'config'],
    ['regex', 'regexp', 'pattern'],
    ['hash', 'checksum', 'sha', 'md5', 'digest'],
    ['color', 'colour', 'palette', 'hex', 'rgb', 'contrast'],
    ['resize', 'scale', 'dimensions', 'size'],
    ['crop', 'trim', 'cut']
  ];

  const SYNONYM_MAP = new Map();
  for (const group of SYNONYM_GROUPS) {
    for (const term of group) {
      let set = SYNONYM_MAP.get(term);
      if (!set) {
        set = new Set();
        SYNONYM_MAP.set(term, set);
      }
      for (const peer of group) {
        if (peer !== term) set.add(peer);
      }
    }
  }

  function tokenize(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function scoreTool(tool, rawQuery) {
    const q = String(rawQuery || '').toLowerCase().trim();
    if (!q) return 0;

    const name = String(tool.name || '').toLowerCase();
    const id = String(tool.id || '').toLowerCase();
    const idSpaced = id.replace(/-/g, ' ');
    const cat = String(tool.category || '').toLowerCase();
    const desc = String(tool.desc || '').toLowerCase();
    const badge = String(tool.badge || '').toLowerCase();
    const fullText = `${name} ${idSpaced} ${cat} ${desc} ${badge}`;

    if (id === q || name === q) return 0;
    if (name.startsWith(q)) return 10;
    if (id.startsWith(q) || idSpaced.startsWith(q)) return 15;

    const nameTokens = tokenize(name);
    if (nameTokens.some(tok => tok === q)) return 22;
    if (nameTokens.some(tok => tok.startsWith(q))) return 28;
    if (name.includes(q)) return 35;
    if (id.includes(q) || idSpaced.includes(q)) return 42;

    const qTokens = tokenize(q);
    if (qTokens.length > 0) {
      let allDirect = true;
      let allExpanded = true;
      let directHits = 0;

      for (const qt of qTokens) {
        const directMatch = fullText.includes(qt);
        if (directMatch) {
          directHits++;
        } else {
          allDirect = false;
          const syns = SYNONYM_MAP.get(qt);
          const synMatch = syns ? Array.from(syns).some(s => fullText.includes(s)) : false;
          if (!synMatch) allExpanded = false;
        }
      }

      if (allDirect) {
        const inNameCount = qTokens.filter(qt => name.includes(qt) || idSpaced.includes(qt)).length;
        if (inNameCount === qTokens.length) return 48;
        return 60 - Math.min(inNameCount * 3, 10);
      }
      if (allExpanded) {
        return 78 - Math.min(directHits * 4, 12);
      }
    }

    if (cat.includes(q)) return 90;
    if (desc.includes(q)) return 95;
    return Infinity;
  }

  function rankTools(tools, rawQuery, limit = 0) {
    const list = Array.isArray(tools) ? tools : [];
    const q = String(rawQuery || '').trim();
    if (!q) return limit > 0 ? list.slice(0, limit) : list.slice();

    const scored = [];
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const score = scoreTool(t, q);
      if (score !== Infinity) {
        scored.push({
          tool: t,
          score,
          isCore: t.isCorePdf || t.isCore ? 0 : 1,
          nameLen: String(t.name || '').length,
          nameLower: String(t.name || '').toLowerCase()
        });
      }
    }

    scored.sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      if (a.isCore !== b.isCore) return a.isCore - b.isCore;
      if (a.nameLen !== b.nameLen) return a.nameLen - b.nameLen;
      return a.nameLower.localeCompare(b.nameLower);
    });

    const out = scored.map(x => x.tool);
    return limit > 0 ? out.slice(0, limit) : out;
  }

  const api = { scoreTool, rankTools, tokenize, SYNONYM_GROUPS };
  if (typeof window !== 'undefined') window.KitSearchRank = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
