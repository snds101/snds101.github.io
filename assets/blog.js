function escapeHtml(str){
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function inlineMd(str){
  str = escapeHtml(str);
  str = str.replace(/`([^`]+)`/g, '<code>$1</code>');
  str = str.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  str = str.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  str = str.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, text, href) =>
    href.startsWith('#')
      ? `<a href="${href}">${text}</a>`
      : `<a href="${href}" target="_blank" rel="noopener">${text}</a>`);
  return str;
}

function slugify(str){
  return str.toLowerCase().replace(/[^\w\- ]/g, '').trim().replace(/ /g, '-');
}

function isTableRow(line){
  return /^\s*\|.*\|\s*$/.test(line);
}

function splitRow(line){
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
}

function isBlockStart(lines, i){
  const l = lines[i];
  return /^#{1,4}\s+/.test(l) || /^[-*]\s+/.test(l) || /^\d+\.\s+/.test(l) ||
    l.trim().startsWith('```') ||
    (isTableRow(l) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1]));
}

function renderMarkdown(md){
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  let html = '';
  let i = 0;
  let inCode = false;
  let codeBuf = [];

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      if (!inCode) { inCode = true; codeBuf = []; i++; continue; }
      inCode = false;
      html += '<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>';
      i++; continue;
    }
    if (inCode) { codeBuf.push(line); i++; continue; }

    if (/^#{1,4}\s+/.test(line)) {
      const level = Math.min(line.match(/^#+/)[0].length + 1, 4);
      const text = line.replace(/^#{1,4}\s+/, '');
      const num = text.match(/^(\d+(?:\.\d+)*\.?)\s+(.*)$/);
      html += num
        ? `<h${level} id="${slugify(text)}" class="numbered"><span class="sec-num">${num[1].replace(/\.$/, '')}</span>${inlineMd(num[2])}</h${level}>`
        : `<h${level} id="${slugify(text)}">${inlineMd(text)}</h${level}>`;
      i++; continue;
    }

    if (isTableRow(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
      const head = splitRow(line).map(c => `<th>${inlineMd(c)}</th>`).join('');
      i += 2;
      const rows = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push('<tr>' + splitRow(lines[i]).map(c => `<td>${inlineMd(c)}</td>`).join('') + '</tr>');
        i++;
      }
      html += `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${inlineMd(lines[i].replace(/^\d+\.\s+/, ''))}</li>`);
        i++;
      }
      html += `<ol>${items.join('')}</ol>`;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(`<li>${inlineMd(lines[i].replace(/^[-*]\s+/, ''))}</li>`);
        i++;
      }
      html += `<ul>${items.join('')}</ul>`;
      continue;
    }

    if (line.trim() === '') { i++; continue; }

    const para = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !isBlockStart(lines, i)
    ) {
      para.push(lines[i]);
      i++;
    }
    html += `<p>${inlineMd(para.join(' '))}</p>`;
  }

  return html;
}

function formatDate(iso){
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}
