'use strict';

const ETATS = [
  { id: 'neuf',    label: 'Neuf',     rank: 5 },
  { id: 'tresbon', label: 'Très bon', rank: 4 },
  { id: 'bon',     label: 'Bon',      rank: 3 },
  { id: 'correct', label: 'Correct',  rank: 2 },
  { id: 'abime',   label: 'Abîmé',    rank: 1 }
];
const BRAND_ORDER = ['Nintendo', 'Sega', 'Sony', 'Atari', 'Microsoft', 'SNK & NEC', 'Autres consoles', 'Micro-ordinateurs', 'Mes consoles'];
const PALETTE = ['#c0392f', '#2c6fbb', '#12998f', '#d99a20', '#7a68b0', '#3d8a2e', '#ee7621', '#8f2230'];
const INK = '#161a2e';
/* Thèmes de page console. 'console' = chaque console garde son thème (champ « theme » de consoles.json) ;
   'random' = un thème différent à chaque ouverture d'une console. */
const THEME_MODE = 'console';
const THEMES = ['pixel', 'lcd', 'crt', 'amber', 'neon', 'blueprint', 'chrome', 'comic', 'wood', 'vapor', 'paper', 'glass', 'beige', 'cd', 'sunset', 'candy'];
/* Couleurs et typographies propres à chaque console : [fond, encre, carte, atténué, trait, accent, titre, texte, rayon, motif, angle]. */
const BRAND_STYLES = {
  'NES': ['#d8d5cd','#2b2b2b','#f5f3ed','#6c6a63','#a9a69d','#d32f2f','"Press Start 2P",monospace','Silkscreen,monospace',2,16,'0deg'],
  'Super Nintendo': ['#cfd4e0','#2f3542','#f4f6fb','#6b7891','#9aa8c2','#7b5fbf','Silkscreen,monospace','"Bricolage Grotesque",sans-serif',12,22,'8deg'],
  'Nintendo 64': ['#e8e6e0','#22252e','#ffffff','#6e7480','#b9bec9','#e2453c','"Press Start 2P",monospace','"Bricolage Grotesque",sans-serif',18,26,'4deg'],
  'GameCube': ['#d9dce4','#2a2d3a','#ffffff','#697083','#a8afc0','#7a4fb0','Orbitron,sans-serif','"Bricolage Grotesque",sans-serif',16,24,'6deg'],
  'Wii': ['#eef2f7','#222222','#ffffff','#6a7280','#b4bcc8','#2c6fbb','"Bricolage Grotesque",sans-serif','"Bricolage Grotesque",sans-serif',20,28,'0deg'],
  'Wii U': ['#eef3f8','#222222','#ffffff','#66717f','#afb8c4','#3aa0d8','"Bricolage Grotesque",sans-serif','"Bricolage Grotesque",sans-serif',22,28,'0deg'],
  'Nintendo Switch': ['#f4f5f7','#15181c','#ffffff','#5c626c','#aeb4bd','#e60012','"Bricolage Grotesque",sans-serif','"Bricolage Grotesque",sans-serif',16,20,'0deg'],
  'Nintendo Switch 2': ['#f4f5f7','#15181c','#ffffff','#5c626c','#aeb4bd','#111111','"Bricolage Grotesque",sans-serif','"Bricolage Grotesque",sans-serif',16,20,'0deg'],
  'Game Boy': ['#c7d1a4','#1f2b1a','#d8e1b8','#4d5d3f','#8c9a6c','#4a5d32','VT323,monospace','VT323,monospace',4,14,'0deg'],
  'Game Boy Color': ['#f0e9d8','#3a2f1c','#fff8e8','#7a6a4a','#c2b18a','#d4a017','VT323,monospace','VT323,monospace',8,16,'0deg'],
  'Game Boy Advance': ['#e8e9f0','#22263a','#ffffff','#6a6e82','#b0b4c4','#6b4fb0','Orbitron,sans-serif','"Space Grotesk",sans-serif',12,20,'0deg'],
  'Nintendo DS': ['#eceff4','#222222','#ffffff','#646b78','#b0b7c2','#2c6fbb','"Bricolage Grotesque",sans-serif','"Bricolage Grotesque",sans-serif',10,18,'0deg'],
  'Nintendo 3DS': ['#f0ecf7','#241f33','#ffffff','#6b6280','#b6adc6','#8a4fb0','"Space Grotesk",sans-serif','"Space Grotesk",sans-serif',14,18,'0deg'],
  'Virtual Boy': ['#1a0a0a','#ff3b30','#2a1010','#b05a50','#5a1f1a','#ff3b30','"Press Start 2P",monospace','VT323,monospace',0,12,'0deg'],
  'Mega Drive': ['#dfe3ea','#1c2430','#ffffff','#667083','#aab3c0','#1a4fa0','Righteous,sans-serif','"Bricolage Grotesque",sans-serif',10,20,'4deg'],
  'Saturn': ['#1a1a22','#e8e8f0','#2a2a38','#9a9ab0','#4a4a60','#d4af37','Orbitron,sans-serif','"Space Mono",monospace',6,18,'0deg'],
  'Dreamcast': ['#e8eef5','#1a2230','#ffffff','#6a7484','#afb9c6','#e2453c','Righteous,sans-serif','"Bricolage Grotesque",sans-serif',16,24,'8deg'],
  'Master System': ['#d9e2ef','#1f2a3a','#ffffff','#69788c','#a9b6c7','#1a4fa0','Righteous,sans-serif','"Bricolage Grotesque",sans-serif',10,20,'0deg'],
  'Game Gear': ['#1b1f3a','#f4f4ff','#272c52','#aab0d8','#454b85','#7a68b0','"Press Start 2P",monospace','VT323,monospace',2,16,'0deg'],
  'Sega CD': ['#1a1a2a','#e0e0f0','#2a2a3c','#9898b0','#484860','#d4af37','Righteous,sans-serif','"Space Mono",monospace',6,18,'0deg'],
  'PlayStation': ['#e6e9f2','#1a1d2e','#ffffff','#555b75','#c4c9dc','#2c6fbb','Orbitron,sans-serif','"Bricolage Grotesque",sans-serif',14,22,'0deg'],
  'PlayStation 2': ['#0b1020','#dfe8ff','#1a2340','#8fa3cc','#3a4a75','#3a7bd5','Orbitron,sans-serif','"Space Mono",monospace',10,20,'0deg'],
  'PlayStation 3': ['#0a0d16','#dce3f5','#161c2e','#8a94b0','#323d5c','#c0392b','Orbitron,sans-serif','"Space Grotesk",sans-serif',8,18,'0deg'],
  'PlayStation 4': ['#10131c','#e8ecf6','#1c2130','#848da3','#333c52','#2c6fbb','"Space Grotesk",sans-serif','"Bricolage Grotesque",sans-serif',12,20,'0deg'],
  'PlayStation 5': ['#0b0f18','#e9eef8','#161c28','#8893a8','#303a50','#3d7bd5','"Space Grotesk",sans-serif','"Bricolage Grotesque",sans-serif',14,22,'0deg'],
  'Xbox': ['#07120a','#b6ffb0','#0d1f12','#6fbf70','#1f5a2c','#2f9e5b','Orbitron,sans-serif','VT323,monospace',4,18,'0deg'],
  'Xbox 360': ['#0d130c','#e8f7e0','#1a2518','#8fbf80','#33452c','#7ac943','Righteous,sans-serif','"Space Grotesk",sans-serif',16,24,'10deg'],
  'Xbox One': ['#0b1210','#e6f5ec','#14201a','#7fa38c','#273b30','#107c10','"Space Grotesk",sans-serif','"Bricolage Grotesque",sans-serif',10,20,'0deg'],
  'Xbox Series': ['#0a0f0d','#e8f5ec','#14201a','#7fa38c','#273b30','#107c10','"Space Grotesk",sans-serif','"Bricolage Grotesque",sans-serif',12,20,'0deg'],
  'Atari 2600': ['#2b1a12','#f3e3c8','#3d2518','#b89a78','#6b452c','#e2453c','"Press Start 2P",monospace','VT323,monospace',4,16,'0deg'],
  'Neo Geo': ['#1a1a24','#f0e0c0','#2a2a38','#a89c80','#4a4458','#d4af37','Bungee,sans-serif','"Space Mono",monospace',6,18,'0deg'],
  'PC Engine': ['#e8e4d8','#2a2620','#ffffff','#7a7266','#b8b0a2','#d99a20','Righteous,sans-serif','"Bricolage Grotesque",sans-serif',10,18,'0deg'],
  'Commodore 64': ['#26357f','#f4f4ff','#1b2666','#aab4e0','#3e4c9e','#f0d54a','"Press Start 2P",monospace','VT323,monospace',2,16,'0deg'],
  'ZX Spectrum': ['#101018','#f0f0f8','#1c1c2a','#9a9ab0','#3a3a52','#d94f9b','"Press Start 2P",monospace','VT323,monospace',0,14,'0deg'],
  'Amiga': ['#e8e8f0','#222838','#ffffff','#6a7284','#aeb6c6','#d98c20','"Space Grotesk",sans-serif','"Space Mono",monospace',8,18,'0deg'],
  'PC DOS': ['#0a0f0a','#c8ffc8','#111a11','#6fbf70','#1f5a2c','#3fd13f','"Press Start 2P",monospace','"Space Mono",monospace',0,14,'0deg']
};
const brandAlias = (target, source) => { BRAND_STYLES[target] = BRAND_STYLES[source]; };
['Famicom Disk System','Satellaview'].forEach((n) => brandAlias(n, 'NES'));
brandAlias('64DD', 'Nintendo 64');
['Game & Watch', 'Pokémon Mini'].forEach((n) => brandAlias(n, 'Game Boy Color'));
['SG-1000', 'SC-3000', 'Master System', 'Mega CD', '32X', 'VMU'].forEach((n) => brandAlias(n, 'Sega CD'));
['Sega Nomad', 'Game Gear'].forEach((n) => brandAlias(n, 'Game Gear'));
brandAlias('Sega Pico', 'Game Boy Color');
['PSP', 'PS Vita', 'PlayStation Classic'].forEach((n) => brandAlias(n, 'PlayStation'));
['Atari 5200', 'Atari 7800', 'Atari XEGS', 'Atari Lynx', 'Atari Jaguar', 'Atari Jaguar CD', 'Atari 8 bits'].forEach((n) => brandAlias(n, 'Atari 2600'));
['Neo Geo CD', 'Neo Geo Pocket', 'Neo Geo Pocket Color'].forEach((n) => brandAlias(n, 'Neo Geo'));
['PC Engine CD', 'SuperGrafx', 'PC Engine GT', 'PC-FX'].forEach((n) => brandAlias(n, 'PC Engine'));
['WonderSwan', 'WonderSwan Color'].forEach((n) => brandAlias(n, 'Game Boy Advance'));
brandAlias('N-Gage', 'Xbox');
brandAlias('Steam Deck', 'Nintendo Switch');
brandAlias('ZX Spectrum', 'Commodore 64');

const $ = (s) => document.querySelector(s);
const etat = (id) => ETATS.find((e) => e.id === id) || ETATS[2];
const cmpTxt = (a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' });
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

let catalog = [], customConsoles = [], games = [], entries = [], consoleMap = new Map();
let homeMode = 'brand', onlyMine = matchMedia('(max-width:700px)').matches, gameSort = 'titre';
let filterConsoles = new Set(), filterEtats = new Set(), filterNotice = false;
let editingId = null, draftNote = 0, draft = emptyDraft();
let rev = 0, isLocal = true;
function emptyDraft() { return { orig: null, cut: null, editData: null, tried: false, url: '', path: '', updated: 0 }; }

/* ---------- Serveur ---------- */
const TOKEN = new URLSearchParams(location.search).get('t') || ''; // mode téléphone (avant nettoyage de l’adresse)
async function api(path, opts = {}) {
  const url = TOKEN ? path + (path.includes('?') ? '&' : '?') + 't=' + encodeURIComponent(TOKEN) : path;
  const r = await fetch(url, opts);
  let data = null;
  try { data = await r.json(); } catch { /* vide */ }
  if (!r.ok) throw new Error((data && data.error) || 'Erreur du serveur');
  return data;
}
const postJSON = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/* ---------- Données hors-ligne (APK / PWA) ---------- */
const OFFLINE = new URLSearchParams(location.search).has('offline');
const NATIVE_SHARE = !!(window.LudoNative && typeof window.LudoNative.shareJson === 'function');
const NATIVE_LOCAL = !!(window.LudoNative && typeof window.LudoNative.loadLocal === 'function' && typeof window.LudoNative.saveLocal === 'function');
const LOCAL_KEY = 'ludo.local.v1', PHOTO_PREFIX = 'idb:';
const MAX_BACKUP_BYTES = 120 * 1024 * 1024;
const MAX_BACKUP_PHOTO_BYTES = 20 * 1024 * 1024;
let mode = 'server', localData = null;
let nativeShare = false;
const localPhotos = new Map();

function idbOpen() {
  return new Promise((res, rej) => {
    if (!globalThis.indexedDB) return rej(new Error('Stockage local indisponible'));
    const r = indexedDB.open('ludotheque-offline', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('photos')) r.result.createObjectStore('photos'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error || new Error('Stockage local indisponible'));
  });
}
async function idbPut(key, blob) {
  const db = await idbOpen();
  try { await new Promise((res, rej) => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').put(blob, key); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
  finally { db.close(); }
}
async function idbGet(key) {
  const db = await idbOpen();
  try { return await new Promise((res, rej) => { const r = db.transaction('photos').objectStore('photos').get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  finally { db.close(); }
}
async function idbDelete(key) {
  const db = await idbOpen();
  try { await new Promise((res, rej) => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').delete(key); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
  finally { db.close(); }
}
async function dropLocalPhoto(ref) {
  if (!ref || !ref.startsWith(PHOTO_PREFIX)) return;
  const key = ref.slice(PHOTO_PREFIX.length);
  const url = localPhotos.get(key);
  if (url) URL.revokeObjectURL(url);
  localPhotos.delete(key);
  try { await idbDelete(key); } catch { /* déjà absent */ }
}
async function loadLocalPhotos() {
  try {
    const db = await idbOpen();
    const keys = await new Promise((res, rej) => { const r = db.transaction('photos').objectStore('photos').getAllKeys(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); });
    for (const key of keys) {
      const blob = await idbGet(key);
      if (blob) localPhotos.set(key, URL.createObjectURL(blob));
    }
    db.close();
  } catch { /* stockage absent : on continue sans photos locales */ }
}
function localRead() {
  try { const d = JSON.parse(localStorage.getItem(LOCAL_KEY)); if (d && Array.isArray(d.games)) return d; } catch { /* ignore */ }
  return null;
}
function nativeLocalRead() {
  if (!NATIVE_LOCAL) return null;
  try {
    const raw = window.LudoNative.loadLocal();
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (d && Array.isArray(d.games)) return d;
  } catch { /* ignore */ }
  return null;
}
function localDb() {
  if (!localData) localData = localRead() || nativeLocalRead() || { games: [], consoles: [], rev: 1 };
  return localData;
}
function localSave(db) {
  db.rev = (db.rev || 0) + 1;
  db.updated = Date.now();
  localData = db;
  rev = db.rev;
  const raw = JSON.stringify(db);
  let stored = false;
  try { localStorage.setItem(LOCAL_KEY, raw); stored = true; } catch { /* quota */ }
  if (NATIVE_LOCAL) {
    try { window.LudoNative.saveLocal(raw); stored = true; } catch { /* stockage natif indisponible */ }
  }
  if (!stored) toast('Stockage plein : impossible d’enregistrer.');
}
async function initialData() {
  if (!OFFLINE) {
    try { const d = await api('/api/data'); mode = 'server'; return d; } catch { /* serveur absent : mode autonome */ }
  }
  mode = 'local';
  let db = localRead();
  const native = nativeLocalRead();
  if (native && (!db || (Number(native.updated) || 0) > (Number(db.updated) || 0)
      || ((db.games || []).length === 0 && (native.games || []).length > 0))) db = native;
  if (!db) {
    let jeux = [];
    try { const seed = await (await fetch('data/catalogue.json', { cache: 'no-cache' })).json(); jeux = Array.isArray(seed.jeux) ? seed.jeux : []; } catch { /* catalogue absent */ }
    db = { games: jeux, consoles: [], rev: 1 };
    localSave(db);
  } else {
    localData = db;
    localSave(db);
  }
  let catalogue = [];
  try { catalogue = await (await fetch('consoles.json', { cache: 'no-cache' })).json(); } catch { /* catalogue absent */ }
  return { jeux: db.games, consoles: db.consoles, catalogue, rev: db.rev, local: false };
}
async function savePhoto(id, titre, cons, blob) {
  if (mode === 'server') {
    const qs = `id=${encodeURIComponent(id)}&titre=${encodeURIComponent(titre)}&console=${encodeURIComponent(cons)}`;
    return (await api('/api/photo?' + qs, { method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg' }, body: blob })).photo;
  }
  const ext = /webp/i.test(blob.type) ? '.webp' : /png/i.test(blob.type) ? '.png' : '.jpg';
  const key = `${id}-${Date.now().toString(36)}${ext}`;
  await idbPut(key, blob);
  const old = localPhotos.get(key);
  if (old) URL.revokeObjectURL(old);
  localPhotos.set(key, URL.createObjectURL(blob));
  return PHOTO_PREFIX + key;
}
async function saveGame(raw) {
  if (mode === 'server') return postJSON('/api/jeu', raw);
  const db = localDb();
  const g = { ...raw, updated: Math.max(Date.now(), Number(raw.updated) || 0) };
  const i = db.games.findIndex((x) => x.id === g.id);
  const old = i >= 0 ? db.games[i] : null;
  if (i >= 0) db.games[i] = g; else db.games.push(g);
  localSave(db);
  if (old && old.photo !== g.photo) await dropLocalPhoto(old.photo);
  return g;
}
function putGame(saved) {
  const i = games.findIndex((x) => x.id === saved.id);
  if (i < 0) { games = [...games, saved]; return; }
  const out = [];
  let placed = false;
  for (const x of games) {
    if (x.id === saved.id) {
      if (!placed) { out.push(saved); placed = true; }
    } else out.push(x);
  }
  games = out;
}
function dedupeGames(list) {
  const map = new Map();
  for (const g of list) if (g && g.id) map.set(g.id, g);
  return [...map.values()];
}
async function removeGame(id) {
  if (mode === 'server') { await api('/api/jeu/' + encodeURIComponent(id), { method: 'DELETE' }); return; }
  const db = localDb();
  const old = db.games.find((x) => x.id === id);
  db.games = db.games.filter((x) => x.id !== id);
  localSave(db);
  if (old) await dropLocalPhoto(old.photo);
}
async function createConsole(name) {
  if (mode === 'server') return postJSON('/api/console', { name });
  const db = localDb();
  if (!db.consoles.some((c) => c.toLowerCase() === name.toLowerCase())) db.consoles.push(name);
  localSave(db);
  return { consoles: db.consoles, name };
}
async function removeConsole(name) {
  if (mode === 'server') return api('/api/console?name=' + encodeURIComponent(name), { method: 'DELETE' });
  const db = localDb();
  if (db.games.some((g) => g.console.toLowerCase() === name.toLowerCase())) throw new Error('Ce dossier contient encore des jeux');
  db.consoles = db.consoles.filter((c) => c.toLowerCase() !== name.toLowerCase());
  localSave(db);
  return { consoles: db.consoles };
}
const blobToDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
function dataUrlToBlob(url) {
  const m = /^data:([^;,]*)(;base64)?,(.*)$/is.exec(url || '');
  if (!m) return null;
  const type = (m[1] || 'image/jpeg').toLowerCase();
  if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(type)) return null;
  if (m[3].length > (m[2] ? Math.ceil(MAX_BACKUP_PHOTO_BYTES * 4 / 3) + 8 : MAX_BACKUP_PHOTO_BYTES * 3)) return null;
  let blob;
  try {
    if (!m[2]) blob = new Blob([decodeURIComponent(m[3])], { type });
    else {
      const bin = atob(m[3]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      blob = new Blob([bytes], { type });
    }
  } catch { return null; }
  return blob.size > 0 && blob.size <= MAX_BACKUP_PHOTO_BYTES ? blob : null;
}
async function hasImageSignature(blob) {
  const bytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  if (blob.type === 'image/jpeg' || blob.type === 'image/jpg')
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (blob.type === 'image/png')
    return bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v);
  return blob.type === 'image/webp'
    && bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF'
    && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
}
async function readPhotoBlob(ref) {
  if (!ref) return null;
  if (ref.startsWith(PHOTO_PREFIX)) return (await idbGet(ref.slice(PHOTO_PREFIX.length))) || null;
  const path = 'images/' + ref.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(path, { cache: 'no-store' });
  return response.ok ? response.blob() : null;
}
async function exportLocal() {
  const photos = {};
  const missingPhotos = [];
  const seen = new Set();
  for (const g of games) {
    const ref = g.photo;
    if (!ref || seen.has(ref)) continue;
    seen.add(ref);
    const blob = await readPhotoBlob(ref);
    if (blob) photos[ref] = await blobToDataUrl(blob);
    else missingPhotos.push(g.titre);
  }
  return {
    data: { app: 'ludotheque', version: 1, exportedAt: Date.now(), jeux: dedupeGames(games), consoles: customConsoles, photos },
    missingPhotos
  };
}
async function importBackup(source) {
  let data = source;
  if (typeof source === 'string') {
    if (source.length > MAX_BACKUP_BYTES) throw new Error('Cette sauvegarde dépasse la taille maximale autorisée.');
    try { data = JSON.parse(source); }
    catch { throw new Error('Ce fichier n’est pas une sauvegarde JSON valide. Aucun changement n’a été effectué.'); }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)
    || (data.app && data.app !== 'ludotheque')
    || !Array.isArray(data.jeux)
    || data.jeux.length > 100000
    || (data.consoles !== undefined && !Array.isArray(data.consoles))
    || (Array.isArray(data.consoles) && data.consoles.some((name) => typeof name !== 'string' || name.trim().length > 60))
    || (data.photos !== undefined && (!data.photos || typeof data.photos !== 'object' || Array.isArray(data.photos)))) {
    throw new Error('Ce fichier n’est pas une sauvegarde de la ludothèque. Aucun changement n’a été effectué.');
  }
  const ids = new Set(), photoBlobs = new Map();
  for (const g of data.jeux) {
    if (!g || typeof g !== 'object' || Array.isArray(g)
      || typeof g.id !== 'string' || !/^[\w-]{1,64}$/.test(g.id)
      || typeof g.titre !== 'string' || !g.titre.trim() || g.titre.trim().length > 120
      || typeof g.console !== 'string' || !g.console.trim() || g.console.trim().length > 60
      || (g.photo !== undefined && (typeof g.photo !== 'string' || g.photo.length > 200))
      || (g.updated !== undefined && !Number.isFinite(Number(g.updated)))
      || (g.created !== undefined && !Number.isFinite(Number(g.created)))
      || (g.note !== undefined && (!Number.isFinite(Number(g.note)) || Number(g.note) < 0 || Number(g.note) > 5))
      || (g.etat !== undefined && !ETATS.some((etat) => etat.id === g.etat))
      || (g.notice !== undefined && typeof g.notice !== 'boolean')
      || (g.description !== undefined && (typeof g.description !== 'string' || g.description.length > 2000))) {
      throw new Error('Une fiche de la sauvegarde est invalide. Aucun changement n’a été effectué.');
    }
    if (ids.has(g.id)) throw new Error('La sauvegarde contient des fiches en double. Aucun changement n’a été effectué.');
    ids.add(g.id);
    const ref = g.photo || '';
    if (!ref || !data.photos || !Object.prototype.hasOwnProperty.call(data.photos, ref) || !data.photos[ref]) continue;
    if (photoBlobs.has(ref)) continue;
    const blob = dataUrlToBlob(data.photos[ref]);
    if (!blob) throw new Error(`La photo de « ${g.titre} » est invalide ou trop volumineuse. Aucun changement n’a été effectué.`);
    if (!await hasImageSignature(blob)) throw new Error(`Le fichier image de « ${g.titre} » est corrompu. Aucun changement n’a été effectué.`);
    photoBlobs.set(ref, blob);
  }
  const remoteConsoles = Array.isArray(data.consoles) ? data.consoles : [];
  for (const n of remoteConsoles) {
    const name = n.trim();
    if (!name || customConsoles.some((c) => c.toLowerCase() === name.toLowerCase()) || consoleMap.has(name.toLowerCase())) continue;
    const result = await createConsole(name);
    if (!result || !Array.isArray(result.consoles)) throw new Error(`Impossible de créer le dossier « ${name} ».`);
    customConsoles = result.consoles;
  }
  let added = 0, updated = 0, pictures = 0, skipped = 0;
  const missingPhotos = [];
  for (const g of data.jeux) {
    if (!g || typeof g.id !== 'string' || !g.titre || !g.console) { skipped++; continue; }
    const old = games.find((x) => x.id === g.id);
    const useIncoming = !old || (g.updated || 0) > (old.updated || 0);
    const incomingPhoto = g.photo || '';
    const pic = incomingPhoto && photoBlobs.get(incomingPhoto);
    let current = old;
    if (old && !useIncoming) {
      if (pic) {
        if (await readPhotoBlob(old.photo)) { skipped++; continue; }
      } else {
        if (old.photo && !(await readPhotoBlob(old.photo)) && incomingPhoto) missingPhotos.push(g.titre);
        skipped++;
        continue;
      }
    }
    if (useIncoming) current = g;
    let photo = current.photo || '';
    if (useIncoming && !incomingPhoto && old && old.photo && await readPhotoBlob(old.photo)) photo = old.photo;
    if (pic) {
      if (mode === 'server') photo = await savePhoto(current.id, current.titre, current.console, pic);
      else {
        const ext = /webp/i.test(pic.type) ? '.webp' : /png/i.test(pic.type) ? '.png' : '.jpg';
        const key = `${current.id}-${Date.now().toString(36)}${ext}`;
        await idbPut(key, pic);
        if (!localPhotos.has(key)) localPhotos.set(key, URL.createObjectURL(pic));
        photo = PHOTO_PREFIX + key;
      }
      pictures++;
    } else if (useIncoming && incomingPhoto) {
      if (old && old.photo && await readPhotoBlob(old.photo)) photo = old.photo;
      else { photo = ''; missingPhotos.push(g.titre); }
    }
    const saved = await saveGame({ ...current, photo });
    putGame(saved);
    if (old) updated++; else added++;
  }
  buildConsoles(); fillConsoleSelect(); render();
  return { added, updated, pictures, missingPhotos, skipped };
}

/* ---------- Utilitaires ---------- */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v);
  }
  kids.flat().forEach((c) => c != null && el.append(c));
  return el;
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function fg(hex) {
  const L = lum(hex);
  return 1.05 / (L + 0.05) >= (L + 0.05) / (lum(INK) + 0.05) ? '#fff' : INK;
}
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/* randomUUID n'existe pas sur un téléphone en HTTP (contexte non sécurisé) : repli maison. */
const uid = () => (globalThis.crypto && typeof crypto.randomUUID === 'function')
  ? crypto.randomUUID()
  : 'g-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
const photoSrc = (g) => {
  if (!g.photo) return '';
  if (g.photo.startsWith(PHOTO_PREFIX)) return localPhotos.get(g.photo.slice(PHOTO_PREFIX.length)) || '';
  return 'images/' + g.photo.split('/').map(encodeURIComponent).join('/') + '?v=' + (g.updated || 0);
};
const isCut = (p) => !!p && !/\.jpe?g$/i.test(p); // les photos détourées sont en WebP/PNG, les autres en JPEG
const tint = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
const folderStyle = (e) => { const c = (e.name && BRAND_STYLES[e.name] ? BRAND_STYLES[e.name][5] : e.color); return `--c:${c};--fg:${fg(c)}`; };

/* ---------- Consoles ---------- */
function buildConsoles() {
  entries = catalog.map((c) => ({ name: c.name, brand: c.brand, color: c.color, theme: c.theme, builtin: true }));
  const known = new Map(entries.map((e) => [e.name.toLowerCase(), e]));
  for (const n of [...customConsoles, ...games.map((g) => g.console)]) {
    const name = String(n).trim(), k = name.toLowerCase();
    if (!k || known.has(k)) continue;
    const e = { name, brand: 'Mes consoles', color: PALETTE[hash(k) % PALETTE.length], theme: THEMES[hash(k) % THEMES.length], builtin: false };
    entries.push(e);
    known.set(k, e);
  }
  consoleMap = known;
}
const consoleOf = (g) => consoleMap.get(g.console.trim().toLowerCase());
function groupGames() {
  const m = new Map(entries.map((e) => [e, []]));
  [...games].sort((a, b) => b.created - a.created).forEach((g) => m.get(consoleOf(g))?.push(g));
  return m;
}
function fillConsoleSelect() {
  const sel = $('#form').console;
  const brands = [...new Set(entries.map((e) => e.brand))].sort((a, b) => {
    const ia = BRAND_ORDER.indexOf(a), ib = BRAND_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  sel.replaceChildren(h('option', { value: '', text: 'Choisir la console…' }),
    ...brands.map((b) => h('optgroup', { label: b },
      entries.filter((e) => e.brand === b).map((e) => h('option', { value: e.name, text: e.name })))));
}

/* ---------- Tri ---------- */
const sorters = (() => {
  const byTitle = (a, b) => cmpTxt(a.titre, b.titre);
  return {
    titre: byTitle,
    note: (a, b) => (b.note || 0) - (a.note || 0) || byTitle(a, b),
    etat: (a, b) => etat(b.etat).rank - etat(a.etat).rank || byTitle(a, b),
    recent: (a, b) => b.created - a.created
  };
})();
function sortSelect() {
  const s = h('select', { 'aria-label': 'Trier les jeux' });
  [['titre', 'Titre'], ['note', 'Note'], ['etat', 'État'], ['recent', 'Ajout récent']]
    .forEach(([v, t]) => s.append(h('option', { value: v, text: `Trier : ${t}` })));
  s.value = gameSort;
  s.addEventListener('change', () => { gameSort = s.value; render(); });
  return s;
}
const matches = (g, q) => `${g.titre} ${g.description} ${g.console}`.toLowerCase().includes(q);
const filterActive = () => filterConsoles.size > 0 || filterEtats.size > 0 || filterNotice;
const filterCount = () => (filterConsoles.size ? 1 : 0) + (filterEtats.size ? 1 : 0) + (filterNotice ? 1 : 0);
function applyFilters(list) {
  return list.filter((g) => {
    const cons = consoleOf(g)?.name || g.console;
    if (filterConsoles.size && !filterConsoles.has(cons)) return false;
    if (filterEtats.size && !filterEtats.has(g.etat)) return false;
    if (filterNotice && !g.notice) return false;
    return true;
  });
}
function filterBar() {
  const parts = [];
  if (filterConsoles.size) parts.push([...filterConsoles].join(' · '));
  if (filterEtats.size) parts.push([...filterEtats].map((id) => etat(id).label).join(' · '));
  if (filterNotice) parts.push('Notice présente');
  const reset = h('button', { class: 'btn small', type: 'button', text: 'Effacer' });
  reset.addEventListener('click', () => { clearFilters(); render(); });
  return h('div', { class: 'filter-bar' }, h('span', { text: 'Filtres' }), h('b', { text: parts.join(' · ') }), reset);
}
function clearFilters() { filterConsoles = new Set(); filterEtats = new Set(); filterNotice = false; }
function filterButton() {
  const b = h('button', { class: 'btn small filter-open', type: 'button', 'data-active': String(filterActive()), text: filterActive() ? `Filtres (${filterCount()})` : 'Filtrer' });
  b.addEventListener('click', openFilter);
  return b;
}

/* ---------- Éléments d'affichage ---------- */
function stars(n) {
  const s = h('span', { class: 'stars-ro', 'aria-label': n ? `Note : ${n} sur 5` : 'Pas de note' });
  for (let i = 1; i <= 5; i++) s.append(h('span', { class: i <= n ? '' : 'off', text: '★' }));
  return s;
}
function cardEl(g, showConsole) {
  const e = consoleOf(g);
  const shot = h('div', { class: 'shot' });
  const src = photoSrc(g);
  if (src) shot.append(h('img', { src, alt: '', loading: 'lazy', class: isCut(g.photo) ? 'cut' : '' }));
  else shot.append(h('span', { class: 'initials', text: e.name.slice(0, 3).toUpperCase() }));
  const et = etat(g.etat);
  const info = h('div', { class: 'info' },
    h('h3', { text: g.titre }),
    showConsole ? h('span', { class: 'chip', text: e.name }) : null,
    stars(g.note || 0),
    h('div', { class: 'badges' },
      h('span', { class: `badge e${et.rank}`, text: et.label }),
      h('span', { class: 'badge ' + (g.notice ? 'notice-yes' : 'notice-no'), text: g.notice ? 'Avec notice' : 'Sans notice' })),
    g.description ? h('p', { class: 'desc', text: g.description }) : null);
  const b = h('button', { class: 'card', type: 'button', style: `--c:${e.color}`, 'aria-label': `Modifier ${g.titre}` }, shot, info);
  b.addEventListener('click', () => openForm(g));
  return b;
}
function folderEl(e, list) {
  const peek = consoleImg(e, 'cons-slip', () => h('span', { class: 'cons-slip ph', text: e.name.slice(0, 3).toUpperCase() }));
  return h('a', { class: 'folder' + (list.length ? '' : ' empty'), href: '#/c/' + encodeURIComponent(e.name), style: folderStyle({ name: e.name, color: list.length ? e.color : tint(e.color, 0.55) }) },
    h('span', { class: 'f-peek' }, peek),
    h('span', { class: 'f-label' },
      h('span', { class: 'f-name', text: e.name }),
      h('span', { class: 'f-meta' },
        h('span', { class: 'f-count', text: list.length ? plural(list.length, 'jeu', 'jeux') : 'Dossier vide' }),
        list.length ? h('span', { class: 'f-intro' }, h('i', { class: 'f-play', 'aria-hidden': 'true' }), 'Intro') : null)));
}
/* Photo d'origine de la console (téléchargée une fois par le serveur, ou ton fichier dans data/consoles-img/). */
const consoleImgSrc = (e) => 'consoleimg/' + encodeURIComponent(e.name) + '?v=1.3.2';
function consoleImg(e, cls, fallback) {
  const img = h('img', { class: cls, src: consoleImgSrc(e), alt: e.name, loading: 'lazy', decoding: 'async' });
  img.addEventListener('error', () => img.replaceWith(fallback ? fallback() : document.createComment('')), { once: true });
  return img;
}
let openKey = null, openTheme = null;
function applyTheme(e) {
  const b = document.body;
  const vars = ['--acc', '--accfg', '--r', '--ps', '--ang', '--paper', '--ink', '--card', '--muted', '--line', '--hf', '--bf'];
  if (!e) {
    openKey = null;
    delete b.dataset.theme; delete b.dataset.console; delete b.dataset.style;
    vars.forEach((v) => b.style.removeProperty(v));
    return;
  }
  const k = hash(e.name.toLowerCase());
  b.dataset.console = e.name;
  const brand = BRAND_STYLES[e.name];
  if (brand) {
    delete b.dataset.theme;
    b.dataset.style = 'brand';
    const [paper, ink, card, muted, line, acc, hf, bf, r, ps, ang] = brand;
    b.style.setProperty('--paper', paper);
    b.style.setProperty('--ink', ink);
    b.style.setProperty('--card', card);
    b.style.setProperty('--muted', muted);
    b.style.setProperty('--line', line);
    b.style.setProperty('--acc', acc);
    b.style.setProperty('--accfg', fg(acc));
    b.style.setProperty('--hf', hf);
    b.style.setProperty('--bf', bf);
    b.style.setProperty('--r', r);
    b.style.setProperty('--ps', ps);
    b.style.setProperty('--ang', ang);
    return;
  }
  delete b.dataset.style;
  if (THEME_MODE === 'random') {
    if (openKey !== e.name) { openKey = e.name; openTheme = THEMES[Math.floor(Math.random() * THEMES.length)]; }
  } else openTheme = THEMES.includes(e.theme) ? e.theme : THEMES[k % THEMES.length];
  b.dataset.theme = openTheme;
  b.style.setProperty('--acc', e.color);
  b.style.setProperty('--accfg', fg(e.color));
  b.style.setProperty('--r', [4, 10, 14, 20][k % 4] + 'px');
  b.style.setProperty('--ps', [14, 18, 22, 26][(k >> 3) % 4] + 'px');
  b.style.setProperty('--ang', ((k >> 5) % 180) + 'deg');
}
const stat = (v, label) => h('div', { class: 'stat' }, h('b', { text: String(v) }), h('span', { text: label }));
const ledgerItem = (v, label) => h('div', { class: 'ledger-item' }, h('dt', { text: label }), h('dd', { class: 'num', text: String(v) }));

function paintSearchClear() { const b = $('#searchClear'); if (b) b.hidden = !$('#search').value; }
function paintDock(which) {
  document.querySelectorAll('.dock-btn').forEach((b) => b.removeAttribute('aria-current'));
  const map = { home: '#dockHome', search: '#dockSearch' };
  if (map[which]) $(map[which]).setAttribute('aria-current', 'page');
}
function openFilter() {
  fillFilterDialog();
  $('#dlgFilter').showModal();
}
function fillFilterDialog() {
  const used = new Set(games.map((g) => consoleOf(g)?.name || g.console));
  const consoles = entries.filter((e) => used.has(e.name)).sort((a, b) => cmpTxt(a.name, b.name));
  const chip = (label, pressed, fn) => {
    const b = h('button', { class: 'chip-btn', type: 'button', 'aria-pressed': String(pressed), text: label });
    b.addEventListener('click', () => { fn(); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); updateFilterApply(); });
    return b;
  };
  const cs = $('#filterConsoles');
  cs.replaceChildren(...(consoles.length ? consoles.map((e) => chip(e.name, filterConsoles.has(e.name), () => {
    if (filterConsoles.has(e.name)) filterConsoles.delete(e.name); else filterConsoles.add(e.name);
  })) : [h('span', { class: 'bt-n', text: 'Aucun jeu enregistré.' })]));
  $('#filterEtats').replaceChildren(...ETATS.map((e) => chip(e.label, filterEtats.has(e.id), () => {
    if (filterEtats.has(e.id)) filterEtats.delete(e.id); else filterEtats.add(e.id);
  })));
  $('#filterSort').replaceChildren(...[
    ['titre', 'Titre'], ['note', 'Note'], ['etat', 'État'], ['recent', 'Ajout récent']
  ].map(([v, t]) => chip(t, gameSort === v, () => {
    gameSort = v;
    queueMicrotask(() => document.querySelectorAll('#filterSort .chip-btn').forEach((x) => x.setAttribute('aria-pressed', String(x.textContent === t))));
  })));
  $('#filterNotice').checked = filterNotice;
  updateFilterApply();
}
function updateFilterApply() {
  filterNotice = $('#filterNotice').checked;
  const n = applyFilters(games).length;
  $('#filterApply').textContent = `Voir ${plural(n, 'jeu', 'jeux')}`;
}

function filteredView(root) {
  const list = applyFilters(games).sort(sorters[gameSort]);
  root.append(filterBar(),
    h('h2', { class: 'result-title', text: `Collection filtrée` }),
    h('div', { class: 'controls' }, h('span', { class: 'bt-n', text: plural(list.length, 'jeu', 'jeux') }), sortSelect()));
  if (!list.length) {
    const reset = h('button', { class: 'btn', type: 'button', text: 'Réinitialiser les filtres' });
    reset.addEventListener('click', () => { clearFilters(); render(); });
    root.append(h('div', { class: 'empty-note' }, h('p', { text: 'Aucun jeu ne correspond à ces filtres.' }), reset));
    return;
  }
  root.append(h('div', { class: 'grid-cards' }, list.map((g) => cardEl(g, true))));
}

/* ---------- Vues ---------- */
function homeView(root) {
  const groups = groupGames();
  const rated = games.filter((g) => g.note > 0);
  const avg = rated.length ? (rated.reduce((s, g) => s + g.note, 0) / rated.length).toFixed(1).replace('.', ',') : '–';
  const mast = h('section', { class: 'masthead' },
    h('div', { class: 'mast-copy' },
      h('h1', { text: 'Ma collection' }),
      h('p', { class: 'mast-lead', text: 'Tes jeux, console par console.' })));
  if (games.length) mast.append(h('dl', { class: 'ledger' },
    ledgerItem(games.length, 'jeux'),
    ledgerItem([...groups.values()].filter((l) => l.length).length, 'consoles'),
    ledgerItem(games.filter((g) => g.notice).length, 'notices'),
    ledgerItem(avg, 'moyenne')));
  root.append(mast);
  if (!games.length) {
    const addFirst = h('button', { class: 'btn accent first-run-action', type: 'button', text: 'Ajouter un premier jeu' });
    addFirst.addEventListener('click', () => openForm(null));
    root.append(h('section', { class: 'first-run' },
      h('div', {},
        h('h2', { text: 'La collection commence ici.' }),
        h('p', { text: 'Ajoute un titre et choisis sa console. La photo est facultative : tu pourras la compléter plus tard.' })),
      addFirst));
    return;
  }

  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Affichage des consoles' });
  [['brand', 'Par marque'], ['count', 'Les plus remplies']].forEach(([m, t]) => {
    const b = h('button', { type: 'button', 'aria-pressed': String(homeMode === m), text: t });
    b.addEventListener('click', () => { homeMode = m; render(); });
    seg.append(b);
  });
  const chk = h('label', { class: 'check' }, h('input', { type: 'checkbox' }), 'Masquer les dossiers vides');
  chk.firstChild.checked = onlyMine;
  chk.firstChild.addEventListener('change', (ev) => { onlyMine = ev.target.checked; render(); });
  const add = h('button', { class: 'btn', type: 'button', text: 'Nouvelle console' });
  add.addEventListener('click', () => { $('#formConsole').reset(); $('#dlgConsole').showModal(); $('#formConsole').elements['name'].focus(); });
  const addGame = h('button', { class: 'btn accent', type: 'button', text: 'Ajouter un jeu' });
  addGame.addEventListener('click', () => openForm(null));
  root.append(h('div', { class: 'toolbar' },
    h('div', { class: 'tool-filters' }, seg, chk, filterButton()),
    h('div', { class: 'tool-actions' }, add, addGame)));

  if (filterActive()) { filteredView(root); return; }
  const visible = (e) => !onlyMine || groups.get(e).length;
  if (homeMode === 'count') {
    const list = entries.filter(visible).sort((a, b) => groups.get(b).length - groups.get(a).length);
    root.append(h('section', { class: 'shelf' }, h('div', { class: 'folders' }, list.map((e) => folderEl(e, groups.get(e))))));
    return;
  }
  const brands = [...new Set(entries.map((e) => e.brand))].sort((a, b) => {
    const ia = BRAND_ORDER.indexOf(a), ib = BRAND_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  for (const brand of brands) {
    const list = entries.filter((e) => e.brand === brand && visible(e));
    if (!list.length) continue;
    const n = list.reduce((s, e) => s + groups.get(e).length, 0);
    root.append(h('section', { class: 'shelf' },
      h('h2', { class: 'brand-title' }, h('span', { text: brand }), h('span', { class: 'bt-n', text: plural(n, 'jeu', 'jeux') })),
      h('div', { class: 'folders' }, list.map((e) => folderEl(e, groups.get(e))))));
  }
  if (!root.querySelector('.folders')) root.append(h('p', { class: 'empty-note', text: 'Aucune console remplie pour l’instant. Décoche « Masquer les dossiers vides » pour tout voir.' }));
}

function consoleView(root, e, q) {
  const all = applyFilters(groupGames().get(e));
  const list = all.filter((g) => !q || matches(g, q)).sort(sorters[gameSort]);
  const add = h('button', { class: 'btn accent', type: 'button', text: 'Ajouter un jeu' });
  add.addEventListener('click', () => openForm(null, e.name));
  const actions = h('div', { class: 'c-actions' }, sortSelect(), filterButton(), add);
  if (!e.builtin && !all.length) {
    const del = h('button', { class: 'btn', type: 'button', text: 'Supprimer ce dossier' });
    del.addEventListener('click', async () => {
      if (!confirm(`Supprimer le dossier « ${e.name} » ?`)) return;
      try {
        customConsoles = (await removeConsole(e.name)).consoles;
        buildConsoles(); fillConsoleSelect(); location.hash = '#/';
      } catch (err) { toast(err.message); }
    });
    actions.append(del);
  }
  root.append(h('section', { class: 'c-head', style: folderStyle(e) },
    h('div', { class: 'c-text' },
      h('a', { class: 'back', href: '#/', text: 'Retour aux consoles' }),
      h('h1', { text: e.name }),
      h('p', { class: 'c-sub' }, h('span', { text: e.brand }), h('span', { class: 'num', text: plural(all.length, 'jeu', 'jeux') })),
      actions),
    consoleImg(e, 'c-photo')));
  if (!list.length) {
    const msg = all.length ? 'Aucun jeu ne correspond à ta recherche.'
      : filterActive() ? 'Aucun jeu de ce dossier ne correspond aux filtres.'
      : `Ce dossier est vide. Ajoute le premier jeu de la ${e.name}.`;
    root.append(h('p', { class: 'empty-note', text: msg }));
    return;
  }
  root.append(h('div', { class: 'grid-cards' }, list.map((g) => cardEl(g, false))));
}

function searchView(root, q) {
  const list = applyFilters(games).filter((g) => matches(g, q)).sort(sorters[gameSort]);
  root.append(h('h2', { class: 'result-title', text: `Résultats pour « ${$('#search').value.trim()} »` }),
    h('div', { class: 'controls' }, sortSelect(), filterButton()));
  if (filterActive()) root.append(filterBar());
  if (!list.length) {
    const clear = h('button', { class: 'btn', type: 'button', text: 'Effacer la recherche' });
    clear.addEventListener('click', () => { $('#search').value = ''; render(); $('#search').focus(); });
    root.append(h('div', { class: 'empty-note' }, h('p', { text: 'Aucun jeu trouvé.' }), clear));
    return;
  }
  root.append(h('div', { class: 'grid-cards' }, list.map((g) => cardEl(g, true))));
}

const currentConsole = () => { const m = location.hash.match(/^#\/c\/(.+)$/); return m ? decodeURIComponent(m[1]) : null; };
let lastRoute = null;
function render() {
  const root = $('#view');
  paintSearchClear();
  root.replaceChildren();
  const q = $('#search').value.trim().toLowerCase();
  const name = currentConsole();
  const entry = name ? consoleMap.get(name.toLowerCase()) : null;
  const animate = location.hash !== lastRoute && !q;
  lastRoute = location.hash;
  applyTheme(entry || null);
  if (entry) consoleView(root, entry, q);
  else if (q) searchView(root, q);
  else homeView(root);
  paintDock(entry ? 'home' : q ? 'search' : 'home');
  if (animate) { root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter'); }
}

/* ---------- Fiche de jeu ---------- */
const dlg = $('#dlg'), form = $('#form');
let cutJob = 0, cropState = null, cutEditor = null, cutUndo = [], cutting = false, saving = false;
let formDirty = false, formBase = '';
const formSnapshot = () => JSON.stringify([form.titre.value, form.console.value, form.etat.value, form.notice.checked,
  form.description.value, draftNote, draft.path, !!draft.orig, !!draft.cut]);
function markDirty() { if (dlg.open && !saving) formDirty = formSnapshot() !== formBase; }
function confirmCloseForm() {
  if (!formDirty) return true;
  if (confirm('Fermer cette fiche sans enregistrer ?')) { formDirty = false; return true; }
  return false;
}

function refreshSubmit() {
  const btn = form.querySelector('[type=submit]');
  if (!btn) return;
  btn.disabled = cutting || saving;
  $('#btnRecut').disabled = cutting || saving;
  $('#btnEditCut').disabled = cutting || saving;
  btn.textContent = saving ? 'Enregistrement…' : 'Enregistrer';
}
function formError(msg) {
  const p = $('#formMsg');
  p.textContent = msg || '';
  p.hidden = !msg;
}

const useCut = () => $('#cutToggle').checked && !!draft.cut;
const currentBlob = () => (useCut() ? draft.cut : draft.orig);
function updatePreview() {
  if (draft.url) { URL.revokeObjectURL(draft.url); draft.url = ''; }
  const b = currentBlob();
  let src = '', cut = false;
  if (b) { draft.url = URL.createObjectURL(b); src = draft.url; cut = useCut(); }
  else if (draft.path) { src = photoSrc({ photo: draft.path, updated: draft.updated }); cut = isCut(draft.path); }
  const img = $('#preview');
  img.hidden = !src;
  img.classList.toggle('cut', cut);
  if (src) img.src = src;
  $('#dropHint').hidden = !!src;
  $('#btnClearPhoto').hidden = !src;
  const has = !!(draft.orig || draft.path);
  $('#btnCrop').hidden = !has;
  $('#btnRotL').hidden = !has;
  $('#btnRotR').hidden = !has;
  $('#btnRecut').hidden = !has;
  $('#btnEditCut').hidden = !has;
}
async function ensureCut(force = false) {
  if (!force && (draft.tried || draft.cut)) return;
  if (!draft.orig && !draft.path) return;
  const startOrig = draft.orig, startPath = draft.path, job = ++cutJob;
  draft.tried = true;
  cutting = true;
  refreshSubmit();
  $('#photoStatus').textContent = 'Détourage en cours…';
  try {
    let source = startOrig;
    let cutError = null;
    if (!source && startPath) {
      try {
        const r = await fetch(photoSrc({ photo: startPath, updated: draft.updated }));
        if (r.ok) source = await r.blob();
        else cutError = new Error('Photo inaccessible');
      } catch (err) { cutError = err; }
    }
    let cut = null;
    if (source) {
      try { cut = await cutOut(source); }
      catch (err) { cutError = err; }
    }
    if (job !== cutJob || draft.orig !== startOrig || draft.path !== startPath) return;
    draft.cut = cut;
    $('#photoStatus').textContent = cut
      ? 'Fond retiré. Décoche la case pour garder l’original ou recadre la photo.'
      : cutError
        ? 'Détourage impossible. L’original est conservé : essaie une photo nette, bien éclairée, avec un fond uni.'
        : 'Fond non repéré. L’original est conservé : essaie une photo nette, bien éclairée, avec un fond uni.';
  } finally {
    if (job === cutJob) { cutting = false; refreshSubmit(); }
  }
}
async function setPhoto(orig) {
  cutJob++;
  cutting = false;
  refreshSubmit();
  draft.orig = orig; draft.cut = null; draft.editData = null; draft.tried = false; draft.path = '';
  $('#photoStatus').textContent = '';
  updatePreview();
  if (orig && $('#cutToggle').checked) { await ensureCut(); updatePreview(); }
  markDirty();
}
function loadImg(blob) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Image illisible')); };
    img.src = url;
  });
}
/* ---------- Orientation EXIF : remet d’aplomb les photos prises au téléphone ---------- */
function exifOrientation(bytes) {
  const len = bytes.length;
  if (len < 4 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) return 1;
  let off = 2;
  while (off + 4 <= len) {
    if (bytes[off] !== 0xFF) return 1;
    const marker = bytes[off + 1];
    if (marker === 0xFF) { off++; continue; }
    if (marker === 0xD9 || marker === 0xDA) return 1;
    const size = (bytes[off + 2] << 8) | bytes[off + 3];
    if (size < 2 || off + 2 + size > len) return 1;
    if (marker === 0xE1 && bytes[off + 4] === 0x45 && bytes[off + 5] === 0x78
      && bytes[off + 6] === 0x69 && bytes[off + 7] === 0x66) {
      const t = off + 10, end = off + 2 + size;
      if (t + 8 > end) return 1;
      const le = bytes[t] === 0x49;
      const u16 = (p) => (le ? bytes[p] | (bytes[p + 1] << 8) : (bytes[p] << 8) | bytes[p + 1]);
      const u32 = (p) => (le
        ? bytes[p] | (bytes[p + 1] << 8) | (bytes[p + 2] << 16) | (bytes[p + 3] << 24)
        : (bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3]) >>> 0;
      if (u16(t + 2) !== 42) return 1;
      const ifd = t + u32(t + 4);
      if (ifd + 2 > end) return 1;
      const n = u16(ifd);
      for (let i = 0; i < n; i++) {
        const e = ifd + 2 + i * 12;
        if (e + 12 > end) break;
        if (u16(e) === 0x0112) return Math.max(1, Math.min(8, u16(e + 8)));
      }
      return 1;
    }
    off += 2 + size;
  }
  return 1;
}
function stripExif(bytes) {
  const len = bytes.length;
  if (len < 4 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) return null;
  const parts = [bytes.subarray(0, 2)];
  let off = 2, found = false;
  while (off + 4 <= len) {
    if (bytes[off] !== 0xFF) return null;
    const marker = bytes[off + 1];
    if (marker === 0xFF) { off++; continue; }
    if (marker === 0xD9 || marker === 0xDA) break;
    const size = (bytes[off + 2] << 8) | bytes[off + 3];
    if (size < 2 || off + 2 + size > len) return null;
    const end = off + 2 + size;
    if (marker === 0xE1 && bytes[off + 4] === 0x45 && bytes[off + 5] === 0x78
      && bytes[off + 6] === 0x69 && bytes[off + 7] === 0x66) found = true;
    else parts.push(bytes.subarray(off, end));
    off = end;
  }
  if (!found) return null;
  parts.push(bytes.subarray(off));
  return new Blob(parts);
}
const imgDims = (img) => [img.naturalWidth || img.width, img.naturalHeight || img.height];
/* Décode la photo et applique nous-mêmes la rotation EXIF : le résultat est droit sur tous les navigateurs. */
async function uprightImage(blob) {
  let bytes = null;
  try { bytes = new Uint8Array(await blob.arrayBuffer()); } catch { /* pas d’accès aux octets */ }
  const o = bytes ? exifOrientation(bytes) : 1;
  let src = blob, stripped = false;
  if (o > 1) {
    const clean = stripExif(bytes);
    if (clean) { src = clean; stripped = true; }
  }
  const img = await loadImg(src);
  if (o <= 1 || !stripped) return img;
  const [iw, ih] = imgDims(img), swap = o >= 5;
  const c = document.createElement('canvas');
  c.width = swap ? ih : iw;
  c.height = swap ? iw : ih;
  const ctx = c.getContext('2d');
  switch (o) {
    case 2: ctx.transform(-1, 0, 0, 1, iw, 0); break;
    case 3: ctx.transform(-1, 0, 0, -1, iw, ih); break;
    case 4: ctx.transform(1, 0, 0, -1, 0, ih); break;
    case 5: ctx.transform(0, 1, 1, 0, 0, 0); break;
    case 6: ctx.transform(0, 1, -1, 0, ih, 0); break;
    case 7: ctx.transform(0, -1, -1, 0, ih, iw); break;
    case 8: ctx.transform(0, -1, 1, 0, 0, iw); break;
  }
  ctx.drawImage(img, 0, 0);
  return c;
}
/* Répare les trous du masque (trou central d’un CD, reflets) avec les couleurs du jeu. */
function inpaintHoles(data, mask, holes, w, h) {
  const n = w * h, known = new Uint8Array(n);
  // on part de l’intérieur de l’objet : la frange de fond sur le contour ne doit pas colorer le trou
  let seeds = mask;
  for (let pass = 0; pass < 2; pass++) {
    const e = new Uint8Array(n);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (seeds[p] && seeds[p - 1] && seeds[p + 1] && seeds[p - w] && seeds[p + w]) e[p] = 1;
      }
    }
    seeds = e;
  }
  if (!seeds.some((v) => v)) seeds = mask;
  for (let i = 0; i < n; i++) known[i] = seeds[i] && !holes[i] ? 1 : 0;
  const filled = new Uint8ClampedArray(data.length), queued = new Uint8Array(n);
  const neighbors = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
  let frontier = new Int32Array(n), next = new Int32Array(n), frontierCount = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x;
    if (!holes[p] || known[p]) continue;
    if (known[p - 1] || known[p + 1] || known[p - w] || known[p + w]
      || known[p - w - 1] || known[p - w + 1] || known[p + w - 1] || known[p + w + 1]) {
      frontier[frontierCount++] = p;
      queued[p] = 1;
    }
  }
  for (let pass = 0; pass < 100 && frontierCount; pass++) {
    let nextCount = 0;
    const enqueue = (p) => {
      if (holes[p] && !known[p] && !queued[p]) {
        queued[p] = 1;
        next[nextCount++] = p;
      }
    };
    for (let i = 0; i < frontierCount; i++) {
      const p = frontier[i], x = p % w, y = Math.floor(p / w), idx = p * 4;
      let r = 0, g = 0, b = 0, cnt = 0;
      for (let j = 0; j < neighbors.length; j++) {
        const q = p + neighbors[j];
        if (known[q]) { const k = q * 4; r += data[k]; g += data[k + 1]; b += data[k + 2]; cnt++; }
      }
      if (!cnt) continue;
      filled[idx] = r / cnt; filled[idx + 1] = g / cnt; filled[idx + 2] = b / cnt; filled[idx + 3] = 255;
      if (x > 1) { enqueue(p - 1); if (y > 1) enqueue(p - w - 1); if (y < h - 2) enqueue(p + w - 1); }
      if (x < w - 2) { enqueue(p + 1); if (y > 1) enqueue(p - w + 1); if (y < h - 2) enqueue(p + w + 1); }
      if (y > 1) enqueue(p - w);
      if (y < h - 2) enqueue(p + w);
    }
    for (let i = 0; i < frontierCount; i++) {
      const p = frontier[i], idx = p * 4;
      known[p] = 1;
      data[idx] = filled[idx]; data[idx + 1] = filled[idx + 1]; data[idx + 2] = filled[idx + 2]; data[idx + 3] = 255;
    }
    [frontier, next] = [next, frontier];
    frontierCount = nextCount;
  }
}
/* Détourage : repère la forme du jeu (detour.js), garde juste ça, fond transparent. */
async function cutOut(blob) {
  const img = await uprightImage(blob);
  const [iw, ih] = imgDims(img);
  const k = Math.min(1, 520 / Math.max(iw, ih));
  const w = Math.max(8, Math.round(iw * k)), h = Math.max(8, Math.round(ih * k));
  const small = document.createElement('canvas');
  small.width = w; small.height = h;
  const sctx = small.getContext('2d', { willReadFrequently: true });
  sctx.fillStyle = '#fff';
  sctx.fillRect(0, 0, w, h);
  sctx.drawImage(img, 0, 0, w, h);
  const srcData = sctx.getImageData(0, 0, w, h).data;
  const det = Detour.detect(srcData, w, h);
  if (!det) return null;
  let holeFill = null, holeMask = null;
  if (det.holes.some((v) => v)) {
    inpaintHoles(srcData, det.mask, det.holes, w, h);
    holeFill = document.createElement('canvas');
    holeFill.width = w; holeFill.height = h;
    const hfctx = holeFill.getContext('2d');
    const hfi = hfctx.createImageData(w, h);
    hfi.data.set(srcData);
    hfctx.putImageData(hfi, 0, 0);
    holeMask = document.createElement('canvas');
    holeMask.width = w; holeMask.height = h;
    const hmctx = holeMask.getContext('2d');
    const hmi = hmctx.createImageData(w, h);
    for (let i = 0; i < det.holes.length; i++) hmi.data[i * 4 + 3] = det.holes[i] ? 255 : 0;
    hmctx.putImageData(hmi, 0, 0);
  }
  const m = Math.round(0.025 * Math.max(w, h));
  const x0 = Math.max(0, det.bbox.x0 - m), y0 = Math.max(0, det.bbox.y0 - m);
  const x1 = Math.min(w, det.bbox.x1 + 1 + m), y1 = Math.min(h, det.bbox.y1 + 1 + m);
  if (x1 - x0 < 4 || y1 - y0 < 4) return null;
  const mc = document.createElement('canvas');
  mc.width = w; mc.height = h;
  const mctx = mc.getContext('2d');
  const mi = mctx.createImageData(w, h);
  for (let i = 0; i < det.mask.length; i++) mi.data[i * 4 + 3] = det.mask[i] ? 255 : 0;
  mctx.putImageData(mi, 0, 0);
  const fx = iw / w, fy = ih / h;
  const sw = (x1 - x0) * fx, sh = (y1 - y0) * fy, out = Math.min(1, 900 / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.round(sw * out); c.height = Math.round(sh * out);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = 'blur(1.2px)';
  ctx.drawImage(mc, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(img, x0 * fx, y0 * fy, sw, sh, 0, 0, c.width, c.height);
  if (holeFill && holeMask) {
    const hc = document.createElement('canvas');
    hc.width = c.width; hc.height = c.height;
    const hctx = hc.getContext('2d');
    hctx.imageSmoothingQuality = 'high';
    hctx.drawImage(holeFill, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
    hctx.globalCompositeOperation = 'destination-in';
    hctx.filter = 'blur(1px)';
    hctx.drawImage(holeMask, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
    hctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(hc, 0, 0);
  }
  const toBlob = (type) => new Promise((res) => c.toBlob(res, type, 0.9));
  let b = await toBlob('image/webp');
  if (!b) b = await toBlob('image/png');
  return b;
}

function drawCutEditor() {
  if (!cutEditor) return;
  const { w, h, source, maskCanvas, maskCtx, maskPixels, canvas, ctx } = cutEditor;
  maskCtx.putImageData(maskPixels, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.filter = 'blur(1.2px)';
  ctx.drawImage(maskCanvas, 0, 0);
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-over';
  $('#cutUndo').disabled = !cutUndo.length;
  $('#cutEditorStatus').textContent = cutEditor.message;
}
async function openCutEditor() {
  if (cutting || saving || cutEditor) return;
  const button = $('#btnEditCut');
  button.disabled = true;
  try {
    let source = draft.orig;
    if (!source && draft.path) source = await readPhotoBlob(draft.path);
    if (!source) throw new Error('Photo inaccessible. Réimporte-la avant de la retoucher.');
    const img = await uprightImage(source);
    const [iw, ih] = imgDims(img);
    const scale = Math.min(1, 900 / Math.max(iw, ih));
    const w = Math.max(8, Math.round(iw * scale)), h = Math.max(8, Math.round(ih * scale));
    const base = document.createElement('canvas');
    base.width = w; base.height = h;
    const baseCtx = base.getContext('2d', { willReadFrequently: true });
    baseCtx.drawImage(img, 0, 0, w, h);
    const basePixels = baseCtx.getImageData(0, 0, w, h);
    let mask = new Uint8Array(w * h);
    for (let i = 0; i < mask.length; i++) mask[i] = basePixels.data[i * 4 + 3];
    const savedEdit = draft.editData && draft.editData.sourceOrig === draft.orig
      && draft.editData.sourcePath === draft.path && draft.editData.w === w && draft.editData.h === h
      ? new Uint8Array(draft.editData.mask) : null;
    let message = 'Efface le fond ou restaure une partie du jeu au pinceau.';
    const detectScale = Math.min(1, 520 / Math.max(iw, ih));
    const dw = Math.max(8, Math.round(iw * detectScale)), dh = Math.max(8, Math.round(ih * detectScale));
    const small = document.createElement('canvas');
    small.width = dw; small.height = dh;
    const smallCtx = small.getContext('2d', { willReadFrequently: true });
    smallCtx.fillStyle = '#fff';
    smallCtx.fillRect(0, 0, dw, dh);
    smallCtx.drawImage(img, 0, 0, dw, dh);
    const pixels = smallCtx.getImageData(0, 0, dw, dh);
    const detected = Detour.detect(pixels.data, dw, dh);
    if (detected) {
      if (detected.holes.some((v) => v)) {
        inpaintHoles(pixels.data, detected.mask, detected.holes, dw, dh);
        const overlay = document.createElement('canvas');
        overlay.width = dw; overlay.height = dh;
        const overlayCtx = overlay.getContext('2d');
        for (let i = 0; i < detected.holes.length; i++) {
          pixels.data[i * 4 + 3] = detected.holes[i] ? 255 : 0;
        }
        overlayCtx.putImageData(pixels, 0, 0);
        baseCtx.drawImage(overlay, 0, 0, w, h);
      }
      if (!savedEdit) {
        for (let y = 0; y < h; y++) {
          const sy = Math.min(dh - 1, Math.floor(y * dh / h));
          for (let x = 0; x < w; x++) {
            const sx = Math.min(dw - 1, Math.floor(x * dw / w));
            const p = sy * dw + sx;
            mask[y * w + x] = detected.mask[p] || detected.holes[p] ? 255 : 0;
          }
        }
      }
      message = 'Le détourage automatique est prêt. Efface le fond restant ou restaure les bords du jeu.';
    } else {
      message = 'Aucun fond repéré automatiquement. Tu peux quand même effacer le fond au pinceau.';
    }
    if (savedEdit) mask = savedEdit;
    const canvas = $('#cutEditCanvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = w; maskCanvas.height = h;
    const maskCtx = maskCanvas.getContext('2d');
    const maskPixels = maskCtx.createImageData(w, h);
    for (let i = 0; i < mask.length; i++) {
      const p = i * 4;
      maskPixels.data[p] = maskPixels.data[p + 1] = maskPixels.data[p + 2] = 255;
      maskPixels.data[p + 3] = mask[i];
    }
    cutEditor = { source: base, mask, w, h, canvas, ctx, maskCanvas, maskCtx, maskPixels, tool: 'erase', brush: 34, drawing: false, last: null, message,
      sourceOrig: draft.orig, sourcePath: draft.path };
    cutUndo = [];
    $('#cutBrush').value = '34';
    $('#cutBrushValue').textContent = '34 px';
    $('#cutToolErase').setAttribute('aria-pressed', 'true');
    $('#cutToolRestore').setAttribute('aria-pressed', 'false');
    $('#photoControls').hidden = true;
    $('#preview').hidden = true;
    $('#cutEditor').hidden = false;
    cutEditor.brush = 17 * w / Math.max(1, canvas.getBoundingClientRect().width);
    drawCutEditor();
  } catch (err) {
    formError(err.message || 'Impossible d’ouvrir la retouche.');
  } finally { button.disabled = false; }
}
function closeCutEditor() {
  cutEditor = null;
  cutUndo = [];
  $('#cutEditor').hidden = true;
  $('#photoControls').hidden = false;
  updatePreview();
}
function stampCutEditor(x, y) {
  if (!cutEditor) return;
  const { w, h, mask, brush, tool } = cutEditor;
  const radius = brush;
  const x0 = Math.max(0, Math.floor(x - radius)), x1 = Math.min(w - 1, Math.ceil(x + radius));
  const y0 = Math.max(0, Math.floor(y - radius)), y1 = Math.min(h - 1, Math.ceil(y + radius));
  const value = tool === 'erase' ? 0 : 255;
  for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
    const dx = px - x, dy = py - y;
    if (dx * dx + dy * dy <= radius * radius) {
      const i = py * w + px;
      if (mask[i] !== value) {
        mask[i] = value;
        cutEditor.maskPixels.data[i * 4 + 3] = value;
      }
    }
  }
}
function paintCutStroke(from, to) {
  if (!cutEditor) return;
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / Math.max(2, cutEditor.brush * 0.3)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    stampCutEditor(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
  }
  cutEditor.last = to;
  drawCutEditor();
}
function undoCutStroke() {
  if (!cutEditor || !cutUndo.length) return;
  cutEditor.mask = cutUndo.pop();
  for (let i = 0; i < cutEditor.mask.length; i++) cutEditor.maskPixels.data[i * 4 + 3] = cutEditor.mask[i];
  drawCutEditor();
}
async function saveCutEditor() {
  if (!cutEditor) return;
  const { w, h, source, mask, sourceOrig, sourcePath } = cutEditor;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (mask[y * w + x] < 128) continue;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  if (x1 <= x0 || y1 <= y0) {
    formError('Tout le jeu est effacé. Restaure une zone ou annule la retouche.');
    return;
  }
  const margin = Math.round(0.025 * Math.max(w, h));
  x0 = Math.max(0, x0 - margin); y0 = Math.max(0, y0 - margin);
  x1 = Math.min(w, x1 + 1 + margin); y1 = Math.min(h, y1 + 1 + margin);
  const scale = Math.min(1, 900 / Math.max(x1 - x0, y1 - y0));
  const outW = Math.max(1, Math.round((x1 - x0) * scale)), outH = Math.max(1, Math.round((y1 - y0) * scale));
  const out = document.createElement('canvas');
  out.width = outW; out.height = outH;
  const ctx = out.getContext('2d');
  ctx.filter = 'blur(1.2px)';
  ctx.drawImage(cutEditor.maskCanvas, x0, y0, x1 - x0, y1 - y0, 0, 0, outW, outH);
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(source, x0, y0, x1 - x0, y1 - y0, 0, 0, outW, outH);
  const toBlob = (type) => new Promise((resolve) => out.toBlob(resolve, type, 0.9));
  let blob = await toBlob('image/webp');
  if (!blob) blob = await toBlob('image/png');
  if (!blob) throw new Error('Impossible d’enregistrer le détourage.');
  draft.cut = blob;
  draft.tried = true;
  draft.editData = { mask: new Uint8Array(mask), w, h, sourceOrig, sourcePath };
  $('#cutToggle').checked = true;
  localStorage.setItem('detour', '1');
  closeCutEditor();
  $('#photoStatus').textContent = 'Détourage retouché. Vérifie le résultat avant d’enregistrer.';
  formDirty = true;
}

/* ---------- Recadrage manuel (utile quand le détourage rate) ---------- */
function closeCrop(showZone = true) {
  $('#crop').hidden = true;
  if (showZone) $('#drop').hidden = false;
  if (cropState && cropState.url) URL.revokeObjectURL(cropState.url);
  cropState = null;
}
function sizeCrop() {
  const view = $('#cropView');
  const W = view.clientWidth || 1, H = view.clientHeight || 1;
  const base = Math.max(W / cropState.iw, H / cropState.ih);
  cropState.base = base;
  $('#cropImg').style.width = cropState.iw * base + 'px';
  $('#cropImg').style.height = cropState.ih * base + 'px';
}
function clampCrop() {
  if (!cropState) return;
  const view = $('#cropView');
  const W = view.clientWidth || 1, H = view.clientHeight || 1;
  const base = cropState.base * cropState.z;
  const maxX = Math.max(0, (cropState.iw * base - W) / 2);
  const maxY = Math.max(0, (cropState.ih * base - H) / 2);
  cropState.tx = Math.max(-maxX, Math.min(maxX, cropState.tx));
  cropState.ty = Math.max(-maxY, Math.min(maxY, cropState.ty));
}
function paintCrop() {
  if (!cropState) return;
  $('#cropImg').style.transform = `translate(-50%,-50%) translate(${cropState.tx}px, ${cropState.ty}px) scale(${cropState.z})`;
}
function openCrop() {
  const src = draft.orig ? URL.createObjectURL(draft.orig)
    : draft.path ? photoSrc({ photo: draft.path, updated: draft.updated }) : '';
  if (!src) return;
  const img = new Image();
  img.onload = () => {
    cropState = { url: draft.orig ? src : '', iw: img.naturalWidth, ih: img.naturalHeight, base: 1, z: 1, tx: 0, ty: 0, img, drag: null };
    $('#cropImg').src = src;
    $('#cropImg').style.visibility = 'hidden';
    $('#cropZoom').value = '1';
    $('#crop').hidden = false;
    $('#drop').hidden = true;
    requestAnimationFrame(() => {
      sizeCrop();
      cropState.z = 1; cropState.tx = 0; cropState.ty = 0;
      $('#cropImg').style.visibility = '';
      clampCrop(); paintCrop();
    });
  };
  img.onerror = () => { if (draft.orig) URL.revokeObjectURL(src); formError('Impossible de préparer le recadrage.'); toast('Impossible de préparer le recadrage.'); };
  img.src = src;
}
window.addEventListener('resize', () => {
  if (!cropState) return;
  sizeCrop(); clampCrop(); paintCrop();
});
async function applyCrop() {
  if (!cropState) return;
  const btn = $('#cropApply');
  btn.disabled = true;
  try {
    const W = $('#cropView').clientWidth, H = $('#cropView').clientHeight;
    const { iw, ih, z, tx, ty, img } = cropState;
    const base = Math.max(W / iw, H / ih) * z;
    const cw = Math.min(iw, W / base), ch = Math.min(ih, H / base);
    const cx = iw / 2 - tx / base, cy = ih / 2 - ty / base;
    const sx = Math.max(0, Math.min(iw - cw, cx - cw / 2));
    const sy = Math.max(0, Math.min(ih - ch, cy - ch / 2));
    const outW = Math.max(1, Math.min(1600, Math.round(cw)));
    const outH = Math.max(1, Math.round(outW * ch / cw));
    const c = document.createElement('canvas');
    c.width = outW; c.height = outH;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, cw, ch, 0, 0, outW, outH);
    const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
    if (!blob) throw new Error('Recadrage impossible');
    closeCrop();
    await setPhoto(blob);
    toast('Photo recadrée');
  } catch (err) { toast(err.message); }
  finally { btn.disabled = false; }
}
async function rotatePhoto(dir) {
  if (!draft.orig && !draft.path) return;
  const btns = [$('#btnRotL'), $('#btnRotR')];
  btns.forEach((b) => { b.disabled = true; });
  try {
    closeCrop();
    formError('');
    let source = draft.orig;
    if (!source) {
      const r = await fetch(photoSrc({ photo: draft.path, updated: draft.updated }));
      if (!r.ok) throw new Error('Photo illisible');
      source = await r.blob();
    }
    const img = await uprightImage(source);
    const [iw, ih] = imgDims(img);
    const c = document.createElement('canvas');
    c.width = ih; c.height = iw;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    if (dir > 0) { ctx.translate(c.width, 0); ctx.rotate(Math.PI / 2); }
    else { ctx.translate(0, c.height); ctx.rotate(-Math.PI / 2); }
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Rotation impossible'))), 'image/jpeg', 0.9));
    await setPhoto(blob);
    toast(dir > 0 ? 'Photo tournée à droite' : 'Photo tournée à gauche');
  } catch { toast('Impossible de tourner cette photo.'); }
  finally { btns.forEach((b) => { b.disabled = false; }); }
}
function paintStars() {
  const box = $('#stars');
  box.replaceChildren();
  for (let i = 1; i <= 5; i++) {
    const b = h('button', { type: 'button', class: i <= draftNote ? 'on' : '', 'aria-label': `${i} sur 5`, text: '★' });
    b.addEventListener('click', () => { draftNote = draftNote === i ? 0 : i; paintStars(); markDirty(); });
    box.append(b);
  }
  if (draftNote) {
    const c = h('button', { type: 'button', class: 'clear', text: 'Effacer' });
    c.addEventListener('click', () => { draftNote = 0; paintStars(); markDirty(); });
    box.append(c);
  }
}
function openForm(g, presetConsole) {
  closeCutEditor();
  closeCrop();
  $('#drop').hidden = false;
  cutting = false; saving = false;
  refreshSubmit();
  formError('');
  editingId = g ? g.id : null;
  $('#dlgTitle').textContent = g ? 'Modifier le jeu' : 'Nouveau jeu';
  $('#btnDelete').hidden = !g;
  form.reset();
  form.titre.value = g ? g.titre : '';
  form.console.value = g ? consoleOf(g).name : (presetConsole || '');
  form.etat.value = g ? g.etat : 'bon';
  form.notice.checked = g ? !!g.notice : false;
  form.description.value = g ? g.description : '';
  draftNote = g ? g.note || 0 : 0;
  draft = { ...emptyDraft(), path: g ? g.photo : '', updated: g ? g.updated : 0 };
  $('#cutToggle').checked = localStorage.getItem('detour') !== '0';
  $('#photoStatus').textContent = '';
  paintStars();
  updatePreview();
  formBase = formSnapshot();
  formDirty = false;
  dlg.showModal();
  if (!matchMedia('(pointer:coarse)').matches) form.titre.focus();
}

/* ---------- Recherche de fiches en ligne ---------- */
function lookupKey() { return localStorage.getItem('rawgKey') || ''; }
function lookupError(err) {
  const msg = String(err && err.message || '');
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(msg)) return 'Pas de connexion internet. Vérifie le Wi-Fi ou les données mobiles.';
  return msg || 'Recherche impossible.';
}
async function lookupTitle(title) {
  title = String(title || '').trim();
  if (!title) { toast('Saisis d’abord le titre du jeu.'); return; }
  toast('Recherche en ligne…');
  try {
    const d = await api('/api/lookup?q=' + encodeURIComponent(title) + (lookupKey() ? '&key=' + encodeURIComponent(lookupKey()) : ''));
    if (!d || !d.game || !d.game.titre) throw new Error('Aucun jeu trouvé pour ce titre.');
    applyLookup(d.game);
    toast('Fiche en ligne appliquée.');
  } catch (err) { toast(lookupError(err)); }
}
function applyLookup(g) {
  const wasOpen = $('#dlg').open;
  if ($('#dlgMore').open) $('#dlgMore').close();
  if (!wasOpen) openForm(null, g.console || undefined);
  const target = consoleMap.get(String(g.console || '').toLowerCase());
  if (target) form.console.value = target.name;
  if (g.titre) form.titre.value = g.titre;
  if (g.description) form.description.value = g.description;
  if (typeof g.note === 'number' && g.note > 0) {
    draftNote = Math.max(1, Math.min(5, Math.round(g.note)));
    paintStars();
  }
  if (!wasOpen && !matchMedia('(pointer:coarse)').matches) form.titre.focus();
  formDirty = true;
  toast('Fiche récupérée : vérifie et enregistre.');
}
async function resizeImage(file, max = 1200) {
  const img = await uprightImage(file);
  const [iw, ih] = imgDims(img);
  const k = Math.min(1, max / Math.max(iw, ih));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(iw * k));
  c.height = Math.max(1, Math.round(ih * k));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Conversion impossible'))), 'image/jpeg', 0.86));
}
async function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    formError('Ce fichier n’est pas une image.');
    return toast('Ce fichier n’est pas une image.');
  }
  try {
    formError('');
    await setPhoto(await resizeImage(file));
  } catch {
    formError('Impossible de lire cette image. Essaie une photo JPEG ou PNG.');
    toast('Impossible de lire cette image.');
  }
}
$('#photoFile').addEventListener('change', (e) => { handleFile(e.target.files[0]); e.target.value = ''; });
$('#btnClearPhoto').addEventListener('click', () => { closeCrop(); setPhoto(null); });
$('#photoCam').addEventListener('change', (e) => { handleFile(e.target.files[0]); e.target.value = ''; });
$('#btnCrop').addEventListener('click', openCrop);
$('#btnRotL').addEventListener('click', () => rotatePhoto(-1));
$('#btnRotR').addEventListener('click', () => rotatePhoto(1));
$('#btnRecut').addEventListener('click', async () => {
  if (!draft.orig && !draft.path) return;
  $('#cutToggle').checked = true;
  localStorage.setItem('detour', '1');
  draft.cut = null; draft.editData = null;
  await ensureCut(true);
  updatePreview();
});
$('#btnEditCut').addEventListener('click', openCutEditor);
$('#cutToolErase').addEventListener('click', () => {
  if (!cutEditor) return;
  cutEditor.tool = 'erase';
  $('#cutToolErase').setAttribute('aria-pressed', 'true');
  $('#cutToolRestore').setAttribute('aria-pressed', 'false');
});
$('#cutToolRestore').addEventListener('click', () => {
  if (!cutEditor) return;
  cutEditor.tool = 'restore';
  $('#cutToolErase').setAttribute('aria-pressed', 'false');
  $('#cutToolRestore').setAttribute('aria-pressed', 'true');
});
$('#cutBrush').addEventListener('input', (e) => {
  if (!cutEditor) return;
  cutEditor.brush = Number(e.target.value) * cutEditor.w / (2 * Math.max(1, $('#cutEditCanvas').getBoundingClientRect().width));
  $('#cutBrushValue').textContent = `${e.target.value} px`;
});
$('#cutUndo').addEventListener('click', undoCutStroke);
$('#cutEditCancel').addEventListener('click', closeCutEditor);
$('#cutEditApply').addEventListener('click', async () => {
  const button = $('#cutEditApply');
  button.disabled = true;
  try { await saveCutEditor(); }
  catch (err) { formError(err.message || 'Impossible d’enregistrer le détourage.'); }
  finally { button.disabled = false; }
});
const cutCanvas = $('#cutEditCanvas');
cutCanvas.addEventListener('pointerdown', (e) => {
  if (!cutEditor) return;
  e.preventDefault();
  cutUndo.push(new Uint8Array(cutEditor.mask));
  if (cutUndo.length > 12) cutUndo.shift();
  cutEditor.drawing = true;
  const rect = cutCanvas.getBoundingClientRect();
  const point = { x: (e.clientX - rect.left) * cutEditor.w / rect.width, y: (e.clientY - rect.top) * cutEditor.h / rect.height };
  cutEditor.last = point;
  paintCutStroke(point, point);
  try { cutCanvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
});
cutCanvas.addEventListener('pointermove', (e) => {
  if (!cutEditor || !cutEditor.drawing) return;
  const rect = cutCanvas.getBoundingClientRect();
  const point = { x: (e.clientX - rect.left) * cutEditor.w / rect.width, y: (e.clientY - rect.top) * cutEditor.h / rect.height };
  paintCutStroke(cutEditor.last, point);
});
['pointerup', 'pointercancel'].forEach((name) => cutCanvas.addEventListener(name, (e) => {
  if (!cutEditor) return;
  cutEditor.drawing = false;
  cutEditor.last = null;
  try { cutCanvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
}));
$('#cutToggle').addEventListener('change', async (e) => {
  localStorage.setItem('detour', e.target.checked ? '1' : '0');
  if (e.target.checked) await ensureCut();
  else {
    cutJob++;
    cutting = false;
    if (!draft.cut) draft.tried = false;
    refreshSubmit();
    $('#photoStatus').textContent = '';
  }
  updatePreview();
});
$('#cropZoom').addEventListener('input', (e) => {
  if (!cropState) return;
  cropState.z = +e.target.value;
  clampCrop(); paintCrop();
});
$('#cropReset').addEventListener('click', () => {
  if (!cropState) return;
  cropState.z = 1; cropState.tx = 0; cropState.ty = 0;
  $('#cropZoom').value = '1';
  clampCrop(); paintCrop();
});
$('#cropCancel').addEventListener('click', () => closeCrop());
$('#cropApply').addEventListener('click', applyCrop);
const cropView = $('#cropView');
cropView.addEventListener('pointerdown', (e) => {
  if (!cropState) return;
  e.preventDefault();
  cropState.drag = { x: e.clientX, y: e.clientY, tx: cropState.tx, ty: cropState.ty };
  cropView.classList.add('dragging');
  try { cropView.setPointerCapture(e.pointerId); } catch { /* ignore */ }
});
cropView.addEventListener('pointermove', (e) => {
  if (!cropState || !cropState.drag) return;
  cropState.tx = cropState.drag.tx + (e.clientX - cropState.drag.x);
  cropState.ty = cropState.drag.ty + (e.clientY - cropState.drag.y);
  clampCrop(); paintCrop();
});
['pointerup', 'pointercancel'].forEach((ev) => cropView.addEventListener(ev, (e) => {
  if (!cropState) return;
  cropState.drag = null;
  cropView.classList.remove('dragging');
  try { cropView.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
}));
cropView.addEventListener('wheel', (e) => {
  if (!cropState) return;
  e.preventDefault();
  cropState.z = Math.max(1, Math.min(3, cropState.z - e.deltaY * 0.001));
  $('#cropZoom').value = String(cropState.z);
  clampCrop(); paintCrop();
}, { passive: false });
const drop = $('#drop');
['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));
dlg.addEventListener('paste', (e) => {
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (item) { e.preventDefault(); handleFile(item.getAsFile()); }
});
dlg.addEventListener('cancel', (e) => { if (!confirmCloseForm()) e.preventDefault(); });
dlg.addEventListener('close', () => {
  formDirty = false;
  closeCrop(false);
  closeCutEditor();
  cutJob++;
  cutting = false;
  saving = false;
  refreshSubmit();
  if (draft.url) URL.revokeObjectURL(draft.url);
  draft = emptyDraft();
});

form.addEventListener('input', markDirty);
form.addEventListener('change', markDirty);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (saving) return;
  formError('');
  if (cutting) { toast('Détourage en cours, une seconde…'); return; }
  saving = true;
  refreshSubmit();
  try {
    const old = games.find((x) => x.id === editingId);
    const id = editingId || uid();
    const titre = form.titre.value.trim(), cons = form.console.value;
    let photo = draft.path;
    const up = currentBlob();
    if (up) photo = await savePhoto(id, titre, cons, up);
    const saved = await saveGame({
      id, created: old ? old.created : Date.now(), titre, console: cons, etat: form.etat.value,
      note: draftNote, notice: form.notice.checked, description: form.description.value.trim(), photo
    });
    putGame(saved);
    buildConsoles(); fillConsoleSelect();
    render();
    formDirty = false;
    dlg.close();
    toast(old ? 'Jeu modifié' : 'Jeu ajouté');
  } catch (err) {
    formError(err.message);
    toast(err.message);
  }
  finally { saving = false; refreshSubmit(); }
});
$('#btnCancel').addEventListener('click', () => { if (confirmCloseForm()) dlg.close(); });
$('#btnDelete').addEventListener('click', async () => {
  const g = games.find((x) => x.id === editingId);
  if (!g || !confirm(`Supprimer « ${g.titre} » ? La photo ira dans data/corbeille.`)) return;
  try {
    await removeGame(g.id);
    games = games.filter((x) => x.id !== g.id);
    buildConsoles(); fillConsoleSelect(); render(); formDirty = false; dlg.close(); toast('Jeu supprimé');
  } catch (err) { formError(err.message); toast(err.message); }
});

/* ---------- Nouvelle console ---------- */
$('#formConsole').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const r = await createConsole(e.target.elements['name'].value);
    customConsoles = r.consoles;
    buildConsoles(); fillConsoleSelect();
    $('#dlgConsole').close();
    location.hash = '#/c/' + encodeURIComponent(r.name);
  } catch (err) { toast(err.message); }
});
$('#btnCancelConsole').addEventListener('click', () => $('#dlgConsole').close());

/* ---------- Synchronisation (PC + téléphone voient la même chose) ---------- */
async function reloadGames() {
  const d = await api('/api/data');
  games = dedupeGames(d.jeux); customConsoles = d.consoles; rev = d.rev;
  buildConsoles(); fillConsoleSelect(); render();
}
async function syncTick() {
  if (mode !== 'server' || document.hidden || dlg.open || $('#dlgConsole').open) return;
  try { if ((await api('/api/rev')).rev !== rev) await reloadGames(); } catch { /* serveur arrêté */ }
}

/* ---------- Mode téléphone (côté PC) ---------- */
let phone = { on: false, connected: false, url: '', network: true }, phoneTimer = null, qrFor = '';
function paintPhone() {
  const btn = $('#btnPhone');
  btn.classList.toggle('live', phone.on);
  btn.textContent = phone.on ? 'Téléphone actif' : 'Sur le téléphone';
  const ok = phone.on && phone.network;
  $('#qr').hidden = !ok;
  $('#btnPhoneStop').hidden = !phone.on;
  $('#phoneUrl').textContent = ok ? phone.url : '';
  $('#phoneStatus').textContent = !phone.on ? 'Mode désactivé.'
    : !phone.network ? 'Aucun réseau local détecté. Connecte le PC au Wi-Fi puis réessaie.'
    : phone.connected ? 'Téléphone connecté.' : 'En attente du téléphone…';
  if (ok && qrFor !== phone.url) {
    qrFor = phone.url;
    const qr = qrcode(0, 'M');
    qr.addData(phone.url);
    qr.make();
    $('#qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }
}
async function phoneRefresh() {
  try {
    phone = await api('/api/phone/status');
    paintPhone();
    if (phone.on && !phoneTimer) phoneTimer = setInterval(phoneRefresh, 3000);
    if (!phone.on && phoneTimer) { clearInterval(phoneTimer); phoneTimer = null; }
  } catch { /* serveur arrêté */ }
}
$('#btnPhone').addEventListener('click', async () => {
  try {
    if (!phone.on) { phone = await api('/api/phone/start', { method: 'POST' }); qrFor = ''; }
    paintPhone();
    $('#dlgPhone').showModal();
    phoneRefresh();
  } catch (err) { toast(err.message); }
});
$('#btnPhoneStop').addEventListener('click', async () => {
  try { phone = await api('/api/phone/stop', { method: 'POST' }); qrFor = ''; paintPhone(); phoneRefresh(); $('#dlgPhone').close(); }
  catch (err) { toast(err.message); }
});
$('#btnPhoneClose').addEventListener('click', () => $('#dlgPhone').close());

/* ---------- Synchronisation des appareils ---------- */
function syncNotice(msg, kind = '') {
  const p = $('#syncMsg');
  p.textContent = msg || '';
  p.className = 'sync-msg ' + kind;
  p.hidden = !msg;
}
function downloadBackup(data) {
  const name = 'ludotheque-' + new Date().toISOString().slice(0, 10) + '.json';
  if (NATIVE_SHARE) {
    try { window.LudoNative.shareJson(JSON.stringify(data), name); return; } catch { /* repli navigateur */ }
  }
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function applyImport(source, label) {
  try {
    const n = await importBackup(source);
    const parts = [];
    if (n.added) parts.push(plural(n.added, 'jeu ajouté', 'jeux ajoutés'));
    if (n.updated) parts.push(plural(n.updated, 'jeu mis à jour', 'jeux mis à jour'));
    if (n.pictures) parts.push(plural(n.pictures, 'photo', 'photos'));
    if (n.missingPhotos.length) parts.push(plural(n.missingPhotos.length, 'photo absente du partage reçu', 'photos absentes du partage reçu'));
    const recovery = n.missingPhotos.length ? ' Mets aussi l’appareil qui envoie à jour, puis refais le QR depuis celui qui a encore les photos.' : '';
    syncNotice(parts.length ? `${label} : ${parts.join(', ')}.${recovery}` : `${label} : rien de nouveau à récupérer.`, n.missingPhotos.length ? 'warn' : 'ok');
  } catch (err) { syncNotice(err.message, 'bad'); }
}
async function decodeQrFile(file) {
  if (typeof jsQR !== 'function') throw new Error('Lecteur de QR indisponible.');
  const img = await loadImg(file);
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const px = ctx.getImageData(0, 0, c.width, c.height);
  const code = jsQR(px.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
  if (!code || !code.data) throw new Error('Aucun QR lisible. Cadre-le de plus près et réessaie.');
  return code.data.trim();
}
async function fetchBackup(url) {
  let u;
  try { u = new URL(url, location.href); } catch { throw new Error('Lien invalide.'); }
  if (!/^https?:$/.test(u.protocol)) throw new Error('Lien invalide.');
  if (u.pathname === '/' || u.pathname === '/index.html') u.pathname = '/api/export';
  const r = await fetch(u.toString(), { mode: 'cors', cache: 'no-store' });
  if (!r.ok) throw new Error(r.status === 403 ? 'Lien invalide ou expiré : réaffiche le QR sur l’autre appareil.' : `Téléchargement impossible (${r.status}).`);
  const length = Number(r.headers.get('content-length'));
  if (Number.isFinite(length) && length > MAX_BACKUP_BYTES) throw new Error('Cette sauvegarde dépasse la taille maximale autorisée.');
  const text = await r.text();
  if (text.length > MAX_BACKUP_BYTES) throw new Error('Cette sauvegarde dépasse la taille maximale autorisée.');
  try { return JSON.parse(text); }
  catch { throw new Error('La sauvegarde reçue n’est pas un JSON valide. Aucun changement n’a été effectué.'); }
}
async function receiveFrom(url) {
  syncNotice('Téléchargement des données…');
  const data = await fetchBackup(url);
  await applyImport(data, 'QR');
}
async function detectNativeShare() {
  if (mode !== 'local') { nativeShare = false; return; }
  try {
    const r = await fetch('/api/share', { cache: 'no-store' });
    if (!r.ok) { nativeShare = false; return; }
    const j = await r.json();
    nativeShare = !!(j && j.ok);
  } catch { nativeShare = false; }
}
function setSyncTab(tab) {
  const grid = $('#syncGrid');
  if (!grid) return;
  grid.dataset.tab = tab;
  document.querySelectorAll('[data-sync-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.syncTab === tab)));
}
function renderQr(link) {
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  $('#syncQr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 4, scalable: true });
  $('#syncUrlOut').textContent = link;
  $('#syncCopy').hidden = false;
  $('#dlgSync').classList.add('has-qr');
  setSyncTab('send');
  const body = $('#dlgSync .dlg-body');
  if (body) body.scrollTop = 0;
}
async function sharePhone() {
  const btn = $('#syncShare');
  btn.disabled = true;
  btn.textContent = 'Préparation…';
  syncNotice('Préparation du partage…');
  try {
    const { data, missingPhotos } = await exportLocal();
    const r = await fetch('/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const text = await r.text();
    let info = {};
    try { info = JSON.parse(text); } catch { /* réponse non JSON */ }
    if (!r.ok) throw new Error(info.error || text.trim() || `Partage impossible (${r.status}).`);
    if (!info.url) throw new Error('Lien de partage indisponible.');
    renderQr(info.url);
    const warning = missingPhotos.length ? ` ${plural(missingPhotos.length, 'photo introuvable', 'photos introuvables')} sur ce téléphone : elles ne seront pas envoyées.` : '';
    syncNotice('QR prêt. Scanne-le depuis le PC ou un autre téléphone (même Wi-Fi).' + warning, missingPhotos.length ? 'warn' : 'ok');
  } catch (err) { syncNotice(err.message, 'bad'); }
  finally { btn.disabled = false; btn.textContent = 'Partager'; }
}
async function openSync() {
  syncNotice('');
  $('#syncQr').innerHTML = '';
  $('#syncUrlOut').textContent = '';
  $('#syncUrl').value = '';
  $('#syncCopy').hidden = true;
  $('#dlgSync').classList.remove('has-qr');
  setSyncTab('recv');
  if (mode === 'local') await detectNativeShare();
  const pc = mode === 'server' && isLocal;
  const can = pc || nativeShare;
  $('#syncShare').hidden = !can;
  $('#syncShare').disabled = !can;
  $('#syncShare').textContent = pc ? 'Afficher le QR' : 'Partager';
  $('#syncExport').textContent = NATIVE_SHARE ? 'Partager un fichier' : 'Exporter un fichier';
  $('#syncShareHelp').textContent = pc
    ? 'Affiche un QR : l’autre appareil le scanne et récupère les jeux et photos qui lui manquent. Même Wi-Fi obligatoire.'
    : nativeShare
      ? 'Affiche un QR à scanner depuis le PC ou un autre téléphone. Même Wi-Fi obligatoire.'
      : 'Cet appareil peut recevoir. Pour envoyer vers un autre appareil, utilise « Exporter un fichier », puis importe-le là-bas.';
  $('#dlgSync').showModal();
}
$('#btnSync').addEventListener('click', openSync);
$('#syncClose').addEventListener('click', () => $('#dlgSync').close());
$('#syncScan').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    syncNotice('Lecture du QR…');
    const url = await decodeQrFile(f);
    $('#syncUrl').value = url;
    await receiveFrom(url);
  } catch (err) { syncNotice(err.message, 'bad'); }
});
$('#syncImport').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    if (f.size > MAX_BACKUP_BYTES) throw new Error('Cette sauvegarde dépasse la taille maximale autorisée.');
    syncNotice('Lecture du fichier…');
    await applyImport(await f.text(), 'Import');
  } catch (err) { syncNotice(err.message, 'bad'); }
});
$('#syncGo').addEventListener('click', async () => {
  const url = $('#syncUrl').value.trim();
  if (!url) { syncNotice('Colle un lien ou scanne un QR.', 'warn'); return; }
  const btn = $('#syncGo');
  btn.disabled = true;
  try { await receiveFrom(url); }
  catch (err) { syncNotice(err.message, 'bad'); }
  finally { btn.disabled = false; }
});
$('#syncUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#syncGo').click(); } });
$('#syncCopy').addEventListener('click', async () => {
  const link = $('#syncUrlOut').textContent.trim();
  if (!link) return;
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(link);
    else {
      const area = document.createElement('textarea');
      area.value = link;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    syncNotice('Lien copié.', 'ok');
  } catch { syncNotice('Copie impossible. Sélectionne le lien à la main.', 'warn'); }
});
$('#syncExport').addEventListener('click', async () => {
  const btn = $('#syncExport');
  btn.disabled = true;
  btn.textContent = 'Préparation…';
  try {
    let data, missingPhotos = [];
    if (mode === 'server') data = await api('/api/export');
    else ({ data, missingPhotos } = await exportLocal());
    if (!data || !Array.isArray(data.jeux)) throw new Error('Export impossible.');
    downloadBackup(data);
    const result = NATIVE_SHARE ? 'Sauvegarde prête : choisis où l’envoyer.' : `Sauvegarde téléchargée : ${plural(data.jeux.length, 'jeu', 'jeux')}.`;
    const warning = missingPhotos.length ? ` ${plural(missingPhotos.length, 'photo introuvable', 'photos introuvables')} sur cet appareil : elles ne sont pas dans la sauvegarde.` : '';
    syncNotice(result + warning, missingPhotos.length ? 'warn' : 'ok');
  } catch (err) { syncNotice(err.message, 'bad'); }
  finally { btn.disabled = false; btn.textContent = NATIVE_SHARE ? 'Partager un fichier' : 'Exporter un fichier'; }
});
$('#syncShare').addEventListener('click', async () => {
  const pc = mode === 'server' && isLocal;
  if (!pc && !nativeShare) { syncNotice('Le partage par QR n’est pas disponible sur cet appareil.', 'warn'); return; }
  if (!pc) { await sharePhone(); return; }
  const btn = $('#syncShare');
  btn.disabled = true;
  btn.textContent = 'Préparation…';
  try {
    if (!phone.on) { phone = await api('/api/phone/start', { method: 'POST' }); qrFor = ''; paintPhone(); phoneRefresh(); }
    if (!phone.network) throw new Error('Aucun réseau local. Connecte le PC au Wi-Fi puis réessaie.');
    const u = new URL(phone.url);
    u.pathname = '/api/export';
    const link = u.toString();
    renderQr(link);
    syncNotice('QR prêt. Sur l’autre appareil : Synchroniser → Scanner un QR.', 'ok');
  } catch (err) { syncNotice(err.message, 'bad'); }
  finally { btn.disabled = false; btn.textContent = 'Afficher le QR'; }
});

/* ---------- Divers ---------- */
$('#search').addEventListener('input', () => { paintSearchClear(); render(); });
$('#searchClear').addEventListener('click', () => {
  $('#search').value = '';
  paintSearchClear();
  render();
  $('#search').focus();
});
$('#btnFolder').addEventListener('click', () => api('/api/open-folder', { method: 'POST' }).catch((err) => toast(err.message)));
window.addEventListener('hashchange', () => { $('#search').value = ''; paintSearchClear(); render(); window.scrollTo(0, 0); });

form.etat.replaceChildren(...ETATS.map((x) => h('option', { value: x.id, text: x.label })));

document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => {
  const d = $('#' + b.dataset.close);
  if (!d) return;
  if (d === dlg && !confirmCloseForm()) return;
  d.close();
}));
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('toggle', () => {
  document.body.classList.toggle('dialog-open', !!document.querySelector('dialog[open]'));
}));
document.querySelectorAll('[data-sync-tab]').forEach((b) => b.addEventListener('click', () => setSyncTab(b.dataset.syncTab)));
$('#btnQuickAdd').addEventListener('click', () => $('#dlgQuick').showModal());
$('#quickGame').addEventListener('click', () => {
  const name = currentConsole();
  $('#dlgQuick').close();
  openForm(null, name || undefined);
});
$('#quickConsole').addEventListener('click', () => {
  $('#dlgQuick').close();
  $('#formConsole').reset();
  $('#dlgConsole').showModal();
  $('#formConsole').elements['name'].focus();
});

/* ---------- Dock mobile, filtres et options ---------- */
$('#dockSearch').addEventListener('click', () => {
  if (currentConsole()) location.hash = '#/';
  document.querySelector('.bar').scrollIntoView({ block: 'start', behavior: 'smooth' });
  setTimeout(() => $('#search').focus(), 120);
});
$('#dockSync').addEventListener('click', openSync);
$('#dockMore').addEventListener('click', () => $('#dlgMore').showModal());
$('#dockHome').addEventListener('click', () => { $('#search').value = ''; paintSearchClear(); });

$('#btnFormLookup').addEventListener('click', () => lookupTitle(form.titre.value));

$('#filterApply').addEventListener('click', () => {
  filterNotice = $('#filterNotice').checked;
  $('#dlgFilter').close();
  if (filterConsoles.size && currentConsole()) location.hash = '#/';
  else render();
});
$('#filterReset').addEventListener('click', () => { clearFilters(); gameSort = 'titre'; fillFilterDialog(); });
$('#filterNotice').addEventListener('change', updateFilterApply);

document.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => {
  const action = b.dataset.more;
  $('#dlgMore').close();
  if (action === 'new') openForm(null, currentConsole() || undefined);
  else if (action === 'console') { $('#formConsole').reset(); $('#dlgConsole').showModal(); $('#formConsole').elements['name'].focus(); }
  else if (action === 'sync') openSync();
  else if (action === 'music') $('#btnMusic').click();
  else if (action === 'introSound') $('#btnIntroSound').click();
  else if (action === 'phone') $('#btnPhone').click();
  else if (action === 'folder') $('#btnFolder').click();
  else if (action === 'export') $('#syncExport').click();
}));

$('#rawgKey').value = localStorage.getItem('rawgKey') || '';
$('#rawgSave').addEventListener('click', () => {
  const key = $('#rawgKey').value.trim();
  if (key) localStorage.setItem('rawgKey', key); else localStorage.removeItem('rawgKey');
  $('#rawgStatus').textContent = key ? 'Clé enregistrée sur cet appareil.' : 'Clé supprimée.';
});
$('#rawgKey').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#rawgSave').click(); } });

(async () => {
  let d;
  try { d = await initialData(); }
  catch {
    $('#view').replaceChildren(h('div', { class: 'offline' },
      h('h2', { text: 'Catalogue inaccessible' }),
      h('p', { text: 'Impossible d’ouvrir la collection sur cet appareil. Vérifie le stockage disponible, puis relance l’application.' })));
    return;
  }
  if (mode === 'local') await loadLocalPhotos();
  const clean = dedupeGames(d.jeux);
  if (clean.length !== d.jeux.length) {
    d.jeux = clean;
    if (mode === 'local') { localData.games = clean; localSave(localData); }
  }
  games = d.jeux; customConsoles = d.consoles; catalog = d.catalogue; rev = d.rev; isLocal = d.local;
  buildConsoles();
  fillConsoleSelect();
  render();
  if (mode === 'server') {
    if (isLocal) phoneRefresh();
    else {
      $('#btnPhone').hidden = true; $('#btnFolder').hidden = true;
      if (location.search) history.replaceState(null, '', location.pathname + location.hash);
    }
    setInterval(syncTick, 3000);
  } else {
    $('#btnPhone').hidden = true; $('#btnFolder').hidden = true;
    document.body.dataset.offline = '1';
    const foot = $('#footNote');
    if (foot) foot.textContent = 'Mode autonome — tout reste sur cet appareil.';
  }
  const noServer = mode === 'local' || !isLocal;
  document.querySelectorAll('[data-more="phone"],[data-more="folder"]').forEach((b) => { b.hidden = noServer; });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !OFFLINE) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
