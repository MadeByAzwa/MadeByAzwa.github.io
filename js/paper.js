/* =========================================================
   AZWA — post text on paper
   Shows a post exactly as it was typed: every line break,
   empty line and space stays. Headings, bold, italics and
   links that were pasted in are kept as small marks in the
   text (# Heading, **bold**, *italic*, [text](link)) and
   shown properly here. Never uses HTML from a post.
   ========================================================= */
(function () {
  'use strict';
  const INLINE = /\*\*(?=\S)([^\n]*?\S)\*\*|\*(?=[^\s*])([^*\n]*?[^\s*])\*(?!\*)|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]'])/g;
  function link(href, text) { const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; if (typeof text === 'string') a.textContent = text; else a.appendChild(text); return a; }
  function inline(t) {
    const f = document.createDocumentFragment(); let i = 0, m; const re = new RegExp(INLINE.source, 'g');
    while ((m = re.exec(t))) {
      f.append(t.slice(i, m.index)); i = m.index + m[0].length; let e;
      if (m[1] != null) { e = document.createElement('strong'); e.appendChild(inline(m[1])); } else if (m[2] != null) { e = document.createElement('em'); e.appendChild(inline(m[2])); } else if (m[3] != null) e = link(m[4], inline(m[3])); else e = link(m[5], m[5]);
      f.append(e);
    }
    f.append(t.slice(i)); return f;
  }
  // (a browser drops an empty line at the end of a block, so shut() adds one more)
  // text → page. top: which heading level a "#" becomes (the post's own title is above it)
  function body(text, top) {
    const f = document.createDocumentFragment(), L = String(text || '').replace(/\r\n?/g, '\n').split('\n'); let run = null, empty = false; const shut = () => { if (run && empty) run.append('\n'); run = null; }, line = (n) => { if (!run) { run = document.createElement('div'); run.className = 'paper-text'; f.appendChild(run); } else run.append('\n'); run.appendChild(n); };
    for (const l of L) {
      const h = l.match(/^(#{1,3}) +(\S.*)$/); if (h) { shut(); const e = document.createElement('h' + Math.min(6, (top || 3) + h[1].length - 1)); e.appendChild(inline(h[2])); f.appendChild(e); continue; }
      if (/^ *(---+|\*\*\*+) *$/.test(l)) { shut(); f.appendChild(document.createElement('hr')); continue; } line(inline(l)); empty = l === '';
    } return f;
  }
  const plain = (t) => String(t || '').replace(/^#{1,3} +/gm, '').replace(new RegExp(INLINE.source, 'g'), (m, b, i, a, u, r) => b || i || a || r || m).replace(/^ *---+ *$/gm, '');
  // trims empty lines around the text but leaves everything inside alone
  const tidy = (t, max) => String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/^(?:[ \t]*\n)+|\s+$/g, '').slice(0, max);

  // what was copied from a document or a web page → the same text with its marks
  const BLOCK = /^(P|DIV|H[1-6]|LI|UL|OL|BLOCKQUOTE|PRE|TR|TABLE|SECTION|ARTICLE|HEADER|FOOTER|HR)$/;
  function fromHtml(html) {
    const d = new DOMParser().parseFromString(html, 'text/html'), docs = /docs-internal-guid|urn:schemas-microsoft-com:office/.test(html); d.querySelectorAll('script,style,meta,link,title,button').forEach((e) => e.remove()); let out = '';
    const nl = (n) => { if (!out) return; const has = out.match(/\n*$/)[0].length; if (has < n) out += '\n'.repeat(n - has); }, wrap = (s, m) => s.replace(/[^\n]+/g, (l) => { const q = l.match(/^(\s*)([\s\S]*?)(\s*)$/); return q[2] ? q[1] + m + q[2] + m + q[3] : l; });
    function go(n, st) {
      if (n.nodeType === 3) { let t = n.nodeValue; if (!st.pre) t = t.replace(/[ \t\r\n]+/g, ' '); if (!st.pre && /(^|\n)$/.test(out)) t = t.replace(/^ /, ''); out += t; return; } if (n.nodeType !== 1) return; const g = n.tagName, css = n.style || {}; if (g === 'BR') { out += '\n'; return; } if (g === 'HR') { nl(2); out += '---'; nl(2); return; }
      const w = css.fontWeight, bold = w ? w === 'bold' || +w >= 600 : /^(B|STRONG)$/.test(g), ital = css.fontStyle ? css.fontStyle === 'italic' : /^(I|EM)$/.test(g), head = /^H[1-6]$/.test(g), blk = BLOCK.test(g), s2 = Object.assign({}, st, { pre: st.pre || g === 'PRE' || /pre/.test(css.whiteSpace || '') && !blk }); if (blk) nl(g === 'LI' || (docs && !head) || /^(DIV|TR|UL|OL)$/.test(g) ? 1 : 2);
      const at = out.length; if (head) { out += '#'.repeat(Math.min(3, Math.max(1, +g[1] - (st.min - 1)))) + ' '; s2.head = s2.bold = true; } if (g === 'LI') out += '  '.repeat(Math.max(0, st.deep - 1)) + (n.parentNode.tagName === 'OL' ? ([...n.parentNode.children].filter((c) => c.tagName === 'LI').indexOf(n) + (n.parentNode.start || 1)) + '. ' : '• '); if (/^(UL|OL)$/.test(g)) s2.deep = st.deep + 1; if (bold) s2.bold = true; if (ital) s2.ital = true;
      const from = out.length, before = out; for (const c of n.childNodes) go(c, s2); let mine = out.slice(from); if (!blk || g === 'P') { if (bold && !st.bold) mine = wrap(mine, '**'); if (ital && !st.ital) mine = wrap(mine, '*'); } if (g === 'A' && /^https?:/.test(n.getAttribute('href') || '') && mine.trim() && !st.head) { const u = n.getAttribute('href').replace(/\)/g, '%29'); mine = mine.trim() === u ? mine : '[' + mine.trim().replace(/[\[\]\n]/g, ' ') + '](' + u + ')'; } out = before + mine; if (head) out = out.slice(0, at) + out.slice(at).replace(/\n+/g, ' ').trimEnd(); if (blk) nl(g === 'LI' || (docs && !head) || /^(DIV|TR|UL|OL)$/.test(g) ? 1 : 2);
    }
    const heads = [...d.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((e) => +e.tagName[1]); go(d.body, { bold: false, ital: false, pre: false, deep: 0, min: heads.length ? Math.min(...heads) : 1, head: false }); return tidy(out, 1e6);
  }
  // paste into a text box and keep the structure
  function keepPaste(box) {
    box.addEventListener('paste', (e) => {
      const html = e.clipboardData && e.clipboardData.getData('text/html'), text = e.clipboardData && e.clipboardData.getData('text/plain'); if (!html || !/<(h[1-6]|b|strong|i|em|a|li|hr)\b|font-weight:\s*(bold|[6-9]00)|font-style:\s*italic/i.test(html)) return; let t = ''; try { t = fromHtml(html); } catch (x) { return; } const bare = (s) => plain(s).replace(/[^\p{L}\p{N}]/gu, '').length; if (!t || (text && bare(t) < bare(text) * .9)) return; // never lose words
      e.preventDefault(); if (!document.execCommand('insertText', false, t)) { box.setRangeText(t, box.selectionStart, box.selectionEnd, 'end'); box.dispatchEvent(new Event('input', { bubbles: true })); }
    });
  }
  window.AzwaPaper = { body, plain, tidy, fromHtml, keepPaste };
})();
