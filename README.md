# Spacers

Marketing site for Spacers — UI/UX, Astro, and performance-focused digital products.

Built with [Astro](https://astro.build) 7.x, Tailwind CSS 4, and GSAP.

## Requirements

- Node.js 22.12 or newer

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:4321](http://localhost:4321).

## Build & preview

```bash
npm run build
npm run preview
```

Static output is written to `dist/`.

## Project layout

| Path | Purpose |
|------|---------|
| `src/pages/` | Routes (`/`, `/brief`) — compose components only |
| `src/layouts/` | Page shells, meta, fonts |
| `src/components/home/` | Home sections (hero, services, process, portfolio, footer) |
| `src/components/brief/` | Brief intro, form sections, success state |
| `src/components/shared/` | Shared UI (preloader) |
| `src/styles/` | Tailwind entry + page CSS |
| `src/scripts/` | Client JS (GSAP, forms, preloader) |
| `public/assets/` | Static media (`svg/`, `png/`, `jpg/`, `icons/`) |

## Deploy

Deploy the `dist/` folder to any static host (Netlify, Cloudflare Pages, Vercel static, GitHub Pages, or a classic web root).

### Cloudflare Pages

Connect this repo in the [Cloudflare dashboard](https://dash.cloudflare.com/) under **Workers & Pages → Create → Pages → Connect to Git** (project name: `spacers`). Preview deployments (PR URLs) are enabled by default for non-production branches.

**Build settings**

| Setting | Value |
|---------|--------|
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Deploy command | *(leave empty — Pages publishes `dist` automatically)* |
| Node | `22.12.0` (`.node-version`) |

Do **not** set `DEPLOY_TARGET=github-pages` on Cloudflare (`CF_PAGES=1` is set automatically; Astro uses `base: "/"`).

Manual CLI deploy: `npm run build && npm run cf:deploy` (`wrangler pages deploy`).

GitHub Pages uses `DEPLOY_TARGET=github-pages` in `.github/workflows/deploy-pages.yml` (`base: /spacers/`).

## License

© Spacers. All rights reserved. Source is published for deployment, not as an open-source product.