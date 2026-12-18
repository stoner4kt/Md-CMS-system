/**
 * parser.js — a lightweight, dependency-free Markdown parser plus readers for
 * the TradePro (Md-CMS) schema files.
 *
 * The module exposes:
 *   renderMarkdown(md)        -> HTML string for arbitrary Markdown prose
 *   renderInline(text)        -> HTML string for a single inline span
 *   parseSiteSchema(md)       -> { metadata, theme, darkTheme, navigation, navCta, footer, footerLinks }
 *   parsePagesSchema(md)      -> [ page, ... ]
 *
 * It implements a pragmatic CommonMark-flavoured subset:
 *   ATX headings, fenced code blocks, blockquotes, bullet/ordered (nested)
 *   lists, pipe tables, thematic breaks, paragraphs, and inline emphasis,
 *   strong, strikethrough, code spans, links, images, autolinks, `<br>` and
 *   backslash escapes.
 */

/* ------------------------------------------------------------------ */
/* Escape helpers and URL sanitising                                   */
/* ------------------------------------------------------------------ */

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ESC_MAP[c]);
}

function safeUrl(url) {
  const t = String(url).trim();
  if (/^(?:javascript|vbscript|data):/i.test(t)) return '#';
  return t;
}

/* ------------------------------------------------------------------ */
/* Inline parsing                                                      */
/* ------------------------------------------------------------------ */

const LINK_RE = /^\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+["']([^"']*)["'])?\s*\)/;
const IMG_RE = /^!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+["']([^"']*)["'])?\s*\)/;
const AUTO_URL_RE = /^<((?:https?:\/\/|mailto:)[^>\s]+)>/;
const AUTO_EMAIL_RE = /^<([^>\s@]+@[^>\s@]+\.[^>\s@]+)>/;
const PUNCT_RE = /[\p{P}\p{S}]/u;

function tokenizeInline(src) {
  const nodes = [];
  let text = '';
  let i = 0;
  const n = src.length;

  const flush = () => {
    if (text) {
      nodes.push({ t: 'text', s: text });
      text = '';
    }
  };

  while (i < n) {
    const ch = src[i];
    const before = i > 0 ? src[i - 1] : '';
    const after = i < n - 1 ? src[i + 1] : '';

    if (ch === '\\' && i + 1 < n && '\\`*_{}[]()#+-.!|>~"'.includes(src[i + 1])) {
      text += src[i + 1];
      i += 2;
      continue;
    }

    if (ch === '`') {
      let j = i;
      while (j < n && src[j] === '`') j += 1;
      const ticks = src.slice(i, j);
      const close = src.indexOf(ticks, j);
      if (close !== -1) {
        let code = src.slice(j, close).replace(/\n/g, ' ');
        if (code.length > 1 && code.startsWith(' ') && code.endsWith(' ')) {
          code = code.slice(1, -1);
        }
        flush();
        nodes.push({ t: 'code', s: esc(code) });
        i = close + ticks.length;
        continue;
      }
      text += ticks;
      i = j;
      continue;
    }

    const image = IMG_RE.exec(src.slice(i));
    if (image) {
      flush();
      nodes.push({
        t: 'image',
        src: image[2],
        alt: image[1],
        title: image[3] || '',
      });
      i += image[0].length;
      continue;
    }

    const link = LINK_RE.exec(src.slice(i));
    if (link) {
      flush();
      nodes.push({
        t: 'link',
        href: link[2],
        title: link[3] || '',
        children: tokenizeInline(link[1]),
      });
      i += link[0].length;
      continue;
    }

    if (ch === '<') {
      const br = /^<br\s*\/?>/i.exec(src.slice(i));
      if (br) {
        flush();
        nodes.push({ t: 'br' });
        i += br[0].length;
        continue;
      }
      const autoUrl = AUTO_URL_RE.exec(src.slice(i));
      if (autoUrl) {
        flush();
        nodes.push({ t: 'autolink', href: autoUrl[1], text: autoUrl[1] });
        i += autoUrl[0].length;
        continue;
      }
      const autoMail = AUTO_EMAIL_RE.exec(src.slice(i));
      if (autoMail) {
        flush();
        nodes.push({ t: 'autolink', href: 'mailto:' + autoMail[1], text: autoMail[1] });
        i += autoMail[0].length;
        continue;
      }
      text += ch;
      i += 1;
      continue;
    }

    if (ch === '*' || ch === '_' || ch === '~') {
      let j = i;
      while (j < n && src[j] === ch) j += 1;
      const count = j - i;
      const beforeWs = !before || /\s/.test(before);
      const afterWs = !after || /\s/.test(after);
      const beforePunct = before && PUNCT_RE.test(before);
      const afterPunct = after && PUNCT_RE.test(after);
      let canOpen;
      let canClose;
      if (ch === '_') {
        canOpen = !afterWs && (!afterPunct || beforeWs || beforePunct);
        canClose = !beforeWs && (!beforePunct || afterWs || afterPunct);
      } else {
        canOpen = !afterWs && (!afterPunct || beforeWs || beforePunct);
        canClose = !beforeWs && (!beforePunct || afterWs || afterPunct);
      }
      if (ch === '~') {
        canOpen = canOpen && count >= 2;
        canClose = canClose && count >= 2;
      }
      flush();
      nodes.push({ t: 'delim', ch, count, canOpen, canClose });
      i = j;
      continue;
    }

    text += ch;
    i += 1;
  }

  flush();
  return nodes;
}

function matchDelimiters(nodes) {
  let matched = true;
  while (matched) {
    matched = false;
    for (let c = 0; c < nodes.length; c += 1) {
      const closer = nodes[c];
      if (!closer || closer.t !== 'delim' || !closer.canClose || closer.count <= 0) continue;

      for (let o = c - 1; o >= 0; o -= 1) {
        const opener = nodes[o];
        if (!opener || opener.t !== 'delim' || !opener.canOpen || opener.count <= 0) continue;
        if (opener.ch !== closer.ch) continue;

        let use;
        let type;
        if (closer.ch === '~') {
          use = Math.min(opener.count, closer.count);
          type = 'strike';
        } else {
          use = opener.count >= 2 && closer.count >= 2 ? 2 : 1;
          type = use === 2 ? 'strong' : 'em';
        }

        const children = nodes
          .slice(o + 1, c)
          .filter((nd) => !(nd && nd.t === 'delim' && nd.count <= 0));

        opener.count -= use;
        closer.count -= use;

        const replacement = [];
        if (opener.count > 0) replacement.push({ ...opener });
        replacement.push({ t: type, children });
        if (closer.count > 0) replacement.push({ ...closer });

        nodes.splice(o, c - o + 1, ...replacement);
        matched = true;
        break;
      }
      if (matched) break;
    }
  }
  return nodes;
}

function nodesToHtml(nodes) {
  let out = '';
  for (const nd of nodes) {
    switch (nd.t) {
      case 'text':
        out += esc(nd.s);
        break;
      case 'code':
        out += `<code>${nd.s}</code>`;
        break;
      case 'em':
        out += `<em>${nodesToHtml(nd.children)}</em>`;
        break;
      case 'strong':
        out += `<strong>${nodesToHtml(nd.children)}</strong>`;
        break;
      case 'strike':
        out += `<del>${nodesToHtml(nd.children)}</del>`;
        break;
      case 'delim':
        out += esc(nd.ch.repeat(nd.count));
        break;
      case 'br':
        out += '<br>';
        break;
      case 'link': {
        const href = safeUrl(nd.href);
        const title = nd.title ? ` title="${esc(nd.title)}"` : '';
        out += `<a href="${esc(href)}"${title}>${nodesToHtml(nd.children)}</a>`;
        break;
      }
      case 'image': {
        const src = safeUrl(nd.src);
        const title = nd.title ? ` title="${esc(nd.title)}"` : '';
        out += `<img src="${esc(src)}" alt="${esc(nd.alt)}"${title} loading="lazy">`;
        break;
      }
      case 'autolink':
        out += `<a href="${esc(safeUrl(nd.href))}">${esc(nd.text)}</a>`;
        break;
      default:
        break;
    }
  }
  return out;
}

export function renderInline(src) {
  return nodesToHtml(matchDelimiters(tokenizeInline(String(src))));
}

/* ------------------------------------------------------------------ */
/* Block helpers                                                       */
/* ------------------------------------------------------------------ */

const FENCE_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const ATX_RE = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*#*[ \t]*$/;
const THEMATIC_RE = /^ {0,3}([*_-])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE_RE = /^ {0,3}> ?(.*)$/;
const LIST_RE = /^( {0,3})([-+*]|\d{1,9}[.)])(?:[ \t]+(.*))?$/;
const TABLE_SEP_RE = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

function indentOf(line) {
  return /^ */.exec(line)[0].length;
}

function listMarker(line) {
  const m = LIST_RE.exec(line);
  if (!m) return null;
  return { ind: m[1].length, marker: m[2], content: m[3] || '' };
}

function joinPara(lines) {
  let out = '';
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/\s{2}$/.test(line)) {
      out += renderInline(line.replace(/\s{2}$/, '')) + '<br>';
    } else {
      out += renderInline(line);
    }
    if (i < lines.length - 1) out += ' ';
  }
  return out;
}

function paraFromLines(lines) {
  const paras = [];
  let group = [];
  const flush = () => {
    if (group.length) {
      paras.push(`<p>${joinPara(group)}</p>`);
      group = [];
    }
  };
  for (const line of lines) {
    if (line.trim() === '') flush();
    else group.push(line);
  }
  flush();
  return paras.join('');
}

/* ------------------------------------------------------------------ */
/* Block-level parsing                                                 */
/* ------------------------------------------------------------------ */

function consumeFence(lines, start) {
  const opener = FENCE_RE.exec(lines[start]);
  const fence = opener[1];
  const lang = (opener[2] || '').trim();
  const code = [];
  let j = start + 1;
  while (j < lines.length) {
    const close = new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ \t]*$`).test(lines[j]);
    if (close) {
      j += 1;
      break;
    }
    code.push(lines[j]);
    j += 1;
  }
  const cls = lang ? ` class="language-${esc(lang)}"` : '';
  return { html: `<pre><code${cls}>${esc(code.join('\n'))}</code></pre>`, next: j };
}

function consumeBlockquote(lines, start) {
  const quote = [];
  let j = start;
  while (j < lines.length) {
    const m = QUOTE_RE.exec(lines[j]);
    if (m) {
      quote.push(m[1]);
      j += 1;
    } else if (lines[j].trim() === '' && j + 1 < lines.length && QUOTE_RE.test(lines[j + 1])) {
      quote.push('');
      j += 1;
    } else {
      break;
    }
  }
  return { html: `<blockquote>${renderMarkdown(quote.join('\n'))}</blockquote>`, next: j };
}

function renderListAt(lines, start, minIndent, ordered) {
  let html = ordered ? '<ol>' : '<ul>';
  let j = start;
  while (j < lines.length) {
    const m = listMarker(lines[j]);
    const ind = indentOf(lines[j]);
    if (!m || ind !== minIndent) break;

    const itemLines = [m.content];
    j += 1;
    while (j < lines.length) {
      const cur = lines[j];
      if (cur.trim() === '') {
        let k = j;
        while (k < lines.length && lines[k].trim() === '') k += 1;
        if (k >= lines.length) {
          j = k;
          break;
        }
        const nm = listMarker(lines[k]);
        const ni = indentOf(lines[k]);
        if (nm && ni === minIndent) {
          j = k;
          break;
        }
        if (ni > minIndent) {
          itemLines.push('');
          j += 1;
          continue;
        }
        break;
      }
      const nm = listMarker(cur);
      const ci = indentOf(cur);
      if (nm && ci === minIndent) break;
      if (ci > minIndent) {
        itemLines.push(cur);
        j += 1;
        continue;
      }
      if (ci === minIndent && !nm) {
        itemLines.push(cur);
        j += 1;
        continue;
      }
      break;
    }

    html += `<li>${renderItemContent(itemLines, minIndent)}</li>`;
  }
  return { html: html + (ordered ? '</ol>' : '</ul>'), next: j };
}

function renderItemContent(lines, minIndent) {
  const out = [];
  let text = [];
  let j = 0;

  const flushText = () => {
    if (text.length) {
      out.push(paraFromLines(text));
      text = [];
    }
  };

  while (j < lines.length) {
    const cur = lines[j];
    const m = listMarker(cur);
    const ind = indentOf(cur);
    if (cur.trim() !== '' && m && ind > minIndent) {
      flushText();
      const ordered = /^\d/.test(m.marker);
      const r = renderListAt(lines, j, ind, ordered);
      out.push(r.html);
      j = r.next;
      continue;
    }
    text.push(cur);
    j += 1;
  }
  flushText();
  return out.join('');
}

function consumeList(lines, start) {
  const first = listMarker(lines[start]);
  const ordered = /^\d/.test(first.marker);
  return renderListAt(lines, start, first.ind, ordered);
}

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}

function tableStart(lines, i) {
  if (!lines[i].includes('|')) return false;
  if (i + 1 >= lines.length) return false;
  return TABLE_SEP_RE.test(lines[i + 1]);
}

function consumeTable(lines, start) {
  const header = splitRow(lines[start]);
  const align = splitRow(lines[start + 1]).map((cell) => {
    const t = cell.trim();
    if (/^:?-+:?$/.test(t)) {
      if (t.startsWith(':') && t.endsWith(':')) return 'center';
      if (t.startsWith(':')) return 'left';
      if (t.endsWith(':')) return 'right';
    }
    return '';
  });
  const styles = (k) => (align[k] ? ` style="text-align:${align[k]}"` : '');
  let j = start + 2;
  const rows = [];
  while (j < lines.length) {
    const cur = lines[j];
    if (cur.trim() === '' || listMarker(cur) || !cur.includes('|')) break;
    rows.push(splitRow(cur));
    j += 1;
  }
  let html = '<div class="table-wrap"><table>';
  html += '<thead><tr>';
  html += header
    .map((cell, k) => `<th${styles(k)}>${renderInline(cell)}</th>`)
    .join('');
  html += '</tr></thead><tbody>';
  html += rows
    .map(
      (row) =>
        '<tr>' +
        row.map((cell, k) => `<td${styles(k)}>${renderInline(cell)}</td>`).join('') +
        '</tr>'
    )
    .join('');
  html += '</tbody></table></div>';
  return { html, next: j };
}

function consumeParagraph(lines, start) {
  const group = [lines[start]];
  let j = start + 1;
  while (j < lines.length) {
    const cur = lines[j];
    if (cur.trim() === '') break;
    if (FENCE_RE.test(cur)) break;
    if (ATX_RE.test(cur)) break;
    if (THEMATIC_RE.test(cur)) break;
    if (QUOTE_RE.test(cur)) break;
    if (listMarker(cur)) break;
    if (tableStart(lines, j)) break;
    group.push(cur);
    j += 1;
  }
  return { html: paraFromLines(group), next: j };
}

export function renderMarkdown(md) {
  const lines = String(md).replace(/\r\n?/g, '\n').replace(/\t/g, '  ').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') {
      i += 1;
      continue;
    }
    const fence = FENCE_RE.exec(line);
    if (fence) {
      const r = consumeFence(lines, i);
      out.push(r.html);
      i = r.next;
      continue;
    }
    const atx = ATX_RE.exec(line);
    if (atx) {
      const level = atx[1].length;
      const text = (atx[2] || '').trim();
      if (text) out.push(`<h${level}>${renderInline(text)}</h${level}>`);
      i += 1;
      continue;
    }
    if (THEMATIC_RE.test(line)) {
      out.push('<hr>');
      i += 1;
      continue;
    }
    if (QUOTE_RE.test(line)) {
      const r = consumeBlockquote(lines, i);
      out.push(r.html);
      i = r.next;
      continue;
    }
    const marker = listMarker(line);
    if (marker) {
      const prev = i > 0 ? lines[i - 1].trim() : '';
      const breaksPara =
        prev === '' ||
        FENCE_RE.test(lines[i - 1]) ||
        ATX_RE.test(lines[i - 1]) ||
        THEMATIC_RE.test(lines[i - 1]) ||
        QUOTE_RE.test(lines[i - 1]) ||
        listMarker(lines[i - 1]);
      if (breaksPara || /^\d/.test(marker.marker)) {
        const r = consumeList(lines, i);
        out.push(r.html);
        i = r.next;
        continue;
      }
    }
    if (tableStart(lines, i)) {
      const r = consumeTable(lines, i);
      out.push(r.html);
      i = r.next;
      continue;
    }
    const r = consumeParagraph(lines, i);
    out.push(r.html);
    i = r.next;
  }
  return out.join('\n');
}

/* ------------------------------------------------------------------ */
/* Schema readers                                                      */
/* ------------------------------------------------------------------ */

const PROP_RE = /^\s*-\s*((?:--)?[A-Za-z][\w-]*)\s*:\s*(.*)$/;
const NAV_RE = /^\s*-\s+\[([^\]]+)\]\(([^)]*)\)\s*(?:[—-]\s*(.*))?$/;

/**
 * Parse schemas/site.schema.md into a plain object.
 */
export function parseSiteSchema(md) {
  const lines = String(md).replace(/\r\n?/g, '\n').split('\n');
  const state = {
    metadata: {},
    theme: {},
    darkTheme: {},
    navigation: [],
    navCta: {},
    footer: {},
    footerLinks: [],
  };
  let section = '';
  let inFence = false;

  for (const line of lines) {
    if (/^(?:```|~~~)/.test(line.trim())) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const h = /^##\s+(.*)$/.exec(line);
    if (h) {
      section = h[1].trim().toLowerCase();
      continue;
    }

    if (section === 'navigation') {
      const nav = NAV_RE.exec(line);
      if (nav) {
        state.navigation.push({
          label: nav[1].trim(),
          route: (nav[2] || '').trim(),
          description: (nav[3] || '').trim(),
        });
        continue;
      }
    }

    if (section === 'footer links') {
      const link = NAV_RE.exec(line);
      if (link) {
        state.footerLinks.push({
          label: link[1].trim(),
          href: (link[2] || '').trim(),
        });
        continue;
      }
    }

    const prop = PROP_RE.exec(line);
    if (prop && section) {
      const key = prop[1];
      const value = prop[2].trim();
      if (/^theme/.test(section)) {
        if (section.includes('dark')) state.darkTheme[key] = value;
        else state.theme[key] = value;
      } else if (/^metadata/.test(section)) {
        state.metadata[key] = value;
      } else if (section === 'footer') {
        state.footer[key] = value;
      } else if (section === 'navigation cta') {
        state.navCta[key] = value;
      }
    }
  }

  return state;
}

/**
 * Parse schemas/pages.schema.md into an array of page objects.
 */
export function parsePagesSchema(md) {
  const lines = String(md).replace(/\r\n?/g, '\n').split('\n');
  const pages = [];
  let page = null;
  let block = null;
  let item = null;
  let mode = 'props'; // 'props' | 'body' | 'items'
  let inFence = false;

  const pushBlock = () => {
    if (block) {
      block.body = block.body.join('\n').trim();
      page.blocks.push(block);
      block = null;
      item = null;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^(?:```|~~~)/.test(trimmed)) {
      const target = mode === 'items' && item ? item.body : block ? block.body : null;
      if (target) target.push(line);
      inFence = !inFence;
      continue;
    }

    if (inFence) {
      // Preserve the contents of a fenced region exactly as body content.
      const target = mode === 'items' && item ? item.body : block ? block.body : null;
      if (target) target.push(line);
      continue;
    }

    const pageMatch = /^##\s+Page:\s*(.*)$/.exec(line);
    if (pageMatch && !inFence) {
      pushBlock();
      page = {
        slug: pageMatch[1].trim().toLowerCase().replace(/\s+/g, '-'),
        route: '',
        defaultPage: false,
        title: '',
        nav: '',
        description: '',
        blocks: [],
      };
      pages.push(page);
      mode = 'props';
      continue;
    }

    const blockMatch = /^###\s+Block:\s*(.*)$/.exec(line);
    if (blockMatch && page) {
      pushBlock();
      block = {
        type: blockMatch[1].trim().toLowerCase(),
        props: {},
        items: [],
        body: [],
      };
      item = null;
      mode = 'props';
      continue;
    }

    const itemMatch = /^####\s+Item:\s*(.*)$/.exec(line);
    if (itemMatch && block) {
      item = { title: itemMatch[1].trim(), props: {}, body: [] };
      block.items.push(item);
      mode = 'items';
      continue;
    }

    if (block && !inFence) {
      const prop = PROP_RE.exec(line);

      if (trimmed === '') {
        // Blank lines are separators; only meaningful once a body is running.
        if (mode === 'body') block.body.push('');
        continue;
      }

      if (prop && mode !== 'body') {
        if (mode === 'items' && item) item.props[prop[1]] = prop[2].trim();
        else block.props[prop[1]] = prop[2].trim();
        continue;
      }

      // A non-prop, non-blank line ends the props and starts the body.
      if (mode === 'props' && block.items.length === 0) {
        mode = 'body';
        block.body.push(line);
      } else if (mode === 'body') {
        block.body.push(line);
      } else if (mode === 'items' && item) {
        item.body.push(line);
      }
      continue;
    }

    if (page && !block && !inFence) {
      const prop = PROP_RE.exec(line);
      if (prop) {
        const key = prop[1];
        const value = prop[2].trim();
        if (key === 'default') page.defaultPage = /^(?:true|yes|1)$/i.test(value);
        else page[key] = value;
      }
    }
  }

  pushBlock();
  return pages;
}