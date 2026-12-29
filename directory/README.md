# Master Directory Catalog (Great Hall wing)

Live: https://smoknmirrorz2019-sudo.github.io/great-hall/directory/ (gh-pages `directory/`).

- `index.html` is self-contained (inline CSS/JS, catalog data embedded); `data.json` is the same public data; `img/` holds WebP + JPG art.
- `src/parse.py` turns the private catalog source (kept outside the repo; it holds full session IDs and private paths) into data.json; `src/build.py` writes `index.html` from `src/template.html` and fails if any private path, full session UUID, or remote URL leaks in; `src/test.mjs` is the headless check.
- Web3-safe: relative paths only, no CDNs, fonts, keys or live calls. Ready to pin as part of the IPFS edition when Marshall signs.
