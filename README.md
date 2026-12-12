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

## Wall art (added 2026-12-11)
Marshall's own OpenArt pieces hang as framed paintings, each as WebP twice: about 1600 px for desktop and about 800 px (`-sm`) for phones and `?q=low`. All 14 pieces add about 2.65 MB to `dist/` (1.93 MB full size, 0.72 MB small); a visitor downloads only one size. Nothing loads in the Great Hall: each room's pictures load the first time the visitor reaches that room (or the corridor next to it) and fade in, so the hall's first load is unchanged.
- DIRTTT NAP RADIO studio, files in `src/rooms/dirttt-nap-radio/art/`, list in `art.js`, frames and loader in `frames.js` (PlayCanvas only, so they lift out with the station): north wall, The Speakeasy, The Whispering Den and The Velvet Note in black lacquer frames with a gold fillet; south wall, The Gramophone in a gilded deco frame left of the station logo, and a wall screen right of the logo that crossfades through the four Turntable Spirits pieces every 7 seconds.
- Founder's Office, files in `src/art/`, list in `src/hq-art.js`: the SmoknMirrorz A.C.T. Female Creatives Wanted poster on the west wall between the motto and the north window; The Golden Vinyl Vault I and II above the bookcases either side of the door.
- HQ corridor: three Bayou District / Neo-Rapture City posters between the pilasters (west and east walls at the middle bay, west wall near the Founder's Office).
Every frame has a brass picture light and a soft light on the canvas. Clicking a painting (or the studio screen) opens a larger view in the reading panel. Test: `node tools/art-shots.mjs low 960 540` (views can be listed, e.g. `studio-north,click`); it checks that the hall loads no art, that every picture loads, the right size per tier, and the click-to-enlarge view.

## Casbah Plaza Mall (added 2026-12-11, `src/casbah/`)
Through the Great Hall's south arch: a warm sandstone market court with mashrabiya screens that cut the sun into stars, a glass Earth dome overhead, and stalls hung with Marshall's own OpenArt (26 WebP files in `src/casbah/art/`, about 3 MB, full and `-sm` sizes). Copy and the art list are in `src/casbah/content.js` (plain text, no prices, no buy or wallet language). Through the court's south arch is the Horizon Rotunda, a 360 degree room painted by his panorama. The Fuller Crown (God's Eye View) hangs face-down on the Agentic Command Terminal ceiling (`TERMINAL_ART` in `src/hq-art.js`). Like the other wings, nothing here loads in the Great Hall; images load when the visitor reaches the wing. Deep link: `?room=casbah` (or `rotunda`). Test: `node tools/casbah-shots.mjs low 1280 720 arch,court,dome` (also `rotunda,terminal-ceiling,checks,click,deeplink,intro`).

## Hyperspace intro (`src/intro.js`, `src/intro/hyperspace.mp4`, about 1 MB)
A five second muted clip from Marshall's OpenArt plays once per browser session before the arrival flight. Desktop high tier only: phones and `?q=low` skip it, and so do `?room=` deep links and `?shot`. `?intro=0` turns it off, `?intro=1` forces it. Any click, tap or key (or the Skip intro button) skips it; a missing or blocked video skips itself. Test: `node tools/casbah-shots.mjs low 1280 720 intro`.

## The Organ Loft (added 2026-12-11, `src/organ/`)
A tall cathedral-style gallery through the east door of the DIRTTT NAP RADIO studio: starred barrel vault, a brass pipe facade that breathes light, a three-manual console, pews, an upper tier, and fifteen framed animated loops of Marshall's pipe-organ scenes. Still posters (`src/organ/stills/`) load when the studio is near; the animated WebP loops (`src/organ/loops/`, most of the loft's 11 MB) load only once the visitor is inside, and play by decoding frames into each frame's texture with WebCodecs ImageDecoder (high tier; elsewhere the stills stay). Clicking a frame opens the moving loop larger. Deep link: `?room=organ`. Test: `node tools/organ-shots.mjs low 1280 720 nave,pipes,upper` (also `door,back,checks,animate,click,deeplink`).

## Founder portraits (added 2026-12-12)
The centre of the Founder's Office north window is now a solid portrait wall behind the executive desk (`src/hq.js`, "the founder's portrait wall"; list and nameplate text in `FOUNDER_PORTRAITS` / `FOUNDER_NAMEPLATE` in `src/hq-art.js`; files in `src/art/founder/`, about 1.3 MB). On a dark backing panel with a saffron edge: a gilded nameplate "Marshall Robertson, Founder, Owner & Operator, SmoknMirrorz A.C.T."; the smoke-crown hero in the centre; on the left the gold-mirror tux above the moving smoke portrait; on the right the marble-column portrait above the nine-panel grid. Every frame is gilded with a picture light. The smoke portrait plays muted as a video texture on desktop at high quality (`wall-loop.webm`/`.mp4`: just the first 1.9 s of the clip, the smoke portrait, played forward then back so the loop never jumps). Phones and `?q=low` show the still poster and download no video. Clicking any portrait opens it larger; the smoke portrait opens the full five-second clip (`smoke-portrait.webm`/`.mp4`, smoke portrait then into the studio). Nothing loads until the visitor reaches the corridor or the office. Test: `node tools/founder-shots.mjs high 1280 720 wide,close,video` (also `click,click2`).

## Dirttt Nap News newsroom (`newsroom/`)
Port of Marshall's Gemini Canvas React app (React 18, lucide-react, Tailwind 3, all bundled; no CDN). Firebase is replaced by `newsroom/local-store.js`: same collection paths and document shapes, stored in this browser's localStorage, synced across tabs, nothing uploaded. The two Gemini features (image OCR, "Draft Body with AI") ship with no key: they show "Connect a Gemini key later" until a visitor pastes their own key in Settings (kept in their browser, sent only to Google). Model name is in `local-store.js` (`gemini-2.5-flash`). Voice-to-text uses the Web Speech API where the browser has it. Tailwind's colour families are remapped to the brand palette in `tailwind.config.cjs`.
Fixes made in the port: Media Library and Assignments pages were empty (now render their tools); the assignment, news release and checkpoint dialogs only rendered on the Calendar page so their buttons on Forms did nothing (now global); calendar and "captured at" dates used UTC (now local time); changing the TTS voice cancelled speech; guards when speech APIs are missing.
