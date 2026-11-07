# Rakindu Fernando Portfolio

The complete portfolio, with a five-category homepage gateway and dedicated project collections. The uploaded Next.js App Router structure is preserved. The existing Vinext and Vite runtime remains in place, with React 19, TypeScript, GSAP, ScrollTrigger and Three.js.

## Run in VS Code

1. Install Node.js 22.13 or newer.
2. Extract this ZIP and open the folder containing `package.json` in VS Code.
3. Open the terminal in that folder and run `npm ci`.
4. Run `npm run dev`.
5. Open the local address printed in the terminal.

These commands work in a normal Windows, macOS or Linux terminal. Do not use Live Server or open the TSX files directly in a browser. Dependencies and build output are intentionally not bundled. The package manifest and lockfile install the exact required dependencies.

## Production and validation

- `npm run build` creates the production application.
- `npm start` serves the production build.
- `npm run lint` runs ESLint.
- `npm run typecheck` checks both application and Cloudflare Worker types.
- `npm test` builds the application and runs the production route, data, metadata, 404 and reduced-motion checks.

## Project data and routes

`app/portfolio-data.json` is the only project-data source. All 27 original records are unchanged. Edit this file to add or update projects. Counts and collections update automatically from the category values.

| Route | Exact data category |
| --- | --- |
| `/work/ui-ux-design` | `UI/UX Design` |
| `/work/software-development` | `Software Development` |
| `/work/graphic-design` | `Graphic Design` |
| `/work/videography` | `Videography` |
| `/work/photography` | `Photography` |

`app/lib/portfolio.ts` maps routes to categories and holds the category introduction text and cover-project IDs. Cover images are resolved from the original data. No project descriptions, image paths or counts are duplicated in this configuration. `/work` returns to the homepage Work section. Invalid routes return HTTP 404.

## Main files

- `app/page.tsx` retains the original personal content and homepage sections.
- `app/components/CategoryGateway.tsx` displays the five homepage category sections.
- `app/work/[category]/page.tsx` selects each collection and supplies SEO metadata.
- `app/components/CategoryExperience.tsx` displays the category hero and project layouts.
- `app/components/ProjectGallery.tsx` provides the accessible project dialog, thumbnails, arrows and touch swipes.
- `app/work/ui-ux-design/techtrend/page.tsx` presents the complete TechTrend case study with all 28 original screens, YouTube and Figma.
- `app/work/software-development/pos-system/page.tsx` presents the POS case study with all nine original screenshots and its demonstration video.
- `app/photography_rakistudios.html/page.tsx` preserves the original photography URL and presents the cinematic Raki Studios portfolio with all 28 original photo stories, album links, seven gear entries and unchanged branding.
- `app/lib/photography.json` records the original photography assets, captions, dates, links, dimensions and file hashes. It extends the photography project without duplicating or changing any of the 27 records in `app/portfolio-data.json`.
- `app/components/photography` provides the red and black studio background, expanded archive search, date sorting, collection filters, fullscreen viewer, zoom, touch gestures, browser history and responsive GSAP effects.
- `app/components/case-study/ScreenGallery.tsx` provides the POS screenshot viewer and browser history integration.
- `app/components/PortfolioShell.tsx`, `Navigation.tsx` and `SiteLink.tsx` provide consistent navigation and page framing.
- `app/components/usePortfolioMotion.ts` and `Scene.tsx` manage motion and cleanup.
- `app/globals.css` holds the visual system and responsive styles.
- `app/fonts.css` and `public/fonts` serve the original Geist typefaces locally.
- `public/media` contains every original optimized project image, portrait and logo.

## Galleries and accessibility

Open a project using its image or Explore project button. Use the thumbnails, previous and next buttons, arrow keys or a horizontal touch swipe to move between images. Escape, Close or the backdrop closes the gallery. Browser Back closes an opened project and Forward reopens it. A project can also be opened directly using its original ID as the category URL fragment.

The native dialog traps keyboard focus, makes the page behind it inert and returns focus on close. Reduced-motion preference disables the 3D scene and GSAP animations. Touch layouts do not depend on hover effects. Animation and scene listeners are removed when their page unmounts.

## Preview

Open `preview/index.html` to view current desktop case-study screenshots and the retained earlier category captures without installing dependencies. Run the app to experience the scrolling, hover, parallax and gallery interactions.

The main portfolio accent is electric blue `#00F0FF`. Raki Studios uses its own black and crimson editorial design, unchanged original logos and an original procedural Three.js camera with a scroll-driven lens and mechanical aperture. Its 28 stories are sorted by verified Facebook publication timestamps in UTC. Search, collection filters and the viewer preserve that order. Use Pause motion or your system reduced-motion preference to stop animation. When WebGL is unavailable, the complete page remains usable with original photography.

See `SEO_SETUP.md` for canonical domain configuration, Google Search Console verification and Cloudflare Workers deployment. See `VALIDATION.md` for the checks performed.

See `PHOTOGRAPHY_UPDATE.md` for the October 13 Raki Studios corrections, original-asset provenance and verification limits. The existing GitHub repository was used read-only for this update.

## Latest technical audit

See `TECHNICAL_AUDIT.md` for the 17 October 2026 repairs, executed checks and remaining external-service and browser-verification limits. The complete corrected source is local only. No GitHub push or new deployment was performed during this audit.

## Raki Studios edition of 23 October 2026

See `RAKI_STUDIOS_VALIDATION_2026-10-23.md` for the implementation, all 28 verified Facebook publication dates, executed checks and remaining GPU and external-service verification limits. Open `preview/raki-studios-2026-10-23.html` for actual desktop and mobile browser captures. They show the photographic fallback because the QA browser does not expose WebGL 2. The camera is implemented but requires visual review on a GPU-capable browser. Nothing was pushed or deployed.
