# Raki Studios camera edition

Updated 15 October 2026 from the current published Site. The GitHub reference remains `rakindufernando/rakindufernandoupdatedwebpage` main commit `36d48ccc6d941652839700ccc02a7f81d55fe7f2`. GitHub was read only and has not been modified.

## New studio direction

Only `/photography_rakistudios.html` is redesigned. The main portfolio's electric blue design, 27 project records, navigation, TechTrend case study, POS case study and other pages remain unchanged. Photography uses black `#050505`, charcoal `#111111`, crimson `#D91020`, warm white type and a brighter red for readable small text and focus indicators. The original red and gold logos are not recolored, filtered, regenerated or distorted.

The opening combines the original studio logo, oversized typography and a camera presentation. A native sticky lens sequence leads directly into the searchable chronological archive. Four editorial collection chapters, an immersive photo pairing, studio introduction, original equipment specifications and a new contact composition complete the page. Photographs preserve their intrinsic aspect ratios. No generated or stock photographs replace original work.

## Original procedural camera

The camera is original Three.js geometry authored for this page, with no downloaded model or licensing dependency. Its unbranded form is a decorative studio presentation, not a claim about a specific camera model owned by the photographer. The seven real gear entries remain separately documented with their original images and specifications.

The camera includes a beveled body, sculpted textured rubber grip, hot shoe, viewfinder, physical controls, strap lugs, screws, rear screen, multi-part lens barrel, focus-ring knurling, coated convex glass and nine moving mechanical aperture blades. A procedural studio reflection rig, PBR metal/rubber/glass materials and red rim lighting give the camera physical depth. Lens rings use instancing. Desktop geometry is approximately 54,000 triangles; compact geometry is approximately 27,000, including repeated instances.

GSAP ScrollTrigger controls the authored movement sequence. The camera emerges, turns toward the lens, approaches the viewpoint, closes and opens its mechanical iris, then gives way to an original photograph through an expanding reveal. One low-opacity exposure pulse is disabled on compact devices. A restrained rear view appears behind the studio chapter, and the camera recedes near the contact section. Hero pointer response is damped. This replaces the previous grid, particle, SVG aperture and floating-frame background entirely.

`PhotographyCamera.tsx` defers loading `camera-runtime.ts`. The runtime does not set React state every frame. Desktop pixel ratio is capped at 1.5; compact devices use ratio 1, lower geometry detail, no transmission render pass, no pointer parallax and a 30 FPS render cap. Actual device frame rates have not been measured. Rendering stops behind the long archive, in a hidden tab and while the lightbox is open. Resources, observers, frames, events and GSAP contexts are released on navigation, motion changes and context loss.

Reduced-motion preferences and the existing Pause motion control bypass WebGL. The fully functional fallback uses an original photograph, normal HTML and all gallery controls. Camera failure or context loss restores that fallback. No content or navigation lives exclusively inside WebGL, and the canvas cannot intercept input. The model, reflection environment and animations require no external asset service or new dependency.

## Preserved content and interactions

All 28 original photographs, titles, captions, dates and Facebook album links are retained. These are the photographs embedded on the original page, not every image in each externally linked album. The original page was freshly retrieved on 15 October, and every original data-date and album URL matched the preserved archive.

The original source used caption search and descending date order. The current site's four collection filters are retained. Search also matches names, collection descriptions, places, ISO and displayed dates, multiple words, Sinhala and equivalent straight/curly apostrophes. The archive is explicitly sorted by descending ISO date without mutating stored data. Visual rows, DOM order and keyboard order agree. Reset clears both controls and returns focus to the search input.

The fullscreen lightbox retains previous/next, arrow keys, horizontal swipes, zoom, original image links and full album links. It follows the visible filtered sequence. Escape, Close, Back, Forward and direct photograph hashes retain their existing behavior. Image anchors still work without JavaScript.

All seven gear images, names and complete specifications are preserved. The original `RAKI STUDIOS.png` and both existing WebP logos are unchanged. `app/lib/photography.json` retains the source filenames, URLs, dimensions and SHA-256 values. The original project JSON and all three logo files are byte-identical. Low-resolution original images have not been artificially enlarged or replaced with fabricated detail.

## Checks and limits

The final production build, application and Worker TypeScript checks, ESLint, 68 automated tests and Cloudflare artifact validation pass. All 123 raster images decode successfully. The checks cover all canonical routes, category links, internal anchors, generated scripts/styles/fonts/images, asset hashes, SSR content, metadata, all project galleries, search/reset, date ordering, filtered lightbox history, touch handlers, reduced motion, animation cleanup and the camera's resource lifecycle.

Camera tests instantiate the actual Three.js geometry. Raycasts verify the mechanical aperture blocks the optical axis when closed and exposes it when open. Choreography tests check continuous movement, near-plane clearance, bounded opacity, gallery reveal, compact exposure suppression and final fade. Runtime tests verify rendering stops off-stage, on tab hiding and in the lightbox, and that context loss releases resources and restores the fallback.

The supported browser preview tool was unavailable during this update. Automated component and production-response tests are not a visual browser or physical-device certification. WebGL shader appearance, browser console output, exact responsive rendering and real-device smoothness still need visual inspection in the live preview. Historical images under `preview/` do not show this camera edition.

The existing optional Three.js bundle still produces a nonfatal size warning. It remains dynamically loaded. No dependency versions were changed. Production uses the retained Vinext/Vite Cloudflare Worker adapter, not a static Pages export. Original external social and album links are retained; third-party login and availability are outside the portfolio's control.

## Complete source ZIP

The downloadable ZIP contains the full source tree, original assets, project data, components, styles, tests, dependency lockfile, configuration and build scripts. It excludes installed dependencies, Git history and temporary build caches. Extract the folder, install the locked dependencies using the setup instructions, and run `npm run build`. Existing instructions in `README.md`, `PORTFOLIO_SETUP.md` and `SEO_SETUP.md` still apply.

Reproduce checks with `npm run typecheck`, `npm run lint`, `npm test` and `npm run validate:artifact`.
