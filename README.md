# TradePro — a Markdown-driven static marketing site

TradePro is a complete, self-contained marketing site for trade businesses
(plumbers, electricians, HVAC, roofers, landscapers, general contractors)
running on the **Md-CMS** pattern: the whole site — copy, navigation, theme,
pricing, FAQ, and every section — lives in two plain Markdown files under
`schemas/`. A few kilobytes of vanilla JavaScript parse those files in the
browser and render them into a fast, accessible website.

There are **no frameworks, no packages, and no build step**. No React, Vue,
Tailwind, Bootstrap, jQuery, npm, or bundler. Everything runs natively in
modern browsers, and every internal reference uses relative paths (`./`,
`../`), so the same folder behaves identically on a domain root, a subpath,
a local server, or a static host.

---

## Repository layout

```
.
├── README.md                 # This file
├── schemas/                  # Single source of truth — edit these, nothing else
│   ├── site.schema.md        #   Metadata, theme tokens, nav, nav CTA, footer
│   └── pages.schema.md       #   Pages and every content block
├── assets/                   # Relative-pathed media, icons, static resources
│   └── icons/favicon.svg
└── src/                      # The application shell + design system
    ├── index.html            # Semantic HTML shell
    ├── styles.css            # Design tokens as native CSS custom properties
    ├── app.js                # Boot, schema loading, block renderers, interactions
    └── parser.js             # Lightweight Markdown parser + schema readers
```

The flow is one-way:

1. **You edit the schemas.** Copy, links, ordering, colors, and fonts are all
   expressed as Markdown in `schemas/`.
2. **The browser reads them.** `app.js` fetches the two schema files using
   relative paths (`../schemas/…`, relative to `src/index.html`).
3. **They are rendered.** `parser.js` turns Markdown into plain objects, and
   `app.js` turns those objects into semantic, accessible HTML.

Because `index.html` lives in `src/`, schema references to assets point one
level up, e.g. `../assets/icons/favicon.svg`. Copy the whole folder and it
works anywhere. If the schema files cannot be fetched (for example when the
file is opened directly through `file://`), the app falls back to an embedded
copy and shows a notice instead of failing silently.

---

## Run it locally

Any static file server works. From the repository root:

```bash
python3 -m http.server 8000
# then open http://localhost:8000/src/index.html
```

Or with Node:

```bash
npx serve .           # then open http://localhost:8000/src/index.html
```

Open the page with the `src/index.html` path — the app resolves `../schemas/`
from there. Editing a schema and reloading applies the change immediately.

---

## The schema language

Both schema files are ordinary Markdown with a small, strict convention:
settings are `- key: value` list items under headings. Headings that start
with `## Page:`, `### Block:`, and `#### Item:` are reserved syntax; any other
heading inside a block body is ordinary Markdown content.

### `schemas/site.schema.md`

Site-wide settings only.

| Section | Purpose | Example entries |
| --- | --- | --- |
| `## Metadata` | Document metadata and brand | `title`, `tagline`, `description`, `author`, `language`, `brand`, `brand-accent` |
| `## Theme` | Base theme tokens (native CSS custom properties) | `--color-bg`, `--color-text`, `--font-heading`, … |
| `## Theme: dark` | Optional dark-theme overrides | same keys, tuned for dark mode |
| `## Navigation` | Header links (page routes or in-page anchors) | `- [Pricing](#pricing)` |
| `## Navigation CTA` | Optional header call-to-action button | `label`, `action` (`demo` opens the demo modal) |
| `## Footer` | Footer text (inline Markdown supported) | `text` |
| `## Footer Links` | Footer links | `- [Privacy](#)`, `- [Contact](mailto:…)` |

```markdown
## Metadata

- title: TradePro — Reviews & CRM for Trade Businesses
- brand: TradePro
- brand-accent: Pro

## Theme

- --color-bg: #0D1117
- --color-text: #F0F2F7
- --color-accent: #FF5500

## Navigation

- [How it works](#how)
- [ROI Calculator](#roi)
- [Pricing](#pricing)

## Navigation CTA

- label: Get a Demo
- action: demo

## Footer

- text: © 2026 TradePro by [Conextsol](https://conextsol.com). All rights reserved.

## Footer Links

- [Privacy](#)
- [Terms](#)
- [Contact](mailto:hello@conextsol.com)
```

**Theme tokens are native CSS custom properties.** `app.js` writes them into a
`<style id="schema-theme">` element that overrides `:root` (and
`:root[data-theme="dark"]` when a `## Theme: dark` section exists), so the
`## Theme` section is the only place to touch to re-skin the site. TradePro
ships a single dark theme; when no dark tokens are present, the theme toggle
stays hidden automatically.

Navigation entries are `- [Label](target) — optional description`. A target
that starts with `#` is an in-page anchor that scrolls to the block whose
`id` prop matches (`#roi` → `### Block: roi-calculator` with `- id: roi`).
Any other target is a page route from `pages.schema.md` (`.` means the default
home page). In-page anchors never re-render the route; they only scroll.

### `schemas/pages.schema.md`

Every page is a `## Page:` section followed by any number of `### Block:`
sections. Settings under the `## Page:` heading configure the page itself:

| Key | Meaning |
| --- | --- |
| `route` | URL fragment for the page, e.g. `home` → `#/` |
| `nav` | Label used in the screen-reader route announcement |
| `title` | Browser-tab title (also used for the page heading) |
| `default: true` | Page shown at the bare URL |
| `description` | Meta description for the page |

```markdown
## Page: Home

- route: home
- default: true
- title: TradePro — Reviews & CRM for Trade Businesses
- nav: Home
- description: Stop losing jobs to competitors with more reviews.
```

#### Blocks and repeatable items

Each block starts with `### Block: <type>`, followed by `- key: value` props.
Repeatable entries start with `#### Item: <title>` followed by their own
`- key: value` props. A block may also carry a Markdown body (used by generic
`content` blocks). Two rules keep the format unambiguous:

- Props must come before any prose/body inside a block; once body content
  starts, everything belongs to the body.
- `- key: value` lines inside an `#### Item:` that are not props become the
  item's list body (used for pricing feature lists; `~~removed~~` renders as
  a muted, struck-through feature).

#### TradePro block reference

| Block | Renders as | Key props | Items |
| --- | --- | --- | --- |
| `hero` | Split hero: copy + live review visual | `id`, `eyebrow`, `heading`, `lede`, `cta-label`, `cta-action` (`demo` or link), `cta-href`, `cta-route`, `secondary-label`, `secondary-href`, `aside-label`, `aside-avatar`, `aside-business`, `aside-trade`, `aside-before`, `aside-after`, `aside-before-stars`, `aside-after-stars`, `aside-pill-prefix`, `aside-pill-count`, `aside-pill-text` | `kind: trust` (checkmark line); `kind: review` with `stars`, `text` |
| `problem` | Three-card problem section | `id`, `label`, `heading`, `lede` | `icon`, `text` |
| `steps` | Numbered "how it works" steps | `id`, `label`, `heading`, `lede` | title + `text` |
| `roi-calculator` | Interactive ROI calculator | `id`, `label`, `heading`, `lede`, `job-value`, `job-value-min`, `job-value-max`, `job-value-step`, `jobs`, `jobs-min`, `jobs-max`, `jobs-step`, `reviews`, `reviews-min`, `reviews-max`, `reviews-step`, `disclaimer` | `value` (monthly cost), `modules` (`reviews`, `crm`, or `reviews,crm`), optional `default: true` |
| `feature-tabs` | Tabbed feature list + UI mockup | `id`, `label`, `heading` | `kind: tab` with `key` and `mockup` (`reviews`, `crm`, `combined`); feature entries with `tab: <key>` and `text` |
| `pricing` | Three-plan pricing grid | `id`, `label`, `heading`, `lede`, `note` | `price`, `period`, `setup`, `featured: true`, `badge`, `cta-label`, `cta-action`, `cta-style` (`primary`/`outline`); list body = features, `~~text~~` = muted/removed |
| `testimonials` | Testimonial cards | `label`, `heading` | `quote`, `role`, `avatar`, `stars` |
| `faq` | Accessible accordion | `label`, `heading` | title = question, `text` = answer |
| `cta-demo` | CTA band + inline form + demo modal | `heading`, `text`, `button-label`, `name-placeholder`, `phone-placeholder`, `note`, `modal-*` props (`modal-title`, `modal-text`, `modal-name-label`, `modal-name-placeholder`, `modal-phone-label`, `modal-phone-placeholder`, `modal-trade-label`, `modal-product-label`, `modal-button-label`, `modal-success-title`, `modal-success-text`) | `kind: trade` (trade dropdown options); `kind: product` (product dropdown options) |

Generic CMS blocks are also available for future pages: `content` (Markdown
body, optional `title`), `quote` (`text`, `attribution`), `cta`
(`title`, `text`, `button-label`, `button-href`/`button-route`), `features`
and `columns` (card grids), and `team` (people grid). Unknown block types are
skipped with a console warning rather than breaking the page.

Example: a pricing plan with a features list

```markdown
### Block: pricing

- id: pricing
- label: Pricing
- heading: Straightforward pricing.<br>No hidden fees.
- note: Annual plan available: pay 11 months, get 12. All prices exclude VAT.

#### Item: TradePro CRM

- price: R550
- period: /month
- setup: + R2,500 once-off setup
- featured: true
- badge: Most popular
- cta-label: Get started
- cta-action: demo
- cta-style: primary

- Lead pipeline dashboard
- One-click lead conversion
- ~~Review widget & automation~~
```

---

## Interactive behaviour

All interactions are wired generically from the rendered blocks in `app.js`,
so editing quantities, labels, or options in the schema changes them without
touching JavaScript:

- **ROI calculator** — reads the range inputs and the selected product option.
  Returns use the product's `modules` (`reviews`, `crm`, or both):
  - review uplift is `28%` when the current review count is under 15, `15%`
    when under 50, and `5%` at 50 or more;
  - CRM recovers `20%` of monthly job value in lost leads;
  - monthly ROI = `(new revenue − monthly cost) / monthly cost`.
  Clients are formatted with the `en-ZA` locale.
- **Feature tabs** — clicking a tab toggles the active panel, `aria-pressed`,
  and the matching mockup (`reviews`, `crm`, or `combined`).
- **FAQ accordion** — one answer open at a time; `aria-expanded`,
  `aria-controls`, and `aria-labelledby` stay in sync.
- **Demo modal** — opened by the nav CTA, the hero CTA, pricing buttons, or
  the bottom CTA form (when name and phone are filled); closes on `✕`,
  Escape, or an overlay click; the form swaps to a success panel on submit.
- **Review counters** — the hero's `7 → 54` and `↑ 4` counters animate once
  on load with `requestAnimationFrame`; `prefers-reduced-motion` jumps
  straight to the final values.

The demo form is presentation-only in this static build — submissions are
confirmed in the browser and are not sent anywhere. Wire `submitModal()` in
`app.js` to your form endpoint or CRM when ready.

---

## Markdown support

`src/parser.js` implements a pragmatic CommonMark-flavoured subset, so block
bodies and inline values feel like any Markdown editor:

- ATX headings `#` … `######`
- Paragraphs with soft breaks and trailing-two-space hard breaks
- Inline `<br>` tags pass through for deliberate line breaks
- Fenced code blocks with language labels
- Blockquotes, nested bullet/ordered lists, pipe tables, horizontal rules
- Inline `*em*`, `**strong**`, `~~strikethrough~~`, and `` `code` ``
- Links and images with optional titles, auto-linked URLs and emails
- Backslash escapes, and HTML-escaping of unsanitized input

Both `app.js` and `parser.js` guard URLs (`safeHref`) against
`javascript:`, `vbscript:`, and `data:` schemes.

---

## Theming and accessibility

- **Theming.** Every colour, font, and spacing token is a native CSS custom
  property. `src/styles.css` holds the TradePro defaults for first paint;
  `schemas/site.schema.md` overrides them at runtime.
- **Semantics.** Sections use real landmarks and elements (`header`, `nav`,
  `main`, `section`, `footer`, `button`, `h1`–`h4`), with a single `h1`.
- **Assistive tech.** Skip link, `aria-current` on active nav routes,
  `aria-live` route status, visible `:focus-visible` rings, labelled form
  fields, `aria-expanded` on FAQ items, and focus moved to the first heading
  on load.
- **Motion.** Counter animation and transitions respect
  `prefers-reduced-motion`.
- **Emoji.** Icons in the schema are emoji; the CSS includes a colour-emoji
  font stack so they render consistently across platforms.

---

## Deploying

Everything is relative and there is no build step, so deployment is copying
the repository (or the `schemas/`, `assets/`, and `src/` folders) to any
static host. **The entry point is `src/index.html`**, and the site root must
serve both `src/` and `schemas/` because the app fetches
`../schemas/site.schema.md` and `../schemas/pages.schema.md` relative to
`src/index.html`.

### GitHub Pages

1. Push the repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select
   your branch, and set the folder to `/` (repository root).
4. The site is live at `https://<user>.github.io/<repo>/src/index.html`.

No Actions workflow is required.

### Netlify

1. **Add new site → Import an existing project** and connect the repository.
2. Set *Base directory* to the repository root, leave the *Build command*
   empty, and set *Publish directory* to `.` (the repository root).
3. Deploy, then open `/src/index.html` on the assigned URL.

Do not point the publish directory at `src/` on its own — the schema fetch
needs `schemas/` one level above `src/`.

### Cloudflare Pages

1. Open **Workers & Pages → Create → Pages → Connect to Git** and connect
   the repository.
2. Leave *Build command* empty and set *Build output directory* to `/`
   (repository root).
3. Deploy and open `/src/index.html`.

### Subpath and preview deployments

Routing is hash-based (`#/`), anchor links are in-page (`#roi`), and every
asset, stylesheet, module, and schema request is relative. The exact same
files therefore work under a domain root, a GitHub Pages project subpath
(`/<repo>/`), a Netlify or Cloudflare preview URL, or a local server — no
server rewrites or redirects are needed.

If you prefer a shorter URL, add a redirect on your host from `/` to
`/src/index.html` while keeping the `/src/index.html` path intact, or move the
files only if you also update every relative reference (`../schemas/…`) in
`src/index.html` and `src/app.js`.

---

## Contract with contributors

- **`schemas/` is content.** Structure, copy, pages, and theming changes
  belong there first; update the schema before touching code.
- **`src/parser.js` is the only parser.** Markdown rendering fixes belong in
  the parser, not in per-page markup.
- **Keep it dependency-free.** No frameworks, packages, CDN scripts, or build
  steps. Native browser APIs only (Google Fonts links in `index.html` are the
  sole external request and degrade gracefully).
- **Keep paths relative.** No absolute or `/root`-anchored references for
  internal resources.
- **Keep the design tokens in the schema.** New colours or fonts should be
  added as `--` custom properties in `schemas/site.schema.md` and mirrored in
  the `:root` defaults in `src/styles.css`.

---

*Generated by an AI agent (OpenHands) on behalf of the repository owner.*
