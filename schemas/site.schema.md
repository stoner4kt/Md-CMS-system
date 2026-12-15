# Site Schema

> The single source of truth for **site-wide settings**. Metadata, theme
> tokens, navigation, and the footer all live here and are read at runtime by
> `src/parser.js` and applied by `src/app.js`. Edit any value and reload —
> there is no build step.

## Metadata

- title: Acme Studio
- tagline: A Markdown-driven, framework-free CMS
- description: A tiny static site CMS that renders plain Markdown schemas into a semantic, accessible, themeable website. No frameworks. No build step. No lock-in.
- author: Acme Studio Team
- language: en
- generator: markdown-site-cms

## Theme

Theme tokens are native CSS custom properties. They are applied to `:root`
automatically, so this table is the only place you ever edit colours, type,
spacing, and elevation.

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

Applied to `[data-theme="dark"]`. The same keys, tuned for low-light reading.
The toggle in the header persists your preference and falls back to the
operating system setting.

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

Each entry is a link label, the route of a page defined in
`schemas/pages.schema.md`, and an optional description used for the link's
title attribute.

- [Home](.) — The front page, straight to the point.
- [Guide](guide) — Every block in the schema language, documented and demonstrated.
- [About](about) — How Acme Studio works and who builds it.
- [Connect](connect) — Get in touch with the team.

## Footer

- text: Built by hand with Markdown schemas, CSS custom properties, and vanilla JavaScript.
- link-label: View the source on GitHub
- link-href: https://github.com