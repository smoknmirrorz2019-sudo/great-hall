#!/usr/bin/env python3
"""Refresh DIRTTT NAP NETWORK episodes.json from each podcast's own RSS feed.

Standard library only. No API keys. Reads guide.json (the list of sources) and
writes episodes.json beside it: the newest episodes of every podcast, with audio
pointing straight at the publisher's own enclosure URL (nothing is re-hosted).

Usage: python3 refresh_episodes.py [path/to/network]   (default: ./network)

A feed that fails to load, or has no audio enclosures, is listed under "dropped";
it keeps its previous episodes for up to MAX_MISSES weekly runs in a row, then drops out. If most feeds fail at once
(a network problem, not dead feeds), the old file is kept and nothing is written.
"""
import json, os, sys, re, html, datetime, concurrent.futures as cf
import urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

PER_SHOW = 3
MAX_MISSES = 4
UA = "Mozilla/5.0 (compatible; DirtttNapNetwork/1.0; +https://smoknmirrorz2019-sudo.github.io/great-hall/network/)"
ITUNES = "{http://www.itunes.com/dtds/podcast-1.0.dtd}"

def clean(s, n=300):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    s = re.sub(r"\s+", " ", s.replace("\ufeff", "")).strip()
    return s[:n]

def when(s):
    try:
        d = parsedate_to_datetime(s)
        if d.tzinfo is None:
            d = d.replace(tzinfo=datetime.timezone.utc)
        return d.astimezone(datetime.timezone.utc)
    except Exception:
        return None

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/xml, text/xml, */*"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read()

def parse(src, subject):
    root = ET.fromstring(fetch(src["feed"]))
    chan = root.find("channel")
    if chan is None:
        raise ValueError("not an RSS feed")
    author = chan.findtext(ITUNES + "author") or ""
    owner = chan.find(ITUNES + "owner")
    if not author and owner is not None:
        author = owner.findtext(ITUNES + "name") or ""
    site = (chan.findtext("link") or "").strip()
    if not site.startswith("http"):
        site = ""
    host = re.sub(r"^www\.", "", urllib.request.urlparse(site or src["feed"]).netloc)
    eps = []
    for it in chan.findall("item"):
        enc = it.find("enclosure")
        if enc is None:
            continue
        audio = (enc.get("url") or "").strip()
        typ = (enc.get("type") or "").lower()
        if not audio.startswith("http") or (typ and not typ.startswith("audio") and "mpeg" not in typ):
            continue
        d = when(it.findtext("pubDate") or "")
        link = (it.findtext("link") or "").strip()
        eps.append(dict(
            title=clean(it.findtext("title"), 200) or "Untitled episode",
            date=d.strftime("%Y-%m-%d") if d else "",
            ts=d.timestamp() if d else 0,
            audio=audio,
            type=typ or "audio/mpeg",
            duration=clean(it.findtext(ITUNES + "duration"), 12),
            link=link if link.startswith("http") else "",
        ))
    if not eps:
        raise ValueError("no audio enclosures")
    eps.sort(key=lambda e: e["ts"], reverse=True)
    eps = eps[:PER_SHOW]
    for e in eps:
        e.pop("ts")
    return dict(
        name=src["name"], subject=subject,
        # Fan/listener archives are credited to the archive's own site, not the original broadcaster.
        publisher=host if src.get("note") else (clean(author, 80) or host),
        site=site, feed=src["feed"],
        note=src.get("note", ""),
        episodes=eps,
    )

def main():
    folder = sys.argv[1] if len(sys.argv) > 1 else "network"
    guide = json.load(open(os.path.join(folder, "guide.json"), encoding="utf-8"))
    jobs = [(s, subj["name"]) for subj in guide["subjects"] for s in subj["sources"] if s.get("feed")]
    shows, dropped = [], []
    with cf.ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(parse, s, subj): s for s, subj in jobs}
        for f in cf.as_completed(futs):
            s = futs[f]
            try:
                shows.append(f.result())
            except Exception as e:
                dropped.append(dict(name=s["name"], feed=s["feed"], why=str(e)[:120]))
    # A feed that fails keeps last week's episodes for up to MAX_MISSES runs in a row
    # (some hosts block cloud runners now and then); after that it is dropped as dead.
    path = os.path.join(folder, "episodes.json")
    try:
        old = {x["name"]: x for x in json.load(open(path, encoding="utf-8")).get("shows", [])}
    except Exception:
        old = {}
    for d in dropped[:]:
        prev = old.get(d["name"])
        misses = (prev or {}).get("misses", 0) + 1
        if prev and misses < MAX_MISSES:
            prev["misses"] = misses
            shows.append(prev)
            d["kept_previous"] = True
    order = {s["name"]: i for i, (s, _) in enumerate(jobs)}
    shows.sort(key=lambda x: order[x["name"]])
    dropped.sort(key=lambda x: order[x["name"]])
    fresh = len(shows) - sum(1 for d in dropped if d.get("kept_previous"))
    print(f"{fresh} feeds ok, {len(dropped)} failed")
    for d in dropped:
        print("  failed:", d["name"], "-", d["why"], "(kept last week's episodes)" if d.get("kept_previous") else "(dropped)")
    if fresh < len(jobs) / 2:
        print("Most feeds failed at once; keeping the previous episodes.json.")
        return 0
    out = dict(updated=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
               shows=shows, dropped=dropped)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print("wrote", path)
    return 0

if __name__ == "__main__":
    sys.exit(main())
