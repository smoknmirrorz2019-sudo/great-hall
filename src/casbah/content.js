// Casbah Plaza Mall wing: copy and art list. Plain text only, no prices, no buy or wallet language.
// Art: Marshall Robertson's own OpenArt pieces (second batch), each as ~1600 px and ~800 px WebP in ./art.

const CREDIT = 'Original artwork by Marshall Robertson, made in OpenArt.';
const K = 'Casbah Plaza Mall';

export const CASBAH = {
  door: 'CASBAH PLAZA MALL',
  sign: 'CASBAH PLAZA MALL',
  signSub: 'A FRANK LLOYD WRIGHT \u00d7 BUCKMINSTER FULLER COLLABORATION'
};

export const CASBAH_ROOMS = [
  {
    id: 'casbah',
    name: 'Casbah Plaza Mall',
    short: 'Casbah Plaza Mall',
    color: 'orange',
    kicker: 'Casbah Plaza Mall \u00b7 Market court',
    title: 'Casbah Plaza Mall',
    lede: 'A hill town of tomorrow folded into one warm courtyard: terraced sandstone, carved screens that throw the sun across the floor like lace, and a glass Earth dome overhead. Picture Frank Lloyd Wright and Buckminster Fuller agreeing on a market, and this is the handshake.',
    status: 'Concept wing, not open',
    sections: [
      {
        h: 'Design by nature',
        p: ['Pale rammed earth, sand-coloured ceramic and smoked glass, continuous space from alley to terrace. The mashrabiya screens do the work of curtains and air conditioning at once: shade, breeze and privacy, with the sunlight cut into stars on the way in.']
      },
      {
        h: 'Around the court',
        list: [
          'The SmoknMirrorz A.C.T. R.A.R.E. Emporium, the whole multiverse catalogue: artifacts, curations, technology, services and rare finds.',
          'The Transit Quarter: electric cargo trikes, e-bikes and scooters, the heated bike valet and the honest range table, explained in plain speech.',
          'The Winter Battery Clinic and the maker and repair stalls, where things get fixed instead of thrown away.',
          'The Hydroponic Gardens: food, energy and life grown a few steps from the table.',
          'The Comfort Zone Courtyard: housing, health, legal and community guidance, the soft heart of the plaza.'
        ]
      },
      {
        h: 'The Earth dome',
        p: ['Overhead sits the God\u2019s Eye observatory dome, solar glass with a live globe inside: see it live, all worlds, all times. Its fuller study, the Fuller Crown, hangs on the ceiling of the Agentic Command Terminal.']
      },
      {
        h: 'The motto of the plaza',
        p: ['Design by nature. Technology by necessity. Community by choice.']
      }
    ],
    credit: 'Casbah Plaza Mall is a concept by Marshall Robertson. The posters and scenes on these walls are his own artwork. Nothing here is for sale yet.',
    tour: 'The Casbah Plaza Mall: carved screens, a glass Earth overhead, and stalls that fix more than they sell.'
  },
  {
    id: 'rotunda',
    name: 'The Horizon Rotunda',
    short: 'Horizon Rotunda',
    color: 'light',
    kicker: 'Casbah Plaza Mall \u00b7 360\u00b0 room',
    title: 'The Horizon Rotunda',
    lede: 'Step through the south arch and the walls fall away into a full 360\u00b0 room from Marshall\u2019s own OpenArt panorama: a sandstone rotunda ringed in teal light, a window on the hills, and a round table at the centre built for planning.',
    status: 'Concept wing, not open',
    sections: [
      { h: 'How to see it', p: ['Stand near the centre and drag to look all the way around. The room is a single painted panorama, so it reads truest from the middle.'] }
    ],
    credit: 'Panorama: original artwork by Marshall Robertson, made in OpenArt.',
    tour: 'And the Horizon Rotunda, a whole room painted in one sweep. The rest of the tour is yours.'
  }
];

const item = (id, title, w, h, src, srcSm, kicker = K) => ({ id, title, w, h, src, srcSm, kicker, credit: CREDIT });

export const CASBAH_POSTERS = [
  item('e73ce1', 'Casbah Plaza Mall: The Whole Multiverse Catalog', 800, 1424, new URL('./art/poster-casbah-e73ce1.webp', import.meta.url).href, new URL('./art/poster-casbah-e73ce1-sm.webp', import.meta.url).href, K + ' \u00b7 Poster'),
  item('873c9b', 'Casbah Plaza Mall: Hilltop Town of Tomorrow', 800, 1424, new URL('./art/poster-comfort-873c9b.webp', import.meta.url).href, new URL('./art/poster-comfort-873c9b-sm.webp', import.meta.url).href, K + ' \u00b7 Poster'),
  item('b22b01', 'Casbah Plaza Mall: Terraced Hill-Town', 800, 1424, new URL('./art/poster-hilltown-b22b01.webp', import.meta.url).href, new URL('./art/poster-hilltown-b22b01-sm.webp', import.meta.url).href, K + ' \u00b7 Poster'),
  item('7e8733', 'Casbah Plaza Mall: 11 Transit Quarter', 800, 1424, new URL('./art/poster-transit-7e8733.webp', import.meta.url).href, new URL('./art/poster-transit-7e8733-sm.webp', import.meta.url).href, K + ' \u00b7 Poster')
];

export const CASBAH_NIGHT = [
  item('38fc7c', 'The Dome by Night I', 1568, 672, new URL('./art/night-dome-38fc7c.webp', import.meta.url).href, new URL('./art/night-dome-38fc7c-sm.webp', import.meta.url).href),
  item('411157', 'The Dome by Night II', 1568, 672, new URL('./art/night-dome-411157.webp', import.meta.url).href, new URL('./art/night-dome-411157-sm.webp', import.meta.url).href),
  item('56ad70', 'The Dome by Night III', 1568, 672, new URL('./art/night-dome-56ad70.webp', import.meta.url).href, new URL('./art/night-dome-56ad70-sm.webp', import.meta.url).href)
];

export const CASBAH_ATRIUM = [
  item('a82695', 'The Glass-Roof Atrium', 1568, 672, new URL('./art/atrium-a82695.webp', import.meta.url).href, new URL('./art/atrium-a82695-sm.webp', import.meta.url).href)
];

// the four freestanding kiosks each carry one banner
export const CASBAH_STALLS = [
  item('f3ace9', 'The Maker Market', 1568, 672, new URL('./art/maker-f3ace9.webp', import.meta.url).href, new URL('./art/maker-f3ace9-sm.webp', import.meta.url).href, K + ' \u00b7 Stall banner'),
  item('620055', 'The Repair Bazaar', 1568, 672, new URL('./art/maker-620055.webp', import.meta.url).href, new URL('./art/maker-620055-sm.webp', import.meta.url).href, K + ' \u00b7 Stall banner'),
  item('e00bf1', 'The Hydroponic Stalls', 1424, 800, new URL('./art/hydroponic-e00bf1.webp', import.meta.url).href, new URL('./art/hydroponic-e00bf1-sm.webp', import.meta.url).href, K + ' \u00b7 Stall banner'),
  item('5bd24d', 'The Spiral Galleries', 1568, 672, new URL('./art/atrium-5bd24d.webp', import.meta.url).href, new URL('./art/atrium-5bd24d-sm.webp', import.meta.url).href, K + ' \u00b7 Stall banner')
];

export const CASBAH_PANORAMA = {
  id: '7e106e', title: 'The Horizon Rotunda', w: 4096, h: 2048,
  src: new URL('./art/panorama-7e106e.webp', import.meta.url).href, srcSm: new URL('./art/panorama-7e106e-sm.webp', import.meta.url).href
};
