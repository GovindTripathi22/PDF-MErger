/**
 * Data & Statistics Engine (All 25 Jellykit Data Tools)
 * CSV Studio with sortable preview & SVG charts, JSON Studio tree, JSON Diff, cleaners, splitters, Stats.
 */
(function () {
  const { esc, mountTextTransformTool } = window.KitUI;
  const P = window.KitParsers;

  function calcStats(nums) {
    if (!nums.length) throw new Error('Provide numeric values separated by commas or newlines.');
    const sorted = [...nums].sort((a, b) => a - b);
    const n = sorted.length, sum = sorted.reduce((s, x) => s + x, 0), mean = sum / n;
    const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
    const freq = new Map();
    sorted.forEach(x => freq.set(x, (freq.get(x) || 0) + 1));
    const maxF = Math.max(...freq.values());
    const modes = Array.from(freq.entries()).filter(e => e[1] === maxF).map(e => e[0]);
    const variancePop = sorted.reduce((s, x) => s + Math.pow(x - mean, 2), 0) / n;
    const varianceSamp = n > 1 ? sorted.reduce((s, x) => s + Math.pow(x - mean, 2), 0) / (n - 1) : 0;
    const q = (p) => {
      if (n === 1) return sorted[0];
      const idx = (p / 100) * (n - 1);
      const lo = Math.floor(idx), hi = Math.ceil(idx);
      return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
    };
    const q1 = q(25), q3 = q(75), iqr = q3 - q1;
    const outliers = sorted.filter(x => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr);
    return { n, sum, mean, median, modes, min: sorted[0], max: sorted[n - 1], stdPop: Math.sqrt(variancePop), stdSamp: Math.sqrt(varianceSamp), variancePop, varianceSamp, q1, q3, iqr, p10: q(10), p90: q(90), p95: q(95), p99: q(99), outliers };
  }

  function renderCsvTableAndChart(rows, mode = 'table') {
    if (!rows || !rows.length) return '<div class="text-xs font-mono opacity-75">No rows to display.</div>';
    const hdr = rows[0] || [], body = rows.slice(1, 50);
    if (mode === 'chart') {
      const vals = body.map(r => ({ label: String(r[0] ?? '').slice(0, 10), val: Math.max(0, parseFloat(r[r.length - 1]) || 0) })).slice(0, 12);
      if (!vals.length) return '<div class="text-xs font-mono opacity-75">Need at least 1 data row for chart.</div>';
      const maxV = Math.max(1, ...vals.map(v => v.val));
      const w = 520, h = 210, bw = Math.max(16, Math.floor((w - 60) / Math.max(1, vals.length)) - 8);
      const bars = vals.map((v, i) => {
        const bh = Math.max(2, Math.round((v.val / maxV) * (h - 55)));
        const x = 35 + i * (bw + 8), y = h - 30 - bh;
        return `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="#a3e635" stroke="#000" stroke-width="2"/><text x="${x + bw / 2}" y="${h - 12}" text-anchor="middle" font-size="9" fill="currentColor">${esc(v.label)}</text>`;
      }).join('');
      return `<svg viewBox="0 0 ${w} ${h}" class="w-full max-h-56 bg-black/20 rounded-xl border-2 border-black">${bars}</svg>`;
    }
    return `<div class="overflow-auto max-h-56 border-2 border-black rounded-xl"><table class="w-full text-left text-xs font-mono"><thead class="bg-black/30"><tr>${hdr.map(c => `<th class="p-2 border-b border-black/30 font-black">${esc(c)}</th>`).join('')}</tr></thead><tbody>${body.slice(0, 15).map(r => `<tr class="border-b border-black/15">${hdr.map((_, idx) => `<td class="p-2">${esc(r[idx] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function mountDataTool(tool, container) {
    const id = tool.id;
    const isStats = ['statistics-calculator', 'standard-deviation', 'percentile-calculator'].includes(id);
    const isJson = ['json-studio', 'json-to-csv', 'json-formatter', 'json-validator', 'json-viewer', 'json-schema', 'json-diff'].includes(id);

    const defInput = isStats
      ? '12, 18, 22, 24, 29, 31, 35, 38, 42, 95'
      : id === 'json-diff'
      ? '{"name":"PDFZen","version":2,"features":["pdf","qr"]}'
      : isJson
      ? '[\n  {"month":"Jan","users":120,"revenue":2400},\n  {"month":"Feb","users":185,"revenue":3700},\n  {"month":"Mar","users":260,"revenue":5200}\n]'
      : 'month,users,revenue\nJan,120,2400\nFeb,185,3700\nFeb,185,3700\nMar,260,5200\nApr,,6100';

    mountTextTransformTool(container, {
      inputLabel: isStats ? 'Numeric Dataset' : isJson ? 'JSON Document' : 'Tabular CSV / TSV Data',
      secondaryLabel: id === 'json-diff' ? 'Modified JSON Document' : null,
      defaultSecondary: id === 'json-diff' ? '{"name":"PDFZen","version":3,"features":["pdf","qr","audio"],"offline":true}' : '',
      outputLabel: isStats ? 'Statistical Report' : 'Processed Output',
      defaultInput: defInput,
      actionLabel: `Run ${tool.name}`,
      outputFilename: isJson && id === 'json-to-csv' ? 'converted.csv' : isJson ? 'output.json' : 'processed.csv',
      transformFn: async (txt, txtB) => {
        if (isStats) {
          const nums = String(txt || '').split(/[\s,;]+/).filter(Boolean).map(Number).filter(n => Number.isFinite(n));
          const st = calcStats(nums);
          return JSON.stringify(st, null, 2);
        }
        if (isJson) {
          if (id === 'json-diff') {
            const o1 = JSON.parse(txt || '{}'), o2 = JSON.parse(txtB || '{}');
            const f1 = P.flattenJson(o1), f2 = P.flattenJson(o2);
            const keys = new Set([...Object.keys(f1), ...Object.keys(f2)]);
            const diffs = [];
            keys.forEach(k => {
              if (JSON.stringify(f1[k]) !== JSON.stringify(f2[k])) {
                diffs.push({ key: k, before: f1[k], after: f2[k] });
              }
            });
            const diffText = diffs.length
              ? diffs.map(d => `${d.key}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`).join('\n')
              : 'Identical JSON documents ✓';
            const html = diffs.length
              ? `<div class="space-y-1 text-xs font-mono">${diffs.map(d => `<div class="p-2 rounded border border-black/30 bg-black/15"><b>${esc(d.key)}</b>: <span class="text-amber-400">${esc(JSON.stringify(d.before))}</span> → <span class="text-brand-lime">${esc(JSON.stringify(d.after))}</span></div>`).join('')}</div>`
              : `<div class="text-xs font-mono text-brand-lime">Identical JSON documents ✓</div>`;
            return { text: diffText, html, filename: 'json_diff.txt' };
          }
          if (id === 'json-validator') {
            const parsed = JSON.parse(txt);
            return `VALID JSON ✓\nType: ${Array.isArray(parsed) ? `Array (${parsed.length} items)` : typeof parsed}`;
          }
          const data = JSON.parse(txt || '{}');
          if (id === 'json-to-csv') {
            const arr = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : [{ value: data }]);
            const keys = Array.from(new Set(arr.flatMap(o => (o && typeof o === 'object') ? Object.keys(o) : ['value'])));
            const rows = [keys, ...arr.map(o => keys.map(k => (o && typeof o === 'object' && o[k] !== undefined && typeof o[k] === 'object') ? JSON.stringify(o[k]) : (o && typeof o === 'object' ? (o[k] ?? '') : o)))];
            const csv = P.serializeCsv(rows);
            return { text: csv, html: renderCsvTableAndChart(rows), filename: 'export.csv' };
          }
          if (id === 'json-schema') return JSON.stringify(P.inferJsonSchema(data), null, 2);
          const pretty = JSON.stringify(data, null, 2);
          return { text: pretty, html: `<div class="text-xs font-mono text-brand-lime">Valid JSON parsed (${pretty.length} chars)</div>`, filename: 'formatted.json' };
        }

        const delim = id === 'tsv-to-csv' ? '\t' : ',';
        const rows = P.parseCsv(txt, delim);
        if (!rows.length) return { text: '', html: renderCsvTableAndChart([]), filename: 'empty.csv' };

        if (id === 'csv-studio' || id === 'csv-chart' || id === 'csv-formatter') {
          return { text: P.serializeCsv(rows), html: renderCsvTableAndChart(rows, id === 'csv-chart' ? 'chart' : 'table'), filename: 'studio_export.csv' };
        }
        if (id === 'csv-analyzer') {
          const cols = rows[0] || [];
          const body = rows.slice(1);
          const report = cols.map((c, idx) => {
            const vals = body.map(r => r[idx] || '');
            const nonEmpty = vals.filter(Boolean);
            const numCount = nonEmpty.filter(v => !Number.isNaN(Number(v))).length;
            return `${c}: ${nonEmpty.length}/${body.length} filled (${numCount === nonEmpty.length && nonEmpty.length ? 'Numeric' : 'Text'})`;
          }).join('\n');
          return { text: report, html: renderCsvTableAndChart(rows), filename: 'csv_profile.txt' };
        }
        if (id === 'csv-duplicates' || id === 'csv-cleaner') {
          const seen = new Set();
          const cleaned = rows.filter((r, i) => {
            const trimmed = r.map(c => c.trim());
            if (i === 0) return true;
            const key = JSON.stringify(trimmed);
            if (seen.has(key)) return false;
            seen.add(key); return true;
          }).map(r => r.map(c => c.trim()));
          return { text: P.serializeCsv(cleaned), html: renderCsvTableAndChart(cleaned), filename: 'cleaned.csv' };
        }
        if (id === 'csv-missing') {
          const hdr = rows[0] || [], body = rows.slice(1);
          return hdr.map((h, i) => `${h}: ${body.filter(r => !(r[i] || '').trim()).length} empty cell(s)`).join('\n');
        }
        if (id === 'csv-split-column') {
          const out = rows.map((r, i) => {
            if (i === 0) return [...r, 'part_a', 'part_b'];
            const raw = String(r[0] ?? '');
            const m = raw.match(/[-_\s]/);
            const [p1, p2] = m ? [raw.slice(0, m.index), raw.slice(m.index + 1)] : [raw, ''];
            return [...r, p1, p2];
          });
          return { text: P.serializeCsv(out), html: renderCsvTableAndChart(out), filename: 'split_columns.csv' };
        }
        if (id === 'csv-merge-columns') {
          return P.serializeCsv(rows.map((r, i) => i === 0 ? [...r, 'merged'] : [...r, r.slice(0, 2).join(' ')]));
        }
        if (id === 'csv-sort-filter') {
          const sorted = [rows[0], ...rows.slice(1).sort((a, b) => String(a[0] ?? '').localeCompare(String(b[0] ?? ''), undefined, { numeric: true }))];
          return { text: P.serializeCsv(sorted), html: renderCsvTableAndChart(sorted), filename: 'sorted.csv' };
        }
        if (id === 'csv-to-json') {
          const hdr = rows[0] || [];
          const objs = rows.slice(1).map(r => Object.fromEntries(hdr.map((k, i) => [k, r[i] ?? ''])));
          return { text: JSON.stringify(objs, null, 2), filename: 'converted.json' };
        }
        if (id === 'csv-to-tsv') return { text: P.serializeCsv(rows, '\t'), filename: 'converted.tsv' };
        if (id === 'tsv-to-csv') return { text: P.serializeCsv(rows, ','), filename: 'converted.csv' };
        if (id === 'csv-delimiter-converter') return P.serializeCsv(rows, ';');
        if (id === 'csv-validator') {
          const expected = (rows[0] || []).length;
          const bad = rows.map((r, i) => r.length !== expected ? `Row ${i + 1}: expected ${expected} cols, found ${r.length}` : null).filter(Boolean);
          return bad.length ? bad.join('\n') : `VALID CSV ✓ ${rows.length} uniform rows × ${expected} columns`;
        }
        return P.serializeCsv(rows);
      }
    });
  }

  window.KitDataEngine = { mount: mountDataTool };
})();
