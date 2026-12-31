# DIRTTT NAP NETWORK (Great Hall wing)

Live: https://smoknmirrorz2019-sudo.github.io/great-hall/network/ (gh-pages `network/`).

- `index.html` is self-contained (inline CSS/JS). It loads `guide.json` (8 live lanes, 53 channels, 15 on-demand subjects) and `episodes.json` (newest 3 episodes per podcast) by relative path. Web3-safe: no keys, no absolute paths.
- Live channels link OUT to each channel's official site (iptv-org `website` field). The private IPTV playlist is never published and no third-party live stream is embedded or proxied.
- Audio plays straight from each publisher's own RSS enclosure URL. Sound only after a tap.
- `tools/network/refresh_episodes.py` (stdlib Python) rebuilds `episodes.json`. A failing feed keeps last week's episodes for up to 4 runs in a row (some hosts block cloud runners now and then), then drops out; failures are listed under `dropped`. If most feeds fail at once it keeps the old file.
- `.github/workflows/network-refresh.yml` runs it every Monday 11:00 UTC and commits to gh-pages. Edit sources in `guide.json` on main; the workflow copies it to gh-pages.
- The radio page (`radio/`) reads `../network/episodes.json` for its Tune In queue while `STREAM_URL` is empty (fan-archive shows are left out of that queue).
