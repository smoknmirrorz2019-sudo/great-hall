// Wall art for the DIRTTT NAP RADIO studio: Marshall's own OpenArt pieces, kept in ./art so they move with the station.
// Each piece ships twice: a ~1600 px WebP for desktop and an ~800 px WebP for phones and the low quality tier.

const CREDIT = 'Original artwork by Marshall Robertson, made in OpenArt.';
const KICKER = 'WDNR 66.6 FM \u00b7 Studio wall';

export const STUDIO_SPIRITS = [
  { id: '3e4a17', title: 'Turntable Spirits I', w: 1344, h: 1008, src: new URL('./art/spirit-3e4a17.webp', import.meta.url).href, srcSm: new URL('./art/spirit-3e4a17-sm.webp', import.meta.url).href },
  { id: '1eb960', title: 'Turntable Spirits II', w: 1344, h: 1008, src: new URL('./art/spirit-1eb960.webp', import.meta.url).href, srcSm: new URL('./art/spirit-1eb960-sm.webp', import.meta.url).href },
  { id: 'b967dd', title: 'Turntable Spirits III', w: 1344, h: 1008, src: new URL('./art/spirit-b967dd.webp', import.meta.url).href, srcSm: new URL('./art/spirit-b967dd-sm.webp', import.meta.url).href },
  { id: '8d29b1', title: 'Turntable Spirits IV', w: 1344, h: 1008, src: new URL('./art/spirit-8d29b1.webp', import.meta.url).href, srcSm: new URL('./art/spirit-8d29b1-sm.webp', import.meta.url).href }
].map((a) => ({ ...a, kicker: KICKER + ' screen', credit: CREDIT }));

export const STUDIO_STAGE = [
  { id: '25480e', title: 'The Speakeasy', w: 1200, h: 896, src: new URL('./art/speakeasy-25480e.webp', import.meta.url).href, srcSm: new URL('./art/speakeasy-25480e-sm.webp', import.meta.url).href },
  { id: '46f058', title: 'The Whispering Den', w: 1200, h: 896, src: new URL('./art/whispering-den-46f058.webp', import.meta.url).href, srcSm: new URL('./art/whispering-den-46f058-sm.webp', import.meta.url).href },
  { id: 'c50720', title: 'The Velvet Note', w: 1200, h: 896, src: new URL('./art/velvet-note-c50720.webp', import.meta.url).href, srcSm: new URL('./art/velvet-note-c50720-sm.webp', import.meta.url).href }
].map((a) => ({ ...a, kicker: KICKER, credit: CREDIT }));

export const STUDIO_GRAMOPHONE = {
  id: '0102a0', title: 'The Gramophone', w: 1600, h: 1200, kicker: KICKER, credit: CREDIT,
  src: new URL('./art/gramophone-0102a0.webp', import.meta.url).href, srcSm: new URL('./art/gramophone-0102a0-sm.webp', import.meta.url).href
};
