// Tailwind for the Dirttt Nap News newsroom only. Every colour family the original app used is remapped
// onto Marshall's palette (royal blue, light blue, orange, white, money green, saffron); no purple anywhere.
const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
// 50..950 from white through the base to a deep shade of the same hue
const scale = (base, deep) => ({
  50: mix('#FFFFFF', base, 0.06), 100: mix('#FFFFFF', base, 0.14), 200: mix('#FFFFFF', base, 0.3), 300: mix('#FFFFFF', base, 0.5),
  400: mix('#FFFFFF', base, 0.75), 500: base, 600: mix(base, deep, 0.25), 700: mix(base, deep, 0.5), 800: mix(base, deep, 0.75), 900: deep, 950: mix(deep, '#000000', 0.25)
});
const royal = scale('#1F4FD8', '#0F2E8C');
const light = scale('#8FD3FF', '#2B7FC4');
const orange = scale('#FF7A1A', '#9A3E00');
const saffron = scale('#F4C430', '#8A6A00');
const green = scale('#1FA35B', '#0B5A30');
// stand-in for the original purple accents: a light blue deep enough to carry white text
const sky = { ...light, 500: '#3FA0EC', 600: '#2486D8', 700: '#1C6CBC', 800: '#17549A', 900: '#123F78', 950: '#0E2F5A' };
// neutrals: white to deep royal (dark mode reads as night-time royal blue, never purple)
const gray = {
  50: '#F7F9FF', 100: '#EEF3FF', 200: '#DCE6FA', 300: '#BFCDEE', 400: '#8FA3D6', 500: '#5E76B8',
  600: '#3F5596', 700: '#243F8C', 800: '#18307A', 900: '#0F2463', 950: '#0A1A4A'
};
module.exports = {
  content: ['./newsroom/**/*.{html,js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gray, slate: gray, zinc: gray, neutral: gray,
        blue: royal, indigo: royal, sky: light, cyan: light,
        purple: sky, violet: sky, pink: orange, fuchsia: orange, red: orange, rose: orange,
        yellow: saffron, amber: saffron, green, emerald: green, teal: green,
        orange
      }
    }
  }
};
