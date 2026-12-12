// Offline stand-in for the Firebase calls the newsroom used. Same paths, same document shapes,
// kept in this browser's localStorage so the app runs from IPFS with no server and no account.
// Nothing leaves the device.

const PREFIX = 'wdnr.newsroom:';
const listeners = new Map(); // path -> Set(cb)

const read = (path) => {
  try { const v = JSON.parse(localStorage.getItem(PREFIX + path) || '[]'); return Array.isArray(v) ? v : []; }
  catch { return []; }
};
const write = (path, docs) => {
  localStorage.setItem(PREFIX + path, JSON.stringify(docs));
  notify(path);
};
const snapshotOf = (path) => {
  const docs = read(path).map((d) => ({ id: d.id, data: () => { const { id, ...rest } = d; return rest; } }));
  return { docs, size: docs.length, empty: docs.length === 0, forEach: (fn) => docs.forEach(fn) };
};
function notify(path) {
  const set = listeners.get(path);
  if (set) for (const cb of set) { try { cb(snapshotOf(path)); } catch (e) { console.error(e); } }
}
// other tabs of the newsroom stay in sync
window.addEventListener('storage', (e) => { if (e.key && e.key.startsWith(PREFIX)) notify(e.key.slice(PREFIX.length)); });

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export const db = { kind: 'local' };
export const userId = 'this-device';
export const APP_ID = 'wdnr-666-fm';

export const collection = (_db, path) => ({ type: 'collection', path });
export const doc = (_db, path, id) => ({ type: 'doc', path, id });
export const query = (ref) => ref;

export function onSnapshot(ref, cb) {
  if (!listeners.has(ref.path)) listeners.set(ref.path, new Set());
  listeners.get(ref.path).add(cb);
  queueMicrotask(() => cb(snapshotOf(ref.path)));
  return () => listeners.get(ref.path)?.delete(cb);
}
export async function getDocs(ref) { return snapshotOf(ref.path); }
export async function addDoc(ref, data) {
  const docs = read(ref.path);
  const id = newId();
  docs.push({ ...JSON.parse(JSON.stringify(data)), id });
  write(ref.path, docs);
  return { id, path: ref.path };
}
export async function updateDoc(ref, data) {
  const docs = read(ref.path);
  const i = docs.findIndex((d) => d.id === ref.id);
  if (i < 0) throw new Error('That item is no longer saved on this device.');
  docs[i] = { ...docs[i], ...JSON.parse(JSON.stringify(data)), id: ref.id };
  write(ref.path, docs);
}
export async function deleteDoc(ref) {
  write(ref.path, read(ref.path).filter((d) => d.id !== ref.id));
}

// Optional Gemini key: typed by the visitor, kept only in their own browser, sent only to Google.
const KEY = 'wdnr.geminiKey';
export const GEMINI_MODEL = 'gemini-2.5-flash';
export const getGeminiKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setGeminiKey = (k) => { try { k ? localStorage.setItem(KEY, k.trim()) : localStorage.removeItem(KEY); } catch {} };
export const geminiUrl = (key) => `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(key)}`;
export const NO_KEY_NOTE = 'Connect a Gemini key later: add your own key in Settings to switch this on. It stays in this browser only.';
