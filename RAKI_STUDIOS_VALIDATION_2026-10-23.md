# Raki Studios implementation and validation

Completed locally on 23 October 2026. Source verification and browser captures were collected on 22 October 2026. No GitHub repository was modified and no version was deployed.

## Delivered implementation

The existing Raki Studios route has a new black and crimson editorial design, oversized campaign typography, the original logo, numbered asymmetric photography compositions, visible collection tabs, search and a fullscreen viewer. The main portfolio keeps its electric blue identity.

The original procedural Three.js camera now includes layered optics, a nine-blade mechanical aperture, textured grip surfaces, physical body details, engraved optical markings, PBR materials and a studio reflection rig. GSAP coordinates the entrance, scroll orbit, lens approach, aperture closure and opening, photograph reveal, background studio view and final retreat. Camera positions are sampled from scroll progress rather than accumulated rotations, so reverse scrolling follows the same path. No new animation library or external camera-model license is required.

The camera loads dynamically. Desktop pixel ratio is capped at 1.5. Compact devices use simpler geometry, lighter glass and a 30 FPS rendering cap. Rendering stops behind a dialog, in a hidden tab and while the camera is absent from the archive. Reduced motion and Pause motion skip the enhanced scene. Geometry, materials, textures, instanced buffers, animation frames, observers, listeners and ScrollTriggers are released on teardown.

The page remains semantic HTML. When WebGL is unavailable, it presents an original photograph and keeps the complete archive, navigation and controls usable.

## Confirmed corrections

- All 28 photography records now include independently recorded publication evidence from the original Facebook post header. Original recorded dates, titles, captions, categories and destinations remain intact.
- Sorting uses the full verified UTC publication timestamp in descending order, followed by stable ID ordering for ties. Unverified items follow every dated item. Search and every collection filter use the same comparator.
- Black Sunday was incorrectly ordered using 21 March 2021. Its Facebook publication is 7 March 2021, placing it after Women’s Day on 10 March 2021.
- Search accepts original recorded dates and verified ISO publication dates, alongside titles, descriptions, category details and Sinhala text.
- Hero animation initialization now runs inside its GSAP cleanup context. Its first-frame event listener and fallback timer are removed on navigation.
- The lens approach accounts for model scale to remain in front of the viewing camera’s near clipping plane.
- Lens witness markings share one instanced mesh instead of separate draw calls. Temporary optical and material resources have explicit disposal.
- Mobile layouts use vertical flow, native scrolling, visible controls and a motion toggle that does not cover the hero count.
- The install script no longer rejects the current home directory after the earlier environment cleanup. It checks only its own writable npm cache.
- Removed the temporary development preview metadata from the shared document head. Production HTML is tested to exclude that tag.

## Checks executed

| Check | Result |
| --- | --- |
| Clean dependency installation through the project CI installer | Passed |
| `npm run build` | Passed |
| `npm run lint` | Passed |
| `npm run typecheck` for application and Cloudflare Worker | Passed |
| `npm test`, including a fresh production build | 82 passed, 0 failed, 0 skipped |
| Production route, internal link, anchor, import, image, font and metadata checks | Passed within the test suite |
| Invalid category and missing route responses | HTTP 404 verified in the production Worker tests |
| All 27 project records | Byte-identical to the recovered completed portfolio |
| All 140 existing public files, including original photos, logos, CV and icons | Byte-identical to the recovered completed portfolio |
| TechTrend and POS content | All 28 TechTrend screens and all nine POS screenshots preserved and checked |
| Camera geometry, aperture, bounded lens approach and cleanup | Passed with actual Three.js geometry and a mocked WebGL renderer |
| Photography order, provenance, searching and filter stability | All 28 records verified in tests |
| Browser back, forward, direct gallery fragments and keyboard/touch handler logic | Passed in automated tests; photography Back/Forward also exercised in browser |

## Browser observations

The homepage, five category pages, TechTrend, POS and Raki Studios were loaded in the supported Chromium preview. Each was inspected at 320, 768 and 1440 CSS pixels wide using an iframe viewport harness. Raki Studios was additionally checked at 390, 1024 and 1920 pixels. Document width never exceeded the corresponding viewport width. The temporary harness is excluded from the delivered project.

Actual browser interactions confirmed photography search, collection tabs and dropdown, chronological results, reset, fullscreen viewing, previous/next navigation, browser Back/Forward and mobile navigation. TechTrend opened Loading and advanced to Welcome. POS opened Cashier Transaction and advanced to Admin Dashboard. The Photography category opened the preserved studio route. The main portfolio retained `#00F0FF` and the studio used `#D91020`.

No application console or hydration errors were observed during these interactions. The browser extension itself logged metadata errors unrelated to application source.

## Verification limits

The available preview browser reports WebGL 2 unavailable. The camera implementation, geometry and lifecycle tests passed, but its GPU-rendered appearance, shader output, real frame rate and rapid-scroll performance could not be visually verified here. The included browser captures show the actual working photographic fallback, not a rendered 3D-camera claim. GPU-capable desktop and physical-device review remains necessary before calling the camera presentation fully validated.

Viewport testing is not certification across Safari, Firefox or physical touch devices. No Lighthouse score, field Core Web Vitals result or measured 60 FPS claim is made. Browser reduced-motion settings could not be changed through the available API; reduced-motion behavior was verified through executed component tests.

Read-only HTTP checks were repeated for all 22 non-collection external destinations. LinkedIn returned HTTP 999. The original Figma design and embed returned pages titled Site Unavailable. Their existing URLs were preserved because no verified alternative exists. The remaining destinations responded, but an HTTP response does not prove playback, account permissions, audio or regional availability. YouTube playback and Figma interactivity were not certified. The original Facebook personal-profile link may require login. No email or phone action was sent.

The optional dynamically loaded Three.js bundle still emits a nonfatal size warning. The build succeeds. No dependency versions were changed.

## Facebook publication evidence and final order

All 28 original card URLs were resolved to their original post. Each publication timestamp comes from Facebook’s public post embed header `abbr[data-utime]` whose enclosing permalink matches that same numeric post ID. Comments, caption/event dates, photo updates and modification timestamps were excluded. The Unix timestamp is preserved with the retrieval date, matching permalink, visible tooltip, evidence URL and response hash in `qa/facebook-publication-dates-2026-10-22.json` and the photography dataset.

Dates below use UTC consistently. Facebook may display a different calendar date in a viewer’s local timezone. Original source dates remain separately stored. Three late-evening UTC publications display one day earlier than their original Sri Lankan calendar dates. This does not change their relative ordering. Black Sunday is the substantive correction.

| Position | Original collection | Original Facebook destination | Verified publication in UTC | Original recorded date |
| --- | --- | --- | --- | --- |
| 01 | Ramo's 26th | [Original post](https://www.facebook.com/share/p/1F7EiK29RG/) | 2025-08-08T07:23:48Z | 2025-08-08 |
| 02 | Oshani's 21st | [Original post](https://www.facebook.com/share/p/1Gb9KXcDtJ/) | 2025-07-03T16:52:16Z | 2025-07-03 |
| 03 | Golden Wedding Anniversary of Reeta & Barinton | [Original post](https://web.facebook.com/share/p/1ZpH4fgNsw/) | 2024-11-18T14:32:15Z | 2024-11-18 |
| 04 | Trip to Ella & Nuwara Eliya | [Original post](https://web.facebook.com/share/p/1YUwYprarm/) | 2024-09-27T13:17:08Z | 2024-09-27 |
| 05 | Dila's 21 | [Original post](https://web.facebook.com/share/p/1Ygo8y42uw/) | 2024-09-01T18:30:36Z | 2024-09-02 |
| 06 | Ramona's 25th Birthday | [Original post](https://web.facebook.com/share/p/1ArbMBdEZn/) | 2024-08-14T15:16:34Z | 2024-08-14 |
| 07 | Dumindu's 21 | [Original post](https://web.facebook.com/share/p/1C2CUNmcW6/) | 2024-07-27T15:38:07Z | 2024-07-27 |
| 08 | Nishel's 12 | [Original post](https://web.facebook.com/share/p/1Tia76xj9d/) | 2024-07-07T18:49:15Z | 2024-07-08 |
| 09 | Ashanthi's Birthday | [Original post](https://web.facebook.com/share/p/15f5GXmg9U/) | 2024-06-16T17:08:42Z | 2024-06-16 |
| 10 | HNB වෙසක් කලාපය 2024 | [Original post](https://web.facebook.com/share/p/1BLDsHE16v/) | 2024-05-24T07:52:12Z | 2024-05-24 |
| 11 | Dilshi's 21 | [Original post](https://www.facebook.com/share/p/1Crfd3y9it/?mibextid=wwXIfr) | 2024-05-09T16:44:13Z | 2024-05-09 |
| 12 | Sinhala and Tamil New Year Family Party 2024 | [Original post](https://web.facebook.com/share/p/16ZFG1CrpH/) | 2024-04-15T16:53:50Z | 2024-04-15 |
| 13 | Hashen's 21 | [Original post](https://web.facebook.com/share/p/1EYwrdwxJP/) | 2024-03-12T18:00:43Z | 2024-03-12 |
| 14 | CHRISTMAS PARTY 2023 | [Original post](https://web.facebook.com/RakinduFernandoPhotography/posts/pfbid0LdduTBSXsQMYJQHNe8nvwFQ5omm7tpEsoE7dvar5oTmH44ppZfUgkqRmUK66ZRwQl) | 2023-12-28T15:06:31Z | 2023-12-28 |
| 15 | LECO Head Office Dayouting 2023 | [Original post](https://web.facebook.com/RakinduFernandoPhotography/posts/pfbid0HXDrVcFx3QdYuE1hwcpRSTaBAs4hyfR2nWh8T6czrMDceRuH7CjPKuZABNbSBx2Ml) | 2023-11-01T17:56:15Z | 2023-11-01 |
| 16 | Ramona's 24th Birthday | [Original post](https://web.facebook.com/share/p/15SRDwE9LG/) | 2023-08-05T18:30:04Z | 2023-08-06 |
| 17 | Dileepa and Tharindu's Wedding | [Original post](https://web.facebook.com/share/p/1ARRaEHtAB/) | 2023-08-04T16:07:35Z | 2023-08-04 |
| 18 | Family day out at Seethawaka Miracle Nature Resort | [Original post](https://web.facebook.com/share/p/1JTETyMbp3/) | 2023-06-27T13:35:01Z | 2023-06-27 |
| 19 | Weerahannadige Family Gathering For Christmas | [Original post](https://web.facebook.com/share/p/1FLb5XJk6A/) | 2022-12-30T17:12:40Z | 2022-12-30 |
| 20 | අභිසෙස් අභිමන් 2022 මොරටුව සාහිත්‍යය මහෝත්සවය | [Original post](https://web.facebook.com/share/p/1L7QRj24WB/) | 2022-11-18T18:08:15Z | 2022-11-18 |
| 21 | Princess Of Wales' College  1990 O/L & 1993 A/L Batch Purplicious Batch Party | [Original post](https://web.facebook.com/share/p/1BZaHS3KXZ/) | 2022-02-20T14:45:12Z | 2022-02-20 |
| 22 | FIRST HOLY COMMUNION at St. Sebastian's College, Moratuwa | [Original post](https://web.facebook.com/share/p/1PdxYU9yvi/) | 2021-11-26T14:21:53Z | 2021-11-26 |
| 23 | Liyan's 3rd Birthday | [Original post](https://web.facebook.com/share/p/1AYMJcub7W/) | 2021-09-21T14:38:10Z | 2021-09-21 |
| 24 | Baby Lisara's 1st Birthday | [Original post](https://web.facebook.com/share/p/1678sJFTnb/) | 2021-08-02T05:27:14Z | 2021-08-02 |
| 25 | සෞබාග්‍යා දැක්ම වැඩසටහන | [Original post](https://web.facebook.com/share/p/1aE85REf3k/) | 2021-07-20T07:03:18Z | 2021-07-20 |
| 26 | Woman's Day Celebration at Moratuwa Divisional Secretariat | [Original post](https://web.facebook.com/share/p/16LRiD9Bfh/) | 2021-03-10T12:19:14Z | 2021-03-10 |
| 27 | Black Sunday at St. Joseph's Church, Uyana, Moratuwa | [Original post](https://web.facebook.com/share/p/16RiZxXgqx/) | 2021-03-07T07:59:25Z | 2021-03-21 |
| 28 | Crib Competition 2020 at St. Joseph's Church, Uyana, Moratuwa | [Original post](https://web.facebook.com/share/p/16HzPT2kVr/) | 2020-12-29T14:29:52Z | 2020-12-29 |

The first item is Ramo’s 26th, published 8 August 2025. The final dated item is Crib Competition 2020, published 29 December 2020. There are no duplicate IDs or unresolved dates in this edition. Verification reflects the public evidence retrieved on 22 October 2026 and does not guarantee future Facebook availability.

## Review and run

Extract the complete ZIP, open the folder containing `package.json`, install with `npm ci`, then run `npm run dev`. For the production runtime, run `npm run build` followed by `npm start`. Open `/photography_rakistudios.html` at the address printed by the runtime.

Open `preview/raki-studios-2026-10-23.html` for the actual screenshots without installing anything. That file is a visual contact sheet. Run the application for the interactive implementation.

The package includes the entire source tree, all original assets, data, configuration, lockfile, tests, case studies, this report and previews. Installed dependencies, generated output, caches and temporary reference downloads are excluded. Existing historical audit documents are retained with their original dates.
