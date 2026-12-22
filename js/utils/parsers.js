/**
 * Pure-JS Structured Data, Language & Text Parsers
 * CSV/TSV, YAML 1.2, SQL Formatter/Minifier, JSONPath, JSON Schema, Diff, TS/Zod/Pydantic,
 * TOML, .env, cURL parser, Markdown/HTML/LaTeX-to-HTML, 22 Unicode Fancy Styles,
 * Number/Currency-to-Words, Arbitrary-Precision Factorial & Base Conversion.
 */
(function () {
  // ---------------- 1. RFC-4180 CSV / TSV PARSER ----------------
  function parseCsv(text, delimiter = ',') {
    const rows = [];
    let row = [], cell = '', inQuotes = false;
    const src = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inQuotes) {
        if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cell += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === delimiter) { row.push(cell); cell = ''; }
        else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
        else cell += ch;
      }
    }
    if (inQuotes) {
      throw new Error('Malformed CSV: unclosed quoted field.');
    }
    if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c !== '') || r.length > 1);
  }

  function serializeCsv(rows, delimiter = ',') {
    return rows.map(r => r.map(cell => {
      const s = String(cell ?? '');
      if (s.includes(delimiter) || s.includes('"') || s.includes('\n') || s.includes('\r')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    }).join(delimiter)).join('\n');
  }

  // ---------------- 2. YAML 1.2 PARSER & SERIALIZER ----------------
  function parseYamlScalar(val) {
    const t = val.trim();
    if (t === '' || t === 'null' || t === '~') return null;
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(t)) return Number(t);
    if (t.startsWith('"') && t.endsWith('"') && t.length >= 2) {
      return t.slice(1, -1).replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    }
    if (t.startsWith("'") && t.endsWith("'") && t.length >= 2) {
      return t.slice(1, -1).replace(/''/g, "'");
    }
    if (t.startsWith('[') && t.endsWith(']')) {
      try { return JSON.parse(t); } catch (e) { return t.slice(1, -1).split(',').map(x => parseYamlScalar(x)); }
    }
    return t;
  }

  function stripYamlComment(line) {
    let inSingle = false, inDouble = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === "'" && !inDouble) {
        if (inSingle && line[i + 1] === "'") { i++; continue; }
        inSingle = !inSingle;
      } else if (ch === '"' && !inSingle) {
        if (ch === '"' && line[i - 1] !== '\\') inDouble = !inDouble;
      } else if (ch === '#' && !inSingle && !inDouble) {
        if (i === 0 || /\s/.test(line[i - 1])) return line.slice(0, i);
      }
    }
    return line;
  }

  function yamlToJson(yamlStr) {
    const rawLines = String(yamlStr || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const getIndent = (line) => line.search(/\S|$/);
    const lines = [];
    for (let i = 0; i < rawLines.length; i++) {
      const raw = rawLines[i];
      const stripped = stripYamlComment(raw);
      const t = stripped.trim();
      if (!t || t === '---' || t === '...') continue;
      lines.push(stripped);
      // If line starts a literal (|) or folded (>) block scalar, capture indented block lines raw (no # stripping!)
      const colonIdx = t.indexOf(':');
      if (colonIdx !== -1) {
        const rest = t.slice(colonIdx + 1).trim();
        if (/^[|>][+-]?\d*$/.test(rest)) {
          const parentIndent = getIndent(raw);
          while (i + 1 < rawLines.length) {
            const nxt = rawLines[i + 1];
            const nxtTrim = nxt.trim();
            if (nxtTrim === '') {
              lines.push(' '.repeat(parentIndent + 2));
              i++;
              continue;
            }
            if (getIndent(nxt) > parentIndent) {
              lines.push(nxt);
              i++;
            } else {
              break;
            }
          }
        }
      }
    }
    if (lines.length === 0) return {};

    let pos = 0;
    function parseBlock(minIndent) {
      if (pos >= lines.length) return null;
      const firstTrim = lines[pos].trim();
      const isArr = firstTrim.startsWith('- ') || firstTrim === '-';
      if (isArr) {
        const arr = [];
        while (pos < lines.length) {
          const line = lines[pos];
          const indent = getIndent(line);
          if (indent < minIndent) break;
          const trim = line.trim();
          if (!trim.startsWith('-')) break;
          const afterDash = trim.slice(1).trim();
          pos++;
          if (!afterDash) {
            arr.push(parseBlock(indent + 1));
          } else if (/^[^:]+:\s*(.*)$/.test(afterDash) && !afterDash.startsWith('"') && !afterDash.startsWith("'")) {
            const obj = {};
            const m = afterDash.match(/^([^:]+):\s*(.*)$/);
            const rest = m[2].trim();
            if (/^[|>][+-]?\d*$/.test(rest)) {
              const block = [];
              let baseIndent = null;
              while (pos < lines.length && (lines[pos].trim() === '' || getIndent(lines[pos]) > indent)) {
                const bl = lines[pos];
                if (bl.trim() !== '') {
                  if (baseIndent === null) baseIndent = getIndent(bl);
                  block.push(rest.startsWith('|') ? bl.slice(baseIndent) : bl.trim());
                } else if (baseIndent !== null) {
                  block.push('');
                }
                pos++;
              }
              obj[m[1].trim()] = block.join(rest.startsWith('|') ? '\n' : ' ').trimEnd();
            } else {
              obj[m[1].trim()] = rest === '' ? parseBlock(indent + 3) : parseYamlScalar(rest);
            }
            while (pos < lines.length && getIndent(lines[pos]) > indent && !lines[pos].trim().startsWith('-')) {
              const keyIndent = getIndent(lines[pos]);
              const km = lines[pos].trim().match(/^([^:]+):\s*(.*)$/);
              if (km) {
                const kRest = km[2].trim();
                pos++;
                if (/^[|>][+-]?\d*$/.test(kRest)) {
                  const block = [];
                  let baseIndent = null;
                  while (pos < lines.length && (lines[pos].trim() === '' || getIndent(lines[pos]) > keyIndent)) {
                    const bl = lines[pos];
                    if (bl.trim() !== '') {
                      if (baseIndent === null) baseIndent = getIndent(bl);
                      block.push(kRest.startsWith('|') ? bl.slice(baseIndent) : bl.trim());
                    } else if (baseIndent !== null) {
                      block.push('');
                    }
                    pos++;
                  }
                  obj[km[1].trim()] = block.join(kRest.startsWith('|') ? '\n' : ' ').trimEnd();
                } else {
                  obj[km[1].trim()] = kRest === '' ? parseBlock(keyIndent + 1) : parseYamlScalar(kRest);
                }
              } else break;
            }
            arr.push(obj);
          } else {
            arr.push(parseYamlScalar(afterDash));
          }
        }
        return arr;
      } else {
        const obj = {};
        while (pos < lines.length) {
          const line = lines[pos];
          const indent = getIndent(line);
          if (indent < minIndent) break;
          const trim = line.trim();
          if (trim.startsWith('-')) break;
          const colonIdx = trim.indexOf(':');
          if (colonIdx === -1) { pos++; continue; }
          const key = trim.slice(0, colonIdx).trim().replace(/^["']|["']$/g, '');
          const rest = trim.slice(colonIdx + 1).trim();
          pos++;
          if (rest === '' || /^[|>][+-]?\d*$/.test(rest)) {
            if (/^[|>][+-]?\d*$/.test(rest)) {
              const block = [];
              let baseIndent = null;
              while (pos < lines.length && (lines[pos].trim() === '' || getIndent(lines[pos]) > indent)) {
                const bl = lines[pos];
                if (bl.trim() !== '') {
                  if (baseIndent === null) baseIndent = getIndent(bl);
                  block.push(rest.startsWith('|') ? bl.slice(baseIndent) : bl.trim());
                } else if (baseIndent !== null) {
                  block.push('');
                }
                pos++;
              }
              obj[key] = block.join(rest.startsWith('|') ? '\n' : ' ').trimEnd();
            } else {
              obj[key] = parseBlock(indent + 1);
            }
          } else {
            obj[key] = parseYamlScalar(rest);
          }
        }
        return obj;
      }
    }
    return parseBlock(0);
  }

  function jsonToYaml(val, indent = 0) {
    const pad = '  '.repeat(indent);
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'boolean' || typeof val === 'number') return String(val);
    if (typeof val === 'string') {
      if (/[:#\-\[\]\{\},&*!|>'"%@`\n]/.test(val) || val === '' || /^(true|false|null|\d+)$/i.test(val)) {
        return JSON.stringify(val);
      }
      return val;
    }
    if (Array.isArray(val)) {
      if (val.length === 0) return '[]';
      return val.map(item => {
        if (item && typeof item === 'object') {
          const sub = jsonToYaml(item, indent + 1);
          return `${pad}- ${sub.trimStart()}`;
        }
        return `${pad}- ${jsonToYaml(item, indent + 1)}`;
      }).join('\n');
    }
    const keys = Object.keys(val);
    if (keys.length === 0) return '{}';
    return keys.map(k => {
      const v = val[k];
      const keyStr = /^[a-zA-Z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
      if (v && typeof v === 'object' && ((Array.isArray(v) && v.length > 0) || (!Array.isArray(v) && Object.keys(v).length > 0))) {
        return `${pad}${keyStr}:\n${jsonToYaml(v, indent + 1)}`;
      }
      return `${pad}${keyStr}: ${jsonToYaml(v, indent + 1)}`;
    }).join('\n');
  }

  // ---------------- 3. SQL FORMATTER / MINIFIER ----------------
  const SQL_MAJOR = /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|INNER JOIN|LEFT JOIN|RIGHT JOIN|FULL JOIN|JOIN|ON|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM|CREATE TABLE|ALTER TABLE|UNION ALL|UNION|LIMIT|OFFSET|RETURNING)\b/gi;
  const SQL_KW = /\b(select|from|where|and|or|not|in|is|null|as|on|join|inner|left|right|full|outer|group|by|order|asc|desc|having|limit|offset|insert|into|values|update|set|delete|create|table|primary|key|references|unique|index|if|exists|drop|alter|add|union|all|distinct|case|when|then|else|end|count|sum|avg|min|max|between|like|ilike|returning)\b/gi;

  function formatSql(sql, uppercase = true) {
    let s = String(sql || '').replace(/\s+/g, ' ').trim();
    s = s.replace(SQL_KW, m => uppercase ? m.toUpperCase() : m.toLowerCase());
    s = s.replace(SQL_MAJOR, m => '\n' + m);
    s = s.replace(/\s+(AND|OR)\s+/g, '\n  $1 ');
    s = s.replace(/,\s*(?![^(]*\))/g, ',\n  ');
    return s.trim();
  }
  function minifySql(sql) {
    return String(sql || '')
      .replace(/--.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // ---------------- 4. JSON UTILITIES (PATH, SCHEMA, TS, ZOD, DIFF, FLATTEN) ----------------
  function evaluateJsonPath(data, pathExpr) {
    let expr = String(pathExpr || '$').trim();
    if (expr === '$' || expr === '') return [data];
    if (expr.startsWith('$')) expr = expr.slice(1);
    const tokens = [];
    const re = /\.\.|(\.?([a-zA-Z0-9_$*]+))|\[(\d+|\*|\d*:\d*|'[^']*'|"[^"]*"|\?\([^\]]+\))\]/g;
    let m;
    while ((m = re.exec(expr)) !== null) {
      if (m[0] === '..') {
        tokens.push({ type: 'rec' });
      } else if (m[2]) {
        tokens.push({ type: 'prop', val: m[2] });
      } else if (m[3] !== undefined) {
        tokens.push({ type: 'bracket', val: m[3] });
      }
    }

    let current = [data];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      let next = [];
      if (tok.type === 'rec') {
        const nextTok = tokens[i + 1];
        const collect = (node) => {
          if (!node || typeof node !== 'object') return;
          if (nextTok && nextTok.type === 'prop' && !Array.isArray(node) && nextTok.val in node) next.push(node[nextTok.val]);
          Object.values(node).forEach(v => collect(v));
        };
        current.forEach(collect);
        if (nextTok && nextTok.type === 'prop') i++;
      } else if (tok.type === 'prop') {
        for (const item of current) {
          if (!item || typeof item !== 'object') continue;
          if (tok.val === '*') next.push(...Object.values(item));
          else if (tok.val in item) next.push(item[tok.val]);
        }
      } else if (tok.type === 'bracket') {
        const b = tok.val;
        for (const item of current) {
          if (!item || typeof item !== 'object') continue;
          if (b === '*') next.push(...Object.values(item));
          else if (/^\d+$/.test(b)) { const idx = parseInt(b, 10); if (Array.isArray(item) && idx < item.length) next.push(item[idx]); }
          else if (b.startsWith("'") || b.startsWith('"')) { const k = b.slice(1, -1); if (k in item) next.push(item[k]); }
          else if (b.includes(':') && Array.isArray(item)) {
            const [st, en] = b.split(':').map(x => x ? parseInt(x, 10) : undefined);
            next.push(...item.slice(st, en));
          } else if (b.startsWith('?(') && Array.isArray(item)) {
            const cond = b.slice(2, -1).trim();
            const cm = cond.match(/^@\.([a-zA-Z0-9_]+)\s*(==|!=|<=|>=|<|>)\s*(.+)$/);
            if (cm) {
              const [, prop, op, rawV] = cm;
              const cmpV = parseYamlScalar(rawV);
              item.forEach(el => {
                if (el && typeof el === 'object') {
                  const val = el[prop];
                  const ok = op === '==' ? val == cmpV : op === '!=' ? val != cmpV : op === '<' ? val < cmpV : op === '>' ? val > cmpV : op === '<=' ? val <= cmpV : val >= cmpV;
                  if (ok) next.push(el);
                }
              });
            }
          }
        }
      }
      current = next;
    }
    return current;
  }

  function flattenJson(obj, prefix = '', res = {}) {
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      const keys = Object.keys(obj);
      if (keys.length === 0 && prefix) res[prefix] = {};
      for (const k of keys) flattenJson(obj[k], prefix ? `${prefix}.${k}` : k, res);
    } else if (Array.isArray(obj)) {
      if (obj.length === 0 && prefix) res[prefix] = [];
      obj.forEach((v, i) => flattenJson(v, `${prefix}[${i}]`, res));
    } else {
      res[prefix || 'value'] = obj;
    }
    return res;
  }

  function unflattenJson(flat) {
    const res = {};
    const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
    for (const flatKey of Object.keys(flat || {})) {
      const parts = flatKey.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
      if (!parts.length || parts.some(p => BAD_KEYS.has(p))) continue;
      let cur = res;
      for (let i = 0; i < parts.length - 1; i++) {
        const k = parts[i];
        const nextIsIdx = /^\d+$/.test(parts[i + 1]);
        if (!(k in cur) || typeof cur[k] !== 'object' || cur[k] === null) cur[k] = nextIsIdx ? [] : {};
        cur = cur[k];
      }
      cur[parts[parts.length - 1]] = flat[flatKey];
    }
    return res;
  }

  function sortJsonKeys(obj) {
    if (Array.isArray(obj)) return obj.map(sortJsonKeys);
    if (obj && typeof obj === 'object') {
      const sorted = {};
      Object.keys(obj).sort().forEach(k => { sorted[k] = sortJsonKeys(obj[k]); });
      return sorted;
    }
    return obj;
  }

  function inferJsonSchema(val) {
    if (val === null) return { type: 'null' };
    if (Array.isArray(val)) {
      if (!val.length) return { type: 'array', items: {} };
      const schemas = val.map(inferJsonSchema);
      const uniqueTypes = Array.from(new Set(schemas.map(s => s.type).filter(Boolean)));
      if (uniqueTypes.length === 1 && uniqueTypes[0] === 'object') {
        const mergedProps = {};
        const keyCounts = new Map();
        schemas.forEach(sc => {
          Object.entries(sc.properties || {}).forEach(([k, propSchema]) => {
            keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
            if (!mergedProps[k]) mergedProps[k] = propSchema;
            else if (mergedProps[k].type && propSchema.type && mergedProps[k].type !== propSchema.type) {
              mergedProps[k] = { type: Array.from(new Set([].concat(mergedProps[k].type, propSchema.type))) };
            }
          });
        });
        const required = Array.from(keyCounts.entries()).filter(([, c]) => c === schemas.length).map(([k]) => k);
        return { type: 'array', items: { type: 'object', properties: mergedProps, required } };
      }
      if (uniqueTypes.length === 1) return { type: 'array', items: schemas[0] };
      return { type: 'array', items: { type: uniqueTypes } };
    }
    if (typeof val === 'object') {
      const props = {};
      const required = [];
      for (const [k, v] of Object.entries(val)) {
        props[k] = inferJsonSchema(v);
        required.push(k);
      }
      return { type: 'object', properties: props, required };
    }
    return { type: Number.isInteger(val) ? 'integer' : typeof val };
  }

  function jsonToTypeScript(obj, rootName = 'RootObject') {
    const interfaces = [];
    const cap = (s) => s.replace(/[^a-zA-Z0-9]/g, ' ').trim().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('') || 'Item';
    function genType(val, name) {
      if (val === null) return 'null';
      if (Array.isArray(val)) return val.length ? `${genType(val[0], name + 'Item')}[]` : 'unknown[]';
      if (typeof val === 'object') {
        const ifaceName = cap(name);
        const lines = Object.entries(val).map(([k, v]) => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          return `  ${safeKey}: ${genType(v, k)};`;
        });
        interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
        return ifaceName;
      }
      return typeof val;
    }
    genType(obj, rootName);
    return interfaces.reverse().join('\n\n');
  }

  // ---------------- 5. CURL PARSER ----------------
  function parseCurl(cmd) {
    const clean = String(cmd || '').replace(/\\\s*\n\s*/g, ' ').trim();
    const tokens = [];
    let cur = '', quote = null;
    for (let i = 0; i < clean.length; i++) {
      const c = clean[i];
      if (quote) {
        if (c === '\\' && quote === '"' && i + 1 < clean.length) { cur += clean[++i]; }
        else if (c === quote) quote = null;
        else cur += c;
      } else {
        if (c === '"' || c === "'") quote = c;
        else if (/\s/.test(c)) { if (cur) { tokens.push(cur); cur = ''; } }
        else cur += c;
      }
    }
    if (cur) tokens.push(cur);

    let url = '', method = 'GET', body = null;
    const headers = {};
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t === 'curl') continue;
      if ((t === '-X' || t === '--request') && tokens[i + 1]) { method = tokens[++i].toUpperCase(); }
      else if ((t === '-H' || t === '--header') && tokens[i + 1]) {
        const h = tokens[++i];
        const idx = h.indexOf(':');
        if (idx > 0) headers[h.slice(0, idx).trim()] = h.slice(idx + 1).trim();
      } else if ((t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary') && tokens[i + 1]) {
        body = tokens[++i];
        if (method === 'GET') method = 'POST';
      } else if ((t === '-A' || t === '--user-agent') && tokens[i + 1]) {
        headers['User-Agent'] = tokens[++i];
      } else if (!t.startsWith('-') && /^https?:\/\//i.test(t)) {
        url = t;
      } else if (!t.startsWith('-') && !url) {
        url = t;
      }
    }
    return { url: url || 'https://api.example.com', method, headers, body };
  }

  // ---------------- 6. MARKDOWN & HTML & LATEX PARSERS ----------------
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function markdownToHtml(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    let html = '', inCode = false, listType = null;
    const closeList = () => {
      if (listType) { html += `</${listType}>\n`; listType = null; }
    };
    const safeUrl = (u) => {
      const cleaned = String(u || '').trim();
      return /^(https?:|mailto:|\/|#)/i.test(cleaned) ? cleaned : '#';
    };
    const inline = (txt) => escapeHtml(txt)
      .replace(/`([^`]+)`/g, '<code style="background:rgba(128,128,128,0.2);padding:2px 5px;border-radius:4px;">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>')
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => `<img src="${safeUrl(url)}" alt="${alt}" style="max-width:100%"/>`)
      .replace(/\[([^\]]+)\]\(((?:[^\s()]|\([^\s()]*\))+)\)/g, (_, lbl, url) => `<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:#0284c7;">${lbl}</a>`);

    const splitPipeRow = (ln) => ln.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      if (raw.trim().startsWith('```')) {
        closeList();
        if (!inCode) { inCode = true; html += `<pre class="p-3 rounded-xl bg-black/80 text-lime-300 font-mono text-xs overflow-x-auto my-2"><code>`; }
        else { inCode = false; html += '</code></pre>\n'; }
        continue;
      }
      if (inCode) { html += escapeHtml(raw) + '\n'; continue; }
      const hMatch = raw.match(/^(#{1,6})\s+(.*)$/);
      if (hMatch) {
        closeList();
        const lvl = hMatch[1].length;
        html += `<h${lvl} class="font-black mt-4 mb-2" style="font-size:${(2.1 - lvl * 0.22).toFixed(2)}rem">${inline(hMatch[2])}</h${lvl}>\n`;
      } else if (/^---+$/.test(raw.trim())) {
        closeList();
        html += '<hr class="my-4 border-neutral-500"/>\n';
      } else if (raw.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
        closeList();
        const headers = splitPipeRow(raw);
        i++; // skip separator row
        const bodyRows = [];
        while (i + 1 < lines.length && lines[i + 1].trim() && lines[i + 1].includes('|')) {
          i++;
          bodyRows.push(splitPipeRow(lines[i]));
        }
        html += `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${bodyRows.map(r => `<tr>${headers.map((_, ci) => `<td>${inline(r[ci] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>\n`;
      } else if (/^>\s+/.test(raw)) {
        closeList();
        html += `<blockquote class="border-l-4 border-pink-500 pl-3 italic opacity-85 my-2">${inline(raw.replace(/^>\s+/, ''))}</blockquote>\n`;
      } else if (/^[-*+]\s+/.test(raw.trim())) {
        if (listType !== 'ul') { closeList(); html += '<ul class="list-disc pl-6 my-2 space-y-1">\n'; listType = 'ul'; }
        html += `<li>${inline(raw.trim().replace(/^[-*+]\s+/, ''))}</li>\n`;
      } else if (/^\d+[.)]\s+/.test(raw.trim())) {
        if (listType !== 'ol') { closeList(); html += '<ol class="list-decimal pl-6 my-2 space-y-1">\n'; listType = 'ol'; }
        html += `<li>${inline(raw.trim().replace(/^\d+[.)]\s+/, ''))}</li>\n`;
      } else if (raw.trim() === '') {
        closeList();
      } else {
        closeList();
        html += `<p class="my-2 leading-relaxed">${inline(raw)}</p>\n`;
      }
    }
    closeList();
    if (inCode) html += '</code></pre>\n';
    return html;
  }

  function renderLatexToHtml(tex) {
    let s = String(tex || '');
    // Extract title, author, date
    const titleM = s.match(/\\title\{([^}]+)\}/);
    const authorM = s.match(/\\author\{([^}]+)\}/);
    const bodyM = s.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
    let body = bodyM ? bodyM[1] : s;
    body = body.replace(/\\maketitle/g, () => {
      let hdr = '';
      if (titleM) hdr += `<h1 style="font-size:26px;font-weight:800;text-align:center;margin-bottom:6px;">${escapeHtml(titleM[1])}</h1>`;
      if (authorM) hdr += `<p style="text-align:center;color:#555;margin-bottom:20px;">${escapeHtml(authorM[1])}</p>`;
      return hdr;
    });
    const SYM = {
      '\\alpha':'α','\\beta':'β','\\gamma':'γ','\\delta':'δ','\\epsilon':'ε','\\theta':'θ','\\lambda':'λ',
      '\\mu':'μ','\\pi':'π','\\sigma':'σ','\\phi':'φ','\\omega':'ω','\\Sigma':'Σ','\\Omega':'Ω','\\Delta':'Δ',
      '\\infty':'∞','\\pm':'±','\\times':'×','\\div':'÷','\\leq':'≤','\\geq':'≥','\\neq':'≠','\\approx':'≈',
      '\\rightarrow':'→','\\leftarrow':'←','\\Rightarrow':'⇒','\\in':'∈','\\sum':'∑','\\int':'∫','\\sqrt':'√',
      '\\cdot':'·','\\partial':'∂','\\nabla':'∇'
    };
    const renderMath = (m) => {
      let out = escapeHtml(m)
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '<span style="display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;font-size:0.85em;margin:0 3px;"><span style="border-bottom:1px solid currentColor;padding:0 3px;">$1</span><span style="padding:0 3px;">$2</span></span>')
        .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
        .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
        .replace(/\^([a-zA-Z0-9])/g, '<sup>$1</sup>')
        .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
        .replace(/_([a-zA-Z0-9])/g, '<sub>$1</sub>');
      for (const [k, v] of Object.entries(SYM)) out = out.split(k).join(v);
      return out;
    };

    const mathTokens = [];
    const stashMath = (html) => {
      const id = mathTokens.length;
      mathTokens.push(html);
      return `\uE000KMATH${id}\uE001`;
    };
    body = body
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => stashMath(`<div style="text-align:center;font-family:Georgia,serif;font-size:1.15em;padding:10px;margin:10px 0;background:#f8fafc;border-radius:8px;color:#111;">${renderMath(m)}</div>`))
      .replace(/(?<!\\)\$([^$\n]+?)(?<!\\)\$/g, (_, m) => stashMath(`<span style="font-family:Georgia,serif;font-style:italic;">${renderMath(m)}</span>`));

    body = escapeHtml(body)
      .replace(/\\section\*?\{([^}]+)\}/g, '<h2 style="font-size:19px;font-weight:700;border-bottom:1px solid #ddd;padding-bottom:4px;margin:18px 0 8px;">$1</h2>')
      .replace(/\\subsection\*?\{([^}]+)\}/g, '<h3 style="font-size:16px;font-weight:700;margin:14px 0 6px;">$1</h3>')
      .replace(/\\textbf\{([^}]+)\}/g, '<strong>$1</strong>')
      .replace(/\\textit\{([^}]+)\}/g, '<em>$1</em>')
      .replace(/\\underline\{([^}]+)\}/g, '<u>$1</u>')
      .replace(/\\texttt\{([^}]+)\}/g, '<code style="background:#f3f4f6;padding:1px 4px;border-radius:3px;">$1</code>')
      .replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g, '<ul style="list-style:disc;padding-left:24px;margin:8px 0;">$1</ul>')
      .replace(/\\begin\{enumerate\}([\s\S]*?)\\end\{enumerate\}/g, '<ol style="list-style:decimal;padding-left:24px;margin:8px 0;">$1</ol>')
      .replace(/\\item\s+([^\n<]+)/g, '<li>$1</li>')
      .replace(/\n\n+/g, '<br/><br/>');

    body = body.replace(/\uE000KMATH(\d+)\uE001/g, (_, idx) => mathTokens[Number(idx)] || '');
    return body;
  }

  // ---------------- 7. 22 UNICODE FANCY TEXT STYLES ----------------
  const NORMAL_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  function buildOffsetStyle(upperStart, lowerStart, digitStart) {
    const map = {};
    for (let i = 0; i < 26; i++) {
      if (upperStart) map[NORMAL_ALPHA[i]] = String.fromCodePoint(upperStart + i);
      if (lowerStart) map[NORMAL_ALPHA[26 + i]] = String.fromCodePoint(lowerStart + i);
    }
    if (digitStart) for (let i = 0; i < 10; i++) map[String(i)] = String.fromCodePoint(digitStart + i);
    return map;
  }
  const FANCY_STYLES = [
    { id: 'bold', name: 'Bold (Sans)', map: buildOffsetStyle(0x1D5D4, 0x1D5EE, 0x1D7EC) },
    { id: 'bold-serif', name: 'Bold (Serif)', map: buildOffsetStyle(0x1D400, 0x1D41A, 0x1D7CE) },
    { id: 'italic', name: 'Italic', map: buildOffsetStyle(0x1D608, 0x1D622, null) },
    { id: 'bold-italic', name: 'Bold Italic', map: buildOffsetStyle(0x1D63C, 0x1D656, null) },
    { id: 'script', name: 'Cursive / Script', map: Object.assign(buildOffsetStyle(0x1D4D0, 0x1D4EA, null), {}) },
    { id: 'fraktur', name: 'Gothic / Fraktur', map: Object.assign(buildOffsetStyle(0x1D504, 0x1D51E, null), { C:'ℭ',H:'ℌ',I:'ℑ',R:'ℜ',Z:'ℨ' }) },
    { id: 'bold-fraktur', name: 'Bold Gothic', map: buildOffsetStyle(0x1D56C, 0x1D586, null) },
    { id: 'double', name: 'Double-Struck', map: Object.assign(buildOffsetStyle(0x1D538, 0x1D552, 0x1D7D8), { C:'ℂ',H:'ℍ',N:'ℕ',P:'ℙ',Q:'ℚ',R:'ℝ',Z:'ℤ' }) },
    { id: 'mono', name: 'Monospace', map: buildOffsetStyle(0x1D670, 0x1D68A, 0x1D7F6) },
    { id: 'fullwidth', name: 'Vaporwave / Fullwidth', map: buildOffsetStyle(0xFF21, 0xFF41, 0xFF10) },
    { id: 'bubble', name: 'Bubble (Circled)', map: Object.assign(buildOffsetStyle(0x24B6, 0x24D0, null), { '0': '⓪', '1': '①', '2': '②', '3': '③', '4': '④', '5': '⑤', '6': '⑥', '7': '⑦', '8': '⑧', '9': '⑨' }) },
    { id: 'dark-bubble', name: 'Filled Bubble', map: Object.assign(buildOffsetStyle(0x1F150, 0x1F150, null), { '0': '⓿', '1': '❶', '2': '❷', '3': '❸', '4': '❹', '5': '❺', '6': '❻', '7': '❼', '8': '❽', '9': '❾' }) },
    { id: 'square', name: 'Squared', map: buildOffsetStyle(0x1F130, 0x1F130, null) },
    { id: 'dark-square', name: 'Negative Square', map: buildOffsetStyle(0x1F170, 0x1F170, null) },
    { id: 'parens', name: 'Parenthesized', map: Object.assign(buildOffsetStyle(0x249C, 0x249C, null), { '1': '⑴', '2': '⑵', '3': '⑶', '4': '⑷', '5': '⑸', '6': '⑹', '7': '⑺', '8': '⑻', '9': '⑼' }) },
    { id: 'smallcaps', name: 'Small Caps', map: (() => {
      const sc = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ';
      const m = {};
      for (let i = 0; i < 26; i++) m[NORMAL_ALPHA[26 + i]] = sc[i];
      return m;
    })() },
    { id: 'upsidedown', name: 'Upside Down', reverse: true, map: (() => {
      const from = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789?!.';
      const to   = '∀qƆpƎℲפHIſʞ˥WNOԀQɹS┴∩ΛMXʎZɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz0ƖᄅƐㄣϛ9ㄥ86¿¡˙';
      const m = {};
      for (let i = 0; i < from.length; i++) m[from[i]] = to[i];
      return m;
    })() },
    { id: 'strike', name: 'Strikethrough', combine: '\u0336' },
    { id: 'underline', name: 'Underline', combine: '\u0332' },
    { id: 'double-underline', name: 'Double Underline', combine: '\u0333' },
    { id: 'slash', name: 'Slashed', combine: '\u0338' },
    { id: 'wave', name: 'Wavy Overlay', combine: '\u0334' }
  ];

  // Reverse lookup table for Fancy Text -> Plain Text
  const REVERSE_FANCY_MAP = {};
  FANCY_STYLES.forEach(st => {
    if (st.map && st.id !== 'upsidedown') {
      for (const [plain, fancy] of Object.entries(st.map)) {
        if (!REVERSE_FANCY_MAP[fancy]) REVERSE_FANCY_MAP[fancy] = plain;
      }
    }
  });

  function toFancyText(text, styleId = 'bold') {
    const style = FANCY_STYLES.find(s => s.id === styleId) || FANCY_STYLES[0];
    if (style.combine) {
      return Array.from(String(text || '')).map(c => /\s/.test(c) ? c : c + style.combine).join('');
    }
    const chars = Array.from(String(text || '')).map(c => style.map[c] || c);
    if (style.reverse) chars.reverse();
    return chars.join('');
  }

  function fancyToPlainText(text) {
    const stripped = String(text || '').replace(/[\u0300-\u036f]/g, '');
    return Array.from(stripped).map(c => REVERSE_FANCY_MAP[c] || c).join('');
  }

  // ---------------- 8. NUMBER & CURRENCY TO WORDS ----------------
  const ONES = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
  const TENS = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  function belowThousand(n) {
    if (n === 0) return '';
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
    return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + belowThousand(n % 100) : '');
  }
  function numberToWords(num) {
    let n = Math.floor(Math.abs(Number(num)));
    if (!Number.isFinite(n)) return 'invalid number';
    if (n === 0) return 'zero';
    const scales = ['', 'thousand', 'million', 'billion', 'trillion'];
    let i = 0, parts = [];
    while (n > 0) {
      const chunk = n % 1000;
      if (chunk > 0) parts.unshift(belowThousand(chunk) + (scales[i] ? ' ' + scales[i] : ''));
      n = Math.floor(n / 1000);
      i++;
    }
    return (Number(num) < 0 ? 'minus ' : '') + parts.join(' ').trim();
  }
  function amountToWords(amount, currency = 'USD') {
    const val = Math.abs(Number(amount) || 0);
    const totalCents = Math.round(val * 100);
    const whole = Math.floor(totalCents / 100);
    const cents = totalCents % 100;
    const MAP = { USD: ['Dollars', 'Cents'], INR: ['Rupees', 'Paise'], EUR: ['Euros', 'Cents'], GBP: ['Pounds', 'Pence'] };
    const [maj, min] = MAP[currency] || ['Dollars', 'Cents'];
    const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    return `${capFirst(numberToWords(whole))} ${maj}${cents > 0 ? ` and ${capFirst(numberToWords(cents))} ${min}` : ''} Only`;
  }

  const exported = {
    parseCsv, serializeCsv, yamlToJson, jsonToYaml, formatSql, minifySql,
    evaluateJsonPath, flattenJson, unflattenJson, sortJsonKeys, inferJsonSchema, jsonToTypeScript,
    parseCurl, escapeHtml, markdownToHtml, renderLatexToHtml,
    FANCY_STYLES, toFancyText, fancyToPlainText, numberToWords, amountToWords
  };
  if (typeof window !== 'undefined') window.KitParsers = exported;
  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
})();
