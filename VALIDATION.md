# Validation record

The latest local audit is recorded in `TECHNICAL_AUDIT.md`, dated 17 October 2026. It supersedes the test totals below. The browser observations below are historical and were not repeated in the current session.

Verified on 4 October 2026.

## Production checks

- Production build succeeds with the existing Vinext/Vite Cloudflare Worker adapter.
- TypeScript checks pass for the application and Worker. ESLint and artifact validation pass.
- All 45 retained automated tests pass against the production Worker and component handlers.
- All eight public pages render successfully with unique metadata, semantic headings, canonicals and connected JSON-LD. The sitemap includes the homepage, five categories and both case studies.
- Invalid categories and missing pages return HTTP 404 with noindex. The Work shortcut and both original case-study URLs redirect correctly.
- Every rendered internal link resolves to a page, existing anchor or packaged asset. New-tab links use noopener and noreferrer.
- Rendered scripts, stylesheets, image references, icons and CSS font references resolve inside the production package.
- All 87 PNG, JPEG and WebP files under public pass image decoding.
- All 27 project records remain unchanged. The Git blob of app/portfolio-data.json is fc15379dc3fbca6e76280b6b06063b3cdd9e1bef.
- Tests verify the original resume and gallery images remain byte identical in the production package. TechTrend retains all 28 screens and its original artwork. POS retains all nine screenshots, checked against their original repository Git blob hashes.
- Gallery handler tests cover every project image, arrow-key wrapping, modified browser shortcuts, vertical scrolling, horizontal swipes, multi-touch and canceled gestures.
- History tests cover direct screen URLs, close, Back and Forward for both case studies. Reduced-motion and cleanup tests cover the hero, shared motion, Three.js and both case studies.

## Browser checks

- Inspected all eight pages at 320, 390, 768, 1366 and 1440 pixel frame widths. The 40 layout measurements showed no horizontal document overflow or failed loaded images. The browser scrollbar reduces content width by 15 pixels.
- Desktop case studies enabled two pinned stages at 1440 by 1000. Mobile, tablet and the 1366 by 768 laptop frame retained vertical layouts with no pins.
- Opened every Graphic Design, Videography and Photography project dialog, and the UI UX and Software Development case studies.
- Cycled through all 28 TechTrend screens and all nine POS screens. Checked TechTrend browser Back and Forward, gallery close controls and mobile menu dismissal after navigation.
- Verified the motion pause control removes pins. Checked category navigation and next-category links.
- Fixed the shared GSAP empty-target warning observed on case studies. Subsequent case-study console checks showed no application-origin warning or error in the captured logs. Browser-extension metadata errors were unrelated to application code.
- Captured current desktop case-study previews in preview/techtrend-desktop.jpg and preview/pos-system-desktop.jpg. Earlier category captures are retained and identified as historical.

## External content and limits

Public GET checks verified the GitHub, Instagram, Facebook and YouTube profile destinations, the photography portfolio page, and metadata for all nine linked YouTube videos. The POS YouTube iframe also rendered its original video title and channel in the browser.

LinkedIn rejected the automated request with HTTP 999. The original Figma links returned an unavailable page from the checking environment. These destinations are preserved, not replaced with invented URLs. Figma access and third-party video playback availability can depend on permissions, browser policy, region and the external service.

These are browser frame and component tests, not a physical-device, exhaustive screen-reader or cross-browser certification. Native touch hardware, operating-system reduced-motion settings, actual email/telephone applications, real-device FPS and field Core Web Vitals were not measured. Reduced-motion behavior was tested in component handlers and stylesheet review. No messages or calls were sent.

The optional dynamically imported Three.js chunk retains a nonfatal build size warning. No new dependency was added. Source uses the existing Cloudflare Worker adapter; no separate Cloudflare account deployment was performed.

GitHub changes require the owner's explicit approval. Read-only inspection was limited to the requested target repository during this audit. No GitHub write has been performed as part of preparing this validation record.
