// The Organ Loft: copy and the 15 futuristic pipe-organ scenes (Marshall Robertson's own art, animated loops).
// Each scene ships as a small still poster (shown first) and a 640 x 350 animated WebP loop (loaded on entry).
export const ORGAN_ROOM = {
  id: 'organ',
  name: 'The Organ Loft',
  short: 'Organ Loft',
  color: 'light',
  kicker: 'DIRTTT NAP RADIO \u00b7 Organ Loft',
  title: 'The Organ Loft',
  lede: 'Through the studio\u2019s east door the ceiling lifts away into a cathedral of sound: a starred vault, a wall of brass pipes breathing light, and fifteen moving paintings of organs played in places no organ should survive, from a volcano forge to the bottom of the sea.',
  status: 'Gallery',
  sections: [
    { h: 'The fifteen loops', p: ['Each frame is a short living painting: the laboratory, the white rotunda, the volcano forge, high above the clouds, neon city nights, the ice cavern, the deep-sea dome, the abyss, the cosmos, the greenhouse and the cathedral. Click any frame for a larger view.'] },
    { h: 'Why an organ', p: ['The pipe organ was the first synthesizer: wind, valves and a player choosing which voices speak. It sits next to the station because every broadcast is a kind of registration, pulling the right stops at the right moment.'] }
  ],
  credit: 'The fifteen organ scenes are original artwork by Marshall Robertson.',
  tour: 'The Organ Loft, off the studio: fifteen living paintings and a wall of pipes that breathes light.'
};

const CREDIT = 'Original artwork by Marshall Robertson. Animated loop.';
export const ORGAN_SCENES = [
  { id: 'organ-19', title: 'The Laboratory Organ', still: new URL('./stills/organ-19-still.webp', import.meta.url).href, loop: new URL('./loops/organ-19.webp', import.meta.url).href },
  { id: 'organ-20', title: 'The White Rotunda Organ', still: new URL('./stills/organ-20-still.webp', import.meta.url).href, loop: new URL('./loops/organ-20.webp', import.meta.url).href },
  { id: 'organ-21', title: 'The Volcano Forge I', still: new URL('./stills/organ-21-still.webp', import.meta.url).href, loop: new URL('./loops/organ-21.webp', import.meta.url).href },
  { id: 'organ-22', title: 'Above the Clouds I', still: new URL('./stills/organ-22-still.webp', import.meta.url).href, loop: new URL('./loops/organ-22.webp', import.meta.url).href },
  { id: 'organ-23', title: 'Above the Clouds II', still: new URL('./stills/organ-23-still.webp', import.meta.url).href, loop: new URL('./loops/organ-23.webp', import.meta.url).href },
  { id: 'organ-24', title: 'Neon City Organ I', still: new URL('./stills/organ-24-still.webp', import.meta.url).href, loop: new URL('./loops/organ-24.webp', import.meta.url).href },
  { id: 'organ-25', title: 'Neon City Organ II', still: new URL('./stills/organ-25-still.webp', import.meta.url).href, loop: new URL('./loops/organ-25.webp', import.meta.url).href },
  { id: 'organ-26', title: 'The Volcano Forge II', still: new URL('./stills/organ-26-still.webp', import.meta.url).href, loop: new URL('./loops/organ-26.webp', import.meta.url).href },
  { id: 'organ-27', title: 'The Ice Cavern I', still: new URL('./stills/organ-27-still.webp', import.meta.url).href, loop: new URL('./loops/organ-27.webp', import.meta.url).href },
  { id: 'organ-28', title: 'The Ice Cavern II', still: new URL('./stills/organ-28-still.webp', import.meta.url).href, loop: new URL('./loops/organ-28.webp', import.meta.url).href },
  { id: 'organ-29', title: 'The Deep-Sea Dome', still: new URL('./stills/organ-29-still.webp', import.meta.url).href, loop: new URL('./loops/organ-29.webp', import.meta.url).href },
  { id: 'organ-30', title: 'The Abyssal Organ', still: new URL('./stills/organ-30-still.webp', import.meta.url).href, loop: new URL('./loops/organ-30.webp', import.meta.url).href },
  { id: 'organ-31', title: 'The Cosmic Organ', still: new URL('./stills/organ-31-still.webp', import.meta.url).href, loop: new URL('./loops/organ-31.webp', import.meta.url).href },
  { id: 'organ-32', title: 'The Greenhouse Organ', still: new URL('./stills/organ-32-still.webp', import.meta.url).href, loop: new URL('./loops/organ-32.webp', import.meta.url).href },
  { id: 'organ-33', title: 'The Cathedral Organ', still: new URL('./stills/organ-33-still.webp', import.meta.url).href, loop: new URL('./loops/organ-33.webp', import.meta.url).href }
].map((a) => ({ ...a, w: 640, h: 350, src: a.still, srcSm: a.still, full: a.loop, kicker: 'The Organ Loft', credit: CREDIT }));
