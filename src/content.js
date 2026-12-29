// All visitor-facing copy lives here so it can be edited without touching the engine code.

export const PALETTE = {
  royal: '#1F4FD8',
  royalDeep: '#0F2E8C',
  light: '#8FD3FF',
  orange: '#FF7A1A',
  white: '#F7F9FF',
  green: '#1FA35B',
  saffron: '#F4C430',
  crimson: '#D8202E'
};

export const MOTTO_LINES = [
  'I Create Like a God, Command Like a King',
  'and Work Like a Slave.'
];

export const MOTTO_STACK = ['I Create Like a God,', 'Command Like a King', 'and Work Like a Slave.'];

export const BRAND = {
  name: 'SmoknMirrorz A.C.T. Publishing',
  sub: 'The Mothership \u00b7 Great Hall',
  domain: 'SmoknMirrorzACTpublishing.NFT'
};

export const PLAQUE = {
  kicker: 'From the Founder',
  title: 'Welcome to the Mothership',
  body: [
    'Every great house needs a hall where the lamps stay lit. This is ours: the Founding Trust of SmoknMirrorz A.C.T., the Artist Co-Operative Trust, where every house we build keeps its roots.',
    'Walk the floor. The light knows the way to each door, and every door leads to a room still being furnished with care. Come back often; the hall grows a little grander every time you blink.'
  ],
  sign: 'Marshall Robertson',
  role: 'Founder, SmoknMirrorz A.C.T. Publishing'
};

export const PORTALS = [
  {
    id: 'workhorse',
    name: 'Work Horse',
    color: 'orange',
    side: -1,
    z: -8.5,
    kicker: 'The engine room',
    body: 'Every product and service the trust offers gets shod, saddled and fed in here. The stable is being built board by board, and when it opens, this is where the heavy lifting lives.',
    status: 'Under construction'
  },
  {
    id: 'rareemporium',
    name: 'RareEmporium',
    color: 'saffron',
    side: 1,
    z: -8.5,
    kicker: 'Branding, retail and R&D',
    body: 'Home of R.A.R.E. By DZYN Studios, where ideas get tailored before they ever meet a hanger. The window display is still being dressed; good taste refuses to be rushed.',
    status: 'Under construction'
  },
  {
    id: 'afronautz',
    name: 'Afronautz',
    color: 'light',
    side: -1,
    z: -22.5,
    kicker: 'A BlackFrocentic launchpad',
    body: 'A future built for Black nerds, with a seat on the ship for every traveler who respects the house rules. Fuel is loading and the star charts are being inked.',
    status: 'Countdown in progress'
  },
  {
    id: 'jewelry',
    name: 'Jewelry Studio',
    color: 'royal',
    side: 1,
    z: -22.5,
    kicker: 'Design, try on, own the story',
    body: 'A bench where you sketch a piece, try it on and wear the tale it tells. Walk through the door and the studio opens around you.',
    status: 'Open',
    href: 'jewelry-studio/'
  },
  {
    id: 'studio-alley',
    name: 'Real to Reels Studio Alley',
    color: 'orange',
    side: 1,
    z: 5.5,
    kicker: 'The studio lot',
    body: 'A movie studio district behind the east wall. Walk through the door and the lot gate rises.',
    status: 'Stage 1 open',
    href: 'studio-alley/'
  },
  {
    id: 'menfinity',
    name: 'Menfinity Suits',
    color: 'crimson',
    side: -1,
    z: -15.5,
    kicker: 'Heritage Reimagined. Future Redefined.',
    body: 'The house of Menfinity Suits — Quantum Fusion™: five proposed collections, twenty-five proposed designs, and the full F-01 The Sovereign design sheet. Every design is proposed and awaiting Marshall’s approval.',
    status: 'Proposed designs · open to preview',
    href: 'menfinity/'
  }
];

export const HINTS = {
  desktop: 'Drag to look \u00b7 WASD or arrows to walk \u00b7 Click the floor to glide \u00b7 Click a glowing door or Khephra',
  touch: 'Drag to look \u00b7 Pinch to walk \u00b7 Tap the floor to glide \u00b7 Tap a glowing door or Khephra'
};

// The Jewelry Studio door (east wall, z -22.5): opens the studio in a full-screen overlay inside the hall.
// Paths are relative to the hall's page; on GitHub Pages the studio lives at great-hall/jewelry-studio/.
export const JEWELRY = {
  sign: 'JEWELRY STUDIO',
  href: 'jewelry-studio/',
  showcaseHref: 'jewelry-studio/#showcase',
  title: 'Jewelry Studio',
  back: 'Back to the Hall',
  opening: 'The Jewelry Studio opens',
  tour: 'The Jewelry Studio, where metal learns its manners and every stone keeps a secret worth wearing. Three pieces from the Forge stand watch at the door.',
  read: 'Open the studio',
  credit: 'From the Forge, Marshall Robertson\u2019s Jewelry Studio.',
  // three Forge pieces, framed beside the door (files already live in the studio's showcase folder)
  pieces: [
    { id: 'forge-03', title: 'Winged Brooch with Pearl Drop', w: 644, h: 800, src: 'jewelry-studio/showcase/03-winged-brooch-pearl-drop-photo-800.webp' },
    { id: 'forge-07', title: 'Tassel Pendant', w: 644, h: 800, src: 'jewelry-studio/showcase/07-tassel-pendant-photo-800.webp' },
    { id: 'forge-08', title: 'Coral and Silver Panel Bracelet', w: 644, h: 800, src: 'jewelry-studio/showcase/08-coral-silver-panel-bracelet-photo-800.webp' }
  ]
};

// Real to Reels Studio Alley (east wall, the window bay at z 5.5): a movie studio district that opens full screen inside
// the hall, like the Jewelry Studio. The lot lives beside the hall at great-hall/studio-alley/ (built with the hall).
export const STUDIO_ALLEY = {
  signTop: 'REAL TO REELS',
  sign: 'STUDIO ALLEY',
  href: 'studio-alley/',
  stageHref: 'studio-alley/?stage=1',
  title: 'Real to Reels Studio Alley',
  back: 'Back to the Hall',
  opening: 'The studio gate rises'
};

// Menfinity Suits — Quantum Fusion (west wall, z -15.5): a black, white and red doorway that opens the
// Menfinity page full screen inside the hall, like the Jewelry Studio and Studio Alley. The page lives beside
// the hall at great-hall/menfinity/ (built with the hall). Every design on it is proposed, awaiting approval.
export const MENFINITY = {
  signTop: 'MENFINITY SUITS',
  sign: 'QUANTUM FUSION',
  href: 'menfinity/',
  title: 'Menfinity Suits — Quantum Fusion',
  back: 'Back to the Hall',
  opening: 'The Menfinity doors open'
};
