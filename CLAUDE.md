# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio for saleemrawn.com, built on the **Constructa** Astro theme (static output, Astro 7, Tailwind CSS 4, GSAP ScrollTrigger + Lenis, Zod). Deployed to **Cloudflare Pages** (build `pnpm run build`, output `dist`, Node from `.node-version`, `PNPM_VERSION=12.16.1`). `public/_headers` holds the Cloudflare security/cache headers.

## Commands

Use Node 24+ and the pinned **pnpm 12.16.1**; never swap package managers or regenerate the lockfile with another version.

```bash
pnpm dev              # dev server at http://localhost:4321/
pnpm build            # check-config + astro check + astro build -> dist/
pnpm preview          # serve dist/
pnpm lint             # eslint (antfu config); `pnpm lint --fix` to autofix
pnpm typecheck        # astro check
pnpm test             # vitest unit tests (src/**/*.test.ts)
pnpm test:e2e         # playwright (desktop "chromium" + "mobile" projects); auto-starts pnpm dev
pnpm knip             # unused files/exports/deps
pnpm check-config     # validate cv.json against the runtime schema
pnpm schema           # regenerate cv.schema.json after changing the Zod schema or UI copy keys
pnpm run ci           # schema:check, check-config, lint, typecheck, knip, test (use `run`: `pnpm ci` is a pnpm builtin)
pnpm deploy:cloudflare  # build + wrangler pages deploy ./dist (direct upload)
```

Single tests:

```bash
pnpm vitest run src/utils/date.test.ts            # one unit file
pnpm vitest run -t "partial test name"            # by name
pnpm exec playwright test tests/e2e/hero.spec.ts --project=chromium
```

First e2e run needs `pnpm exec playwright install chromium`.

## Configuration-first architecture

**All content and site settings live in `cv.json`**: profile, hero, projects, work, skills, gallery, section order/visibility, navigation, SEO, palette, feature toggles, and interface wording (`cv.ui`). For content changes, edit only `cv.json`; do not hardcode names, copy, or menu items in components, and do not invent metrics, awards, clients, or links to fill the layout. If a request can't be expressed with the current schema, say so before extending code.

Data flow:

- `src/data/schema.ts` (plus shared pieces in `config-schema.ts`) is the Zod runtime schema. `src/data/cv.ts` parses `cv.json` at build time; invalid content fails the build with the field path.
- `cv.schema.json` is **generated** from the Zod schema by `scripts/generate-schema.mjs` (editor completion only). When adding a config field, change the Zod schema, run `pnpm schema`, and commit both. `schema:check` in CI fails if they drift.
- `astro.config.mjs` also reads `cv.json` directly: `site.url`/`site.base` become Astro's `site`/`base` (overridable via `SITE_URL`/`BASE_PATH` env), and any remote image URLs in the config are turned into exact `image.remotePatterns`.
- `src/data/site.ts` is the access layer components use: `allSections` (enabled sections with derived `00`-style indexes; never maintain numbering elsewhere), `text(key)` for UI copy, and `asset(path)`/`absoluteUrl()`, which resolve public paths through the deploy base. Always use `asset()` for public files.
- UI copy is layered `base-copy.ts` < `component-copy.ts` < `cv.ui`. New interface strings get a default in `component-copy.ts` (then `pnpm schema`, since copy keys are emitted into the JSON schema). The merged copy is also serialized into a `#ui-copy` JSON script tag for browser modules.

## Page composition

- There is one content page (plus `src/pages/404.astro`, which uses `Layout` with `isErrorPage` to drop the section navigation and stay out of search results; `public/_redirects` maps the previous site's URLs): `src/pages/index.astro` maps section IDs (`top, about, experience, projects, education, skills, gallery, contact`) to `src/components/sections/*`, rendering them in `cv.sections` order with optional `SectionTransition` bridges and the hero marquee between them.
- `src/layouts/Layout.astro` contains head/SEO/JSON-LD, global chrome (TopBar, SectionRail, IndexDialog, Lightbox, PosterStudio, loader), and an **inline pre-paint script** that restores palette (`data-theme` on `<html>`) and dark mode (`.dark` class) from localStorage and starts the loader with a fail-open timeout independent of bundled JS. It then boots `initMotion`, `initSiteLoader`, and `initScrollExperience`.
- Browser behavior lives in `src/scripts/*.ts` as `init*` functions, each imported from the `<script>` of the component that owns it. No React/islands; add interactivity the same way.
- `src/scripts/scroll-experience.ts` is the single scroll controller: it owns the active-section state (nav/rail links), hash navigation, and ScrollTrigger setup via `gsap.matchMedia`. Don't add competing observers for the active section. `section-motion.ts` holds per-chapter timelines.

## Styling

- `src/globals.css` imports Tailwind then `src/styles/foundations/*`. Other stylesheets are split into `styles/sections`, `styles/experience`, `styles/components`. Most visual design is plain CSS with custom properties (`--fg`, `--accent`, `--font-mono`, ...), not utility classes.
- Component `<style>` blocks that use Tailwind need `@reference "../globals.css";` (relative path).
- Dark mode is the class-based custom variant `dark` (`.dark` on `<html>`). The six palettes (`THEMES` in `src/constants.ts`: red, pink, orange, cyber, green, blue) are selected by `data-theme`.
- CSS files are excluded from ESLint.

## Behavioral constraints for code changes

- Keep the content a real document: no locked full-screen stage, no wheel trapping, no moving sections into dialogs; native touch scrolling, real anchors and keyboard focus must keep working.
- Respect `prefers-reduced-motion` at startup and when it changes; content must remain reachable without JS.
- E2E tests read `cv.json` through `tests/helpers/cv.ts`, so they follow content changes; layout or behavior changes may need spec updates.
