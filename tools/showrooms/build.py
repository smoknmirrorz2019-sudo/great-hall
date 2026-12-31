#!/usr/bin/env python3
"""Builds the two showroom walkthroughs into site/ (menfinity/ and jewelry-studio/showroom/)."""
import json, os, shutil, html

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'site')

def H(x, y, label, title, text, href=None, hrefLabel=None):
    d = dict(x=x, y=y, label=label, title=title, text=text)
    if href: d['href'] = href; d['hrefLabel'] = hrefLabel or 'Open'
    return d

B = './book/'
MEN = dict(
    name='MENFINITY SUITS \u00b7 QUANTUM FUSION\u2122',
    dir='./tour/',
    note='Every Menfinity design is PROPOSED and awaiting Marshall\u2019s approval. Nothing here is for sale: no prices, no cart, no wallet. Rooms are AI-made photoreal scenes.',
    planNote='Eight rooms. Tap a room to walk in, or use Next to follow the house in order.',
    links=[dict(label='Open The House Book', href=B, gold=True), dict(label='F-01 The Sovereign', href=B + '#sovereign'), dict(label='\u2190 Great Hall', href='../')],
    rooms=[
      dict(id='atrium', title='Grand Atrium', sub='Roaring Twenties marble and brass, built for the 2030s.', img='m01-atrium.webp', thumb='m01-atrium-thumb.webp', mp4='m01-atrium.mp4', start=0.45,
           alt='a white marble atrium with a brass double staircase, suited mannequins in black, white and red, and patrons at a black marble desk',
           motion='Motion moment: a slow walk toward the staircase.',
           hotspots=[H(.33, .62, 'House colours', 'Black, white and red', 'The three mannequins at the stair carry the house colours. The Formal collection opens with them.', B + '#formal', 'See the Formal collection'),
                     H(.66, .58, 'Five collections', 'One house, five collections', 'Formal, Non-Formal, Leisure, Sports and Boudoir: twenty-five proposed designs in all.', B + '#collections', 'Browse all five'),
                     H(.88, .55, 'Concierge', 'The concierge desk', 'Every visit starts here. The House Book holds the whole house in writing: collections, F-01 The Sovereign and the roadmap.', B, 'Open The House Book')]),
      dict(id='runway', title='Runway Hall', sub='The house walks: models in Quantum Fusion tailoring, front row full.', img='m02-runway.webp', thumb='m02-runway-thumb.webp', mp4='m02-runway.mp4', start=0.5,
           alt='a black lacquer runway with a red light line, three models in black, white and red tailoring and a full front row',
           motion='Motion moment: the camera moves down the runway toward the models.',
           hotspots=[H(.5, .5, 'Signature look', 'The house look', 'Pinstripe heritage, wide lapels and sharp 2030s cuts: the Quantum Fusion idea on the runway. F-01 The Sovereign is the first full design sheet.', B + '#sovereign', 'Read F-01 The Sovereign'),
                     H(.38, .45, 'Formal', 'Formal on the runway', 'Formal is the first gallery: The Sovereign, The Quantum Double, The Ivory Standard, The Afterdark and The Ascendant.', B + '#formal', 'See Formal'),
                     H(.14, .74, 'Front row', 'The front row', 'Patrons, press and buyers. Every look shown is a proposed design, not a product.')]),
      dict(id='atelier', title='Tailoring Atelier', sub='Chalk, shears and bolts of tweed, mohair and flannel.', img='m03-atelier.webp', thumb='m03-atelier-thumb.webp', mp4='m03-atelier.mp4', start=0.35,
           alt='tailors chalking and cutting pinstripe wool on an oak table beneath shelves of cloth bolts',
           motion='Motion moment: in close on the master tailor\u2019s chalk line.',
           hotspots=[H(.25, .72, 'Chalk and cut', 'Chalk, then cloth', 'The master tailor chalks the pattern onto pinstripe wool; the cutter follows with shears. Signature construction lives in the design sheet.', B + '#s-construction', 'Signature construction'),
                     H(.27, .2, 'Fabric bolts', 'Fabric direction', 'Tweed, mohair, flannel and red silk lining, stacked by weight and season.', B + '#s-fabric', 'Fabric direction'),
                     H(.47, .3, 'Basted jacket', 'A jacket in basting', 'White basting stitches hold a jacket together for its first fitting.', B + '#s-jacket', 'The Sovereign jacket')]),
      dict(id='fitting', title='Fitting Rooms', sub='A fitter pins the hem before the three-way mirror.', img='m04-fitting.webp', thumb='m04-fitting-thumb.webp', mp4='m04-fitting.mp4', start=0.5,
           alt='a client on a fitting pedestal in a navy three-piece suit, one fitter pinning the hem, another chalking the shoulder, a gilded three-way mirror',
           motion='Motion moment: a slow push in on the fitting.',
           hotspots=[H(.44, .82, 'Pinning the hem', 'Pinning the hem', 'The trouser break is set by hand, on the pedestal, in the client\u2019s own shoes.', B + '#s-fit', 'Fit architecture'),
                     H(.47, .3, 'Shoulder line', 'The shoulder line', 'The shoulder decides the whole suit. The older fitter marks it in chalk.', B + '#s-fit', 'Fit architecture'),
                     H(.68, .45, 'Three-way mirror', 'Three-way mirror', 'Front, side and back at once, so the client sees what the fitter sees.')]),
      dict(id='salon', title='Private Shopper Salon', sub='Champagne, swatch books and a patron who knows exactly what he does not want.', img='m05-salon.webp', thumb='m05-salon-thumb.webp', mp4='m05-salon.mp4', start=0.55,
           alt='a private shopper in a white suit presenting swatch books and a red tie to a seated older patron holding champagne',
           motion='Motion moment: the patron weighs the swatch book.',
           hotspots=[H(.47, .6, 'The patron', 'A complicated patron', 'He has seen every cloth in the city and says so. The private shopper\u2019s job is patience, taste and the one swatch he has not seen.'),
                     H(.69, .52, 'Swatch book', 'Swatch books and colourways', 'Colourways are proposed per design; the patron picks from the book, never from a price list.', B + '#s-colourways', 'Colourways'),
                     H(.25, .5, 'Non-Formal', 'Something for the companion', 'An assistant holds up a jacket from the Non-Formal gallery: The Weekender, The Modernist, The Connoisseur, The Architect, The Socialite.', B + '#non-formal', 'See Non-Formal')]),
      dict(id='dressing', title='Dressing Rooms', sub='Walnut wardrobes, overcoats, hats and two-tone shoes.', img='m06-dressing.webp', thumb='m06-dressing-thumb.webp', mp4='m06-dressing.mp4', start=0.6,
           alt='glass-front walnut wardrobes of coats, hats and shoes; a valet helps a man into a camel overcoat while a woman chooses a hat',
           motion='Motion moment: the valet and the overcoat.',
           hotspots=[H(.72, .58, 'The overcoat', 'Camel overcoat', 'Outerwear is styled in the dressing rooms, over the suit it will live with.', B + '#s-styling', 'Styling direction'),
                     H(.24, .45, 'Hat wall', 'Hats and finishing', 'Hats, shoes and bags finish the look; styling and campaign direction are written per design.', B + '#s-styling', 'Styling direction'),
                     H(.57, .64, 'Tie drawers', 'Hardware and details', 'Ties, pocket squares, buttons and buckles: the details that sign a Menfinity garment.', B + '#s-hardware', 'Hardware and details'),
                     H(.9, .5, 'Sports', 'Sports collection', 'The Velocity Pro, The Gentleman Golfer, The Sprint, The Court and The Apex.', B + '#sports', 'See Sports')]),
      dict(id='boudoir', title='Boudoir & Leisure Gallery', sub='Silk robes, velvet smoking jackets and the art of staying in.', img='m07-boudoir.webp', thumb='m07-boudoir-thumb.webp', mp4='m07-boudoir.mp4', start=0.55,
           alt='silk and velvet robes on dress forms and a rail, a red velvet chaise where a couple in loungewear relax',
           motion='Motion moment: lamplight in the leisure gallery.',
           hotspots=[H(.14, .55, 'Boudoir', 'The Boudoir collection', 'The Midnight, The Marquis, The Afterglow, The Sanctuary and The Private Reserve. Sensual, never vulgar.', B + '#boudoir', 'See Boudoir'),
                     H(.42, .42, 'Leisure rail', 'The Leisure collection', 'The Residence, The Nomad, The Cloud Nine, The Retreat and The Velocity.', B + '#leisure', 'See Leisure'),
                     H(.66, .62, 'At ease', 'Velvet and silk', 'A velvet smoking jacket over silk pyjama trousers; an ivory silk robe. Evening wear for home.')]),
      dict(id='vip', title='VIP Lounge', sub='Members, decanters and a grand piano at dusk.', img='m08-vip.webp', thumb='m08-vip-thumb.webp', mp4='m08-vip.mp4', start=0.5,
           alt='a members lounge at dusk with a brass bar, red leather club chairs, a grand piano and well-dressed guests',
           motion='Motion moment: dusk over the lounge.',
           hotspots=[H(.53, .52, 'Red dinner jacket', 'Evening, the Menfinity way', 'A red dinner jacket, a white tuxedo and a double-breasted elder: the house colours after dark. See The Afterdark in Formal.', B + '#formal', 'See Formal'),
                     H(.2, .55, 'The bar', 'The members\u2019 bar', 'Where fittings end and stories start. Private by invitation.'),
                     H(.88, .55, 'Roadmap', 'Where the house is going', 'Virtual flagship, hero garments and launch readiness are on the roadmap.', B + '#roadmap', 'Read the roadmap')]),
    ])

S = '../'
JEW = dict(
    name='R.A.R.E. By DZYN',
    dir='./img/',
    note='A SmoknMirrorz A.C.T. studio. Rooms are AI-made photoreal scenes; pieces shown are designs, nothing here is for sale.',
    planNote='Five rooms, front to back: the salon, the bench, the private viewing room, the VIP lounge and the vault.',
    links=[dict(label='Back to the Studio', href=S, gold=True), dict(label='Showcase', href=S + '#showcase')],
    rooms=[
      dict(id='salon', title='Front Salon', sub='Lit cases, Chippendale cabinets and the domed case at the centre.', img='j01-front-salon.webp', thumb='j01-front-salon-thumb.webp', mp4='j01-front-salon.mp4', start=0.5,
           alt='a wood-panelled jewelry salon with lit glass cases, Chippendale cabinets, a domed glass case and a consultant serving a couple',
           motion='Motion moment: toward the counter.',
           hotspots=[H(.5, .38, 'Domed case', 'The domed china case', 'The centre of the salon, placed to catch the light from every door.'),
                     H(.07, .5, 'In the Cases', 'In the Cases', 'Medallions on long, heavy chains: the house wears them low, just above the belly, never as a choker.', S + '#showcase', 'See the Showcase'),
                     H(.22, .3, 'Matched pair', 'Chippendale cabinets', 'Cabinets come in matched pairs in the big room, glass-fronted and lit from within.'),
                     H(.84, .6, 'At the counter', 'At the counter', 'A consultant shows a necklace on a velvet tray.')]),
      dict(id='bench', title='Bench & Workshop', sub='Jewelers at the bench: setting, carving and polishing.', img='j02-bench.webp', thumb='j02-bench-thumb.webp', mp4='j02-bench.mp4', start=0.45,
           alt='a row of jeweler\u2019s benches; a master goldsmith sets a green stone, a jeweler carves wax, another polishes a heavy gold chain',
           motion='Motion moment: in close on the stone setting.',
           hotspots=[H(.37, .67, 'Setting a stone', 'Setting the stone', 'Every design starts as a layer breakdown sheet and ends here, under the loupe.'),
                     H(.79, .22, 'Design sheets', 'The design wall', 'Serpents, lions and animal pendants pinned up. The full Design Archive of layer sheets is in the studio.', S + '#showcase', 'Open the Design Archive'),
                     H(.84, .62, 'Chain polish', 'House chains', 'Chains here are flowing and dimensional, long enough to drape. Thin cable chains do not pass.'),
                     H(.2, .45, 'Design your own', 'The 3D studio', 'Design a piece yourself in the live 3D studio and the Forge.', S, 'Open the 3D studio')]),
      dict(id='viewing', title='Private Viewing Room', sub='A consultant, a loupe and a client who is not easily impressed.', img='j03-private-viewing.webp', thumb='j03-private-viewing-thumb.webp', mp4='j03-private-viewing.mp4', start=0.45,
           alt='an emerald-walled viewing room; a gloved consultant presents a gold medallion while a client in a wide hat studies a ring through a loupe',
           motion='Motion moment: the consultant waits; the client takes her time.',
           hotspots=[H(.31, .4, 'The client', 'A difficult patron', 'She checks every stone herself. Her husband checks the time. The consultant lets the piece do the talking.'),
                     H(.64, .58, 'Gold medallion', 'The medallion', 'Presented on black velvet, in white gloves, on a long chain.'),
                     H(.6, .27, 'Cabinet', 'The private cabinet', 'Pieces brought out only for this room.')]),
      dict(id='lounge', title='VIP Lounge', sub='Two emerald damask parlor sofas, rosewood with pearl and abalone inlay.', img='j04-vip-lounge.webp', thumb='j04-vip-lounge-thumb.webp', mp4='j04-vip-lounge.mp4', start=0.5,
           alt='two emerald damask parlor sofas with inlaid rosewood frames facing an inlaid table; a host pours champagne for two guests',
           motion='Motion moment: champagne in the Private Business Parlor.',
           hotspots=[H(.25, .66, 'Parlor sofa', 'Parlor sofa v4', 'Emerald damask, carved rosewood, fine pearl and abalone inlay on the wood only, never on the fabric. Two of them, facing.'),
                     H(.27, .22, 'Library cabinet', 'The library cabinet', 'Books and ledgers of the house.'),
                     H(.07, .32, 'Lit cabinet', 'Matched display cabinets', 'Glass-fronted Chippendale cabinets, lit from inside, placed to catch the eye.'),
                     H(.5, .74, 'The tray', 'Pieces brought to you', 'In the lounge the pieces come to the client on a velvet tray.')]),
      dict(id='vault', title='The Vault', sub='The Vault Keeper and the drawers behind the round door.', img='j05-vault.webp', thumb='j05-vault-thumb.webp', mp4='j05-vault.mp4', start=0.55,
           alt='an open round steel vault door, velvet drawers of gold medallions, and the tall Vault Keeper in a green cap holding a serpent pendant on a velvet tray',
           motion='Motion moment: the Vault Keeper.',
           hotspots=[H(.65, .5, 'The Vault Keeper', 'The Vault Keeper', 'Tall, green cap, suede wallabees. Nothing leaves the vault without him.'),
                     H(.3, .66, 'The drawer', 'Medallions', 'Medallions on heavy chains, each in its own velvet drawer.'),
                     H(.53, .42, 'Round door', 'The round door', 'Steel and brass, open only while the keeper is in the room.')]),
    ])

PAGE = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fbf8f1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="icon" href="{icon}">
<link rel="stylesheet" href="./{asset}tour.css">
<style>:root{{--accent:{accent}}}</style>
</head>
<body>
<header class="topbar">
  <div class="brand"><b>{brand}</b><small>{brandsub}</small></div>
  {toplinks}
</header>
<main class="stage" id="stage" aria-label="Room view. Drag or swipe to look around; use the arrow keys on a keyboard.">
  <div class="pan" id="pan"><img class="room" id="roomImg" alt="" draggable="false" decoding="async"><div id="hotspots" style="position:absolute;inset:0"></div></div>
  <div class="loading" id="loading">Opening the room\u2026</div>
  <div class="roomtag" aria-live="polite"><div class="n" id="tagN"></div><h1 id="tagT"></h1><p id="tagS"></p></div>
  {status}
  <div class="hint" id="hint">\u2194 Drag to look around \u00b7 tap a + for details</div>
</main>
<nav class="dock" aria-label="Rooms">
  <button class="dbtn" id="prev" type="button" aria-label="Previous room">\u2190</button>
  <button class="dbtn gold" id="mapBtn" type="button">Rooms</button>
  <div class="dots" id="dots"></div>
  <button class="dbtn" id="motionBtn" type="button" aria-label="Play this room\u2019s motion moment">\u25b6 Motion</button>
  <button class="dbtn" id="next" type="button" aria-label="Next room">\u2192</button>
</nav>
<div class="sheet-bg" id="sheetBg"></div>
<section class="sheet" id="sheet" role="dialog" aria-modal="true" aria-hidden="true" aria-label="Details"><div id="sheetBody"></div></section>
<div class="movie" id="movie" role="dialog" aria-modal="true" aria-hidden="true" aria-label="Motion moment">
  <video id="movieVideo" muted playsinline loop preload="none"></video>
  <div class="cap"><span id="movieCap"></span><button class="dbtn gold" id="movieClose" type="button">Close</button></div>
  <p class="foot-note">Muted. Tap the picture to pause or play.</p>
</div>
<noscript><div>{noscript}</div></noscript>
<script src="./{asset}rooms.js"></script>
<script src="./{asset}tour.js"></script>
</body>
</html>
'''

def noscript(cfg):
    return ''.join('<h2>%s</h2><p>%s</p><img src="%s%s" alt="%s" loading="lazy">' % (html.escape(r['title']), html.escape(r['sub']), cfg['dir'], r['img'], html.escape(r['alt'])) for r in cfg['rooms'])

def build(cfg, outdir, imgsrc, assetdir, **kw):
    a = os.path.join(outdir, assetdir); os.makedirs(a, exist_ok=True)
    for f in os.listdir(imgsrc):
        shutil.copy(os.path.join(imgsrc, f), a)
    for f in ('tour.js', 'tour.css'):
        shutil.copy(os.path.join(ROOT, 'engine', f), a)
    with open(os.path.join(a, 'rooms.js'), 'w') as fh:
        fh.write('/* Room data for this walkthrough. */\nwindow.TOUR = ' + json.dumps(cfg, ensure_ascii=False, indent=1) + ';\n')
    with open(os.path.join(outdir, 'index.html'), 'w') as fh:
        fh.write(PAGE.format(asset=assetdir, noscript=noscript(cfg), **kw))

if os.path.exists(OUT): shutil.rmtree(OUT)
ICON_M = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='10' fill='%23070708'/%3E%3Crect x='9' y='9' width='46' height='46' rx='4' fill='none' stroke='%23d8202e' stroke-width='4'/%3E%3Cpath d='M32 15l8 17-8 17-8-17z' fill='%23f3efe6'/%3E%3C/svg%3E"
ICON_J = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='10' fill='%23fbf8f1'/%3E%3Cpath d='M32 10l14 22-14 22-14-22z' fill='%23b8913a'/%3E%3C/svg%3E"
build(MEN, os.path.join(OUT, 'menfinity'), os.path.join(ROOT, 'out', 'm'), 'tour/',
      title='Menfinity Suits \u00b7 Quantum Fusion \u00b7 The House Walkthrough',
      desc='Walk the Menfinity Suits house: atrium, runway, tailoring atelier, fitting rooms, private shopper salon, dressing rooms, boudoir and leisure gallery, VIP lounge. Every design is proposed; nothing is for sale.',
      icon=ICON_M, accent='#c8102e', brand='MENFINITY SUITS', brandsub='Quantum Fusion\u2122 \u00b7 The House',
      toplinks='<a class="tlink primary" href="./book/">House Book</a><a class="tlink to-hall hide-sm" href="../">\u2190 Great Hall</a>',
      status='<div class="status">Proposed \u00b7 not for sale</div>')
build(JEW, os.path.join(OUT, 'jewelry-studio', 'showroom'), os.path.join(ROOT, 'out', 'j'), 'img/',
      title='R.A.R.E. By DZYN \u00b7 The Showroom',
      desc='Walk the R.A.R.E. By DZYN showroom: front salon, bench and workshop, private viewing room, VIP lounge and the vault. A SmoknMirrorz A.C.T. studio.',
      icon=ICON_J, accent='#1f6b4f', brand='R.A.R.E. By DZYN', brandsub='A SmoknMirrorz A.C.T. studio \u00b7 The Showroom',
      toplinks='<a class="tlink primary" href="../">\u2190 The Studio</a><a class="tlink hide-sm" href="../#showcase">Showcase</a>',
      status='<div class="status" style="border-color:#1f6b4f;color:#1f6b4f">Designs \u00b7 not for sale</div>')
print('built', OUT)
