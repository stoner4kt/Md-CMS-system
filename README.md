# Acme Studio — a Markdown-driven static site CMS

Acme Studio is a complete, self-contained static-site CMS. The whole site,
including its theme and navigation, lives in two plain Markdown files under
`schemas/`. A few kilobytes of vanilla JavaScript parse those files in the
browser and render them into a fast, accessible, themeable website.

There are **no frameworks, no packages, and no build step**. Everything runs
natively in modern browsers, and every internal reference is a relative path,
so the same folder behaves identically on a domain root, a subpath, a local
server, or a static host.

---

## Repository layout

```
.
├── README.md                 # This file
├── schemas/                  # Single source of truth — edit these, nothing else
│   ├── site.schema.md        #   Metadata, theme tokens, navigation, footer
│   └── pages.schema.md       #   Pages and every content block
├── assets/                   # Relative-pathed media, icons, static resources
│   ├── icons/                # logo, favicon, feature icons
│   └── media/                # hero screenshot and other imagery
└── src/                      # The application — read-only once you like it
    ├── index.html            # Semantic HTML shell
    ├── styles.css            # Design system built on CSS custom properties
    ├── app.js                # Boot, schema loading, block renderers, routing
    └── parser.js             # Lightweight Markdown parser + schema readers
```

The flow is a one-way street:

1. **You edit the schemas.** Everything meaningful — pages, content, links,
   colors, fonts, navigation — is expressed as Markdown in `schemas/`.
2. **The browser reads them.** `app.js` fetches the two schema files using
   relative paths.
3. **They are rendered.** `parser.js` turns Markdown into a plain object,
   and `app.js` turns that object into semantic, accessible HTML.

Because `index.html` lives in `src/`, asset references from the schemas point
one level up, e.g. `../assets/icons/semantic.svg`. This keeps the repository
portable: copy the whole folder and it works anywhere.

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

Opening `src/index.html` directly through the file system (`file://`) also
works: most browsers block the schema fetch, so the app falls back to an
embedded copy and shows a notice instead of failing silently.

---

## The schema language

Both schema files are ordinary Markdown with a small, strictly documented
convention: settings are `- key: value` list items under headings. The parser
is deliberately simple, so the format stays predictable.

### `schemas/site.schema.md`

Site-wide settings only.

| Section | Purpose | Example entries |
| --- | --- | --- |
| `## Metadata` | Document metadata | `title`, `tagline`, `description`, `author`, `language` |
| `## Theme` | Light theme tokens | `--color-bg`, `--color-text`, `--font-heading`, … |
| `## Theme: dark` | Dark theme tokens | same keys, tuned for dark mode |
| `## Navigation` | Header links | `- [Home](.) — The front page` |
| `## Footer` | Footer text and link | `text`, `link-label`, `link-href` |

```markdown
## Metadata

- title: Acme Studio
- language: en

## Theme

- --color-bg: #faf6ef
- --color-text: #221d17
- --font-heading: Georgia, 'Times New Roman', serif

## Theme: dark

- --color-bg: #161310
- --color-text: #f2ebdd

## Navigation

- [Home](.) — The front page
- [Guide](guide) — How the schema works

## Footer

- text: Built with Markdown and vanilla JavaScript.
- link-label: View the source
- link-href: https://github.com
```

**Theme tokens are native CSS custom properties.** `app.js` writes them into a
`<style>` tag that overrides `:root` (light) and `:root[data-theme="dark"]`
(dark), so the `theme` section of the schema is the only file you ever touch
to re-skin the site.

Navigation entries are `- [Label](route) — description`. The `route` must
match a page route in `pages.schema.md`; `.` is shorthand for the default
(home) page. The description becomes the link's `title` tooltip.

### `schemas/pages.schema.md`

Every page is a `## Page:` section, followed by any number of
`### Block:` sections. Settings under the `## Page:` heading configure the
page itself:

| Key | Meaning |
| --- | --- |
| `route` | URL fragment for the page, e.g. `guide` → `#/guide` |
| `nav` | Label shown in the header (omit to hide the page) |
| `title` | Page heading and browser-tab title |
| `default: true` | Page shown at the bare URL |
| `description` | Meta description for the page |

```markdown
## Page: Guide

- route: guide
- nav: Guide
- title: Schema Guide
- description: Everything the schema language can do.

### Block: hero

- eyebrow: Reference
- heading: The schema language, explained.
- lede: Every block, documented and demonstrated.
```

#### Content blocks

`content` blocks hold arbitrary Markdown prose. The `### Block:` heading is
followed by optional `- key: value` settings (a blank line, then the body):

```markdown
### Block: content

- title: Markdown you already know

Headings, **bold**, *emphasis*, \`code\`, lists, tables, quotes, fenced code,
images, and links all work exactly as you expect.
```

Two rules keep the format unambiguous:

- The settings of a block are the `- key: value` lines that come first.
  Once the Markdown body starts, all lines belong to the body.
- `## Page:`, `### Block:`, and `#### Item:` headings are reserved syntax.
  Headings with other text (like `### A third-level heading` inside prose)
  are body content.

#### Block reference

| Block | Renders as | Key settings |
| --- | --- | --- |
| `hero` | Large call-to-action band | `eyebrow`, `heading`, `lede`, `image`, `image-alt`, `cta-label`, `cta-route`, `cta-href`, `secondary-label`, `secondary-route` |
| `content` | Rich Markdown prose | optional `title`, then body |
| `features` | Card grid | `title`, `columns` (`2`–`6`, default `3`) + `#### Item` cards |
| `columns` | Multi-column layout | `title`, `columns` + `#### Item` cards |
| `steps` | Numbered steps | `title` + `#### Item` steps |
| `quote` | Pull quote | `text`, `attribution` |
| `cta` | Action band | `title`, `text`, `button-label`, `button-route` or `button-href` |
| `team` | People grid | `title` + `#### Item` entries with `role`, `text` |

#### Repeatable items

`features`, `columns`, `steps`, and `team` take repeated `#### Item:` entries:

```markdown
### Block: features

- title: Built for the way you already work.
- columns: 3

#### Item: Semantic HTML

- icon: ../assets/icons/semantic.svg
- text: Every block renders to clean, semantic markup.

#### Item: Zero dependencies

- icon: ../assets/icons/vanilla.svg
- text: Pure HTML, CSS, and ES modules.
```

`team` items skip the icon — the app draws an initials avatar from the item
title. `features` items accept optional `link-label` / `link-href` to turn
the card into a link.

---

## Markdown support

`src/parser.js` implements a pragmatic CommonMark-flavoured subset, so block
bodies feel like every Markdown editor you have used:

- ATX headings `#` … `######`
- Paragraphs with soft breaks and trailing-two-space hard breaks
- Fenced code blocks with language labels (```js, ```markdown, …)
- Blockquotes, including multi-paragraph quotes
- Nested bullet (`-`, `*`, `+`) and ordered (`1.`) lists with lazy continuation
- Pipe tables with `:---` alignment
- Horizontal rules `---`
- Inline emphasis `*em*`, strong `**strong**`, strikethrough `~~del~~`
- Inline code spans `` `code` ``
- Links `[text](./route)` and images `![alt](../assets/…)` with optional titles
- Auto-linked `<https://…>` URLs and email addresses
- Backslash escapes and HTML-escaping of unsanitized input

Links to other pages use the same route syntax as navigation, e.g.
`[Continue reading](./)`. Asset and link paths are resolved by the browser
relative to `src/index.html`, so `../assets/…` and `./` always point at the
right place — on any host, at any depth.

---

## Theming and accessibility

- **Theming.** Every color, font, spacing, and shadow token is a native CSS
  custom property. The site ships a dark theme and a toggle that remembers
  your choice and falls back to the OS setting.
- **Semantics.** Blocks render to real landmarks and elements: `section`,
  `article`, `figure`, `blockquote`, `pre`, proper `h1`–`h6`, and table
  headers. Unordered and ordered content lists become `<ul>`/`<ol>`.
- **Assistive tech.** A skip-to-content link, `aria-current` on the active
  nav item, `aria-live` route announcements, visible focus rings, focus moved
  to the page heading on navigation, and descriptive button labels.
- **Reduced motion and print.** `prefers-reduced-motion` and `@media print`
  rules are included.

---

## Deploying

Because everything is relative, deploying is copying the repository (or just
the `schemas/`, `assets/`, and `src/` folders) to any host that serves static
files. The entry point is `src/index.html`.

### GitHub Pages

1. Push the repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select
   `main`, and set the folder to `/` (or `/docs` if you moved the files).
4. Your site is live at `https://<user>.github.io/<repo>/src/index.html`.

There is no build step, so no Actions workflow is required.

### Netlify

1. **Add new site → Import an existing project** and connect the repository.
2. Under **Build settings**, set *Base directory* to the repository root and
   leave the *Build command* empty.
3. Set *Publish directory* to `src`.
4. Deploy. To use a subpath-friendly URL, Netlify handles relative paths
   automatically.

### Cloudflare Pages

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Pages →
   Connect to Git** and connect the repository.
2. In **Build configuration**, set *Build command* to nothing and *Build
   output directory* to `src`.
3. Deploy — the same files serve every deployment branch.

> Because routing is hash-based (`#/guide`), no server rewrites are needed on
> any host, and the exact same code runs under a domain root, a `/docs`
> subpath, or a preview deployment URL.

---

## Contract with contributors

- **`schemas/` is content.** Changes to structure, pages, or theming belong
  there first; update the schema before touching code.
- **`src/parser.js` is the only parser.** If a user writes Markdown that
  should render a certain way, the change belongs in the parser, not in
  per-page markup.
- **Keep it dependency-free.** No new frameworks, packages, or build steps.
  Native browser APIs only.
- **Keep paths relative.** No absolute URLs or `/root`-anchored references
  for internal resources.

---

*Generated by an AI agent (OpenHands) on behalf of the repository owner.*