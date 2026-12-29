# Atlas Occult: Sextants and Compasses — game design (v1, 2026-12-28)
SmoknMirrorz A.C.T. · inspired by Atlas Obscura's hidden places · live: https://smoknmirrorz2019-sudo.github.io/great-hall/atlas-occult/

## Pillars
Autonomy (any quest, any order), competence (Novice/Adept/Master per skill), relatedness (factions, allies; real co-op later), place (every site is a real public place), care over collection (respect, safety, no littering, nothing taken).

## World
- Real places from OpenStreetMap via the Overpass API (mirrors: overpass-api.de, maps.mail.ru, kumi.systems, private.coffee), 1.5 km around the player: memorials, plaques, monuments, artworks, fountains, piers, named bridges, parks, viewpoints. Up to 48 sites, 45 m apart, with at least 2 shorelines/bridges/fountains/parks when they exist. Quest roles are assigned deterministically (seeded by place id, and by date for the Market and Orrery).
- Armchair Mode: baked starter region (343 OSM places, downtown Milwaukee riverwalk + lakefront, fetched 2026-12-28, ODbL) with tap-to-travel. Used when location is denied, Overpass fails, or by choice.
- Discovery: within 40 m (+ up to 20 m for poor GPS accuracy, +5 with Swift Foot); fixes worse than ±75 m don't discover.
- "Can't access this" swaps any site out; its role moves to another place.

## Map (free, no keys, no Google)
MapLibre GL + OpenFreeMap "positron" tiles (OpenMapTiles schema, OSM data), attribution on screen.
Layers: Standard; Occult (sepia antique sheet, parchment veil, gold ley lines between discoveries in order, fog of war that clears 160 m around discoveries and 190 m around you); Sextant bearings (lines + degree labels to every site, unlocked by a good sextant fix). Earned overlays: Lodge lines, Sound circles, Academy library, Reagent heat map, Pilgrim trails, Faction maps, Market lanterns. 3D later.

## Instruments
- Compass: needle to the nearest undiscovered site. iPhone: "Enable phone compass" (DeviceOrientationEvent.requestPermission, webkitCompassHeading); Android: deviceorientationabsolute; desktop: heading follows map rotation, or drag the bearing dial.
- Sextant: real Sun altitude for your position and time (Pole Star at night); bring the reflected body to a bobbing horizon, mark. Tolerance 10° / 5° / three bodies within 3°. Lens, blessings and Master Sextant steady it.

## Progression
21 skills, XP tiers 0/100/250. Reputation ledger for 9 societies; faction rank 1–5 (rep 0/20/50/90/140). Items: lens, fluid, codex, lantern oil, echo resin, sigil/token, tuned gem, certificate/diploma/fellowship, mentor badge, concord astrolabe, master sextant. Marks (market currency, start 300).
Cross-quest links: tuned gem names notes in the Market; mentor badge and faction rank 3 soften Vesna's prices; the Market's forged survey record becomes a Schism ruling; Meridian stones feed the Orrery rings; Pilgrim blessings steady the sextant; Lantern Oil adds an appraisal test.

## Quests
See skills/01..08. Deepest: Schism (Mapwright), Almanac (Scholar), Market (Appraiser).

## Save
localStorage key atlas-occult-save-v1; export/import code "AO1." + base64 JSON.

## Coming with multiplayer
Co-op harmony, parties of four, 3-player Orrery, mentoring real players, shared journals, public naming review.

## Look
Light antique explorer's atlas: parchment whites, light blue, silver, soft green, gold, yellow. No dark theme. Serif headings (Iowan Old Style/Palatino), 18px body, 44px+ targets, mobile-first. 10 generated images (hero, 8 quest cards, parchment texture), WebP + JPG.

## Safety
Public places only; sidewalks; no roadway; no water; no breakwaters or pier edges; no climbing; daylight/lit areas; respect memorials; leave nothing behind; swap anything unreachable.
