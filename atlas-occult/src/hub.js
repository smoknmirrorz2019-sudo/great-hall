// Late-bound functions so quest modules can call back into the shell without import cycles.
export const hub = {
  openSite: () => {},
  openQuest: () => {},
  openQuests: () => {},
  refresh: () => {},
  travel: () => {},
  setTarget: () => {},
  setExam: () => {},
  replay: () => {},
};

export const SAFETY_RULES = [
  'Public places only. Never enter private property, fenced areas or closed sites.',
  'Stay on sidewalks, paths and crossings. Never step into a roadway to line up a shot or a bearing.',
  'No water entry, ever. Never walk out on breakwaters, pier edges, rocks or ice.',
  'No climbing: not on monuments, railings, artworks, bridges or walls.',
  'Play in daylight or well-lit areas, and keep your eyes up when you move.',
  'If a site is closed, unsafe or out of reach, tap “Can\u2019t access this” and the atlas will swap it for another.',
  'Respect memorials and the people around them. Keep quiet near them, and never leave anything behind.',
];
