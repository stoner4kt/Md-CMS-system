# Site Schema — TradePro

> Single source of truth for the TradePro marketing site: metadata, theme
> tokens, navigation, and footer. The Markdown is read at runtime by
> `src/parser.js` and applied by `src/app.js` — no build step.

## Metadata

- title: TradePro — Reviews & CRM for Trade Businesses
- tagline: Reviews & CRM for trade businesses
- description: Stop losing jobs to competitors with more reviews. TradePro automatically collects reviews after every job and catches every lead — built for plumbers, electricians, HVAC, roofers and landscapers.
- author: TradePro by Conextsol
- language: en
- brand: TradePro
- brand-accent: Pro

## Theme

TradePro runs a single dark theme; its tokens are native CSS custom
properties applied to `:root`. Change a value here to re-skin the whole site.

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
- --color-code-bg: #161B24
- --color-code-text: #F0F2F7
- --font-heading: 'Syne', system-ui, sans-serif
- --font-body: 'Inter', system-ui, sans-serif
- --font-mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace
- --space-page: 1.5rem
- --radius: 10px
- --max-width: 1080px
- --shadow: 0 20px 50px rgb(0 0 0 / 35%)

## Navigation

In-page anchors (#how, #roi, #pricing) scroll to the matching block inside
`schemas/pages.schema.md`.

- [How it works](#how) — Three steps. Runs itself.
- [ROI Calculator](#roi) — See what TradePro is worth for your business
- [Pricing](#pricing) — Straightforward pricing, no hidden fees

## Navigation CTA

- label: Get a Demo
- action: demo

## Footer

- text: © 2026 TradePro by [Conextsol](https://conextsol.com). All rights reserved.

## Footer Links

- [Privacy](#)
- [Terms](#)
- [Contact](mailto:hello@conextsol.com)
