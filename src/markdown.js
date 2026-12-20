function inlineMd(s) {
    let out = esc(s).replace(/&lt;br\s*\/?&gt;/gi, '<br>');
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return out;
  }

  function renderMd(md) {
    if (!md) return '';
    const lines = md.replace(/\r\n/g, '\n').split('\n').map(l=>l.replace(/^\s+(?=\d+\.\s)/,''));
    const tableAt = k => lines[k].includes('|') && k + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[k+1]);
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }

      // Headings
      if (line.startsWith('#### ')) { out.push(`<h4>${inlineMd(line.slice(5))}</h4>`); i++; continue; }
      if (line.startsWith('### ')) { out.push(`<h3>${inlineMd(line.slice(4))}</h3>`); i++; continue; }

      // Blockquote tip box
      if (line.startsWith('> ')) {
        const buf = [];
        while (i < lines.length && lines[i].startsWith('> ')) {
          buf.push(inlineMd(lines[i].slice(2)));
          i++;
        }
        out.push(`<div class="tip">${buf.join('<br>')}</div>`);
        continue;
      }

      // Pipe table
      if (tableAt(i)) {
        const parseRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const head = parseRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        out.push(`<div class="tbl"><table><thead><tr>${head.map(h => `<th>${inlineMd(h)}</th>`).join('')}</tr></thead><tbody>${
          rows.map(r => `<tr>${head.map((_, idx) => `<td>${inlineMd(r[idx] || '')}</td>`).join('')}</tr>`).join('')
        }</tbody></table></div>`);
        continue;
      }

      // Unordered list (supports 1 level of nesting via '  - ')
      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          const m = lines[i].match(/^(\s*)[-*]\s+(.*)$/);
          const indent = m[1].length;
          if (indent >= 2 && items.length) {
            items[items.length - 1].sub.push(m[2]);
          } else {
            items.push({ text: m[2], sub: [] });
          }
          i++;
        }
        out.push(`<ul>${items.map(it =>
          `<li>${inlineMd(it.text)}${it.sub.length ? `<ul>${it.sub.map(s => `<li>${inlineMd(s)}</li>`).join('')}</ul>` : ''}</li>`
        ).join('')}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\d+\.\s+/, ''));
          i++;
        }
        out.push(`<ol>${items.map(it => `<li>${inlineMd(it)}</li>`).join('')}</ol>`);
        continue;
      }

      // Paragraph
      const p = [];
      while (i < lines.length && lines[i].trim() && !/^#{3,4} /.test(lines[i]) && !lines[i].startsWith('> ') && !/^\s*[-*]\s+/.test(lines[i]) && !/^\d+\.\s+/.test(lines[i]) && !tableAt(i)) {
        p.push(inlineMd(lines[i]));
        i++;
      }
      out.push(`<p>${p.join('<br>')}</p>`);
    }
    return out.join('\n');
  }
