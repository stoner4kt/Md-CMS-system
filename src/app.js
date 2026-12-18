/**
 * app.js — the TradePro runtime, built on the Markdown Site CMS.
 *
 * Boot sequence:
 *   1. fetch the two Markdown schemas (relative paths, so the same folder
 *      works from a domain root, a subpath, or a local static server)
 *   2. apply the site theme from the schema as native CSS custom properties
 *   3. render the header, footer, and the page selected by the URL hash
 *
 * The schema files are the single source of truth. `src/parser.js` turns
 * them into plain objects; this module turns those objects into semantic,
 * accessible HTML and wires the marketing interactions (demo modal, ROI
 * calculator, feature tabs, FAQ accordion, review counters).
 */

import { renderMarkdown, renderInline, parseSiteSchema, parsePagesSchema } from './parser.js';

/* Embedded fallbacks let the site still render when the schema files cannot
   be fetched (opened directly via file://, or the folder is offline). */
const FALLBACK_SITE = `# Fallback Site Schema

## Metadata

- title: TradePro — Reviews & CRM for Trade Businesses
- tagline: Reviews & CRM for trade businesses
- description: This site is running from its embedded fallback schemas — serve the repository folder over HTTP (or any static host) to use the live schemas/ files.
- language: en
- brand: TradePro
- brand-accent: Pro

## Theme

- --color-bg: #0D1117
- --color-surface: #161B24
- --color-surface-2: #1E2533
- --color-border: #252D3D
- --color-text: #F0F2F7
- --color-muted: #7B87A0
- --color-accent: #FF5500
- --color-accent-2: #22C55E
- --color-accent-soft: rgba(255,85,0,.12)
- --color-accent-2-soft: rgba(34,197,94,.12)
- --color-danger: #EF4444
- --color-info: #60A5FA
- --color-nav-bg: rgba(13,17,23,.95)
- --color-nav-text: #F0F2F7
- --color-nav-muted: #7B87A0
- --font-heading: 'Syne', system-ui, sans-serif
- --font-body: 'Inter', system-ui, sans-serif
- --max-width: 1080px
- --space-page: 1.5rem

## Navigation

- [How it works](#how)

## Footer

- text: Running from embedded fallback schemas.
`;

const FALLBACK_PAGES = `# Fallback Pages Schema

## Page: Home

- route: home
- default: true
- title: TradePro — Reviews & CRM for Trade Businesses
- nav: Home
- description: TradePro serves this page from embedded fallback schemas.

### Block: hero

- id: top
- eyebrow: Embedded fallback
- heading: This page is running from fallback schemas.
- lede: The live Markdown files in schemas/ could not be fetched. Serve this folder over any static host or local server and the schemas drive the site.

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
const inline = (value) => renderInline(value || '');
const mdBody = (value) => renderMarkdown(value || '');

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

function navHref(route) {
  const raw = String(route || '');
  return raw.startsWith('#') ? raw : pageHref(raw);
}

function stars(count) {
  const n = Math.max(0, Math.min(5, parseInt(count, 10) || 0));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function idAttr(block) {
  return block.props.id ? ` id="${esc(block.props.id)}"` : '';
}

function sectionIntro(block) {
  const p = block.props;
  const heading = p.heading || p.title;
  return [
    p.label ? `<div class="section-label">${inline(p.label)}</div>` : '',
    heading ? `<h2 class="section-heading">${inline(heading)}</h2>` : '',
    p.lede ? `<p class="section-sub">${inline(p.lede)}</p>` : '',
  ].filter(Boolean).join('\n');
}

/* ------------------------------------------------------------------ */
/* State and selectors                                                 */
/* ------------------------------------------------------------------ */

const state = {
  site: null,
  pages: [],
  theme: 'system',
};

const rootEl = document.documentElement;
const appEl = document.getElementById('app');
const navEl = document.getElementById('nav');
const navCtaEl = document.getElementById('navCta');
const brandEl = document.getElementById('brand');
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
    (Object.keys(darkTheme).length ? `:root[data-theme="dark"]{${vars(darkTheme)}}` : '');
}

function resolveTheme() {
  const stored = storage.get('theme');
  state.theme = stored === 'light' || stored === 'dark' ? stored : 'system';
  if (!state.site || !Object.keys(state.site.darkTheme || {}).length) return 'light';
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return state.theme === 'dark' || (state.theme === 'system' && systemDark) ? 'dark' : 'light';
}

function applyThemeMode() {
  const hasDark = Boolean(state.site && Object.keys(state.site.darkTheme || {}).length);
  if (!themeBtn) return;
  if (!hasDark) {
    themeBtn.hidden = true;
    rootEl.removeAttribute('data-theme');
    return;
  }
  themeBtn.hidden = false;
  rootEl.dataset.theme = resolveTheme();
  const isDark = rootEl.dataset.theme === 'dark';
  themeBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  const sun = themeBtn.querySelector('.icon-sun');
  const moon = themeBtn.querySelector('.icon-moon');
  if (sun) sun.style.display = isDark ? 'block' : 'none';
  if (moon) moon.style.display = isDark ? 'none' : 'block';
}

function cycleTheme() {
  const current = resolveTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  storage.set('theme', next);
  applyThemeMode();
}

/* ------------------------------------------------------------------ */
/* Header and footer                                                   */
/* ------------------------------------------------------------------ */

function renderBrand() {
  if (!brandEl) return;
  const meta = state.site.metadata;
  const brand = meta.brand || meta.title || '';
  const accent = meta['brand-accent'] || '';
  let html = esc(brand);
  if (accent && brand.endsWith(accent)) {
    html = `${esc(brand.slice(0, brand.length - accent.length))}<span class="brand-accent">${esc(accent)}</span>`;
  }
  brandEl.innerHTML = html;
  brandEl.setAttribute('aria-label', `${brand}, home`);
}

function renderNav() {
  navEl.innerHTML = state.site.navigation
    .map((item) => {
      const raw = item.route || '';
      const isAnchor = raw.startsWith('#');
      const route = normalizeRoute(raw);
      const titleAttr = item.description ? ` title="${esc(item.description)}"` : '';
      const routeAttr = isAnchor ? '' : ` data-route="${esc(route)}"`;
      return `<a class="nav-link" href="${esc(navHref(raw))}"${routeAttr}${titleAttr}>${esc(item.label)}</a>`;
    })
    .join('');

  if (!navCtaEl) return;
  const cta = state.site.navCta || {};
  if (!cta.label) {
    navCtaEl.innerHTML = '';
    return;
  }
  const actionAttr = cta.action === 'demo' ? ' data-demo-open' : '';
  navCtaEl.innerHTML = `<button class="nav-cta" type="button"${actionAttr}>${esc(cta.label)}</button>`;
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
  if (!footer) return;
  const f = state.site.footer || {};
  const copy = footer.querySelector('.footer-copy');
  if (copy) copy.innerHTML = f.text ? inline(f.text) : '';
  const linksEl = footer.querySelector('.footer-links');
  if (linksEl) {
    linksEl.innerHTML = (state.site.footerLinks || [])
      .map((link) => {
        const href = safeHref(link.href || '#');
        const rel = /^https?:/i.test(link.href || '') ? ' rel="noopener"' : '';
        return `<a href="${esc(href)}"${rel}>${esc(link.label)}</a>`;
      })
      .join('');
  }
}

/* ------------------------------------------------------------------ */
/* Block renderers                                                     */
/* ------------------------------------------------------------------ */

function renderHero(block) {
  const p = block.props;
  const trust = block.items.filter((item) => (item.props.kind || '') === 'trust');
  const reviews = block.items.filter((item) => (item.props.kind || '') === 'review');
  const hasAside = Boolean(p['aside-business'] || reviews.length);

  const primary = p['cta-label']
    ? p['cta-action'] === 'demo'
      ? `<button class="btn-primary" type="button" data-demo-open>${inline(p['cta-label'])}</button>`
      : `<a class="btn-primary" href="${esc(safeHref(p['cta-href'] || (p['cta-route'] ? pageHref(p['cta-route']) : '#top')))}">${inline(p['cta-label'])}</a>`
    : '';
  const secondary = p['secondary-label']
    ? `<a class="btn-ghost" href="${esc(safeHref(p['secondary-href'] || '#top'))}">${inline(p['secondary-label'])}</a>`
    : '';

  const trustHtml = trust.length
    ? `<div class="hero-trust">${trust.map((item) => `<div class="trust-item"><span class="dot" aria-hidden="true"></span>${inline(item.title)}</div>`).join('')}</div>`
    : '';

  const before = p['aside-before'] || '0';
  const after = p['aside-after'] || before;
  const pillCount = p['aside-pill-count'] || '0';
  const reviewHtml = reviews
    .map(
      (item) => `
        <div class="rv-review-item">
          <div class="rv-reviewer">${inline(item.title)} <span class="stars small" aria-hidden="true">${stars(item.props.stars || 5)}</span></div>
          <div class="rv-text">${inline(item.props.text || '')}</div>
        </div>`
    )
    .join('');

  const asideHtml = hasAside
    ? `
      <div class="review-visual">
        ${p['aside-label'] ? `<div class="rv-label">${inline(p['aside-label'])}</div>` : ''}
        <div class="rv-business">
          <div class="rv-avatar" aria-hidden="true">${esc(p['aside-avatar'] || '')}</div>
          <div>
            <div class="rv-biz-name">${inline(p['aside-business'] || '')}</div>
            ${p['aside-trade'] ? `<div class="rv-biz-trade">${inline(p['aside-trade'])}</div>` : ''}
          </div>
        </div>
        <div class="rv-counter-row">
          <div class="rv-block">
            <div class="count bad">${esc(before)}</div>
            <div class="stars" aria-hidden="true">${stars(p['aside-before-stars'] || 3)}</div>
            <div class="rv-sub">Before TradePro</div>
          </div>
          <div class="rv-arrow" aria-hidden="true">&rarr;</div>
          <div class="rv-block">
            <div class="count good" data-count-from="${esc(before)}" data-count-to="${esc(after)}">${esc(before)}</div>
            <div class="stars good" aria-hidden="true">${stars(p['aside-after-stars'] || 5)}</div>
            <div class="rv-sub">After 90 days</div>
          </div>
        </div>
        <div class="rv-pill"><span aria-hidden="true">${esc(p['aside-pill-prefix'] || '')}</span> <span data-count-from="0" data-count-to="${esc(pillCount)}">0</span> ${esc(p['aside-pill-text'] || '')}</div>
        ${reviewHtml}
      </div>`
    : '';

  return `
    <section class="hero"${idAttr(block)}>
      <div class="hero-inner">
        <div>
          ${p.eyebrow ? `<div class="hero-eyebrow">${inline(p.eyebrow)}</div>` : ''}
          <h1>${inline(p.heading || '')}</h1>
          ${p.lede ? `<p class="hero-sub">${inline(p.lede)}</p>` : ''}
          ${primary || secondary ? `<div class="hero-actions">${primary}${secondary}</div>` : ''}
          ${trustHtml}
        </div>
        ${asideHtml}
      </div>
    </section>`;
}

function renderProblem(block) {
  const cards = block.items
    .map(
      (item) => `
        <div class="problem-card">
          <div class="prob-icon" aria-hidden="true">${esc(item.props.icon || '')}</div>
          <h3>${inline(item.title)}</h3>
          <p>${inline(item.props.text || '')}</p>
        </div>`
    )
    .join('');
  return `
    <section class="problem"${idAttr(block)}>
      <div class="problem-inner">
        ${sectionIntro(block)}
        <div class="problem-grid">${cards}</div>
      </div>
    </section>`;
}

function renderSteps(block) {
  const items = block.items
    .map(
      (item, i) => `
        <div class="step">
          <div class="step-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</div>
          <h3>${inline(item.title)}</h3>
          ${item.props.text ? `<p>${inline(item.props.text)}</p>` : ''}
          ${i < block.items.length - 1 ? '<div class="step-connector" aria-hidden="true"></div>' : ''}
        </div>`
    )
    .join('');
  return `
    <section class="how"${idAttr(block)}>
      <div class="wrap">
        ${sectionIntro(block)}
        <div class="steps">${items}</div>
      </div>
    </section>`;
}

function num(value, fallback) {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : fallback;
}

function renderRoiCalculator(block) {
  const p = block.props;
  const jv = num(p['job-value'], 8000);
  const jvMin = num(p['job-value-min'], 2000);
  const jvMax = num(p['job-value-max'], 50000);
  const jvStep = num(p['job-value-step'], 500);
  const jm = num(p.jobs, 12);
  const jmMin = num(p['jobs-min'], 3);
  const jmMax = num(p['jobs-max'], 60);
  const jmStep = num(p['jobs-step'], 1);
  const gr = num(p.reviews, 8);
  const grMin = num(p['reviews-min'], 0);
  const grMax = num(p['reviews-max'], 100);
  const grStep = num(p['reviews-step'], 1);

  const products = block.items.filter((item) => item.props.value !== undefined);
  const selected = products.find((item) => /^(?:true|yes|1)$/i.test(item.props.default || '')) || products[0];
  const options = products
    .map(
      (item) =>
        `<option value="${esc(item.props.value)}" data-modules="${esc(item.props.modules || '')}"${item === selected ? ' selected' : ''}>${esc(item.title)}</option>`
    )
    .join('');

  return `
    <section class="roi-section"${idAttr(block)}>
      <div class="roi-inner">
        ${sectionIntro(block)}
        <div class="roi-card" style="margin-top:2.5rem;">
          <div class="roi-grid">
            <div class="roi-inputs">
              <div class="roi-field">
                <label for="jv">Average job value &nbsp;<span class="field-val" id="jv-d"></span></label>
                <input type="range" id="jv" min="${jvMin}" max="${jvMax}" step="${jvStep}" value="${jv}">
              </div>
              <div class="roi-field">
                <label for="jm">Jobs per month &nbsp;<span class="field-val" id="jm-d"></span></label>
                <input type="range" id="jm" min="${jmMin}" max="${jmMax}" step="${jmStep}" value="${jm}">
              </div>
              <div class="roi-field">
                <label for="gr">Current Google reviews &nbsp;<span class="field-val" id="gr-d"></span></label>
                <input type="range" id="gr" min="${grMin}" max="${grMax}" step="${grStep}" value="${gr}">
              </div>
              <div class="roi-field">
                <label for="prod">Product</label>
                <select id="prod">${options}</select>
              </div>
            </div>
            <div class="roi-output">
              <div>
                <div class="big-label">Monthly ROI</div>
                <div class="big-num" id="roi-pct">&mdash;</div>
                <div class="big-sub">return on your monthly subscription</div>
              </div>
              <div>
                <div class="roi-row"><span class="lbl">Current revenue/mo</span><span class="val" id="ro-cur">&mdash;</span></div>
                <div class="roi-row"><span class="lbl">Extra jobs from reviews</span><span class="val g" id="ro-rev">&mdash;</span></div>
                <div class="roi-row"><span class="lbl">Leads recovered by CRM</span><span class="val g" id="ro-crm">&mdash;</span></div>
                <div class="roi-row"><span class="lbl">New monthly revenue</span><span class="val g" id="ro-new">&mdash;</span></div>
                <div class="roi-row"><span class="lbl">Product cost</span><span class="val r" id="ro-cost">&mdash;</span></div>
                <div class="roi-row total"><span class="lbl">Net monthly gain</span><span class="val g" id="ro-net">&mdash;</span></div>
                ${p.disclaimer ? `<p class="roi-disclaimer">${inline(p.disclaimer)}</p>` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>`;
}

function mockBar() {
  return `<div class="mock-bar" aria-hidden="true">
    <div class="mock-dot" style="background:#EF4444"></div>
    <div class="mock-dot" style="background:#F59E0B"></div>
    <div class="mock-dot" style="background:var(--color-accent-2)"></div>
  </div>`;
}

function mockupHtml(kind) {
  if (kind === 'reviews') {
    return `
      <div class="feat-mockup">
        ${mockBar()}
        <div style="background:var(--color-surface-2);border-radius:6px;padding:1rem;margin-bottom:1rem;">
          <div style="font-size:0.7rem;color:var(--color-muted);margin-bottom:0.5rem;">This month</div>
          <div style="font-family:var(--font-heading);font-size:2rem;font-weight:800;color:var(--color-accent-2);">+34 reviews</div>
          <div style="font-size:0.75rem;color:var(--color-muted);">&uarr; 18 more than last month</div>
        </div>
        <div class="mock-review-row">
          <div class="mock-stars" aria-hidden="true">★★★★★</div>
          <div class="mock-review-text">Fast, professional and fair. Pete's Plumbing is my go-to from now on.</div>
        </div>
        <div class="mock-review-row">
          <div class="mock-stars" aria-hidden="true">★★★★★</div>
          <div class="mock-review-text">Showed up on time, sorted the geyser in under an hour. Highly recommend.</div>
        </div>
        <div class="mock-review-row">
          <div class="mock-stars" aria-hidden="true">★★★★★</div>
          <div class="mock-review-text">Best plumber in Cape Town. Fair price, great work.</div>
        </div>
        <div style="text-align:center;color:var(--color-muted);font-size:0.75rem;margin-top:0.75rem;">Showing 3 of 47 reviews</div>
      </div>`;
  }
  if (kind === 'crm') {
    return `
      <div class="feat-mockup">
        ${mockBar()}
        <div class="mock-kpi-row">
          <div class="mock-kpi"><div class="kv">14</div><div class="kl">Leads</div></div>
          <div class="mock-kpi"><div class="kv" style="color:var(--color-accent-2)">8</div><div class="kl">Won</div></div>
          <div class="mock-kpi"><div class="kv" style="color:var(--color-info)">5</div><div class="kl">Active Jobs</div></div>
          <div class="mock-kpi"><div class="kv" style="color:var(--color-accent)">3</div><div class="kl">Done</div></div>
        </div>
        <div class="mock-row"><span class="name">Mike Johnson</span><span class="badge badge-new">New Lead</span></div>
        <div class="mock-row"><span class="name">Sarah Williams</span><span class="badge badge-won">Won &rarr;</span></div>
        <div class="mock-row"><span class="name">Cape Town Apts</span><span class="badge badge-active">In Progress</span></div>
        <div class="mock-row"><span class="name">David Nkosi</span><span class="badge badge-won">Completed ✓</span></div>
        <div style="font-size:0.72rem;color:var(--color-muted);margin-top:0.75rem;text-align:center;">Auto welcome email sent to Mike Johnson ✓</div>
      </div>`;
  }
  if (kind === 'combined') {
    return `
      <div class="feat-mockup">
        ${mockBar()}
        <div style="background:var(--color-surface-2);border-radius:6px;padding:1rem;margin-bottom:0.75rem;">
          <div style="font-size:0.7rem;color:var(--color-muted);margin-bottom:0.4rem;">Your growth flywheel &middot; This quarter</div>
          <div style="display:flex;gap:1rem;text-align:center;">
            <div style="flex:1"><div style="font-family:var(--font-heading);font-size:1.3rem;font-weight:800;color:var(--color-accent)">47</div><div style="font-size:0.65rem;color:var(--color-muted)">Reviews</div></div>
            <div style="flex:1"><div style="font-family:var(--font-heading);font-size:1.3rem;font-weight:800;color:var(--color-info)">31</div><div style="font-size:0.65rem;color:var(--color-muted)">Leads</div></div>
            <div style="flex:1"><div style="font-family:var(--font-heading);font-size:1.3rem;font-weight:800;color:var(--color-accent-2)">24</div><div style="font-size:0.65rem;color:var(--color-muted)">Jobs Won</div></div>
          </div>
        </div>
        <div class="mock-row"><span class="name">Inbound call &mdash; Google</span><span class="badge badge-new">From reviews</span></div>
        <div class="mock-row"><span class="name">Mike Johnson &mdash; Job done</span><span class="badge badge-won">Review sent ✓</span></div>
        <div class="mock-row"><span class="name">Sarah M. left a review</span><span class="badge" style="background:var(--color-accent-soft);color:var(--color-accent)">5 ★★★★★</span></div>
        <div style="font-size:0.72rem;color:var(--color-accent-2);margin-top:0.75rem;text-align:center;">&uarr; Google ranking improved · More calls incoming</div>
      </div>`;
  }
  return '';
}

function renderFeatureTabs(block) {
  const tabs = block.items.filter((item) => (item.props.kind || '') === 'tab');
  const features = block.items.filter((item) => item.props.tab);
  const buttons = tabs
    .map((tab, i) => {
      const key = tab.props.key || String(i);
      return `<button class="feat-tab${i === 0 ? ' active' : ''}" type="button" data-tab="${esc(key)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${esc(tab.title)}</button>`;
    })
    .join('');
  const panels = tabs
    .map((tab, i) => {
      const key = tab.props.key || String(i);
      const list = features
        .filter((item) => item.props.tab === key)
        .map(
          (item) => `
            <div class="feat-item">
              <div class="feat-check" aria-hidden="true">✓</div>
              <div>
                <h4>${inline(item.title)}</h4>
                <p>${inline(item.props.text || '')}</p>
              </div>
            </div>`
        )
        .join('');
      return `
        <div class="feat-content${i === 0 ? ' active' : ''}" id="feat-${esc(key)}" data-panel="${esc(key)}">
          <div class="feat-list">${list}</div>
          ${mockupHtml(tab.props.mockup || key)}
        </div>`;
    })
    .join('');
  return `
    <section class="features"${idAttr(block)}>
      <div class="wrap">
        ${block.props.label ? `<div class="section-label">${inline(block.props.label)}</div>` : ''}
        <h2 class="section-heading" style="margin-bottom:2rem;">${inline(block.props.heading || '')}</h2>
        <div class="feat-tabs">${buttons}</div>
        ${panels}
      </div>
    </section>`;
}

function renderItemList(item) {
  const body = (item.body || []).join('\n').trim();
  if (!body) return '';
  let html = renderMarkdown(body);
  html = html.replace(/<li><p>([\s\S]*?)<\/p><\/li>/g, '<li>$1</li>');
  html = html.replace('<ul>', '<ul class="price-features">');
  html = html.replace(/<li><del>([\s\S]*?)<\/del><\/li>/g, '<li class="muted"><del>$1</del></li>');
  return html;
}

function renderPricing(block) {
  const cards = block.items
    .map((item) => {
      const p = item.props;
      const featured = /^(?:true|yes|1)$/i.test(p.featured || '');
      const ctaStyle = p['cta-style'] === 'primary' ? 'primary' : 'outline';
      const ctaAttr = p['cta-action'] === 'demo' ? ' data-demo-open' : '';
      const cta = p['cta-label']
        ? `<button class="btn-full ${ctaStyle}" type="button"${ctaAttr}>${inline(p['cta-label'])}</button>`
        : '';
      return `
        <div class="price-card${featured ? ' featured' : ''}">
          ${featured && p.badge ? `<div class="price-badge">${esc(p.badge)}</div>` : ''}
          <div class="price-name">${esc(item.title)}</div>
          <div class="price-amount">${esc(p.price || '')}${p.period ? `<span>${esc(p.period)}</span>` : ''}</div>
          ${p.setup ? `<div class="price-setup">${esc(p.setup)}</div>` : ''}
          <hr class="price-divider">
          ${renderItemList(item)}
          ${cta}
        </div>`;
    })
    .join('');
  return `
    <section class="pricing"${idAttr(block)}>
      <div class="wrap">
        ${sectionIntro(block)}
        <div class="price-grid">${cards}</div>
        ${block.props.note ? `<p class="pricing-note">${inline(block.props.note)}</p>` : ''}
      </div>
    </section>`;
}

function renderTestimonials(block) {
  const cards = block.items
    .map(
      (item) => `
        <div class="testi-card">
          <div class="testi-stars" aria-label="${esc(item.props.stars || '5')} out of 5 stars">${stars(item.props.stars || 5)}</div>
          <p class="testi-quote">${inline(item.props.quote || '')}</p>
          <div class="testi-author">
            <div class="testi-avatar" aria-hidden="true">${esc(item.props.avatar || '')}</div>
            <div>
              <div class="testi-name">${inline(item.title)}</div>
              ${item.props.role ? `<div class="testi-role">${inline(item.props.role)}</div>` : ''}
            </div>
          </div>
        </div>`
    )
    .join('');
  return `
    <section class="testi"${idAttr(block)}>
      <div class="wrap">
        ${sectionIntro(block)}
        <div class="testi-grid">${cards}</div>
      </div>
    </section>`;
}

function renderFaq(block) {
  const items = block.items
    .map(
      (item, i) => `
        <div class="faq-item">
          <button class="faq-q" type="button" id="faq-q-${i}" aria-expanded="false" aria-controls="faq-a-${i}">${inline(item.title)} <span class="arrow" aria-hidden="true">▾</span></button>
          <div class="faq-a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}">${inline(item.props.text || '')}</div>
        </div>`
    )
    .join('');
  return `
    <section class="faq"${idAttr(block)}>
      <div class="wrap">
        ${sectionIntro(block)}
        <div class="faq-grid">${items}</div>
      </div>
    </section>`;
}

function renderCtaDemo(block) {
  const p = block.props;
  const trades = block.items.filter((item) => item.props.kind === 'trade');
  const products = block.items.filter((item) => item.props.kind === 'product');
  const optionList = (items) => items.map((item) => `<option>${esc(item.title)}</option>`).join('');
  const nameLabel = p['name-placeholder'] || 'Your name';
  const phoneLabel = p['phone-placeholder'] || 'Your number';
  return `
    <section class="cta-section"${idAttr(block)}>
      <div class="wrap">
        ${p.heading ? `<h2>${inline(p.heading)}</h2>` : ''}
        ${p.text ? `<p>${inline(p.text)}</p>` : ''}
        <div class="cta-form">
          <input type="text" id="cta-name" placeholder="${esc(nameLabel)}" aria-label="${esc(nameLabel)}" autocomplete="name">
          <input type="tel" id="cta-phone" placeholder="${esc(phoneLabel)}" aria-label="${esc(phoneLabel)}" autocomplete="tel">
          <button class="btn-primary" type="button" data-cta-submit>${inline(p['button-label'] || 'Book demo')}</button>
        </div>
        ${p.note ? `<p class="cta-note">${inline(p.note)}</p>` : ''}
      </div>
      <div class="modal-overlay" id="demoModal" role="dialog" aria-modal="true" aria-labelledby="demoModalTitle" aria-hidden="true">
        <div class="modal">
          <button class="modal-close" type="button" data-modal-close aria-label="Close dialog">✕</button>
          <div id="modal-form-wrap">
            <h3 id="demoModalTitle">${inline(p['modal-title'] || 'Book a free demo')}</h3>
            <p>${inline(p['modal-text'] || '')}</p>
            <div class="modal-field">
              <label for="m-name">${inline(p['modal-name-label'] || 'Your name')}</label>
              <input type="text" id="m-name" placeholder="${esc(p['modal-name-placeholder'] || '')}" autocomplete="name">
            </div>
            <div class="modal-field">
              <label for="m-phone">${inline(p['modal-phone-label'] || 'Business phone / WhatsApp')}</label>
              <input type="tel" id="m-phone" placeholder="${esc(p['modal-phone-placeholder'] || '')}" autocomplete="tel">
            </div>
            ${trades.length ? `<div class="modal-field"><label for="m-trade">${inline(p['modal-trade-label'] || 'Your trade')}</label><select id="m-trade">${optionList(trades)}</select></div>` : ''}
            ${products.length ? `<div class="modal-field"><label for="m-product">${inline(p['modal-product-label'] || 'Which product interests you?')}</label><select id="m-product">${optionList(products)}</select></div>` : ''}
            <button class="btn-full primary" type="button" data-modal-submit style="margin-top:0.5rem;">${inline(p['modal-button-label'] || 'Send my details')}</button>
          </div>
          <div class="modal-success" id="modal-success">
            <div class="check" aria-hidden="true">✅</div>
            <h3>${inline(p['modal-success-title'] || "We'll be in touch")}</h3>
            <p>${inline(p['modal-success-text'] || '')}</p>
          </div>
        </div>
      </div>
    </section>`;
}

/* Generic blocks kept for CMS compatibility */

function renderFeatures(block) {
  const cards = block.items
    .map(
      (item, i) => `
        <article class="card" style="--index:${i}">
          ${item.props.icon ? `<img class="card-icon" src="${esc(item.props.icon)}" alt="" width="28" height="28" loading="lazy">` : ''}
          <h3>${inline(item.title)}</h3>
          ${item.props.text ? `<p>${inline(item.props.text)}</p>` : ''}
        </article>`
    )
    .join('');
  return `<section class="block features"${idAttr(block)}>${sectionIntro(block)}<div class="grid">${cards}</div></section>`;
}

function renderColumns(block) {
  return renderFeatures(block).replace('class="block features"', 'class="block columns"');
}

function renderContent(block) {
  return `
    <section class="block content"${idAttr(block)}>
      <div class="wrap">
        ${block.props.title ? `<h2 class="section-heading">${inline(block.props.title)}</h2>` : ''}
        <div class="prose">${mdBody(block.body)}</div>
      </div>
    </section>`;
}

function renderQuote(block) {
  const p = block.props;
  return `
    <figure class="block quote"${idAttr(block)}>
      <blockquote><p>${inline(p.text || '')}</p></blockquote>
      ${p.attribution ? `<figcaption>&mdash; ${inline(p.attribution)}</figcaption>` : ''}
    </figure>`;
}

function renderCta(block) {
  const p = block.props;
  const button = p['button-label']
    ? `<a class="btn-primary" href="${esc(safeHref(p['cta-href'] || (p['button-href'] || pageHref(p['button-route'] || 'home'))))}">${inline(p['button-label'])}</a>`
    : '';
  return `
    <section class="block cta"${idAttr(block)}>
      <div class="wrap">
        ${p.title ? `<h2 class="section-heading">${inline(p.title)}</h2>` : ''}
        ${p.text ? `<p>${inline(p.text)}</p>` : ''}
        ${button}
      </div>
    </section>`;
}

function renderTeam(block) {
  const initials = (name = '') =>
    name
      .replace(/[^A-Za-z\s-]/g, '')
      .split(/[\s-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  const cards = block.items
    .map(
      (item) => `
        <article class="testi-card">
          <div class="testi-avatar" aria-hidden="true">${esc(initials(item.title))}</div>
          <h3 class="testi-name">${inline(item.title)}</h3>
          ${item.props.role ? `<p class="testi-role">${inline(item.props.role)}</p>` : ''}
          ${item.props.text ? `<p class="testi-quote">${inline(item.props.text)}</p>` : ''}
        </article>`
    )
    .join('');
  return `<section class="block team"${idAttr(block)}>${sectionIntro(block)}<div class="testi-grid">${cards}</div></section>`;
}

function renderUnknown(block) {
  console.warn(`Unknown block type "${block.type}" — skipped.`);
  return '';
}

const BLOCK_RENDERERS = {
  hero: renderHero,
  problem: renderProblem,
  steps: renderSteps,
  'roi-calculator': renderRoiCalculator,
  'feature-tabs': renderFeatureTabs,
  pricing: renderPricing,
  testimonials: renderTestimonials,
  faq: renderFaq,
  'cta-demo': renderCtaDemo,
  features: renderFeatures,
  columns: renderColumns,
  content: renderContent,
  quote: renderQuote,
  cta: renderCta,
  team: renderTeam,
  unknown: renderUnknown,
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
  const hash = window.location.hash;
  // In-page anchors (#how, #roi, #pricing) only scroll; they never re-render.
  if (hash && !hash.startsWith('#/') && appEl.dataset.rendered === '1') return;

  const route = getRoute();
  const page = findPage(route);
  const meta = state.site.metadata;
  const siteTitle = meta.title || '';

  if (!page) {
    appEl.innerHTML = `
      <section class="cta-section">
        <div class="wrap">
          <div class="section-label">404</div>
          <h2>Page not found</h2>
          <p>No page in <code>schemas/pages.schema.md</code> matches route <code>${esc(route)}</code>.</p>
          <a class="btn-primary" href="#/">Back to the home page</a>
        </div>
      </section>`;
    document.title = `Page not found · ${siteTitle}`;
    setActiveNav('__none__');
    if (statusEl) statusEl.textContent = 'Page not found';
    appEl.dataset.rendered = '1';
    window.scrollTo(0, 0);
    return;
  }

  appEl.innerHTML = page.blocks.map(renderBlock).join('\n');
  appEl.dataset.rendered = '1';

  document.title = page.title && page.title !== siteTitle
    ? `${page.title} · ${siteTitle}`
    : (page.title || siteTitle);
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) metaDescription.setAttribute('content', page.description || meta.description || '');
  setActiveNav(normalizeRoute(page.route));
  if (statusEl) statusEl.textContent = `Showing page: ${page.nav || page.title}`;

  initPageInteractions();
}

function initPageInteractions() {
  updateRoi();
  animateCounters();

  const hash = window.location.hash;
  if (hash && !hash.startsWith('#/')) {
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) {
      target.scrollIntoView();
      return;
    }
  }
  window.scrollTo(0, 0);
  const firstHeading = appEl.querySelector('h1, h2');
  if (firstHeading) {
    firstHeading.tabIndex = -1;
    firstHeading.focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ */
/* Page interactions                                                   */
/* ------------------------------------------------------------------ */

function animateCounters() {
  const els = appEl.querySelectorAll('[data-count-from][data-count-to]');
  if (!els.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    els.forEach((el) => { el.textContent = el.dataset.countTo; });
    return;
  }
  els.forEach((el) => { el.textContent = el.dataset.countFrom; });
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  window.setTimeout(() => {
    els.forEach((el) => {
      const from = Number(el.dataset.countFrom) || 0;
      const to = Number(el.dataset.countTo) || 0;
      const duration = 2000;
      let start = null;
      const step = (ts) => {
        if (start === null) start = ts;
        const p = Math.min((ts - start) / duration, 1);
        el.textContent = String(Math.round(from + (to - from) * easeOut(p)));
        if (p < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    });
  }, 800);
}

function fmtRand(n) {
  return 'R ' + Math.round(n).toLocaleString('en-ZA');
}

function updateRoi() {
  const card = appEl.querySelector('.roi-card');
  if (!card) return;
  const jvEl = card.querySelector('#jv');
  const jmEl = card.querySelector('#jm');
  const grEl = card.querySelector('#gr');
  const prodEl = card.querySelector('#prod');
  if (!jvEl || !jmEl || !grEl || !prodEl) return;

  const jv = Number(jvEl.value);
  const jm = Number(jmEl.value);
  const gr = Number(grEl.value);
  const opt = prodEl.selectedOptions[0];
  const cost = Number(opt ? opt.value : 0) || 0;
  const modules = opt ? opt.dataset.modules || '' : '';
  const setText = (id, text) => {
    const el = card.querySelector('#' + id);
    if (el) el.textContent = text;
  };

  setText('jv-d', fmtRand(jv));
  setText('jm-d', String(jm));
  setText('gr-d', String(gr));

  const cur = jv * jm;
  const hasRev = modules.indexOf('reviews') !== -1;
  const hasCRM = modules.indexOf('crm') !== -1;
  const uplift = gr < 15 ? 0.28 : gr < 50 ? 0.15 : 0.05;
  const revNew = hasRev ? jm * uplift * jv : 0;
  const crmNew = hasCRM ? jm * 0.20 * jv : 0;
  const totalNew = revNew + crmNew;
  const net = totalNew - cost;
  const roi = cost > 0 ? Math.round(((totalNew - cost) / cost) * 100) : 0;

  setText('ro-cur', fmtRand(cur));
  setText('ro-rev', hasRev ? '+' + fmtRand(revNew) : 'N/A');
  setText('ro-crm', hasCRM ? '+' + fmtRand(crmNew) : 'N/A');
  setText('ro-new', '+' + fmtRand(totalNew));
  setText('ro-cost', '-' + fmtRand(cost));
  setText('ro-net', '+' + fmtRand(net));
  setText('roi-pct', roi + '% ROI');
}

function getModal() {
  return document.getElementById('demoModal');
}

function openModal() {
  const modal = getModal();
  if (!modal) return;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  const firstField = modal.querySelector('#m-name');
  if (firstField) firstField.focus({ preventScroll: true });
}

function closeModal() {
  const modal = getModal();
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  const formWrap = modal.querySelector('#modal-form-wrap');
  const success = modal.querySelector('#modal-success');
  if (formWrap) formWrap.style.display = '';
  if (success) success.style.display = 'none';
}

function submitModal() {
  const modal = getModal();
  if (!modal) return;
  const nameEl = modal.querySelector('#m-name');
  const phoneEl = modal.querySelector('#m-phone');
  const name = nameEl ? nameEl.value.trim() : '';
  const phone = phoneEl ? phoneEl.value.trim() : '';
  if (!name || !phone) {
    window.alert('Please fill in your name and phone number.');
    return;
  }
  const formWrap = modal.querySelector('#modal-form-wrap');
  const success = modal.querySelector('#modal-success');
  if (formWrap) formWrap.style.display = 'none';
  if (success) success.style.display = 'block';
}

function activateTab(btn) {
  const key = btn.dataset.tab;
  const root = btn.closest('.features');
  if (!root) return;
  root.querySelectorAll('.feat-tab').forEach((b) => {
    const on = b === btn;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  root.querySelectorAll('.feat-content').forEach((panel) => {
    panel.classList.toggle('active', panel.dataset.panel === key);
  });
}

function toggleFaq(btn) {
  const ans = btn.nextElementSibling;
  if (!ans) return;
  const isOpen = ans.classList.contains('open');
  document.querySelectorAll('.faq-a.open').forEach((a) => a.classList.remove('open'));
  document.querySelectorAll('.faq-q.open').forEach((q) => {
    q.classList.remove('open');
    q.setAttribute('aria-expanded', 'false');
  });
  if (!isOpen) {
    ans.classList.add('open');
    btn.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
  }
}

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  if (target.matches('.modal-overlay')) { closeModal(); return; }

  if (target.closest('[data-demo-open]')) {
    event.preventDefault();
    openModal();
    return;
  }

  if (target.closest('[data-cta-submit]')) {
    const name = (document.getElementById('cta-name')?.value || '').trim();
    const phone = (document.getElementById('cta-phone')?.value || '').trim();
    if (name && phone) openModal();
    else {
      const field = !name ? document.getElementById('cta-name') : document.getElementById('cta-phone');
      if (field) field.focus();
    }
    return;
  }

  if (target.closest('[data-modal-close]')) { closeModal(); return; }
  if (target.closest('[data-modal-submit]')) { submitModal(); return; }

  const tab = target.closest('.feat-tab');
  if (tab) { activateTab(tab); return; }

  const faq = target.closest('.faq-q');
  if (faq) { toggleFaq(faq); }
});

document.addEventListener('input', (event) => {
  const target = event.target;
  if (target instanceof Element && target.closest('.roi-card')) updateRoi();
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (target instanceof Element && target.closest('.roi-card')) updateRoi();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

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
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) metaDescription.setAttribute('content', data.site.metadata.description || '');
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute('href', document.location.href.split('#')[0]);

  renderBrand();
  renderFooter();
  renderNav();
  renderPage();
}

themeBtn?.addEventListener('click', cycleTheme);
window.addEventListener('hashchange', renderPage);

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
