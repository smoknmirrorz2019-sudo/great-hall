# Showroom walkthroughs (built 2026-12-30)

Photoreal pannable walkthroughs, plain HTML/JS, no libraries, relative paths only.

- Menfinity Suits house: `public/menfinity/` -> live `menfinity/` (8 rooms). The former text page is now
  `menfinity/book/index.html` ("The House Book", a Vite input).
- R.A.R.E. By DZYN showroom: `public/jewelry-studio/showroom/` -> live `jewelry-studio/showroom/` (5 rooms).
  The jewelry studio itself is not built from this repo; its "Enter the Showroom" door was added directly
  to `jewelry-studio/index.html` on gh-pages.
- `engine/` = shared viewer (tour.js, tour.css). `build.py` writes room data (hotspots, captions, links) and
  pages; `mk.sh` makes the free ffmpeg motion loops (slow push-in on each still).
- Room images: AI-generated stills (1584x672), WebP q80. Motion moments are ffmpeg push-ins, not AI video.
- Note: Vite copies `public/` to the dist root, so a full `dist` deploy carries both walkthroughs.
