// Floor plan of the Mothership: rooms, doorways, walkable areas, routing and line-of-sight.
// Everything is axis-aligned rectangles on the XZ plane, so it stays cheap on phones.

export const PAD = 0.9; // how close the visitor's eye may get to a wall

// Interior volumes (x0 < x1, z0 < z1), height h.
export const ROOMS = {
  hall:     { x0: -12, x1: 12, z0: -37, z1: 20, h: 23, label: 'Great Hall' },
  corridor: { x0: -4, x1: 4, z0: -80, z1: -37.6, h: 11, label: 'HQ Corridor' },
  dynasty:  { x0: -17, x1: -4.6, z0: -54, z1: -40, h: 6.6, label: 'Dynasty Blueprint Office' },
  radio:    { x0: 4.6, x1: 17, z0: -54, z1: -40, h: 6.6, label: 'DIRTTT NAP RADIO Studio' },
  terminal: { x0: -17, x1: -4.6, z0: -73, z1: -59, h: 6.6, label: 'Agentic Command Terminal' },
  tokenlab: { x0: 4.6, x1: 17, z0: -73, z1: -59, h: 6.6, label: 'Agent Token Lab' },
  founder:  { x0: -10, x1: 10, z0: -96, z1: -80.6, h: 7.6, label: "Founder's Office" },
  casbah:   { x0: -15, x1: 15, z0: 20.6, z1: 50, h: 12, label: 'Casbah Plaza Mall' },
  rotunda:  { x0: -5, x1: 5, z0: 54.6, z1: 67.4, h: 8, label: 'Horizon Rotunda' },
  organ:    { x0: 17.5, x1: 31.5, z0: -60, z1: -38, h: 20, label: 'The Organ Loft' },
  // Tech Complex wing, through the Great Hall's west door: a lobby, then the Hangar (barrel vault along X)
  tech:     { x0: -30, x1: -12.6, z0: 1.5, z1: 9.5, h: 7, label: 'Tech Complex' },
  hangar:   { x0: -143, x1: -30.6, z0: -26.5, z1: 37.5, h: 34, label: 'The Hangar' }
};

// Doorways: opening volume, the two rooms they join, and approach points on each side.
export const DOORS = [
  { id: 'hq', a: 'hall', b: 'corridor', x0: -3, x1: 3, z0: -37.6, z1: -37, h: 7.8,
    pa: [0, -34.2], pb: [0, -40] },
  { id: 'dynasty', a: 'corridor', b: 'dynasty', x0: -4.6, x1: -4, z0: -48.6, z1: -45.4, h: 5, pa: [-2.0, -47], pb: [-7.2, -47] },
  { id: 'radio', a: 'corridor', b: 'radio', x0: 4, x1: 4.6, z0: -48.6, z1: -45.4, h: 5, pa: [2.0, -47], pb: [7.2, -47] },
  { id: 'terminal', a: 'corridor', b: 'terminal', x0: -4.6, x1: -4, z0: -67.6, z1: -64.4, h: 5, pa: [-2.0, -66], pb: [-7.2, -66] },
  { id: 'tokenlab', a: 'corridor', b: 'tokenlab', x0: 4, x1: 4.6, z0: -67.6, z1: -64.4, h: 5, pa: [2.0, -66], pb: [7.2, -66] },
  { id: 'founder', a: 'corridor', b: 'founder', x0: -2, x1: 2, z0: -80.6, z1: -80, h: 6, pa: [0, -77.8], pb: [0, -83.2] },
  // Casbah Plaza Mall wing, through the Great Hall's south arch
  { id: 'casbah', a: 'hall', b: 'casbah', x0: -3.2, x1: 3.2, z0: 20, z1: 20.6, h: 9.7, pa: [0, 17.4], pb: [0, 23.6] },
  { id: 'rotunda', a: 'casbah', b: 'rotunda', x0: -2.2, x1: 2.2, z0: 50, z1: 54.3, h: 4.5, pa: [0, 47.6], pb: [0, 57.2] },
  // the Organ Loft, through the DIRTTT NAP RADIO studio's east wall
  { id: 'organ', a: 'radio', b: 'organ', x0: 17, x1: 17.5, z0: -53.4, z1: -50.6, h: 3.6, pa: [15.4, -52], pb: [19.8, -52] },
  // Tech Complex lobby (west wall of the hall, bay z 5.5) and the Hangar beyond it
  { id: 'tech', a: 'hall', b: 'tech', x0: -12.6, x1: -12, z0: 3.6, z1: 7.4, h: 6.5, pa: [-10.0, 5.5], pb: [-14.8, 5.5] },
  { id: 'hangar', a: 'tech', b: 'hangar', x0: -30.6, x1: -30, z0: 2.5, z1: 8.5, h: 5.4, pa: [-27.8, 5.5], pb: [-33.4, 5.5] }
];

// Walkable rectangles: each room shrunk by PAD, each doorway stretched across the wall.
export const WALK = [];
for (const [id, r] of Object.entries(ROOMS)) WALK.push({ id, x0: r.x0 + PAD, x1: r.x1 - PAD, z0: r.z0 + PAD, z1: r.z1 - PAD });
for (const d of DOORS) {
  const alongX = (d.x1 - d.x0) > (d.z1 - d.z0); // opening spans x, so the wall runs along x and you cross in z
  if (alongX) WALK.push({ id: 'door-' + d.id, x0: d.x0 + 0.75, x1: d.x1 - 0.75, z0: d.z0 - PAD - 0.4, z1: d.z1 + PAD + 0.4 });
  else WALK.push({ id: 'door-' + d.id, x0: d.x0 - PAD - 0.4, x1: d.x1 + PAD + 0.4, z0: d.z0 + 0.7, z1: d.z1 - 0.7 });
}

const inRect = (r, x, z, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;

export function roomAt(x, z) {
  for (const [id, r] of Object.entries(ROOMS)) if (inRect(r, x, z)) return id;
  let best = 'hall', bd = Infinity;
  for (const d of DOORS) {
    if (inRect(d, x, z, 1.2)) {
      const da = Math.hypot(x - d.pa[0], z - d.pa[1]), db = Math.hypot(x - d.pb[0], z - d.pb[1]);
      const id = da < db ? d.a : d.b;
      const dd = Math.min(da, db);
      if (dd < bd) { bd = dd; best = id; }
    }
  }
  return best;
}

// Keep a point on walkable floor: if it is outside every rectangle, pull it to the nearest one.
export function clampWalk(p) {
  for (const r of WALK) if (inRect(r, p.x, p.z)) return p;
  let bx = p.x, bz = p.z, bd = Infinity;
  for (const r of WALK) {
    const cx = Math.min(r.x1, Math.max(r.x0, p.x)), cz = Math.min(r.z1, Math.max(r.z0, p.z));
    const d = (cx - p.x) ** 2 + (cz - p.z) ** 2;
    if (d < bd) { bd = d; bx = cx; bz = cz; }
  }
  p.x = bx; p.z = bz;
  return p;
}

// Is the point inside open air (a room or a doorway opening)?
export function inAir(x, y, z) {
  for (const r of Object.values(ROOMS)) if (y <= r.h && inRect(r, x, z)) return true;
  for (const d of DOORS) if (y <= d.h && inRect(d, x, z, 0.02)) return true;
  return false;
}

// Line of sight from a to b (both {x,y,z}): every sample must sit in open air.
export function clearLine(a, b, step = 0.3) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz);
  const n = Math.ceil(len / step);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (!inAir(a.x + dx * t, a.y + dy * t, a.z + dz * t)) return false;
  }
  return true;
}

// Rooms connected by doors; BFS gives the doorway sequence between two rooms.
function neighbors(room) {
  const out = [];
  for (const d of DOORS) {
    if (d.a === room) out.push({ room: d.b, door: d, from: d.pa, to: d.pb });
    else if (d.b === room) out.push({ room: d.a, door: d, from: d.pb, to: d.pa });
  }
  return out;
}
export function routeRooms(fromRoom, toRoom) {
  if (fromRoom === toRoom) return [];
  const prev = new Map([[fromRoom, null]]);
  const q = [fromRoom];
  while (q.length) {
    const r = q.shift();
    if (r === toRoom) break;
    for (const n of neighbors(r)) if (!prev.has(n.room)) { prev.set(n.room, { r, n }); q.push(n.room); }
  }
  if (!prev.has(toRoom)) return [];
  const hops = [];
  let cur = toRoom;
  while (prev.get(cur)) { const { r, n } = prev.get(cur); hops.unshift(n); cur = r; }
  return hops;
}

// Waypoints [x, z] from a point to a point, passing through doorway approach points.
export function routePoints(from, to) {
  const ra = roomAt(from.x, from.z), rb = roomAt(to.x, to.z);
  const pts = [];
  for (const h of routeRooms(ra, rb)) { pts.push(h.from, h.to); }
  pts.push([to.x, to.z]);
  return pts;
}
