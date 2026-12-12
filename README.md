# The Great Hall (Mothership) — PlayCanvas build

Explorable 3D Great Hall for SmoknMirrorzACTpublishing.NFT. PlayCanvas 2.24.4 (MIT) + Vite, `base: './'`, so `dist/` runs from any IPFS gateway subpath. No remote assets, CDNs or web fonts: all geometry and textures are made in code at load time; fonts are the device's system serif/sans.

## Commands
- `npm install` then `npm run build` → `dist/` (two pages: `index.html` the 3D world, `newsroom/index.html` the Dirttt Nap News desk; about 2.7 MB total, 0.7 MB gzipped)
- `npm run dev` for live editing; `npm run preview` to serve the build
- Tests (need the local headless Chromium set up in /tmp/pw): `node tools/shoot.mjs dist shots high arrival,hall 1280 720`, `node tools/click-test.mjs`
- HQ tests: `node tools/hq-shots.mjs low 960 540 corridor,dynasty,radio,terminal,tokenlab,founder` (also `entrance`, `hqdoor`, `<office>-wide`, `<office>-panel`, `radio-window`, `radio-logo`, `radio-mic`, `khephra`, `tour`, `rooms`), `node tools/hq-click-test.mjs` (sound toggle, door routing, desk panel, studio console to newsroom and back), `node tools/tour-test.mjs` (Khephra click + tour), `node tools/newsroom-test.mjs` (newsroom loads, contact add/edit/delete survives reload, AI note)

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

## Headquarters Offices wing (added 2026-12-11)
A grand arched doorway under the motto banner (north wall) opens onto the HQ corridor (`src/hq.js`), with five offices, each with its own lighting mood, sound chord and grading tint:
- Dynasty Blueprint Office (left, near): glowing blueprint table (click it), hierarchy hologram, vault door, bookcases.
- DIRTTT NAP RADIO studio, WDNR 66.6 FM (right, near): self-contained module in `src/rooms/dirttt-nap-radio/` (content, canvas art, room builder; only needs PlayCanvas plus the small kit `hq.js` passes in, so it can be lifted into the station's own site). ON AIR sign with call letters, station logo badge, mic flag, booth window onto the corridor, animated VU meters and waveform, spinning record. The wall screen/logo opens the reading; the mixing console opens the Dirttt Nap News newsroom.
- Agentic Command Terminal (left, far): curved typing terminal, server racks, agent orbs. Trading/token agents are labelled "In legal review, not live".
- Agent Token Lab (right, far): roadmap wall "Blueprint, not launched", hologram core. No prices, no buy or wallet buttons.
- Founder's Office (end): corner windows with a painted golden-hour skyline (real sun shadows through the mullions), the motto on the west wall (ignites on first entry, with a sound swell), executive desk with plaque.
All office copy lives in `src/hq-content.js` (and the studio's in `src/rooms/dirttt-nap-radio/content.js`).

Navigation: `src/nav.js` holds the floor plan (rooms, doorways, walkable rectangles, line-of-sight for clicks, door-to-door routing). Clicking a floor you can see, a doorway, a desk or a room in the Rooms menu glides you there through the doors.
Rooms menu (top right): minimap (north up) plus a list; click a room to travel. "Tour with Khephra" lives there too.
Khephra (`src/khephra.js`): procedural saffron scarab with a light-blue glow ring and a sun disc. Follows the visitor; click for a tour that flies ahead to each room with a one-line intro, "Read this room" and "Next room".
Sound (`src/audio.js`): all synthesized with Web Audio (no files): ambient pad whose chord and filter change per room, HRTF-spatial FM chimes at every door, a shimmer swell when a motto ignites. Starts on the first click/tap/key; the Sound button mutes and unmutes.
Deep link: `index.html?room=radio` (or `hall`, `corridor`, `dynasty`, `terminal`, `tokenlab`, `founder`) starts in that room.

## Dirttt Nap News newsroom (`newsroom/`)
Port of Marshall's Gemini Canvas React app (React 18, lucide-react, Tailwind 3, all bundled; no CDN). Firebase is replaced by `newsroom/local-store.js`: same collection paths and document shapes, stored in this browser's localStorage, synced across tabs, nothing uploaded. The two Gemini features (image OCR, "Draft Body with AI") ship with no key: they show "Connect a Gemini key later" until a visitor pastes their own key in Settings (kept in their browser, sent only to Google). Model name is in `local-store.js` (`gemini-2.5-flash`). Voice-to-text uses the Web Speech API where the browser has it. Tailwind's colour families are remapped to the brand palette in `tailwind.config.cjs`.
Fixes made in the port: Media Library and Assignments pages were empty (now render their tools); the assignment, news release and checkpoint dialogs only rendered on the Calendar page so their buttons on Forms did nothing (now global); calendar and "captured at" dates used UTC (now local time); changing the TTS voice cancelled speech; guards when speech APIs are missing.
