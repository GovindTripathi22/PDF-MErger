/**
 * PDFZen Shared PDF/DOCX Layout Reconstruction & Offline HTML Export Helpers.
 * Pure, dependency-free UMD module (browser global `window.KitPdfTextLayout` + Node `module.exports`).
 * Never emits external URLs/CDNs or unsanitized HTML.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KitPdfTextLayout = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  function escapeHtmlSafe(str) {
    return String(str ?? '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function unescapeXmlEntities(str) {
    return String(str ?? '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => {
        const cp = parseInt(n, 10);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
      })
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => {
        const cp = parseInt(h, 16);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
      })
      .replace(/&amp;/g, '&');
  }

  function getItemMetrics(item) {
    const tr = Array.isArray(item && item.transform) ? item.transform : [10, 0, 0, 10, 0, 0];
    const scaleX = Math.hypot(tr[0] || 0, tr[1] || 0);
    const scaleY = Math.hypot(tr[2] || 0, tr[3] || 0);
    const fontH = Math.abs(item && item.height ? item.height : (scaleY || scaleX || 10)) || 10;
    const x = Number.isFinite(tr[4]) ? tr[4] : 0;
    const y = Number.isFinite(tr[5]) ? tr[5] : 0;
    const str = String((item && item.str) ?? '');
    const rawW = Number.isFinite(item && item.width) ? Math.abs(item.width) : 0;
    const estW = rawW > 0 ? rawW : (str.length * fontH * 0.5);
    return {
      str,
      x,
      y,
      w: estW,
      h: fontH,
      hasEOL: Boolean(item && item.hasEOL),
      fontName: String((item && item.fontName) || '')
    };
  }

  function isLikelyMonospace(fontName, styles) {
    if (!fontName) return false;
    const lower = String(fontName).toLowerCase();
    if (/mono|courier|consolas|menlo|fira.?code|jetbrains|source.?code|inconsolata|dejavu.?sans.?mono|lucida.?console/.test(lower)) {
      return true;
    }
    if (styles && styles[fontName] && styles[fontName].fontFamily) {
      return /mono|courier|consolas/i.test(String(styles[fontName].fontFamily));
    }
    return false;
  }

  function median(nums) {
    if (!nums.length) return 10;
    const sorted = nums.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  }

  function looksLikeCodeLine(text) {
    const t = text.trim();
    if (!t) return false;
    if (/^(const|let|var|function|class|import|export|return|if|for|while|switch|def|async|await|public|private|#include|SELECT|INSERT|UPDATE|DELETE|CREATE)\b/.test(t)) return true;
    if (/[{};=>]$/.test(t) && /[()[\]{}=<>:]/.test(t)) return true;
    if (/^(\/\/|\/\*|\*\/|#\!|\$\s+|>\s+npm|>\s+node|git\s+|curl\s+)/.test(t)) return true;
    if (/^<\/?[a-zA-Z][\w:-]*(\s+[^>]*)?>$/.test(t)) return true;
    return false;
  }

  /**
   * Reconstruct reading-order lines & semantic blocks from PDF.js textContent.items.
   * Prevents mid-word splitting (e.g. "i mage" -> "image"), preserves EOL/paragraph breaks,
   * detects headings by median body height, lists, code blocks, and aligned tabular rows.
   */
  function reconstructPdfPageLayout(rawItems, options = {}) {
    const styles = options.styles || null;
    const items = (Array.isArray(rawItems) ? rawItems : [])
      .map(getItemMetrics)
      .filter(it => it.str.length > 0 || it.hasEOL);

    const nonBlankItems = items.filter(it => it.str.trim().length > 0);
    if (!nonBlankItems.length) {
      return { lines: [], blocks: [], medianHeight: 0, hasText: false };
    }

    // Weight median font size by character count so headings/captions don't skew body height
    const weightedHeights = [];
    for (const it of nonBlankItems) {
      const weight = Math.max(1, Math.min(20, it.str.trim().length));
      for (let w = 0; w < weight; w++) weightedHeights.push(it.h);
    }
    const medianH = options.medianHeight > 0 ? options.medianHeight : median(weightedHeights);

    // Group items into visual lines by Y baseline proximity (top-to-bottom in PDF space = descending Y)
    const sortedForBucket = items
      .filter(it => it.str.trim().length > 0)
      .sort((a, b) => (b.y - a.y) || (a.x - b.x));

    const lineBuckets = [];
    for (const it of sortedForBucket) {
      let matched = null;
      for (let i = lineBuckets.length - 1; i >= 0; i--) {
        const bk = lineBuckets[i];
        const tol = Math.max(2.0, Math.min(bk.refH, it.h) * 0.45);
        if (Math.abs(bk.y - it.y) <= tol) {
          matched = bk;
          break;
        }
        // Early break since sorted descending by y
        if (bk.y - it.y > Math.max(bk.refH, it.h, medianH) * 1.5) break;
      }
      if (!matched) {
        matched = { y: it.y, refH: it.h, maxH: it.h, minX: it.x, items: [] };
        lineBuckets.push(matched);
      } else {
        if (it.h > matched.maxH) matched.maxH = it.h;
        if (it.x < matched.minX) matched.minX = it.x;
        // Smooth running average Y baseline
        matched.y = (matched.y * matched.items.length + it.y) / (matched.items.length + 1);
      }
      matched.items.push(it);
    }

    lineBuckets.sort((a, b) => b.y - a.y);

    // Build clean lines avoiding bogus intra-word spaces (gap-aware joining)
    const lines = [];
    for (const bk of lineBuckets) {
      bk.items.sort((a, b) => a.x - b.x);
      let text = '';
      let prevEnd = null;
      let prevStr = '';
      let prevH = bk.refH;
      let monoChars = 0;
      let totalChars = 0;
      let tabCount = 0;
      const cells = [];
      let curCell = '';

      for (const it of bk.items) {
        const piece = it.str;
        const trimmedLen = piece.trim().length;
        if (trimmedLen > 0) {
          totalChars += trimmedLen;
          if (isLikelyMonospace(it.fontName, styles)) monoChars += trimmedLen;
        }

        if (prevEnd === null) {
          text += piece;
          curCell += piece;
        } else {
          const gap = it.x - prevEnd;
          const refSize = Math.max(6, Math.min(prevH, it.h));
          const prevEndsSpace = /\s$/.test(prevStr);
          const nextStartsSpace = /^\s/.test(piece);
          const tabThreshold = Math.max(14, refSize * 1.65);
          // Require a meaningful horizontal gap before inserting a space — fixes broken mid-word glyphs like "i mage"
          const spaceThreshold = Math.max(1.1, refSize * 0.19);

          if (gap > tabThreshold) {
            text = text.replace(/[ \t]+$/, '') + '\t' + piece.replace(/^[ \t]+/, '');
            cells.push(curCell.trim());
            curCell = piece.trimStart();
            tabCount++;
          } else if (prevEndsSpace || nextStartsSpace) {
            // Preserve intentional space from PDF.js, collapsing double spaces
            const joined = (prevEndsSpace ? text : text) + (prevEndsSpace && nextStartsSpace ? piece.trimStart() : piece);
            text = joined;
            curCell += (prevEndsSpace && nextStartsSpace ? piece.trimStart() : piece);
          } else if (gap > spaceThreshold) {
            // Never split a punctuation mark off its preceding word
            const startsPunct = /^[,.;:!?%)\]}>]/.test(piece);
            const endsOpenPunct = /[(\[{<"'/\\-]$/.test(prevStr);
            if (!startsPunct && !endsOpenPunct) {
              text += ' ' + piece;
              curCell += ' ' + piece;
            } else {
              text += piece;
              curCell += piece;
            }
          } else {
            // Tight kerning / sub-character span inside the same word
            text += piece;
            curCell += piece;
          }
        }
        prevEnd = it.x + it.w;
        prevStr = piece;
        prevH = it.h;
      }

      if (curCell.trim() || cells.length) cells.push(curCell.trim());
      // Clean trailing/leading spaces while preserving leading tabs if any
      const cleaned = text.replace(/[ ]{2,}/g, ' ').replace(/[ ]+\t/g, '\t').replace(/\t[ ]+/g, '\t').trim();
      if (!cleaned) continue;

      lines.push({
        text: cleaned,
        y: bk.y,
        x: bk.minX,
        maxH: bk.maxH,
        isMono: totalChars > 0 && monoChars / totalChars >= 0.6,
        tabCount,
        cells: tabCount > 0 ? cells : [cleaned]
      });
    }

    if (!lines.length) {
      return { lines: [], blocks: [], medianHeight: medianH, hasText: false };
    }

    // Group lines into semantic blocks: h1/h2/h3, table, ul, ol, pre, p
    const leftMargin = Math.min(...lines.map(l => l.x));
    const blocks = [];
    let i = 0;

    while (i < lines.length) {
      const ln = lines[i];
      const next = lines[i + 1];
      const prev = i > 0 ? lines[i - 1] : null;
      const gapFromPrev = prev ? Math.abs(prev.y - ln.y) : 0;

      // 1. Heading detection based on font height ratio
      const ratio = ln.maxH / (medianH || 10);
      const isShortEnough = ln.text.length <= 160 && ln.tabCount === 0;
      const isPureNum = /^\d+(\.\d+)?$/.test(ln.text);
      if (isShortEnough && !isPureNum && ratio >= 1.16) {
        // Merge wrapped multi-line headings with very similar height and tight line spacing
        let headingText = ln.text;
        while (
          i + 1 < lines.length &&
          lines[i + 1].tabCount === 0 &&
          Math.abs(lines[i + 1].maxH - ln.maxH) <= Math.max(1.2, ln.maxH * 0.12) &&
          Math.abs(lines[i].y - lines[i + 1].y) <= ln.maxH * 1.65 &&
          (headingText.length + lines[i + 1].text.length) <= 180
        ) {
          i++;
          headingText = joinWrappedLines(headingText, lines[i].text);
        }
        const level = ratio >= 1.55 ? 1 : (ratio >= 1.3 ? 2 : 3);
        blocks.push({ type: `h${level}`, text: headingText });
        i++;
        continue;
      }

      // 2. Table detection: >= 2 consecutive lines sharing >= 2 columns
      if (ln.tabCount >= 1 && ln.cells.length >= 2) {
        const rows = [ln.cells];
        while (
          i + 1 < lines.length &&
          lines[i + 1].tabCount >= 1 &&
          Math.abs(lines[i].y - lines[i + 1].y) <= Math.max(medianH, ln.maxH) * 2.6
        ) {
          i++;
          rows.push(lines[i].cells);
        }
        if (rows.length >= 2) {
          const maxCols = Math.max(...rows.map(r => r.length));
          const normRows = rows.map(r => {
            const copy = r.slice();
            while (copy.length < maxCols) copy.push('');
            return copy;
          });
          blocks.push({ type: 'table', rows: normRows });
          i++;
          continue;
        }
        // Single tab-separated line — render as clean preformatted/spaced line rather than bogus 1-row table
        blocks.push({ type: 'p', text: ln.cells.filter(Boolean).join(' — ') });
        i++;
        continue;
      }

      // 3. Unordered / Ordered list items
      const ulMatch = ln.text.match(/^(?:[-•*▪◦▸‣–]|o(?=\s{2,}))\s+(.+)$/);
      const olMatch = ln.text.match(/^(\d{1,3})[.)]\s+(.+)$/);
      if (ulMatch || olMatch) {
        const ordered = Boolean(olMatch);
        const listItems = [];
        while (i < lines.length) {
          const cur = lines[i];
          const m = ordered
            ? cur.text.match(/^(\d{1,3})[.)]\s+(.+)$/)
            : cur.text.match(/^(?:[-•*▪◦▸‣–])\s+(.+)$/);
          if (!m) break;
          let itemTxt = ordered ? m[2] : m[1];
          // Collect wrapped continuation line belonging to the same list item
          while (
            i + 1 < lines.length &&
            !(lines[i + 1].text.match(/^(?:[-•*▪◦▸‣–])\s+/) || lines[i + 1].text.match(/^\d{1,3}[.)]\s+/)) &&
            lines[i + 1].maxH / (medianH || 10) < 1.16 &&
            lines[i + 1].tabCount === 0 &&
            Math.abs(lines[i].y - lines[i + 1].y) <= medianH * 1.65 &&
            lines[i + 1].x >= cur.x - 4
          ) {
            i++;
            itemTxt = joinWrappedLines(itemTxt, lines[i].text);
          }
          listItems.push(itemTxt);
          const nextLn = lines[i + 1];
          if (!nextLn || Math.abs(lines[i].y - nextLn.y) > medianH * 2.4) {
            i++;
            break;
          }
          i++;
        }
        blocks.push({ type: ordered ? 'ol' : 'ul', items: listItems });
        continue;
      }

      // 4. Code block detection (monospace fonts or code syntax lines)
      if (ln.isMono || looksLikeCodeLine(ln.text)) {
        const codeLines = [ln.text.replace(/\t/g, '  ')];
        while (
          i + 1 < lines.length &&
          Math.abs(lines[i].y - lines[i + 1].y) <= Math.max(medianH, ln.maxH) * 2.1 &&
          (lines[i + 1].isMono || looksLikeCodeLine(lines[i + 1].text) || (codeLines.length > 0 && lines[i + 1].x - leftMargin > 12))
        ) {
          i++;
          const indent = Math.max(0, Math.min(16, Math.round((lines[i].x - leftMargin) / 6)));
          codeLines.push(' '.repeat(indent) + lines[i].text.replace(/\t/g, '  '));
        }
        blocks.push({ type: 'pre', text: codeLines.join('\n') });
        i++;
        continue;
      }

      // 5. Normal prose paragraph merging
      let paraText = ln.text;
      while (i + 1 < lines.length) {
        const cur = lines[i];
        const nxt = lines[i + 1];
        const vGap = Math.abs(cur.y - nxt.y);
        const nxtRatio = nxt.maxH / (medianH || 10);
        const isNextBreak =
          vGap > Math.max(medianH, cur.maxH) * 1.85 ||
          nxtRatio >= 1.16 ||
          nxt.tabCount >= 1 ||
          nxt.isMono ||
          looksLikeCodeLine(nxt.text) ||
          /^(?:[-•*▪◦▸‣–]|\d{1,3}[.)])\s+/.test(nxt.text) ||
          (gapFromPrev > 0 && nxt.x - leftMargin > medianH * 2.2 && /[.!?:]$/.test(cur.text));
        if (isNextBreak) break;
        i++;
        paraText = joinWrappedLines(paraText, nxt.text);
      }
      blocks.push({ type: 'p', text: paraText });
      i++;
    }

    return { lines, blocks, medianHeight: medianH, hasText: true };
  }

  function joinWrappedLines(prev, next) {
    const a = String(prev || '').trimEnd();
    const b = String(next || '').trimStart();
    if (!a) return b;
    if (!b) return a;
    // De-hyphenate wrapped English words like "docu-" + "ment" -> "document"
    if (/[a-zA-Z]-$/.test(a) && /^[a-z]/.test(b)) {
      return a.slice(0, -1) + b;
    }
    return `${a} ${b}`;
  }

  function layoutToPlainText(blocks) {
    if (!Array.isArray(blocks) || !blocks.length) return '';
    return blocks.map(blk => {
      if (blk.type === 'h1' || blk.type === 'h2' || blk.type === 'h3') {
        const prefix = blk.type === 'h1' ? '# ' : (blk.type === 'h2' ? '## ' : '### ');
        return prefix + blk.text;
      }
      if (blk.type === 'ul') return blk.items.map(it => `- ${it}`).join('\n');
      if (blk.type === 'ol') return blk.items.map((it, idx) => `${idx + 1}. ${it}`).join('\n');
      if (blk.type === 'pre') return blk.text;
      if (blk.type === 'table') return blk.rows.map(r => r.join('\t')).join('\n');
      return blk.text;
    }).join('\n\n');
  }

  function layoutToHtml(blocks, escFn) {
    const esc = typeof escFn === 'function' ? escFn : escapeHtmlSafe;
    if (!Array.isArray(blocks) || !blocks.length) return '';
    return blocks.map(blk => {
      if (blk.type === 'h1') return `<h2>${esc(blk.text)}</h2>`;
      if (blk.type === 'h2') return `<h3>${esc(blk.text)}</h3>`;
      if (blk.type === 'h3') return `<h4>${esc(blk.text)}</h4>`;
      if (blk.type === 'ul') return `<ul>${blk.items.map(it => `<li>${esc(it)}</li>`).join('')}</ul>`;
      if (blk.type === 'ol') return `<ol>${blk.items.map(it => `<li>${esc(it)}</li>`).join('')}</ol>`;
      if (blk.type === 'pre') return `<pre><code>${esc(blk.text)}</code></pre>`;
      if (blk.type === 'table') {
        const [hdr, ...body] = blk.rows;
        const thead = hdr ? `<thead><tr>${hdr.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>` : '';
        const tbody = body.length
          ? `<tbody>${body.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`
          : '';
        return `<div class="table-wrap"><table>${thead}${tbody}</table></div>`;
      }
      return `<p>${esc(blk.text)}</p>`;
    }).join('\n');
  }

  /**
   * Extract structured DOCX blocks (headings, list items, tables, paragraphs) from word/document.xml.
   */
  function extractDocxBlocks(docXml) {
    if (!docXml || typeof docXml !== 'string') return [];
    const blocks = [];

    const extractParaText = (inner) => {
      const tokenRegex = /<w:t(?:\s+[^>]*)?>(.*?)<\/w:t>|<w:tab(?:\s+[^>]*)?\/>|<w:br(?:\s+[^>]*)?\/>|<w:cr(?:\s+[^>]*)?\/>/gs;
      let m;
      let out = '';
      while ((m = tokenRegex.exec(inner)) !== null) {
        if (m[0].startsWith('<w:tab')) out += '\t';
        else if (m[0].startsWith('<w:br') || m[0].startsWith('<w:cr')) out += '\n';
        else if (m[1] !== undefined) out += unescapeXmlEntities(m[1]);
      }
      return out.trim();
    };

    const parseParagraph = (pInner) => {
      const text = extractParaText(pInner);
      if (!text) return null;
      const styleMatch = pInner.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/i);
      const styleVal = styleMatch ? styleMatch[1] : '';
      const hMatch = styleVal.match(/^(?:Heading|heading|Title|Subtitle)\s*(\d)?/i);
      if (hMatch) {
        if (/^Title$/i.test(styleVal)) return { type: 'h1', text };
        if (/^Subtitle$/i.test(styleVal)) return { type: 'h2', text };
        const lvl = Math.min(3, Math.max(1, parseInt(hMatch[1] || '1', 10)));
        return { type: `h${lvl}`, text };
      }
      if (/<w:numPr\b/i.test(pInner)) {
        return { type: 'li', text };
      }
      return { type: 'p', text };
    };

    // Match top-level tables and paragraphs in document order
    const topRegex = /<w:tbl(?:\s+[^>]*)?>[\s\S]*?<\/w:tbl>|<w:p(?:\s+[^>]*)?>[\s\S]*?<\/w:p>/g;
    let m;
    let pendingList = null;

    const flushList = () => {
      if (pendingList && pendingList.length) {
        blocks.push({ type: 'ul', items: pendingList });
      }
      pendingList = null;
    };

    while ((m = topRegex.exec(docXml)) !== null) {
      const chunk = m[0];
      if (chunk.startsWith('<w:tbl')) {
        flushList();
        const rows = [];
        const trRe = /<w:tr(?:\s+[^>]*)?>([\s\S]*?)<\/w:tr>/g;
        let trM;
        while ((trM = trRe.exec(chunk)) !== null) {
          const cells = [];
          const tcRe = /<w:tc(?:\s+[^>]*)?>([\s\S]*?)<\/w:tc>/g;
          let tcM;
          while ((tcM = tcRe.exec(trM[1])) !== null) {
            const cellParts = [];
            const cpRe = /<w:p(?:\s+[^>]*)?>([\s\S]*?)<\/w:p>/g;
            let cpM;
            while ((cpM = cpRe.exec(tcM[1])) !== null) {
              const t = extractParaText(cpM[1]);
              if (t) cellParts.push(t);
            }
            cells.push(cellParts.join(' '));
          }
          if (cells.length) rows.push(cells);
        }
        if (rows.length) blocks.push({ type: 'table', rows });
      } else {
        const inner = chunk.replace(/^<w:p(?:\s+[^>]*)?>/, '').replace(/<\/w:p>$/, '');
        const parsed = parseParagraph(inner);
        if (!parsed) continue;
        if (parsed.type === 'li') {
          if (!pendingList) pendingList = [];
          pendingList.push(parsed.text);
        } else {
          flushList();
          blocks.push(parsed);
        }
      }
    }
    flushList();
    return blocks;
  }

  /**
   * Build a completely self-contained, offline, responsive, print-friendly HTML document.
   * ZERO external fonts, scripts, stylesheets, or remote tracking requests.
   */
  function buildStandaloneHtmlDoc(options = {}) {
    const title = escapeHtmlSafe(options.title || 'PDFZen Export');
    const subtitle = options.subtitle ? escapeHtmlSafe(options.subtitle) : '';
    const notice = options.notice ? escapeHtmlSafe(options.notice) : '';
    const bodyHtml = String(options.bodyHtml || '');
    const extraCss = String(options.extraCss || '');
    const darkDeck = Boolean(options.darkDeck);

    const baseCss = darkDeck ? `
    :root { --bg: #0f172a; --surface: #1e293b; --fg: #f8fafc; --muted: #94a3b8; --border: #334155; --accent: #a3e635; --code-bg: #020617; }
    ` : `
    :root { --bg: #f8f7f4; --surface: #ffffff; --fg: #0f172a; --muted: #475569; --border: #cbd5e1; --accent: #0f172a; --code-bg: #f1f5f9; }
    @media (prefers-color-scheme: dark) {
      :root { --bg: #0b0f17; --surface: #111827; --fg: #f1f5f9; --muted: #94a3b8; --border: #334155; --accent: #e2e8f0; --code-bg: #020617; }
    }
    `;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${title}</title>
  <style>
    ${baseCss}
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 16px 48px;
      background: var(--bg);
      color: var(--fg);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 16px;
      line-height: 1.65;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .doc-shell { max-width: 860px; margin: 0 auto; }
    .doc-header { margin-bottom: 24px; padding-bottom: 14px; border-bottom: 2px solid var(--border); }
    .doc-header h1 { margin: 0; font-size: clamp(1.5rem, 3.2vw, 2.15rem); line-height: 1.2; letter-spacing: -0.02em; }
    .doc-subtitle { margin: 6px 0 0; font-size: 0.875rem; color: var(--muted); }
    .doc-notice {
      margin: 0 0 20px;
      padding: 12px 14px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      font-size: 0.875rem;
      color: var(--muted);
    }
    .pdf-page, .doc-card, .slide {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px 28px;
      margin-bottom: 20px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    }
    .page-label {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      margin: 0 0 14px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border);
    }
    h1, h2, h3, h4, h5, h6 { line-height: 1.3; margin: 1.25em 0 0.5em; }
    .pdf-page > h2:first-of-type, .doc-card > h2:first-child { margin-top: 0; }
    h2 { font-size: 1.35rem; }
    h3 { font-size: 1.15rem; }
    h4 { font-size: 1rem; }
    p { margin: 0 0 0.9em; }
    p:last-child { margin-bottom: 0; }
    ul, ol { margin: 0 0 1em; padding-left: 1.5em; }
    li { margin-bottom: 0.35em; }
    blockquote { margin: 0 0 1em; padding: 8px 14px; border-left: 4px solid var(--border); color: var(--muted); background: var(--code-bg); border-radius: 0 6px 6px 0; }
    pre {
      margin: 0 0 1em;
      padding: 14px 16px;
      border-radius: 8px;
      background: var(--code-bg);
      border: 1px solid var(--border);
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
      font-size: 0.85rem;
      line-height: 1.5;
      white-space: pre;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
      font-size: 0.88em;
      background: var(--code-bg);
      padding: 1px 5px;
      border-radius: 4px;
    }
    pre code { background: transparent; padding: 0; border-radius: 0; }
    .table-wrap { overflow-x: auto; margin: 0 0 1em; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { border: 1px solid var(--border); padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: var(--code-bg); font-weight: 700; }
    hr { border: 0; border-top: 1px solid var(--border); margin: 1.5em 0; }
    img { max-width: 100%; height: auto; display: block; border-radius: 6px; }
    a { color: #0284c7; text-decoration: underline; }
    @media (max-width: 600px) {
      body { padding: 16px 10px 32px; font-size: 15px; }
      .pdf-page, .doc-card, .slide { padding: 16px; border-radius: 8px; }
    }
    @media print {
      :root { --bg: #ffffff; --surface: #ffffff; --fg: #000000; --muted: #333333; --border: #999999; --code-bg: #f3f4f6; }
      body { padding: 0; background: #ffffff; color: #000000; font-size: 11pt; }
      .doc-shell { max-width: none; }
      .pdf-page, .doc-card, .slide { border: 0; box-shadow: none; padding: 0; margin: 0 0 16px; page-break-after: always; break-after: page; }
      .pdf-page:last-child, .slide:last-child { page-break-after: auto; break-after: auto; }
      .doc-notice { display: none; }
    }
    ${extraCss}
  </style>
</head>
<body>
  <main class="doc-shell">
    <header class="doc-header">
      <h1>${title}</h1>
      ${subtitle ? `<p class="doc-subtitle">${subtitle}</p>` : ''}
    </header>
    ${notice ? `<aside class="doc-notice">${notice}</aside>` : ''}
    ${bodyHtml}
  </main>
</body>
</html>`;
  }

  /**
   * Estimate peak uncompressed canvas memory across pages to guard against OOM crashes.
   */
  function estimateCanvasMemory(pageCount, widthPx, heightPx) {
    const pages = Math.max(0, Number(pageCount) || 0);
    const w = Math.max(0, Number(widthPx) || 0);
    const h = Math.max(0, Number(heightPx) || 0);
    const perPageBytes = w * h * 4;
    const totalPixels = pages * w * h;
    const totalSequentialBytes = perPageBytes * 2; // active canvas + encoded copy
    const totalRetainedBytes = perPageBytes * pages;
    return {
      perPageBytes,
      totalPixels,
      totalSequentialBytes,
      totalRetainedBytes,
      warn: perPageBytes > 64 * 1024 * 1024 || pages > 150 || totalPixels > 250_000_000,
      tooLarge: perPageBytes > 256 * 1024 * 1024
    };
  }

  return {
    escapeHtmlSafe,
    unescapeXmlEntities,
    reconstructPdfPageLayout,
    layoutToPlainText,
    layoutToHtml,
    extractDocxBlocks,
    buildStandaloneHtmlDoc,
    estimateCanvasMemory
  };
});
