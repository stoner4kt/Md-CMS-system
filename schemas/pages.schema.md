# Pages Schema

> Every page in the site is defined here. A page is a `## Page:` section made
> of `### Block:` sections; each block renders to semantic, accessible HTML at
> runtime. Read the full reference in `README.md`, or the living guide on the
> Guide page itself.

## Page: Home

- route: home
- default: true
- title: Acme Studio
- nav: Home
- description: Acme Studio turns two Markdown schema files into a fast, themeable, accessible website. No frameworks, no build step.

### Block: hero

- eyebrow: Markdown-driven static site CMS
- heading: Ship a whole site from plain Markdown.
- lede: No frameworks. No build step. No lock-in. Edit two Markdown files and Acme Studio renders a fast, accessible, themeable website in any modern browser.
- image: ../assets/media/hero-screenshot.svg
- image-alt: A browser window showing Acme Studio rendered from the schema
- cta-label: Read the guide
- cta-route: guide
- secondary-label: Say hello
- secondary-route: connect

### Block: features

- title: Built for the way you already work.
- columns: 3

#### Item: Semantic HTML

- icon: ../assets/icons/semantic.svg
- text: Every block renders to clean, semantic markup — headings, lists, tables, and landmarks out of the box.

#### Item: Zero dependencies

- icon: ../assets/icons/vanilla.svg
- text: Pure HTML, CSS, and ES modules. No npm, no bundler, nothing to install, audit, or upgrade.

#### Item: Portable by design

- icon: ../assets/icons/workflow.svg
- text: Strict relative paths mean the same folder runs on GitHub Pages, Netlify, Cloudflare Pages, or a USB stick.

### Block: steps

- title: From schema to site in three steps.

#### Item: Describe

- text: Edit `schemas/site.schema.md` for theme, metadata, and navigation. Add or edit pages in `schemas/pages.schema.md`.

#### Item: Refresh

- text: Save and reload. The parser reads the Markdown and rebuilds the page instantly. There is no generate step and no cache to bust.

#### Item: Deploy

- text: Serve the folder anywhere static files are served. Drop it on GitHub Pages in about a minute.

### Block: quote

- text: We replaced a five-package stack with two Markdown files and walked away from the toolchain entirely.
- attribution: A featured user, Acme Newsletter

### Block: cta

- title: Ready to write your site?
- text: Open the guide to learn the schema syntax, or copy the repository and make it yours.
- button-label: Start with the guide
- button-route: guide

## Page: Guide

- route: guide
- title: Schema Guide
- nav: Guide
- description: A complete, interactive reference for the Acme Studio Markdown schema language — every page, block, and Markdown feature.

### Block: hero

- eyebrow: Reference
- heading: The schema language, explained.
- lede: Everything Acme Studio understands, demonstrated with the very Markdown that produced this page.

### Block: content

- title: Anatomy of a schema

Every site is driven by two Markdown files in `schemas/`:

| File | Purpose |
| --- | --- |
| `site.schema.md` | Metadata, theme tokens, navigation, footer |
| `pages.schema.md` | The pages themselves and every content block |

Both files are plain Markdown. Settings are written as `- key: value` lines
grouped under headings. A quick example that sets the site title and one nav
item:

```markdown
## Metadata

- title: Acme Studio

## Navigation

- [Home](.) — The front page
```

The page you are reading is generated from `pages.schema.md`. Keep reading to
see exactly what produced each section.

## Pages

Each page is a `## Page:` section that carries a few optional settings:

- `route` — the URL fragment for this page, for example `guide`
- `nav` — the label shown in the site header (omit for hidden pages)
- `title` — the page heading and document title
- `default: true` — the page shown when someone visits the bare URL
- `description` — used for the meta description

Pages hold content as blocks. Each block is a `### Block:` section: a few
`- key: value` settings, then (for content blocks) the Markdown body itself.

> **Tip:** keep prose in `content` blocks. They support headings, lists,
> tables, fenced code, blockquotes, images, and links.

### Block: content

- title: Markdown you already know

Because block bodies are Markdown, every CommonMark staple works:

### A third-level heading

- Bulleted lists
- With **bold**, *emphasis*, and `inline code`
- [Links to other pages](./) and [external links](https://example.com)

1. Ordered lists nest too
   - Just like this one
2. And keep their numbering clean

> Blockquotes make room for a note or a warning, exactly like everywhere else
> you have ever written Markdown.

```js
export function hello(name) {
  return `Hello, ${name}!`;
}
```

Fenced code blocks keep their language label and get styled accordingly.

Pipe tables align themselves from the separator row:

| Token | Where it lives | Notes |
| :--- | :--- | ---: |
| `--color-accent` | Site theme | Apply anywhere |
| `## Page:` | Pages file | Starts a page |
| `### Block:` | Pages file | Starts a block |

### Block: columns

- title: Structured layouts
- columns: 2

#### Item: Markdown on the left

- icon: ../assets/icons/palette.svg
- text: Text, images, and inline formats in a single column render naturally inside the grid.

#### Item: Structured blocks on the right

- icon: ../assets/icons/rocket.svg
- text: Features, steps, quotes, and calls to action give every page a rhythm of its own.

## Page: About

- route: about
- title: About
- nav: About
- description: How Acme Studio is built, what it keeps, and who maintains it.

### Block: hero

- eyebrow: About
- heading: Minimal by default. Open by design.
- lede: Acme Studio is a small, opinionated answer to over-engineered publishing: two Markdown files describe the whole site, and a few kilobytes of vanilla JavaScript render it.

### Block: content

- title: What it keeps

Acme Studio has **five moving parts** and not one more:

1. A folder of Markdown schemas — the only thing an editor ever touches
2. A static host — GitHub Pages, Netlify, or Cloudflare Pages
3. An HTML shell with semantic landmarks
4. CSS custom properties that re-theme the site in one place
5. Two ES modules that parse and render

There is no database, no server process, no cache-busting manifest, and no
package manager anywhere in the loop. The whole site is a folder; deploy it
anywhere you can publish files.

### Block: team

- title: Maintained by people, not pipelines.

#### Item: Ada Lin

- role: Editor-in-Chief
- text: Writes the schemas and keeps the documentation honest.

#### Item: Sam Rivera

- role: Core Engineer
- text: Owns the parser and the render pipeline.

#### Item: Maya Okafor

- role: Design Systems
- text: Turns a handful of theme tokens into something people love.

## Page: Connect

- route: connect
- title: Connect
- nav: Connect
- description: Reach the Acme Studio team — issues, ideas, and questions.

### Block: hero

- eyebrow: Connect
- heading: Say hello.
- lede: Questions, feature ideas, or a demo for your team — the fastest way in is to open an issue or start a discussion.

### Block: cta

- title: Open an issue
- text: Bug reports and feature requests both live on GitHub and get a quick reply.
- button-label: Go to the repository
- button-href: https://github.com

### Block: features

- title: Pick a channel
- columns: 2

#### Item: GitHub Issues

- icon: ../assets/icons/terminal.svg
- text: For bugs, feature ideas, and most questions. We reply within a day or two.
- link-label: Open the issue tracker
- link-href: https://github.com

#### Item: Community discussion

- icon: ../assets/icons/rocket.svg
- text: Long-form threads and show-and-tell for sites built on the schema.
- link-label: Join the discussion
- link-href: https://github.com