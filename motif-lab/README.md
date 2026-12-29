# Motif Lab v2 · R.A.R.E. by DZYN / SmoknMirrorz A.C.T.

Static app, no build step needed to run, no network calls, relative paths only (IPFS-ready).

- 300 motif generators: 30 families × 10 named, deterministic variants (`js/families-a.js`, `js/families-b.js`, geometry kit `js/geo.js`, registry/renderers `js/motifs.js`).
- 12 repeat modes, layers, undo/redo, colorways, saved designs (localStorage + JSON), SVG / PNG / photoreal PNG export.
- Photoreal preview: `js/photoreal.bundle.js` = three.js r170 (MIT, © three.js authors) + Motif Lab fabric/print code, bundled with esbuild from `src/photoreal.js` (kept in the source mirror). Loaded only when Photoreal mode opens.

All motif geometry is original. Strip Weave is generic strip-cloth geometry inspired by Kente construction, not a reproduction of any specific cloth. No brand logos or trademarked patterns.
