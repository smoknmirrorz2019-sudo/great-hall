# Building the IPFS editions

Use Node 22.12+ (tested with Node 24.22.1), npm, curl and tar. Review [the report](../report.md) before choosing an edition. The Unstoppable uploader cap is unverified.

```sh
npm ci
npm run build:sealed
```

`dist-sealed/` is the complete self-contained static site, including the Jewelry Studio missing from a normal Vite build. The packager fetches **only its existing built files** from gh-pages commit `4a7c9bd1befa21622f47fbff24abc762b165dada`; it does not rebuild that separate app. Its source is not in main. Network access to GitHub's public codeload service is needed at build time. All runtime site assets remain local in this edition. External destinations visitors deliberately open remain external.

Original source images/models remain untouched. The package re-encodes WebP at quality 75, alpha quality 100, effort 4, and retains originals whenever the proposed encoding is larger. Artwork resolution, all animated WebP frames/delays, and every geometry byte remain intact. Embedded non-normal-map WebP texture atlases are capped at 1024px on the longest side; normal maps remain byte-for-byte original. Existing compressed meshes, procedural scene textures, motion, navigation, video and audio behavior are retained. These are lossy image changes, not pixel-identical preservation.

`docs/size-audit/optimization.json` lists every output file's pre/post bytes. `node tools/audit-size.mjs dist-sealed` recomputes raw package size, file types and top 20. Sizes exclude repository source, node_modules, reports, HTTP compression, and IPFS DAG overhead. An upload ZIP must have `index.html` at its root; ZIP size is not a substitute for extracted size. Do not upload the repository itself.

## Smaller online-dependent alternative

```sh
npm run build:hybrid
```

`dist-hybrid/` keeps the local hall/Alley/Newsroom code and three small hall-facing jewelry images. Other media resolve to the live GitHub Pages deployment, and the Jewelry Studio loads its existing scripts/media from there. This keeps the workshop imagery intact and shrinks the directory to about 3.76 MB. It **requires network access** and inherits changes/removals at that remote deployment; it is not a sealed archive.

To use a pinned full edition on an IPFS HTTP gateway instead:

```sh
GH_MEDIA_ORIGIN=https://YOUR-GATEWAY/ipfs/YOUR-PINNED-DIRECTORY-CID/ npm run build:hybrid
```

The origin must end in `/`, expose the full edition's exact paths, and permit CORS for textures/models. Rebuild the hybrid whenever the source assets change. The custom gateway variant is untested. Build the full edition, pin it with a provider whose allowance fits it, verify its gateway, then set the .NFT domain's custom IPFS website/CID through the domain manager. A CID alone does not guarantee continued availability: retain a paid/redundant pin.

`fallback/index.html` (built to `dist/fallback/`) is the plain, no-WebGL edition of the Great Hall: no scripts, no WebGL, brand black/white/red, with links to the newsroom, the Studio Alley lot and every room. The hall's boot guard sends a browser without WebGL 2 there automatically (`./fallback/`), so it must ship beside `index.html`. It does not package the hall's 3D content.

## Regenerating the audit snapshots

`docs/size-audit/` snapshots are committed evidence and must match a fresh build. After any change to source or media:

```sh
npm run audit:snapshots          # build, then rewrite source-build/sealed/hybrid/optimization/rooms JSON
python3 -m http.server 4173 --bind 127.0.0.1   # in another terminal, repo root
node tools/check-routes.mjs .baseline-site before
node tools/check-routes.mjs dist-sealed after
node tools/check-route-results.mjs
```

`audit:snapshots` runs `npm run build`, `npm run build:sealed` and `npm run build:hybrid`, writing `source-build.json`, `sealed.json`, `optimization.json`, `hybrid.json` and `rooms.json`. Two consecutive runs on the same machine, Node and dependency tree produce byte-identical files (checked after the PR #2 merge). The route snapshots (`routes-before.json`, `routes-after.json`) come from the browser check below; `check-routes.mjs` visits the Hangar at `?q=low`, so since PR #2 the updated build loads only the entrance vista (14-15 of 57 vehicles) while the reference build loads all 57; `check-route-results.mjs` asserts exactly that. `deployed.json`, `hybrid-media-check.json`, `model-browser-check.json`, `art-quality-samples.json` and `validation.json` are dated studies from the December 22 audit, not rebuild outputs.

## Verification

```sh
# Reference must be an extracted copy of the pinned gh-pages tree.
mkdir -p .baseline-site
curl -fL https://codeload.github.com/smoknmirrorz2019-sudo/great-hall/tar.gz/4a7c9bd1befa21622f47fbff24abc762b165dada -o /tmp/great-hall-reference.tar.gz
tar xzf /tmp/great-hall-reference.tar.gz -C .baseline-site --strip-components=1
node tools/check-sealed.mjs .baseline-site dist-sealed
npx playwright install chromium
python3 -m http.server 4173 --bind 127.0.0.1
# In a second terminal; CHROMIUM_PATH can select a system Chromium.
node tools/check-routes.mjs .baseline-site before
node tools/check-routes.mjs dist-sealed after
node tools/check-route-results.mjs
node tools/check-models.mjs
```

The structural check decodes optimized textures, compares all geometry buffers and scene/material definitions, and checks artwork dimensions and animated frame metadata. The browser check exercises room deep links and records requested raw local file bytes and screenshots. Raw room requests overlap; do not sum them into an upload budget. Static per-wing allocation is in `docs/size-audit/rooms.json` and sums exactly to the package total. Normal Web2 builds still use `npm run build`; they do not fetch Jewelry Studio or apply packaging changes.
