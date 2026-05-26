# BadgeForge

A static alternative to Shields-style badge builders. It creates customizable SVG badges with label/message text, colors, styles, icons, copyable URLs, embeddable data URIs, Markdown snippets, HTML snippets, and SVG downloads.

The home screen includes a programming language badge library for fast copy/download workflows, plus a full custom badge editor with Simple Icons search, custom icon URLs, single-text badges, optional clickable badge links, optional borders, and light/dark mode.

## Deploy

This project is plain HTML, CSS, and JavaScript for the editor. Netlify deployments also get a tiny serverless SVG endpoint for short `/badges/...` image URLs.

- GitHub Pages: publish the repository root.
- Netlify: deploy the repository with the publish directory set to `/`. The included `netlify.toml` maps `/badges/:config` to the SVG function.

No build step is required. GitHub Pages can host the editor, downloads, and data URI output, but it cannot serve dynamic `/badges/...` SVG URLs because it has no serverless runtime.

## Icon support

The app can fetch logos from the Simple Icons CDN at runtime by slug, such as `github`, `npm`, `react`, or `typescript`. You can also provide a custom icon URL.
