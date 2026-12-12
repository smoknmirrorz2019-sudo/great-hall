// Framed art in the HQ wing: Marshall's own OpenArt pieces for the Founder's Office and the corridor (files in ./art).
// Each piece ships twice: a ~1600 px WebP for desktop and an ~800 px WebP for phones and the low quality tier.
const CREDIT = 'Original artwork by Marshall Robertson, made in OpenArt.';

export const FOUNDER_ART = {
  poster: { id: '95ed6f', title: 'SmoknMirrorz A.C.T. Female Creatives Wanted', w: 1200, h: 1600, kicker: 'Founder\u2019s Office', credit: CREDIT,
    src: new URL('./art/female-creatives-95ed6f.webp', import.meta.url).href, srcSm: new URL('./art/female-creatives-95ed6f-sm.webp', import.meta.url).href },
  vaultA: { id: '3c37eb', title: 'The Golden Vinyl Vault I', w: 1344, h: 1008, kicker: 'Founder\u2019s Office', credit: CREDIT,
    src: new URL('./art/vinyl-vault-3c37eb.webp', import.meta.url).href, srcSm: new URL('./art/vinyl-vault-3c37eb-sm.webp', import.meta.url).href },
  vaultB: { id: 'f46df5', title: 'The Golden Vinyl Vault II', w: 1344, h: 1008, kicker: 'Founder\u2019s Office', credit: CREDIT,
    src: new URL('./art/vinyl-vault-f46df5.webp', import.meta.url).href, srcSm: new URL('./art/vinyl-vault-f46df5-sm.webp', import.meta.url).href }
};

export const CORRIDOR_ART = [
  { id: '028eba', title: 'The Bayou District, Neo-Rapture City', w: 1600, h: 899,
    src: new URL('./art/bayou-028eba.webp', import.meta.url).href, srcSm: new URL('./art/bayou-028eba-sm.webp', import.meta.url).href },
  { id: '2c0687', title: 'Bayou District, Home of Fringe Fuel', w: 1424, h: 800,
    src: new URL('./art/bayou-2c0687.webp', import.meta.url).href, srcSm: new URL('./art/bayou-2c0687-sm.webp', import.meta.url).href },
  { id: '6efd50', title: 'Bayou District at Golden Hour', w: 1024, h: 576,
    src: new URL('./art/bayou-6efd50.webp', import.meta.url).href, srcSm: new URL('./art/bayou-6efd50-sm.webp', import.meta.url).href }
].map((a) => ({ ...a, kicker: 'HQ Corridor \u00b7 Neo-Rapture City posters', credit: CREDIT }));

// The Fuller Crown (God's Eye View dome) on the Agentic Command Terminal ceiling
export const TERMINAL_ART = { id: 'ce0af1', title: 'God\u2019s Eye View: The Fuller Crown', w: 768, h: 1376, kicker: 'Agentic Command Terminal \u00b7 Ceiling', credit: CREDIT,
  src: new URL('./art/fuller-crown-ce0af1.webp', import.meta.url).href, srcSm: new URL('./art/fuller-crown-ce0af1-sm.webp', import.meta.url).href };

// Founder portraits: AI portraits of Marshall Robertson, the centerpiece wall behind the executive desk
const PCRED = 'Portrait of Marshall Robertson, Founder, Owner and Operator of SmoknMirrorz A.C.T. AI-made portrait.';
const PK = 'Founder\u2019s Office \u00b7 Portrait wall';
export const FOUNDER_PORTRAITS = {
  hero: { id: 'm3', title: 'Marshall Robertson, Crowned in Smoke', w: 899, h: 1600, kicker: PK, credit: PCRED,
    src: new URL('./art/founder/hero-smoke-crown.webp', import.meta.url).href, srcSm: new URL('./art/founder/hero-smoke-crown-sm.webp', import.meta.url).href },
  mirror: { id: 'f-a', title: 'Marshall Robertson by the Gold Mirror', w: 893, h: 1600, kicker: PK, credit: PCRED,
    src: new URL('./art/founder/tux-mirror.webp', import.meta.url).href, srcSm: new URL('./art/founder/tux-mirror-sm.webp', import.meta.url).href },
  marble: { id: 'f-b', title: 'Marshall Robertson at the Marble Column', w: 285, h: 512, kicker: PK, credit: PCRED,
    src: new URL('./art/founder/tux-marble.webp', import.meta.url).href },
  grid: { id: 'f-sunburst', title: 'The Founder, Nine Ways', w: 900, h: 1600, kicker: PK, credit: PCRED,
    src: new URL('./art/founder/contact-grid.webp', import.meta.url).href, srcSm: new URL('./art/founder/contact-grid-sm.webp', import.meta.url).href },
  smoke: { id: 'smoke-loop', title: 'Smoke Portrait (moving)', w: 432, h: 768, kicker: PK, credit: PCRED + ' Five-second clip: the smoke portrait, then into the studio.',
    src: new URL('./art/founder/smoke-portrait-still.webp', import.meta.url).href,
    // the full clip (smoke portrait, then the studio) plays in the enlarged view
    video: [new URL('./art/founder/smoke-portrait.webm', import.meta.url).href, new URL('./art/founder/smoke-portrait.mp4', import.meta.url).href],
    // on the wall: just the smoke portrait (first 1.9 s), played forward then back so the loop never jumps
    wallLoop: [new URL('./art/founder/wall-loop.webm', import.meta.url).href, new URL('./art/founder/wall-loop.mp4', import.meta.url).href] }
};
export const FOUNDER_NAMEPLATE = { name: 'Marshall Robertson', line: 'Founder, Owner & Operator \u00b7 SmoknMirrorz A.C.T.' };
