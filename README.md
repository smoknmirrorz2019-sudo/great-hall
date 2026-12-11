# The Great Hall (Mothership) — PlayCanvas build

Explorable 3D Great Hall for SmoknMirrorzACTpublishing.NFT. PlayCanvas 2.24.4 (MIT) + Vite, `base: './'`, so `dist/` runs from any IPFS gateway subpath. No remote assets, CDNs or web fonts: all geometry and textures are made in code at load time; fonts are the device's system serif/sans.

## Commands
- `npm install` then `npm run build` → `dist/` (index.html + one JS + one CSS, about 2.3 MB, 0.6 MB gzipped)
- `npm run dev` for live editing; `npm run preview` to serve the build
- Tests (need the local headless Chromium set up in /tmp/pw): `node tools/shoot.mjs dist shots high arrival,hall 1280 720`, `node tools/click-test.mjs`

## What is in it
Fluted marble colonnades, saffron rib arches under a royal-blue starred barrel vault, planar-reflective marble floor (PlanarRenderer + StandardMaterial.planarReflectionMap), glowing floor inlays that lead to each door, central A.C.T. seal with 13 stars, a floating gyroscope emblem with 13 orbiting "house" lights, tracery windows that cast patterned sun shadows, additive sun shafts and an oculus light column, drifting dust particles, rose window, motto banner with an ignition sequence (letters light left to right, sparks, wall light), founder plaque on a pedestal, four animated portals (Work Horse, RareEmporium, Afronautz, Jewelry Studio) with labels and overlay panels.
Post: CameraFrame with Neutral tone mapping, HDR bloom, grading, vignette, MSAA.

## Controls
Desktop: drag to look, WASD/arrows to walk (Shift = faster, Q/E turn), wheel to dolly, click the floor to glide, click a door / the plaque / the banner. Esc closes panels. Any click/tap/key skips the arrival flight.
Touch: drag to look, pinch to walk, tap the floor to glide, tap a door.

## Quality tiers
Auto: touch devices get `low` (1024 shadow map, 1 cascade, reflection at 1/3 res, MSAA 2, 0.8 render scale, light exp fog); others `high` (2048 shadows, 3 cascades, reflection at 1/2, MSAA 4). Override with `?q=low` or `?q=high`. A watchdog drops render scale and reflection resolution once if the frame rate stays under 40 fps.
`?fog=1` turns on PlayCanvas volumetric fog (real raymarched light shafts). It is OFF by default: in the software renderer used for testing, the fog rendered as darkening only (its shadow lookup came back fully shadowed). Untested on a real GPU.

## Editing copy
All visitor text is in `src/content.js` (motto, plaque, portal names and blurbs, hints).
