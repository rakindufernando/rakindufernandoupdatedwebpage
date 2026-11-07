# Portfolio technical audit

Completed locally on 17 October 2026. Nothing was pushed to GitHub or deployed during this audit.

The working source includes the latest Raki Studios camera edition from Site source commit `fbdc35942a0629b5d24a19e159b45984d9ca9dc1`. Read-only inspection confirmed that `rakindufernando/rakindufernandoupdatedwebpage` main remains at `36d48ccc6d941652839700ccc02a7f81d55fe7f2`. The local photography work was retained rather than replaced by the older GitHub baseline.

## Repairs implemented

| Confirmed issue | Correction |
| --- | --- |
| Historical production requests returned 404 for obsolete hashed scripts and styles | HTML and RSC responses now use `Cache-Control: no-store`. A small early script recovers once from a failed same-origin build asset, including the initial Vinext dynamic import. It retains the current URL and gallery hash, ignores normal application errors, offline state and external assets, and prevents reload loops. This reduces stale-tab failures after updates; network or hosting failures cannot be guaranteed away. |
| Browsers requested a missing `/favicon.ico` | Added a multi-size ICO converted from the existing portfolio icon without redesigning the branding. |
| Photography lens instances did not release their separate GPU buffers | Camera teardown now explicitly disposes both instanced lens-ring meshes as well as geometry, materials and textures. |
| Main portfolio WebGL continued rendering behind modal galleries | Rendering now pauses while a dialog is open and while the document is hidden, then resumes without a large animation-time jump. |
| Main scene failures could leave partially allocated resources and animation frames | Cleanup is installed before initialization, is idempotent, and runs after initialization or render failures. HTML remains available. |
| Resizing from desktop to mobile retained the heavier scene | Compact or coarse-pointer changes now rebuild the scene with reduced particles and resolution. Touch devices do not use mouse parallax. |
| The clipped lens photograph could receive keyboard focus before its reveal | It is temporarily inert while concealed. Keyboard access returns after the reveal and on fallback or teardown. |
| TechTrend hero entrance and scroll animation controlled the same phone transforms | The entrance animates the containing artwork, leaving individual phone transforms to the scroll animation. |
| TechTrend assumed every touch-end event contained a touch | Empty and multi-touch end events no longer advance the gallery or throw. |
| Late font or page-load anchor restoration could pull visitors back after they started scrolling | Restoration now stops on wheel, touch, pointer and navigation-key input, with complete listener cleanup. |
| The mobile disclosure menu could extend below short viewports | The menu has a viewport-relative height limit and an accessible scrolling interior. |
| Shared animation cleanup could leave the hidden-document class behind | Initial visibility is synchronized and cleanup removes the class and cancels deferred refresh work. |
| The optional verified-build script read an unset variable under strict shell mode | Corrected the unset-variable check. Build tooling preserves the user's existing home directory and keeps only its tool-specific temporary/cache configuration. |
| An obsolete modal-backdrop rule remained after migration to native dialogs | Removed the unused selector. |

No project descriptions, dates, IDs, links or image files were rewritten. No new dependency was introduced. The main electric-blue theme and the photography red-and-black theme remain separate.

## Checks actually executed

| Check | Result |
| --- | --- |
| `npm run build` from a clean generated-output directory | Passed |
| `npm run lint` | Passed |
| `npm run typecheck` for app and Cloudflare Worker | Passed |
| `npm test`, including its production build | 80 tests passed, none failed or skipped |
| `npm run validate:artifact` | Passed |
| `bash scripts/build-verified.sh` with its normal unset-environment entry | Passed |
| `git diff --check` | Passed |
| Installed dependency inspection | Required dependencies present; cached optional tooling packages are not included in the ZIP |
| Local image decoding | All 123 existing raster images and the new ICO decoded |
| Original asset preservation | All 139 previously tracked public files are byte-identical to the source baseline |
| Project and identity preservation | All 27 JSON project records, both original Raki WebP logos and the resume match the GitHub reference bytes |

The tests render the production Worker in process. They cover the homepage, five categories, TechTrend, POS, Raki Studios, original case-study redirects, the Work shortcut, missing routes, metadata, sitemap and robots. Internal links resolve to a route, existing anchor or packaged asset. Static and dynamic JavaScript imports, styles, image paths, icons and font references are present in the build.

Component-handler tests cover all 27 project galleries, all 28 TechTrend screens, all nine POS screens, thumbnail and arrow controls, browser shortcuts, swipes and canceled gestures. They cover gallery history, direct gallery hashes, Back/Forward, close behavior, mobile menu dismissal and delayed anchor restoration. Photography checks cover all 28 original photos, actual-date descending order, search, collection filtering, reset, filtered lightbox navigation and original image bytes.

Animation tests exercise actual camera geometry and aperture raycasts, bounded scroll choreography and near-plane clearance. Mocked-renderer lifecycle tests cover hidden tabs, open dialogs, compact scene replacement, initialization failure, render failure, camera context loss, resource disposal and listener cleanup. Reduced-motion tests cover the hero, shared motion, Three.js and case-study enhancements. These tests do not measure real GPU output or FPS.

## Live and external link evidence

Read-only HTTP probes returned 200 for all nine current live pages and all 124 asset references collected from their rendered HTML. These probes inspect the previously published version, not the local repairs. Initial requests from Python's default HTTP client received 403; curl succeeded. That client-specific rejection was not classified as a broken route.

Fifty unique external destinations were checked. Forty-nine returned HTTP 200 and LinkedIn returned 999. HTTP status alone is not proof that embedded content works. The following limits remain explicit.

- The original LinkedIn profile blocks automated verification with HTTP 999.
- The original TechTrend Figma design and embed both return a page titled `Site Unavailable` from this environment. No verified alternative URL is available. The original links and embed are preserved. Their access and sharing settings need confirmation in a normal browser.
- The `web.facebook.com` personal-profile link leads to Facebook login; the existing `www.facebook.com` profile destination returns the public profile title. All 28 original photography album links returned 200, including a transport-error retry. Actual album visibility can still depend on Facebook login.
- The original YouTube page and embed destinations responded. Playback, audio, iframe permissions, region restrictions and Figma interactivity were not browser-tested.
- Email and telephone URLs were validated as links only. No message or call was sent.

The individual URL outcomes are included in `qa/link-checks-2026-10-17.json`. No replacement URL was invented and no external account was modified.

## Verification and preview limits

The Sites skill requires its supported `control-browser` skill for browser QA and instructs skipping browser QA when that skill is unavailable. It is unavailable in this session. No replacement browser was installed and no unsupported preview path was used.

Therefore this audit does not claim a fresh visual desktop/tablet/mobile pass, browser-console or hydration observation, real WebGL shader inspection, physical-device touch validation, cross-browser certification, measured 60 FPS, Lighthouse scores or field Core Web Vitals. Historical browser captures in `preview/` remain historical. Automated DOM-handler and production-response checks are not a substitute for those measurements.

The optional Three.js chunk still produces a nonfatal size warning and is dynamically loaded. Vinext also reports its existing route-classification limitation. Neither is a failed production build. No unrelated dependency upgrade or visual redesign was made.

The live site remains unchanged because this request requires explicit approval before any deployment or GitHub push. The corrected version is ready for local review from this complete source package. Follow `README.md` to install locked dependencies and run `npm run dev`, or use `npm run build` followed by `npm start` for the production preview. A new hosted preview requires deployment approval.

## Included package

The ZIP includes the entire source tree, all original assets and project data, the photography camera implementation, both case studies, styles, components, dependency manifest and lockfile, Cloudflare/Vinext configuration, tests, setup instructions and this report. It excludes installed dependencies, generated build caches, Git history and temporary audit downloads. No unrelated working source file was deleted.
