# Great Hall: IPFS upload size report

Checked 2026-12-22 (UTC). Branch: `comma/1234432000`. Base: `main`. PR: https://github.com/smoknmirrorz2019-sudo/great-hall/pull/1.

## Recommendation for Marshall

Keep the complete sealed edition intact and pin its directory with a provider that supports at least 59 MB plus IPFS overhead, then link that CID in Unstoppable’s custom IPFS website settings. This avoids depending on an undocumented dashboard uploader allowance. The complete optimized candidate is **58.66 MB**, down from **66.56 MB**. For a smaller dashboard payload now, the supplied **3.76 MB hybrid** keeps the interface and loads its heavy imagery/models from GitHub Pages; it needs internet access and is not a sealed archive. A **756-byte doorway** to the Web2 twin is also included.

## Actual Unstoppable limit: not confirmed

As of **2026-12-22**, no current numerical **whole-site/IPFS uploader limit** was found in the official sources below. Therefore I cannot truthfully certify any build as “under Unstoppable’s current limit.” No authenticated Unstoppable upload/pin flow was tested, no domain record was changed, and no wallet was connected.

- Official current [Website Builder: Troubleshooting, Limits & Quotas](https://support.unstoppabledomains.com/support/solutions/articles/48001282026-website-builder-troubleshooting-limits-quotas), modified June 24, 2026: no website/IPFS byte cap in the retrieved article.
- Official [AI Site Builder guide](https://docs.unstoppabledomains.com/features/ai-site-builder): **1.5 MB per image, 5 images per message** under “Uploading Images.” These are AI-chat image attachment limits, not a total website/IPFS directory cap. This guide describes DNS/SSL publishing, so those limits must not be applied to the legacy .NFT IPFS uploader.
- Official [Pazly/Web3 website publishing instructions](https://get.unstoppabledomains.com/pazly/): describes Website → Upload Website File → Launch Website, but states no numerical cap.
- Official [building, previewing and publishing guide](https://support.unstoppabledomains.com/support/solutions/articles/48001282021-website-builder-building-previewing-and-publishing): no whole-site IPFS byte cap found.
- Official [browser resolution algorithm](https://docs.unstoppabledomains.com/web3/resolution/guides/browser-resolution/algorithm.md) describes CID records (`dweb.ipfs.hash` and legacy `ipfs.html.value`), separately from any uploader quota.
- A [2022 third-party forum comment](https://forums.mobirise.com/discussion/30614/solved-webpage-becomes-plain-text-when-index-file-added-to-unstoppable-domains) mentions “20mb.” This is historical, unofficial, and does not establish today’s value, whether it is per file or total, or compressed versus extracted bytes. I did not use it as a confirmed budget.

The current actual legacy-uploader limit remains **undocumented in the sources located**, rather than a verified 20 MB. Sources do not provide competing official numerical whole-site caps. Preserve any exact error shown in Marshall/Hark’s account and ask UD support which upload flow, byte unit and quota it applies to before promising dashboard acceptance. Source notes are retained in `docs/size-audit/sources.md`.

## What is actually deployed

- Public site: https://smoknmirrorz2019-sudo.github.io/great-hall/?room=studio-alley
- GitHub Pages deploys **`gh-pages` commit `4a7c9bd1befa21622f47fbff24abc762b165dada`**, not the main source tree. Latest successful [Pages deployment run 49646071618](https://github.com/smoknmirrorz2019-sudo/great-hall/actions/runs/49646071618), created December 15, 2026, reports that branch and commit. The restricted Pages-settings API returned 403, so the deployment run, public output and branch artifact were used as evidence.
- Audited all files in the pinned gh-pages archive. Public `index.html` matches it byte-for-byte; public `assets/main-BfZygWRd.js` matches its archive copy (SHA-256 `92d968257c9384f133dcf620c445166454c5f5fa0e315453279911c5caf4d0c7`). This is the deployed directory, not an estimate from repository size.
- Source/default branch: **`main` commit `455d3f00a7e8e4b03075520ea3b4fc8146efd8ca`**. Its clean baseline Vite build reproduced the deployed hall HTML and main JS filename. However, `npm run build` alone omits **28,883,572 bytes of Jewelry Studio** that are separately published on gh-pages. The sealed packager explicitly restores that app from the pinned deployment.

All numbers below are **uncompressed file bytes**, decimal MB (1 MB = 1,000,000 bytes). They exclude `.git`, source, node_modules, reports, HTTP headers and IPFS DAG overhead. ZIP/gzip sizes and lazy-loaded network transfer are different quantities.

## Whole-directory measurements

| Output | Bytes | Decimal MB | Meaning |
|---|---:|---:|---|
| Complete live deployment | 66,557,799 | 66.558 | Hall + all published subapps |
| Main-only baseline build | 37,674,227 | 37.674 | Incomplete: no Jewelry Studio |
| Complete optimized `dist-sealed/` | 58,661,212 | 58.661 | All local runtime assets |
| Online hybrid `dist-hybrid/` | 3,759,609 | 3.760 | Heavy assets and Jewelry app fetched remotely |
| Manual doorway `fallback/index.html` | 756 | 0.000756 | Link to the existing Web2 workshop |

Complete-edition reduction: **7,896,587 bytes (11.86%)**. Hybrid local payload reduction: **94.35%**, achieved primarily by externalizing content, not compressing the entire site into that size.

### Breakdown by type

| Type | Deployed bytes | Optimized complete bytes |
|---|---:|---:|
| `.glb` | 31,901,876 | 26,341,188 |
| `.webp` | 25,810,112 | 23,479,200 |
| `.js` | 4,560,434 | 4,555,447 |
| `.hdr` | 1,615,248 | 1,615,248 |
| `.mp4` | 1,592,612 | 1,592,612 |
| `.jpg` | 541,550 | 541,550 |
| `.webm` | 453,876 | 453,876 |
| `.css` | 71,616 | 71,616 |
| `.html` | 10,475 | 10,475 |

### Top 20 heaviest deployed files

| File | Bytes |
|---|---:|
| `jewelry-studio/showcase/3d/G04-iris.glb` | 3,706,896 |
| `jewelry-studio/showcase/3d/G14-owl-of-the-castles.glb` | 3,303,860 |
| `jewelry-studio/showcase/3d/G20-mosaic-lady.glb` | 3,009,216 |
| `assets/main-BfZygWRd.js` | 2,569,541 |
| `jewelry-studio/showcase/3d/32-serpent-crown-josephine.glb` | 2,524,344 |
| `jewelry-studio/forge-mock/piece.glb` | 2,286,496 |
| `jewelry-studio/showcase/3d/G09-horse-cameo-collar.glb` | 2,197,956 |
| `jewelry-studio/hdr/studio_small_09_1k.hdr` | 1,615,248 |
| `assets/organ-32-CdqyCFkN.webp` | 1,456,882 |
| `assets/v04_tow_truck_hero-CKtmHeVd.glb` | 1,239,964 |
| `assets/v17_streamline_bus_hero-CYN2oQWa.glb` | 1,112,644 |
| `assets/b42_hovercraft_long_ramp_hero-D9ETlwZF.glb` | 1,098,452 |
| `assets/hyperspace-0d4W7lGB.mp4` | 1,046,605 |
| `jewelry-studio/assets/index-BxYN-VF-.js` | 993,987 |
| `assets/b10_hovercraft_maroon_dome_hero-CsnXqehI.glb` | 993,636 |
| `assets/organ-19-DpczxPQ1.webp` | 928,462 |
| `assets/organ-25-BRxCpvmp.webp` | 846,750 |
| `assets/organ-24-D0Xk1WHk.webp` | 816,930 |
| `assets/organ-28-wQhtrr2o.webp` | 774,508 |
| `assets/organ-21-Dpxm_NVB.webp` | 747,478 |

### Per-room / wing packaged assets

These are **exclusive physical asset groups**, not standalone sites or cold-load transfer. Shared engine/styles/entry are listed once and required by hall rooms. Radio/Organ and Casbah/Rotunda have neighboring/progressive loading; offices share the HQ gallery. Room deep links share one hall JS application, so summing independently visited routes would double-count it. All rows below sum exactly to each whole-site total. Studio Alley’s row includes Stage 1; both are also reached through the hall overlay.

| Group / rooms served | Deployed bytes | Optimized bytes |
|---|---:|---:|
| Jewelry Studio | 28,883,572 | 22,662,788 |
| Shared hall code / styles / entry | 2,589,650 | 2,587,915 |
| Organ Loft | 10,875,208 | 10,866,532 |
| Hangar | 14,899,397 | 13,945,013 |
| Arrival intro | 1,046,605 | 1,046,605 |
| Studio Alley / Stage 1 | 751,213 | 750,292 |
| Founder Office | 1,341,023 | 1,260,513 |
| Newsroom | 259,249 | 256,966 |
| Casbah / Rotunda | 3,035,626 | 2,789,778 |
| Radio Studio | 1,423,874 | 1,232,498 |
| HQ art (shared offices) | 1,452,382 | 1,262,312 |

Hall, corridor, dynasty, terminal and tokenlab use the shared engine/procedural geometry plus shared HQ art as they approach it; they do not have separate large on-disk media trees. `newsroom/` and `studio-alley/` are real entry routes, and the hall also supports `?room=...` deep links. Exact cold-route request measurements and their settings appear in the verification section.

## Stack and existing optimizations

Vite 8 with Rolldown, ES modules and ES2022 output; PlayCanvas 2.24 renders the hall, HQ, Casbah, Organ and Hangar. React 18, Three.js 0.170 and lucide-react support the Newsroom/Studio Alley; Jewelry Studio is a separately built Three.js app supplied as deployed static files, with no source in main. Tailwind 3/PostCSS/Autoprefixer provide CSS tooling. Meshoptimizer decodes `EXT_meshopt_compression`; GLBs use quantized meshes and embedded WebP PBR maps. There are **57 vehicle GLBs and 6 jewelry GLBs**, procedural marble/environment textures, a 1K HDR studio-lighting file, WebP art with existing small/full variants, and **15 animated WebP organ paintings (640 × 350)**. The introduction/founder office use MP4/WebM clips. Audio is synthesized in-browser; no downloadable font or audio payload was found. Fonts use system serif/sans/mono stacks, so there is no font file to subset.

The existing code already minifies/tree-shakes production JS, splits Stage 1 and the mesh decoder, loads vehicles on entering the Hangar, loads room art near entry, starts organ animation only inside the Loft on supported high-tier desktops, and opens full-screen subapps on demand. Standard DOM `srcset` is not the primary delivery path for WebGL textures. Making all assets “lazy” would not reduce the directory that the uploader must pin.

## Optimization delivered

`npm run build:sealed` now creates a complete edition in `dist-sealed/` without modifying source imagery or changing normal Web2 builds. It fetches the pinned Jewelry Studio build and processes only the distribution copy:

- WebP quality **75**, alpha quality **100**, effort **4**. Keep the original whenever the new encoding is not smaller. Preserve artwork dimensions and all animation frame counts, durations and looping metadata. Animated originals are already efficient: most are retained rather than degraded to force an arbitrary target.
- Embedded non-normal-map WebP 3D texture atlases: maximum **1024 pixels on the longest side**, aspect ratio retained, no enlargement; same quality settings. Normal maps remain byte-for-byte original. GLB buffer offsets/lengths are rebuilt with 4-byte alignment. All compressed geometry buffers, materials, UV/accessor definitions, scene hierarchy and animation definitions are retained. This chiefly reduces jewelry textures.
- Video files, procedural textures, all rooms, model geometry and UI interactions remain present. This is a lossy image optimization, not a claim of pixel-identical imagery. Review close-up jewelry detail in the PR before choosing this sealed candidate for publication.
- `npm run build:hybrid` uses Vite’s asset URL rendering hook to put media at an explicit HTTP(S) origin. Default: the live GitHub Pages site, with original workshop media. It retains local hall/Alley/Newsroom code and three small jewelry wall images, and loads Jewelry Studio against the remote base. `GH_MEDIA_ORIGIN` can point at the complete edition on a pinned IPFS gateway. That custom-gateway configuration is untested. The default Pages origin is mutable and must not be represented as immutable storage.
- `fallback/index.html` is an explicitly labeled manual doorway; it does not pretend the full hall is locally packaged.

Snapshots were regenerated after merging main (including PR #2); a second `npm run audit:snapshots` run reproduced every committed JSON byte-for-byte. Per-file originals, optimized sizes and encoder settings are saved in `docs/size-audit/optimization.json`. Full type/file inventories are in `deployed.json`, `sealed.json` and `hybrid.json` in that directory. `tools/audit-size.mjs`, `tools/room-budgets.mjs`, `tools/check-sealed.mjs` and `tools/check-routes.mjs` make the audit and checks repeatable. See `docs/SEALED-BUILD.md` for commands.

## Verification and limits

- Production Vite build, complete sealed build and hybrid build succeeded. Full inventories were measured from the generated directories.
- Structural/media checks passed for **63 GLBs, 214 WebP files and 15 animations**. All geometry, material/scene definitions and normal-map bytes remain intact; every optimized texture decodes, and artwork/animation dimensions and timing match the reference.
- **32 cold-route visits** (16 routes × before/after) completed with **zero missing local assets or uncaught JavaScript errors**. The updated build visits the Hangar at `?q=low`, where since PR #2 it loads the **entrance vista only (15 of 57 vehicles)** and streams the rest as the visitor walks; the reference edition still loads **57 of 57** on entry. Zero fleet failures in both, and **all 15 Organ Loft animations** displayed in both. Hall entry fetched no fleet, organ-loop or jewelry-case media, confirming the existing deferral behavior.
- Requested bytes below are unique raw local files per visit, including subframes, with a new browser context per route. Intros are disabled; `q=low` is used except `q=high` for the Organ Loft. The headless runner pauses continuous hall rendering after initialization while assets settle, then renders a screenshot. These are reproducible scenario measurements, not whole-site upload budgets, exhaustive interaction coverage, or HTTP-compressed transfer totals. Visiting a painting/case can request more than a cold-room entry. The isolated jewelry checks below explicitly exercise the large models beyond the default room view.
- The **three largest jewelry GLBs** (Iris, Owl of the Castles, Mosaic Lady) were rendered before/after in an isolated Three.js viewer under identical HDR lighting, with matching bounds and no page errors. Visual inspection of the 800px Iris comparison shows closely matching shape, color and detail. This is a focused texture/model comparison, not a claim that every UI action was exhaustively tested.
- Three full-resolution art samples measured SSIM **0.995274** (Casbah panorama), **0.985568** (Founder hero), and **0.988683** (Velvet Note). These sample metrics support the fidelity check but do not prove perceptual identity across all imagery.
- All **156 remote media paths** referenced by the default hybrid’s hall code returned **HTTP 200** with `Access-Control-Allow-Origin: *` on 2026-12-22. Separately opened the hybrid lot and Stage 1 in the browser, opened Set tools and added a Box successfully. The custom IPFS-gateway hybrid remains untested.
- `shots/online-hybrid.zip` is an optional delivery artifact: **1,073,858 bytes compressed**, **3,759,609 bytes extracted**, with `index.html` at its root. Its external dependency is intentional. ZIP integrity was checked; its compressed size must not be substituted for an extracted-directory quota.
- **Unstoppable’s authenticated live upload/pin flow was not tested.** Neither a domain launch nor an IPFS pin nor a merge was performed.

### Cold-route requested bytes

| Route / room | Before bytes | Optimized bytes |
|---|---:|---:|
| `hall` | 2,589,650 | 2,590,177 |
| `corridor` | 3,470,578 | 3,419,519 |
| `dynasty` | 2,741,776 | 2,734,229 |
| `radio` | 3,507,122 | 3,467,939 |
| `terminal` | 2,802,772 | 2,793,919 |
| `tokenlab` | 2,741,776 | 2,734,229 |
| `founder` | 3,009,164 | 2,982,371 |
| `casbah` | 3,333,550 | 3,316,243 |
| `rotunda` | 3,333,550 | 3,316,243 |
| `organ` | 13,464,858 | 13,456,709 |
| `tech` | 2,589,650 | 2,590,177 |
| `hangar` | 17,489,047 | 7,785,742 |
| `jewelry` | 5,586,110 | 5,498,463 |
| `studio-alley` | 2,604,990 | 2,605,517 |
| `stage` | 753,870 | 753,870 |
| `newsroom` | 260,028 | 260,028 |

The Jewelry cold route loads the default studio view and lighting, not every optional showcase model. Stage 1 is measured as its standalone `studio-alley/?stage=1` route. Full request manifests and observed room/fleet/animation states are preserved in `docs/size-audit/routes-before.json` and `routes-after.json`.

Visual evidence: [hall comparison](docs/size-audit/hall-comparison.jpg) and [Iris model comparison](docs/size-audit/iris-comparison.jpg). Browser model metadata is in `docs/size-audit/model-browser-check.json`.


## Floor and alternatives

**58.66 MB is a measured complete candidate, not a proven theoretical floor.** With no verified current uploader cap, it is impossible to conclude honestly that the site “cannot fit even fully optimized.” I have not exhausted all possible lossy geometry/animation encodings. The remaining biggest blocks are 26.34 MB of GLBs and 23.48 MB of WebP imagery/animations; further substantial self-contained reductions would need carefully reviewed geometry simplification, different animation delivery, or more texture/detail sacrifice.

Concrete choices:

1. **Recommended sealed route:** pin the complete directory with a larger IPFS pinning provider and set the .NFT domain to its root CID via custom website linking. Pin redundantly, check subpaths and WebGL/CORS at the intended gateway, and retain a copy of the CID and build. No third-party pin was performed here.
2. **Small shell:** upload `dist-hybrid/` if its measured 3.76 MB fits the quota actually displayed in the account. Remote media can be the existing Web2 workshop, or a separately pinned complete directory through a CORS-enabled IPFS gateway. The default is not a sealed archive.
3. **Smallest doorway:** upload only `fallback/index.html` (756 bytes) and let the visitor choose to enter the Web2 workshop.
4. **Split room editions:** the exclusive wing budgets above show where to split; a standalone entry/engine budget must still be added to each. Jewelry’s current dedicated assets alone are 22.66 MB, so splitting automatically does not guarantee a 20 MB hypothetical budget. No broken partial “room” upload is being delivered as a finished standalone edition.

PR is for review only; **not merged or deployed**, and Unstoppable live upload acceptance remains **untested**.
