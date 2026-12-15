/**
 * app.js — the Acme Studio runtime.
 *
 * Boot sequence:
 *   1. fetch the two Markdown schemas (relative paths, so the same folder
 *      works from a domain root, a subpath, or a local static server)
 *   2. apply the site theme from the schema as native CSS custom properties
 *   3. render navigation and the page selected by the URL hash
 *
 * The schema files are the single source of truth. `src/parser.js` turns
 * them into plain objects; this module turns those objects into semantic,
 * accessible HTML. There are no frameworks and no build step.
 */

import { renderMarkdown, renderInline, parseSiteSchema, parsePagesSchema } from './parser.js';

/* Embedded fallbacks let the site still render when the schema files cannot
   be fetched (opened directly via file://, or the folder is offline). The
   fallback mirrors the structure of schemas/, never the other way around. */
const FALLBACK_SITE = `# Fallback Site Schema

## Metadata

- title: Acme Studio
- tagline: A Markdown-driven, framework-free CMS
- description: This site is running from its embedded fallback schemas — serve the repository folder over HTTP (or any static host) to use the live schemas/ files.
- language: en

## Theme

- --color-bg: #faf6ef
- --color-surface: #ffffff
- --color-surface-2: #f2ebdd
- --color-text: #221d17
- --color-muted: #6f6759
- --color-accent: #c2410c
- --color-accent-2: #0f766e
- --color-border: #e5dcc8
- --color-nav-bg: #241f19
- --color-nav-text: #f2ebdd
- --color-nav-muted: #b8ac96
- --color-code-bg: #1d1912
- --color-code-text: #f6f0e6
- --font-heading: Georgia, 'Times New Roman', serif
- --font-body: system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif
- --font-mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace
- --space-page: clamp(1.25rem, 4vw, 3rem)
- --radius: 10px
- --shadow: 0 14px 40px rgb(0 0 0 / 6%)

## Theme: dark

- --color-bg: #161310
- --color-surface: #201c16
- --color-surface-2: #2a251d
- --color-text: #f2ebdd
- --color-muted: #a89e8b
- --color-accent: #f97316
- --color-accent-2: #2dd4bf
- --color-border: #3a3328
- --color-nav-bg: #0f0d0a
- --color-nav-text: #f2ebdd
- --color-nav-muted: #9a8f7c
- --color-code-bg: #0f0d0a
- --color-code-text: #f2ebdd
- --shadow: 0 14px 40px rgb(0 0 0 / 45%)

## Navigation

- [Home](.) — The front page
- [Guide](guide) — The schema language, documented and demonstrated

## Footer

- text: Running from embedded fallback schemas.
- link-label: Serve this folder to use the live schemas
- link-href: https://github.com
`;

const FALLBACK_PAGES = `# Fallback Pages Schema

## Page: Home

- route: home
- default: true
- title: Acme Studio
- nav: Home
- description: Acme Studio serves this page from embedded fallback schemas.

### Block: hero

- eyebrow: Embedded fallback
- heading: This page is running from fallback schemas.
- lede: The live Markdown files in schemas/ could not be fetched. Serve this folder over any static host or local server and the schemas drive the site.
- cta-label: See the guide
- cta-route: guide

### Block: content

- title: Why you are seeing this

The app fetches \`schemas/site.schema.md\` and \`schemas/pages.schema.md\`
relative to this page. When the page is served over HTTP (GitHub Pages,
Netlify, Cloudflare Pages, or a local server) it reads those files and
renders them. When it is opened directly from the file system, most browsers
block that fetch, so this embedded copy is shown instead.

1. Run a local server in the repository folder
2. Open the page — the live schemas take over
3. Edit a schema and reload to see it applied instantly
`;

/* ------------------------------------------------------------------ */
/* Tiny helpers                                                        */
/* ------------------------------------------------------------------ */

const escMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => escMap[c]);

const safeHref = (href) => (/^(?:javascript|vbscript|data):/i.test(String(href).trim()) ? '#' : href);

const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
  },
};

function normalizeRoute(route) {
  const r = String(route || '');
  if (r === '' || r === '.' || r === '/' || r === 'home' || r === 'index') return 'home';
  return r;
}

function pageHref(route) {
  const r = normalizeRoute(route);
  return r === 'home' ? '#/' : `#/${r}`;
}

/* ------------------------------------------------------------------ */
/* State and selectors                                                 */
/* ------------------------------------------------------------------ */

const state = {
  site: null,
  pages: [],
  theme: 'system', // 'light' | 'dark' | 'system'
};

const rootEl = document.documentElement;
const appEl = document.getElementById('app');
const navEl = document.getElementById('nav');
const themeBtn = document.getElementById('themeToggle');
const statusEl = document.getElementById('routeStatus');

/* ------------------------------------------------------------------ */
/* Schema loading                                                      */
/* ------------------------------------------------------------------ */

async function fetchSchema(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function loadSchemas() {
  let siteMd = FALLBACK_SITE;
  let pagesMd = FALLBACK_PAGES;
  try {
    [siteMd, pagesMd] = await Promise.all([
      fetchSchema('../schemas/site.schema.md'),
      fetchSchema('../schemas/pages.schema.md'),
    ]);
  } catch (error) {
    console.warn('Could not fetch schemas, using embedded fallback.', error);
  }
  return {
    site: parseSiteSchema(siteMd),
    pages: parsePagesSchema(pagesMd),
  };
}

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

function applyThemes(theme, darkTheme) {
  let styleTag = document.getElementById('schema-theme');
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = 'schema-theme';
    document.head.appendChild(styleTag);
  }
  const vars = (map) => Object.entries(map).map(([k, v]) => `${k}:${v};`).join(' ');
  styleTag.textContent =
    `:root{${vars(theme)}}` +
    `:root[data-theme="dark"]{${vars(darkTheme)}}`;
}

function resolveTheme() {
  const stored = storage.get('theme');
  state.theme = stored === 'light' || stored === 'dark' ? stored : 'system';
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return state.theme === 'dark' || (state.theme === 'system' && systemDark) ? 'dark' : 'light';
}

function applyThemeMode() {
  rootEl.dataset.theme = resolveTheme();
  const isDark = rootEl.dataset.theme === 'dark';
  themeBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  themeBtn.querySelector('.icon-sun').style.display = isDark ? 'block' : 'none';
  themeBtn.querySelector('.icon-moon').style.display = isDark ? 'none' : 'block';
}

function cycleTheme() {
  const current = resolveTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  storage.set('theme', next);
  applyThemeMode();
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

function renderNav() {
  navEl.innerHTML = state.site.navigation
    .map((item) => {
      const route = normalizeRoute(item.route);
      const titleAttr = item.description ? ` title="${esc(item.description)}"` : '';
      return `<a class="nav-link" href="${pageHref(route)}" data-route="${esc(route)}"${titleAttr}>${esc(item.label)}</a>`;
    })
    .join('');
}

function setActiveNav(route) {
  navEl.querySelectorAll('.nav-link').forEach((link) => {
    const isActive = link.dataset.route === route;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function renderFooter() {
  const footer = document.getElementById('footer');
  const meta = state.site.metadata;
  const links = [];
  if (state.site.footer['link-label']) {
    links.push(`<a href="${esc(safeHref(state.site.footer['link-href'] || '#'))}" rel="noopener">${esc(state.site.footer['link-label'])}</a>`);
  }
  links.push(`<a href="${pageHref('home')}">Home</a>`);
  footer.querySelector('.footer-text').textContent = state.site.footer.text || '';
  footer.querySelector('.footer-links').innerHTML = links.join(' · ');
  footer.querySelector('.footer-meta').textContent =
    `${meta.title || ''} · schemas/site.schema.md + schemas/pages.schema.md`;
}

/* ------------------------------------------------------------------ */
/* Block rendering                                                     */
/* ------------------------------------------------------------------ */

const inline = (value) => renderInline(value);
const mdBody = (value) => renderMarkdown(value || '');

function mediaFigure(block) {
  const { image, 'image-alt': alt } = block.props;
  if (!image) return '';
  return `<figure class="hero-media"><img src="${esc(image)}" alt="${esc(alt || '')}" width="720" height="460" loading="eager"></figure>`;
}

function actionButtons(block) {
  const p = block.props;
  const out = [];
  if (p['cta-label']) {
    const href = p['cta-href'] || pageHref(p['cta-route'] || 'home');
    out.push(`<a class="btn btn-primary" href="${esc(safeHref(href))}">${inline(p['cta-label'])}</a>`);
  }
  if (p['secondary-label']) {
    out.push(`<a class="btn btn-ghost" href="${pageHref(p['secondary-route'] || 'home')}">${inline(p['secondary-label'])}</a>`);
  }
  return out.length ? `<div class="actions">${out.join('')}</div>` : '';
}

function renderCard(item, i) {
  const icon = item.props.icon
    ? `<img class="card-icon" src="${esc(item.props.icon)}" alt="" width="28" height="28" loading="lazy">`
    : '';
  const link = item.props['link-label'] && item.props['link-href']
    ? `<a class="card-link" href="${esc(safeHref(item.props['link-href']))}">${esc(item.props['link-label'])} <span aria-hidden="true">&rarr;</span></a>`
    : '';
  return `
    <article class="card" style="--index:${i}">
      ${icon}
      <h3>${inline(item.title)}</h3>
      ${item.props.text ? `<p>${inline(item.props.text)}</p>` : ''}
      ${link}
    </article>`;
}

function cardGrid(block) {
  const cols = Math.min(6, Math.max(1, parseInt(block.props.columns || '3', 10) || 3));
  const cards = block.items.map((item, i) => renderCard(item, i)).join('');
  return `<div class="grid" style="--cols:${cols}">${cards}</div>`;
}

const BLOCK_RENDERERS = {
  hero(block) {
    const p = block.props;
    return `
      <section class="block hero">
        <div class="hero-body">
          ${p.eyebrow ? `<p class="eyebrow">${inline(p.eyebrow)}</p>` : ''}
          <h1>${inline(p.heading || '')}</h1>
          ${p.lede ? `<p class="lede">${inline(p.lede)}</p>` : ''}
          ${actionButtons(block)}
        </div>
        ${mediaFigure(block)}
      </section>`;
  },

  features(block) {
    return `
      <section class="block features">
        ${block.props.title ? `<h2 class="block-title">${inline(block.props.title)}</h2>` : ''}
        ${cardGrid(block)}
      </section>`;
  },

  columns(block) {
    return `
      <section class="block columns">
        ${block.props.title ? `<h2 class="block-title">${inline(block.props.title)}</h2>` : ''}
        ${cardGrid(block)}
      </section>`;
  },

  steps(block) {
    const items = block.items
      .map(
        (item, i) => `
        <li class="step">
          <span class="step-num" aria-hidden="true">${i + 1}</span>
          <div class="step-body">
            <h3>${inline(item.title)}</h3>
            ${item.props.text ? `<p>${inline(item.props.text)}</p>` : ''}
          </div>
        </li>`
      )
      .join('');
    return `
      <section class="block steps">
        ${block.props.title ? `<h2 class="block-title">${inline(block.props.title)}</h2>` : ''}
        <ol class="steplist">${items}</ol>
      </section>`;
  },

  content(block) {
    return `
      <section class="block content">
        ${block.props.title ? `<h2 class="block-title">${inline(block.props.title)}</h2>` : ''}
        <div class="prose">${mdBody(block.body)}</div>
      </section>`;
  },

  quote(block) {
    const p = block.props;
    return `
      <figure class="block quote">
        <blockquote><p>${inline(p.text || '')}</p></blockquote>
        ${p.attribution ? `<figcaption>&mdash; ${inline(p.attribution)}</figcaption>` : ''}
      </figure>`;
  },

  cta(block) {
    const p = block.props;
    const button = p['button-label']
      ? `<a class="btn btn-primary" href="${esc(safeHref(p['button-href'] || pageHref(p['button-route'] || 'home')))}">${inline(p['button-label'])}</a>`
      : '';
    return `
      <section class="block cta">
        <div class="cta-card">
          ${p.title ? `<h2>${inline(p.title)}</h2>` : ''}
          ${p.text ? `<p>${inline(p.text)}</p>` : ''}
          ${button}
        </div>
      </section>`;
  },

  team(block) {
    const initials = (name = '') =>
      name
        .replace(/[^A-Za-z\s-]/g, '')
        .split(/[\s-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');
    const items = block.items
      .map(
        (item) => `
        <article class="team-card" style="--index:${block.items.indexOf(item)}">
          <span class="avatar" aria-hidden="true">${esc(initials(item.title))}</span>
          <h3>${inline(item.title)}</h3>
          ${item.props.role ? `<p class="role">${inline(item.props.role)}</p>` : ''}
          ${item.props.text ? `<p>${inline(item.props.text)}</p>` : ''}
        </article>`
      )
      .join('');
    return `
      <section class="block team">
        ${block.props.title ? `<h2 class="block-title">${inline(block.props.title)}</h2>` : ''}
        <div class="team-grid">${items}</div>
      </section>`;
  },

  unknown(block) {
    console.warn(`Unknown block type "${block.type}" — skipped.`);
    return '';
  },
};

function renderBlock(block) {
  const renderer = BLOCK_RENDERERS[block.type] || BLOCK_RENDERERS.unknown;
  return renderer(block);
}

/* ------------------------------------------------------------------ */
/* Routing and page rendering                                          */
/* ------------------------------------------------------------------ */

function getRoute() {
  const hash = window.location.hash;
  return hash.startsWith('#/') ? hash.slice(2) : '';
}

function findPage(route) {
  const normalized = route === '' ? 'home' : normalizeRoute(route);
  const match = state.pages.find((p) => normalizeRoute(p.route) === normalized);
  if (match) return match;
  const fallback = state.pages.find((p) => p.defaultPage) || state.pages[0];
  return route === '' || normalized === 'home' ? fallback : null;
}

function renderPage() {
  const route = getRoute();
  const page = findPage(route);

  if (!page) {
    appEl.innerHTML = `
      <section class="notfound">
        <p class="eyebrow">404</p>
        <h1>Page not found</h1>
        <p>No page in <code>schemas/pages.schema.md</code> matches route <code>${esc(route)}</code>.</p>
        <a class="btn btn-primary" href="#/">Back to the home page</a>
      </section>`;
    document.title = `Page not found · ${state.site.metadata.title || ''}`;
    setActiveNav('__none__');
    if (statusEl) statusEl.textContent = 'Page not found';
    window.scrollTo(0, 0);
    return;
  }

  const meta = state.site.metadata;
  appEl.innerHTML = page.blocks.map(renderBlock).join('\n');
  document.title = `${page.title} · ${meta.title || ''}`;
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) metaDescription.setAttribute('content', page.description || meta.description || '');
  setActiveNav(normalizeRoute(page.route));
  if (statusEl) statusEl.textContent = `Showing page: ${page.title}`;

  const firstHeading = appEl.querySelector('h1, h2');
  if (firstHeading) focusHeading(firstHeading);
  window.scrollTo(0, 0);
}

function focusHeading(heading) {
  // Move focus to the page heading for keyboard and screen-reader users,
  // but avoid the visible focus ring on the very first render.
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  heading.classList.add('heading-focus-soft');
  setTimeout(() => heading.classList.remove('heading-focus-soft'), 400);
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

async function boot() {
  const data = await loadSchemas();
  state.site = data.site;
  state.pages = data.pages;

  applyThemes(data.site.theme, data.site.darkTheme);
  applyThemeMode();

  document.documentElement.lang = data.site.metadata.language || 'en';
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', data.site.metadata.description || '');
  document
    .querySelector('link[rel="canonical"]')
    ?.setAttribute('href', document.location.href.split('#')[0]);

  renderFooter();
  renderNav();
  renderPage();
}

themeBtn.addEventListener('click', cycleTheme);
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (state.theme === 'system') applyThemeMode();
});
window.addEventListener('hashchange', renderPage);

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}