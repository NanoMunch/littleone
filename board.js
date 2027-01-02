// The family board: dates, who's doing drop-off and pick-up, jobs, documents and details both parents need.
// It is its own area, reached from the switch at the top of Today. Its items are stored and synced apart from the
// health log (see "family board" in sync.js). The only thing it reads from the log's side is appointments and school places.
import { kvGet, kvSet, kvDel } from './db.js';
import { PUBLIC, BREAKS, TERMS, inBreak } from './holidays.js';
import * as Sync from './sync.js';
import * as Notify from './notify.js';
import { findDates } from './letter.js';
import { DEMO } from './demo.js';
import { cleanAppts, occurrences } from './home.js';
import { placesOn } from './food.js';

let H; // hooks from app.js: profile, myName, syncOn, syncError, cfg, schedule, toast, openSheet, closeSheet, shareFile, openAppt
let items = new Map(); let me = ''; let up = []; let del = []; let checked = false;
let was = {}; let okAt = Date.now(); // was: how things looked before the other parent's latest change, until you tap "Got it"
let area = 'journal'; let tab = 'dates'; let month = false; let q = ''; let openDone = false;
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------------- dates: plain YYYY-MM-DD strings, worked with as whole day numbers
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());
const num = (s) => Date.parse(`${s}T00:00:00Z`) / 864e5;
const str = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const wd = (n) => (n + 3) % 7; // Monday is 0
let sel = today(); let lastDay = sel;
const FMT = new Map(); // making one of these is slow, so each kind is only made once
const fmt = (s, o) => { const k = Object.entries(o).join(); let f = FMT.get(k); if (!f) { f = new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', ...o }); FMT.set(k, f); } return f.format(new Date(`${s}T00:00:00Z`)); };
const long = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });
const short = (s) => `${fmt(s, { weekday: 'short' })} ${fmt(s, { day: 'numeric', month: 'short' })}`;
const t12 = (t) => { if (!t) return ''; const [h, m] = t.split(':'); return `${+h % 12 || 12}${m === '00' ? '' : `:${m}`}${+h < 12 ? 'am' : 'pm'}`; };
const away = (s) => { const n = num(s) - num(today()); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? `${-n} days ago` : `in ${n} days`; };

// ---------------- items
const YMD = /^\d{4}-\d{2}-\d{2}$/; const HM = /^([01]\d|2[0-3]):[0-5]\d$/; const ID = /^[a-z0-9-]{2,60}$/;
const TYPES = ['event', 'task', 'doc', 'person', 'info', 'run', 'school', 'care', 'can', 'hol', 'helper', 'pack', 'bag', 'phone', 'relay'];
const RELAY = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.workers\.dev$/;
const s = (v, n) => String(v ?? '').slice(0, n);
const pid = (v) => (v === '?' || ID.test(v || '') ? v : '');
// One day of something that repeats can be changed by itself. That day gets an item of its own: `of` and `on` say what it stands in for, and `own` lists what's different.
const OWN = ['title', 'start', 'end', 'who', 'place', 'drop', 'pick', 'bring', 'notes'];
const stand = (x) => (ID.test(x.of || '') && YMD.test(x.on || '') && !x.repeat ? { of: x.of, on: x.on, own: OWN.filter((k) => Array.isArray(x.own) && x.own.includes(k)) } : { of: '', on: '', own: [] });
export function cleanItem(x) { const c = tidy(x); if (c && SPLIT[c.t] && !c.deleted) c.f = stamps(x.f, c); return c; }
function tidy(x) {
  if (!x || typeof x !== 'object' || !ID.test(x.id || '') || !TYPES.includes(x.t)) return null;
  const seen = {}; Object.entries(x.seen && typeof x.seen === 'object' ? x.seen : {}).slice(0, 20).forEach(([k, v]) => { if (ID.test(k) && +v > 0) seen[k] = +v; });
  const o = { id: x.id, t: x.t, by: pid(x.by), at: +x.at || 0, updatedAt: +x.updatedAt || 0, seen };
  if (x.deleted) { if (x.t === 'doc') o.file = s(x.file, 40); return { ...o, deleted: true }; }
  if (x.t === 'event') { if (!YMD.test(x.date || '')) return null; Object.assign(o, { title: s(x.title, 120), date: x.date, to: YMD.test(x.to || '') ? x.to : '', start: HM.test(x.start || '') ? x.start : '', end: HM.test(x.end || '') ? x.end : '', who: (Array.isArray(x.who) ? x.who : []).filter((w) => ID.test(w)).slice(0, 12), place: s(x.place, 160), drop: pid(x.drop), pick: pid(x.pick), repeat: ['weekdays', 'weekly', 'fortnightly', 'monthly', 'yearly'].includes(x.repeat) ? x.repeat : '', until: YMD.test(x.until || '') ? x.until : '', skip: [...new Set(Array.isArray(x.skip) ? x.skip : [])].filter((d) => YMD.test(d)).sort().slice(-300), notes: s(x.notes, 2000), bring: s(x.bring, 200), ...stand(x) }); }
  if (x.t === 'task') Object.assign(o, { title: s(x.title, 160), owner: pid(x.owner), due: YMD.test(x.due || '') ? x.due : '', notes: s(x.notes, 2000), done: !!x.done, doneBy: pid(x.doneBy), doneAt: +x.doneAt || 0 });
  if (x.t === 'doc') Object.assign(o, { title: s(x.title, 160), cat: s(x.cat, 40), file: s(x.file, 40), type: s(x.type, 60), ext: s(x.ext, 6).replace(/[^a-z0-9]/g, ''), size: +x.size || 0, event: ID.test(x.event || '') ? x.event : '', notes: s(x.notes, 2000), added: +x.added || 0 });
  if (x.t === 'person') Object.assign(o, { name: s(x.name, 40), kind: x.kind === 'adult' ? 'adult' : 'child', c: Math.abs(Math.round(+x.c) || 0) % 6 });
  if (x.t === 'info') Object.assign(o, { label: s(x.label, 80), value: s(x.value, 600) });
  if (x.t === 'school') {
    const week = {}; [1, 2, 3, 4, 5].forEach((d) => { const w = x.week && x.week[d]; if (w) week[d] = { drop: pid(w.drop), pick: pid(w.pick) }; });
    const sp = {}; (Array.isArray(x.special) ? x.special : []).slice(0, 300).forEach((y) => { if (y && YMD.test(y.date || '')) sp[y.date] = { date: y.date, off: !!y.off, start: HM.test(y.start || '') ? y.start : '', end: HM.test(y.end || '') ? y.end : '', drop: pid(y.drop), pick: pid(y.pick), note: s(y.note, 300) }; });
    Object.assign(o, { title: s(x.title, 80) || 'School', who: (Array.isArray(x.who) ? x.who : []).filter((w) => ID.test(w)).slice(0, 12), from: YMD.test(x.from || '') ? x.from : '', until: YMD.test(x.until || '') ? x.until : '', start: HM.test(x.start || '') ? x.start : '', end: HM.test(x.end || '') ? x.end : '', hols: !!x.hols, week, special: Object.values(sp).filter((y) => y.off || y.start || y.end || y.drop || y.pick || y.note).sort((a, b) => (a.date < b.date ? -1 : 1)) });
  }
  if (x.t === 'care') { if (!YMD.test(x.date || '')) return null; const lv = (v) => (['need', 'asked', 'ok'].includes(v) ? v : ''); const an = (v) => (['wait', 'maybe', 'no', 'yes'].includes(v) ? v : ''); const dy = (v) => (YMD.test(v || '') ? v : ''); Object.assign(o, { date: x.date, p: pid(x.p), l: lv(x.l), pc: an(x.pc), q: pid(x.q), m: lv(x.m), qc: an(x.qc), note: s(x.note, 300), ans: dy(x.ans), know: dy(x.know), why: s(x.why, 200) }); }
  if (x.t === 'can') { if (!YMD.test(x.date || '') || !ID.test(x.w || '')) return null; const dy = (v) => (YMD.test(v || '') ? v : ''); Object.assign(o, { date: x.date, w: x.w, ask: ID.test(x.ask || '') ? x.ask : '', a: ['wait', 'maybe', 'no', 'yes'].includes(x.a) ? x.a : '', l: ['need', 'asked', 'ok'].includes(x.l) ? x.l : '', ans: dy(x.ans), know: dy(x.know), why: s(x.why, 200) }); }
  if (x.t === 'hol') { if (!YMD.test(x.from || '') || !YMD.test(x.to || '')) return null; Object.assign(o, { title: s(x.title, 80), from: x.from, to: x.to }); }
  if (x.t === 'helper') Object.assign(o, { name: s(x.name, 40), phone: s(x.phone, 30).replace(/[^\d+() -]/g, ''), c: Math.abs(Math.round(+x.c) || 0) % 6 });
  if (x.t === 'run') Object.assign(o, { drop: pid(x.drop) });
  if (x.t === 'phone') { if (!/^https:\/\/\S+$/.test(x.ep || '') || !ID.test(x.who || '')) return null; Object.assign(o, { who: x.who, ep: s(x.ep, 1500), k: s(x.k, 120), a: s(x.a, 60), pub: s(x.pub, 120) }); } // where one phone gets its notifications
  if (x.t === 'relay') { if (!RELAY.test(x.url || '')) return null; Object.assign(o, { url: x.url, key: s(x.key, 80), pub: s(x.pub, 120), d: s(x.d, 60) }); } // what hands them on, shared by both parents
  if (x.t === 'pack') { if (!ID.test(x.p || '')) return null; Object.assign(o, { p: x.p, on: YMD.test(x.on || '') ? x.on : '', d: [0, 1, 2, 3, 4, 5].map((k) => s(x.d && x.d[k], 200)) }); } // what to bring to school: d[0] every day, 1 to 5 Monday to Friday. With `on`, extras for that one day
  if (x.t === 'bag') { if (!YMD.test(x.date || '')) return null; const g = Object.entries(x.got && typeof x.got === 'object' ? x.got : {}).filter(([, v]) => Array.isArray(v) && +v[0] > 0).sort().slice(0, 80).map(([k, v]) => [s(k, 280), [+v[0], pid(v[1])]]); Object.assign(o, { date: x.date, got: Object.fromEntries(g) }); } // what's been packed for one day: when, and by whom
  return o;
}
// Dates, jobs, school days and bag lists are made of parts, and `f` has the time each part last changed. So when one parent takes the
// drop-off while the other takes the pick-up, or they change two different days, both count, even if the phones hadn't caught up yet.
const J = JSON.stringify; const or = (v) => v || undefined;
const SPLIT = {
  event: (x) => {
    const has = (k) => !x.of || x.own.includes(k); const p = { day: [x.date, x.to, x.repeat, x.until] }; if (has('start') || has('end')) p.hours = ['start', 'end'].map((k) => (has(k) ? x[k] : null));
    OWN.forEach((k) => { if (k !== 'start' && k !== 'end' && has(k)) p[k] = x[k]; }); x.skip.forEach((d) => { p[`s${d}`] = 1; }); return p;
  },
  task: (x) => ({ title: x.title, owner: x.owner, due: x.due, notes: x.notes, done: [x.done, x.doneBy, x.doneAt] }),
  school: (x) => {
    const p = { title: x.title, who: x.who, span: [x.from, x.until], hours: [x.start, x.end], hols: x.hols }; Object.entries(x.week).forEach(([d, w]) => { p[`w${d}`] = 1; p[`w${d}d`] = or(w.drop); p[`w${d}p`] = or(w.pick); });
    x.special.forEach((y) => { const k = `d${y.date}`; p[k] = y.off || y.start || y.end || y.note ? [y.off, y.start, y.end, y.note] : undefined; p[`${k}d`] = or(y.drop); p[`${k}p`] = or(y.pick); }); return p;
  },
  pack: (x) => Object.fromEntries(x.d.map((v, k) => [`p${k}`, or(v)])),
};
const JOIN = {
  event: (x, p) => {
    const [date, to, repeat, until] = p.day; const o = { ...x, date, to, repeat, until, skip: Object.keys(p).filter((k) => /^s\d/.test(k)).map((k) => k.slice(1)).sort() }; const own = [];
    OWN.forEach((k) => { const v = k === 'start' || k === 'end' ? p.hours && p.hours[k === 'start' ? 0 : 1] : p[k]; if (v !== undefined && v !== null) { o[k] = v; own.push(k); } }); if (x.of) o.own = own; return o;
  },
  task: (x, p) => ({ ...x, title: p.title, owner: p.owner, due: p.due, notes: p.notes, done: p.done[0], doneBy: p.done[1], doneAt: p.done[2] }),
  school: (x, p) => {
    const week = {}; [1, 2, 3, 4, 5].forEach((d) => { if (p[`w${d}`]) week[d] = { drop: p[`w${d}d`] || '', pick: p[`w${d}p`] || '' }; }); const ds = [...new Set(Object.keys(p).filter((k) => /^d\d/.test(k)).map((k) => k.slice(1, 11)))].sort();
    return { ...x, title: p.title, who: p.who, from: p.span[0], until: p.span[1], start: p.hours[0], end: p.hours[1], hols: p.hols, week, special: ds.map((d) => { const [off, start, end, note] = p[`d${d}`] || [false, '', '', '']; return { date: d, off, start, end, drop: p[`d${d}d`] || '', pick: p[`d${d}p`] || '', note }; }) };
  },
  pack: (x, p) => ({ ...x, d: [0, 1, 2, 3, 4, 5].map((k) => p[`p${k}`] || '') }),
};
// `_` is the time for every part that isn't listed. Two phones can make the same single day or the same bag list, so those list every part they have.
function stamps(f, c) {
  const g = f && typeof f === 'object' ? +f._ || 0 : c.of || c.t === 'pack' ? 0 : c.updatedAt; const P = SPLIT[c.t](c); const l = f && typeof f === 'object' ? Object.entries(f) : g ? [] : Object.keys(P).filter((k) => P[k] !== undefined).map((k) => [k, c.updatedAt]);
  return { _: g, ...Object.fromEntries(l.filter(([k, v]) => /^[a-z][a-z\d-]{0,14}$/.test(k) && +v > g).map(([k, v]) => [k, +v]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 900).sort((a, b) => (a[0] < b[0] ? -1 : 1))) };
}
const keysOf = (...l) => [...new Set(l.flatMap((o) => Object.keys(o)))].filter((k) => k !== '_').sort();
// What's different from just before a save counts as changed now. Every other part keeps the time it had.
export function touch(c, o) {
  if (!SPLIT[c.t] || c.deleted) return c; if (!o || o.deleted) return { ...c, f: stamps(null, c) };
  const P = SPLIT[c.t](c); const O = SPLIT[o.t](o); const f = { ...o.f }; keysOf(P, O).forEach((k) => { if (J(P[k]) !== J(O[k])) f[k] = c.updatedAt; }); return { ...c, f: stamps(f, c) };
}
const sameParts = (a, b) => { const A = SPLIT[a.t](a); const B = SPLIT[b.t](b); return keysOf(A, B).every((k) => J(A[k]) === J(B[k])); };
function mergeParts(a, b, seen) {
  const A = SPLIT[a.t](a); const B = SPLIT[b.t](b); const p = {}; const f = { _: Math.max(a.f._, b.f._) }; const top = (x, y) => ((J(x) || '') >= (J(y) || '') ? x : y);
  keysOf(A, B, a.f, b.f).forEach((k) => { const x = a.f[k] || a.f._; const y = b.f[k] || b.f._; const v = x === y ? top(A[k], B[k]) : x > y ? A[k] : B[k]; if (v !== undefined) p[k] = v; f[k] = Math.max(x, y); });
  const w = a.at !== b.at ? (a.at > b.at ? a : b) : a.by >= b.by ? a : b; const o = { ...a, by: w.by, at: w.at, updatedAt: Math.max(a.updatedAt, b.updatedAt), seen }; if (a.of) OWN.forEach((k) => { o[k] = top(a[k], b[k]); }); // who and when, for the news. What a single day copied from the original only matters to older versions
  const c = JOIN[a.t](o, p); return { ...c, f: stamps(f, c) };
}
// The newest change wins, part by part for the kinds above and as a whole for the rest. "Got it" ticks are kept from both sides, so they never lose to an edit elsewhere.
export function mergeItem(a, b) {
  if (!a) return b; let seen = { ...a.seen }; for (const [k, v] of Object.entries(b.seen)) if (!(seen[k] >= v)) seen[k] = v; seen = Object.fromEntries(Object.entries(seen).sort());
  if (SPLIT[a.t] && a.t === b.t && a.f && b.f && (a.of || '') === (b.of || '')) return mergeParts(a, b, seen);
  const strip = (x) => J({ ...x, seen: 0 }); const w = b.updatedAt !== a.updatedAt ? (b.updatedAt > a.updatedAt ? b : a) : strip(b) > strip(a) ? b : a; const out = { ...w, seen };
  if (a.got && b.got) { const g = { ...a.got }; for (const [k, v] of Object.entries(b.got)) if (!g[k] || v[0] > g[k][0] || (v[0] === g[k][0] && v[1] > g[k][1])) g[k] = v; out.got = Object.fromEntries(Object.entries(g).sort()); } // both parents can pack the same bag at once
  return out;
}
// A single changed day keeps only what's different. The rest is read from the original, so a later change to every week still reaches it.
// If the original has been deleted, or no longer falls on that day, there's nothing left to stand in for.
function whole(x) {
  const e = x.of && items.get(x.of); if (!e) return x; if (e.deleted || (x.date === x.on && !falls(e, num(x.on)))) return null;
  const o = { ...x }; OWN.forEach((k) => { if (!x.own.includes(k)) o[k] = e[k]; }); return o;
}
// Each kind's list is worked out once and kept until something changes. Everyone gets their own copy, so sorting one doesn't disturb another.
let lists = {}; const listOf = (t) => { const l = []; items.forEach((x) => { if (x.t !== t || x.deleted) return; const w = x.of ? whole(x) : x; if (w) l.push(w); }); return l; };
const all = (t) => (lists[t] || (lists[t] = listOf(t))).slice();
const get = (id) => { const x = items.get(id); return !x || x.deleted ? null : x.of ? whole(x) : x; };
let standIns = null; const stood = () => standIns || (standIns = new Set([...items.values()].filter((x) => x.of && !x.deleted).map((x) => `${x.of}|${x.on}`)));
// The same app can be open in two windows. Each re-reads what's stored before it writes, and tells the other when it has.
const windows = typeof BroadcastChannel === 'function' ? new BroadcastChannel(DEMO ? 'lo-board-demo' : 'lo-board') : null;
const stale = () => { standIns = null; lists = {}; };
const persist = async () => { stale(); await kvSet('board', [...items.values()]); await kvSet('boardQ', { up, del, was, tell }); if (windows) windows.postMessage(1); };
const reread = async () => { (await kvGet('board') || []).forEach((x) => { const c = cleanItem(x); if (c) items.set(c.id, mergeItem(items.get(c.id), c)); }); stale(); };
const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
let quiet = Promise.resolve(); const save = (list, hold) => { const p = save1(list, hold); quiet = p.catch(() => {}); return p; };
async function save1(list, hold) { await reread(); for (const x of [].concat(list)) { const c0 = cleanItem(x); const c = c0 && touch(c0, items.get(c0.id)); if (c) { note(items.get(c.id), c); items.set(c.id, c.got ? mergeItem(items.get(c.id), c) : c); if (c.by === me) delete was[c.id]; } } await persist(); H.schedule(400); if (hold) setTimeout(draw, hold); else draw(); }
const now = () => Date.now();
// A change always counts as newer than what it changes, even if this phone's clock is a little behind the other one.
const after = (id) => Math.max(now(), ((items.get(id) || {}).updatedAt || 0) + 1);
const fresh = (x) => { const t = after(x.id); return { ...x, by: me, at: t, updatedAt: t, seen: me ? { [me]: t } : {} }; };
export const boardData = () => [...items.values()];
export const hasRelay = () => !!get('relay');
export const forBackup = () => boardData().filter((x) => x.t !== 'phone' && x.t !== 'relay'); // these belong to the phones, not the family's records
// Backups carry the documents themselves, not only the list of them. Any that were never opened on this phone are fetched first.
const ROOM = 30 * 1048576;
export async function packFiles() {
  const docs = all('doc'); const out = []; let size = 0; let missed = 0;
  for (const d of docs) {
    let f = await kvGet(`boardfile:${d.file}`);
    if (!f && H.syncOn()) { try { f = { bytes: await Sync.getDoc(H.cfg(), d.file), type: d.type }; await kvSet(`boardfile:${d.file}`, f); } catch { /* counted below */ } }
    if (!f || size + f.bytes.length > ROOM) { missed++; continue; } size += f.bytes.length; out.push({ file: d.file, type: f.type, data: Sync.toB64(f.bytes) });
  }
  return { files: out, missed };
}
export async function unpackFiles(list) {
  let n = 0; for (const f of Array.isArray(list) ? list : []) {
    const d = f && all('doc').find((x) => x.file === f.file); if (!d || await kvGet(`boardfile:${d.file}`)) continue;
    try { await kvSet(`boardfile:${d.file}`, { bytes: Sync.fromB64(f.data), type: s(f.type, 60) }); if (!up.includes(d.id)) up.push(d.id); n++; } catch { /* one damaged document must not stop the rest */ }
  }
  if (n) await persist(); return n;
}
// An older version on the other phone leaves out what it doesn't know. If it hasn't changed the date since, nothing is lost. If it has, "what to bring" is kept.
function older(r) { const h = r && r.t === 'event' && r.bring === undefined && !r.deleted && items.get(r.id); return h && h.t === 'event' && !h.deleted ? { ...(+r.updatedAt === h.updatedAt ? h : { bring: h.bring }), ...r } : r; }
export async function mergeBoard(list) {
  let n = 0; for (const r of Array.isArray(list) ? list : []) { const c = cleanItem(older(r)); if (!c) continue; const o = items.get(c.id); const m = mergeItem(o, c); if (JSON.stringify(m) !== JSON.stringify(o)) { remember(o, m, c); items.set(c.id, m); n++; if (m.deleted && m.t === 'doc' && m.file) await kvDel(`boardfile:${m.file}`); } }
  if (n) { await persist(); draw(); } return n;
}

// Before the other parent's change or deletion replaces something, keep how it looked, so "New for you" can say what happened.
function remember(o, m, c) {
  if (!me || !o || o.deleted || !['event', 'task', 'doc', 'school'].includes(m.t)) return;
  if (m.by === me || m.updatedAt === o.updatedAt) { // the latest change was made here, but some of theirs came in beside it
    if (c.by !== me && SPLIT[m.t] && !m.deleted && !was[m.id] && !sameParts(o, m)) was[m.id] = { ...(whole(o) || o), also: c.by || '?' }; return;
  }
  o = whole(o) || o; if (!m.deleted && was[m.id] && was[m.id].gone) delete was[m.id];
  if (m.deleted) { if (!(o.t === 'event' && !nextOf(o)) && !(o.t === 'task' && o.done)) was[m.id] = { ...o, gone: m.by || '?' }; } else if (m.at !== o.at && !was[m.id] && !isNew(o)) was[m.id] = o;
}

// Phone numbers, emails and web links inside a detail or a note can be tapped.
const LINKS = /((?:https?:\/\/|www\.)[^\s<>"]*[^\s<>".,;:!?)'\]]|(?:[a-z\d-]+\.)+(?:com|org|net|edu|gov|education|app)(?:\.au)?\b(?:\/[^\s<>"]*[^\s<>".,;:!?)'\]])?)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)|(\+61 ?[2-478](?: ?\d){8}|\(0[2378]\) ?\d{4} ?\d{4}|0[2-478](?: ?\d){8}|1[38]00(?: ?\d){6}|13(?: ?\d){4}|[2-9]\d{3} \d{4})(?![/:.-]?\d)/gi;
function linked(v) {
  const x = String(v || ''); let out = ''; let i = 0;
  for (const m of x.matchAll(LINKS)) {
    if (m[3] && /[\d/:.$-]/.test(x[m.index - 1] || '')) continue; // part of a longer number, a date or an amount
    const to = m[1] ? (/^http/i.test(m[1]) ? m[1] : `https://${m[1]}`) : m[2] ? `mailto:${m[2]}` : `tel:${m[3].replace(/[^\d+]/g, '')}`;
    out += `${esc(x.slice(i, m.index))}<a href="${esc(to)}" ${m[1] ? 'target="_blank" rel="noopener noreferrer"' : ''}>${esc(m[0])}</a>`; i = m.index + m[0].length;
  }
  return out + esc(x.slice(i));
}
const people = () => all('person').sort((a, b) => (a.kind === b.kind ? a.at - b.at || (a.id < b.id ? -1 : 1) : a.kind === 'child' ? -1 : 1));
const adults = () => people().filter((p) => p.kind === 'adult');
const kids = () => people().filter((p) => p.kind === 'child');
const nm = (id) => (id && id === me ? 'You' : get(id)?.name || 'Someone');
const chip = (id) => { const p = get(id); return p ? `<span class="b-chip pc${p.c}">${esc(p.name)}</span>` : ''; };
const beside = (x) => (was[x.id] && !was[x.id].gone && was[x.id].also) || ''; // who made a change that came in beside one of yours
const isNew = (x) => !!me && (!!beside(x) || (x.by !== me && !((x.seen[me] || 0) >= x.at)));
function seenLine(x) {
  if (x.by && x.by !== me) return `<p class="b-soft">From ${esc(nm(x.by))}</p>`;
  const o = adults().filter((p) => p.id !== me); if (!o.length || !me) return '';
  return `<p class="b-soft">${o.map((p) => ((x.seen[p.id] || 0) >= x.at ? `Seen by ${esc(p.name)}` : `${esc(p.name)} hasn't seen this yet`)).join('. ')}</p>`;
}
const got = (x) => (isNew(x) ? `<button type="button" class="b-btn main" data-b="seen" data-i="${x.id}">Got it</button>` : '');

const falls = (e, n) => {
  const a = num(e.date); if (!(n >= a)) return false; if (!e.repeat) return n <= (e.to ? num(e.to) : a);
  if (e.until && n > num(e.until)) return false;
  if (e.repeat === 'weekdays') return wd(n) < 5; if (e.repeat === 'weekly') return (n - a) % 7 === 0; if (e.repeat === 'fortnightly') return (n - a) % 14 === 0;
  if (e.repeat === 'monthly') { const d = str(n); const last = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).getUTCDate(); return +d.slice(8) === Math.min(+e.date.slice(8), last); } // the 31st falls on the last day of shorter months
  return str(n).slice(5) === e.date.slice(5);
};
const occurs = (e, n) => falls(e, n) && !(e.repeat && (e.skip.includes(str(n)) || stood().has(`${e.id}|${str(n)}`)));
// Change one day and leave the rest. That day's item always gets the same id, so two phones doing it at once still make only one.
// The day is also skipped on the original, for versions that don't know about single days. That's kept only a hair newer than it was, so it never beats a real edit from the other phone.
const dayId = (e, d) => `${e.id}-${d}`;
const justDay = (e, d, ch) => [fresh({ ...e, ...ch, id: dayId(e, d), date: ch.date || d, to: '', repeat: '', until: '', skip: [], of: e.id, on: d, own: Object.keys(ch) }), { ...e, skip: [...e.skip, d], updatedAt: e.updatedAt + 1 }];
const asDay = (e, d) => ({ ...e, date: d, to: '', repeat: '', until: '', skip: [] });
const nextOf = (e) => { const t = num(today()); for (let i = 0; i < 370; i++) if (occurs(e, t + i)) return str(t + i); return ''; };
// Appointments kept in the journal show here too, so nothing has to be entered twice.
function appts(from, to) {
  const out = []; const kid = kids().map((k) => k.id).slice(0, 1);
  Object.values(cleanAppts((H.profile().home || {}).appts)).forEach((a) => occurrences(a, from, to).forEach((o) => out.push({ appt: a, id: a.id, title: [a.who, a.what].filter(Boolean).join(': '), date: o.date, start: o.time, end: '', place: a.place, who: kid })));
  return out;
}
// School days: a usual week, plus single days with their own times (shorter starts, days off). A single day always wins.
const swapOnly = (p, y) => !y.off && (y.start || p.start) === p.start && (y.end || p.end) === p.end && !y.note; // same hours, someone else driving
const shut = (d) => !!PUBLIC[d] || inBreak(d); // government schools are closed
export function schoolOn(p, n) {
  const d = str(n); const y = p.special.find((k) => k.date === d); const w = p.week[wd(n) + 1]; const b = { school: p, id: p.id, key: y && !swapOnly(p, y) ? `${p.id}|${d}` : p.id, title: p.title, who: p.who, place: '' };
  const usual = !!w && !!p.from && d >= p.from && !(p.until && d > p.until) && !(p.hols && shut(d));
  if (y && (usual || y.off || y.start || y.end)) return y.off ? { ...b, who: [], start: '', end: '', off: true, note: y.note } : { ...b, start: y.start || p.start, end: y.end || p.end, drop: y.drop || (w && w.drop) || '', pick: y.pick || (w && w.pick) || '', note: y.note, changed: !!((y.start && y.start !== p.start) || (y.end && y.end !== p.end)) };
  return usual ? { ...b, start: p.start, end: p.end, drop: w.drop, pick: w.pick, note: '' } : null;
}
const keyOf = (e) => e.key || (e.of && e.date === e.on && e.own.every((k) => k === 'drop' || k === 'pick') ? e.of : e.id);
const dayList = (n, ap) => [...all('school').map((p) => schoolOn(p, n)).filter(Boolean), ...all('event').filter((e) => occurs(e, n)), ...ap.filter((a) => a.date === str(n))].sort((a, b) => (a.start || '').localeCompare(b.start || ''));

// ---------------- what to bring: a list for each school day, extras for a single day, and whatever a date says to bring. Either parent can tick things off and both see it.
const things = (v) => { const had = new Set(); return String(v || '').split(/[,\n]/).map((k) => k.trim()).filter((k) => k && !had.has(k.toLowerCase()) && had.add(k.toLowerCase())); };
const packs = (p, d) => { const a = get(`pack-${p}`); const o = get(`pack-${p}-${d}`); return things([o && o.d[0], a && a.d[wd(num(d)) + 1], a && a.d[0]].filter(Boolean).join(',')); }; // that day's own things first, since those are the ones that get forgotten
const brings = (e, d) => (e.school ? (e.off ? [] : packs(e.id, d)) : e.to && d !== e.date ? [] : things(e.bring));
function bag(d) {
  const had = new Set(); const g = [];
  dayList(num(d), []).forEach((e) => { const l = brings(e, d).map((n) => [`${e.of || e.id}|${n.toLowerCase()}`, n]).filter(([, n]) => { const k = `${[...e.who].sort()}|${n.toLowerCase()}`; return !had.has(k) && had.add(k); }); if (l.length) g.push([e, l]); });
  return g;
}
const packer = (d, k) => { const x = get(`bag-${d}`); return (x && x.got[k] && x.got[k][1]) || ''; };
const early = () => new Date().getHours() < 12; let am = early();
let shown = ''; let ticked = ''; // shown: the day whose bag is on screen. ticked: the thing just packed, so it moves once
// On today's page it's this morning's bag until midday, then tomorrow's. On any day still to come, it's that day's.
const bagDay = () => { const t = today(); const d = sel !== t ? (sel > t ? sel : '') : early() && bag(t).length ? t : str(num(t) + 1); return d && bag(d).length ? d : ''; };
const bagLine = (e, day) => { const l = day === shown ? [] : brings(e, day); return l.length ? `<p>Bring: ${esc(l.join(', '))}</p>` : ''; };
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7"/></svg>';
function bagBox(d) {
  if (!d) return ''; const g = bag(d); const l = g.flatMap((x) => x[1]); const by = l.map(([k]) => packer(d, k)); const n = by.filter(Boolean).length; const full = n === l.length; const t = num(d) - num(today());
  const names = [...new Set(by.filter(Boolean))].map((i) => (i === me ? 'you' : esc(nm(i)))).join(' and '); const kid = kids()[0];
  return `<div class="b-box b-bag ${kid ? `mc${kid.c}` : ''} ${full ? 'full' : ''}"><div class="b-row sp"><h2>${t === 0 ? "Today's" : t === 1 ? "Tomorrow's" : `${fmt(d, { weekday: 'long' })}'s`} bag</h2>${n ? `<span class="b-soft">${full ? `Packed by ${names}` : `${n} of ${l.length} packed`}</span>` : ''}</div>${g.map(([e, m]) => `<div>${g.length > 1 || !e.school ? `<p class="b-soft">${esc(e.title)}${e.start ? `, ${t12(e.start)}` : ''}</p>` : ''}<div class="b-things">${m.map(([k, x]) => { const w = packer(d, k); return `<button type="button" class="b-thing ${w ? `on ${get(w) ? `mc${get(w).c}` : ''}` : ''} ${ticked === k ? 'just' : ''}" role="checkbox" aria-checked="${!!w}" ${w ? `aria-label="${esc(x)}, packed by ${esc(nm(w))}"` : ''} data-b="pack" data-d="${d}" data-k="${esc(k)}"><i>${TICK}</i>${esc(x[0].toUpperCase() + x.slice(1))}</button>`; }).join('')}</div>${e.school ? btn('packlist', 'Change the list', `data-i="${e.id}"`, 'txt') : ''}</div>`).join('')}</div>`;
}
// ---------------- holiday care: who has each weekday when there's no school, and whether their leave is sorted.
// Each day is its own item, so both parents can fill in different days at the same time without losing anything.
let brk = ''; let picked = new Set(); let just = new Set(); let opening = false; // just: days that have only now changed, so they fill in once
const LEAVE = { need: 'Need to ask', asked: 'Asked', ok: 'Approved' };
const here = (w) => w === '?' || !!get(w); // someone who has since been deleted can't be looking after anyone
const careOf = (d) => { const c = get(`care-${d}`); if (!c || !(here(c.p) || here(c.q))) return null; return here(c.p) && (!c.q || here(c.q)) ? c : { ...c, p: here(c.p) ? c.p : '?', q: c.q && !here(c.q) ? '?' : c.q }; };
// A day given to the other parent is only a request until that person answers it on their own phone.
const isAdult = (i) => { const p = get(i); return !!p && p.t === 'person' && p.kind === 'adult'; };
const answer = (c, k) => { const w = c[k]; if (!w || w === '?') return 'none'; return isAdult(w) ? c[`${k}c`] || (c.by === w ? 'yes' : 'wait') : 'yes'; };
const halves = (c) => (c ? (c.q ? ['p', 'q'] : ['p']) : []);
const covered = (c) => !!c && halves(c).every((k) => answer(c, k) === 'yes');
const pending = (c) => !!c && !covered(c) && halves(c).every((k) => ['yes', 'wait', 'maybe'].includes(answer(c, k)));
const mine = (c) => halves(c).filter((k) => c[k] === me && ['wait', 'maybe'].includes(answer(c, k)));
// People who might be able to have a day that's still to decide. Each is an item of its own, so everyone can answer at once.
const cans = (d) => all('can').filter((x) => x.date === d && get(x.w)).sort((a, b) => a.w.localeCompare(b.w));
const undecided = (d) => { const c = careOf(d); return !!c && c.p === '?' && !c.q && cans(d).length > 0; };
const choosing = (d) => undecided(d) && cans(d).some((x) => x.a !== 'no'); // if everyone has said no, it's a gap again
const says = (x) => (x.t === 'can' ? [x.a] : mine(x).map((k) => answer(x, k)));
const asks = () => [...all('care').filter((c) => c.date >= today() && mine(c).length), ...all('can').filter((x) => (x.w === me || x.ask === me) && x.date >= today() && undecided(x.date) && (x.a === 'wait' || (x.a === 'maybe' && x.know)))].sort((a, b) => (a.date < b.date ? -1 : 1));
const due = (x) => says(x).some((a) => a === 'wait' || !x.know || x.know <= today()); // "not sure yet" goes quiet until the day they said they'd know
// Days in a break where one person still owes an answer.
const owes = (b, id) => b.days.filter((d) => d >= today()).flatMap((d) => { const c = careOf(d); if (undecided(d)) return cans(d).filter((x) => (x.w === id || x.ask === id) && ['wait', 'maybe'].includes(x.a)); return c && halves(c).some((k) => c[k] === id && ['wait', 'maybe'].includes(answer(c, k))) ? [c] : []; });
const span = (a, b) => { const l = []; for (let n = num(a); n <= num(b) && l.length < 200; n++) if (wd(n) < 5) l.push(str(n)); return l; };
export function breaks() {
  const own = Object.fromEntries(all('hol').map((h) => [h.id, h])); const plans = all('school').filter((x) => x.from); const l = [];
  for (const [k, title, from, to] of BREAKS) {
    const o = own[`hol-${k}`]; if (o || num(from) - num(today()) > 370) continue; let end = to; // a year ahead is plenty to choose from
    // A later start for this child stretches the summer break to the day before their first day.
    if (k === 'summer26' && plans.length) for (let n = num(to) + 1; n < num(to) + 40; n++) { const y = plans.map((x) => schoolOn(x, n)).find((z) => z && !z.off); if (y) { end = str(n - 1); break; } }
    l.push({ id: `hol-${k}`, title, from, to: end, days: span(from, end) });
  }
  Object.values(own).forEach((h) => l.push({ ...h, days: span(h.from, h.to) }));
  const had = new Set(l.flatMap((b) => b.days)); const sp = [...new Set(plans.flatMap((x) => x.special.filter((y) => wd(num(y.date)) < 5 && (y.off || (y.end && y.end < x.end) || (y.start && y.start > x.start))).map((y) => y.date)))].filter((d) => !had.has(d) && num(d) > num(today()) - 7).sort();
  if (sp.length) l.push({ id: 'short', title: 'Shorter school days', from: sp[0], to: sp[sp.length - 1], days: sp });
  return l.filter((b) => b.days.length && b.to >= today()).sort((a, b) => (a.from < b.from ? -1 : 1));
}
const live = (b) => b.days.filter((d) => d >= today() && !PUBLIC[d]);
const gaps = (b) => live(b).filter((d) => { const c = careOf(d); return !covered(c) && !pending(c) && !choosing(d); });
const choices = (b) => live(b).filter(choosing);
const waits = (b) => live(b).filter((d) => pending(careOf(d)));
// One person's leave days in a break: [{ d, st, w }], w being 1 or half a day.
function leaveOf(b, id) {
  return b.days.filter((d) => d >= today()).flatMap((d) => { const c = careOf(d); if (!c) return []; const a = c.p === id && c.l; const z = c.q === id && c.m; if (!a && !z) return []; if (!c.q) return [{ d, st: a, w: 1 }]; if (a && z) return [{ d, st: a === z ? a : [a, z].includes('need') ? 'need' : 'asked', w: 1 }]; return [{ d, st: a || z, w: 0.5, part: a ? 'morning' : 'afternoon' }]; });
}
const days = (n) => `${n} ${n === 1 || n === 0.5 ? 'day' : 'days'}`;
const total = (l) => l.reduce((t, x) => t + x.w, 0);
function ranges(l) {
  const out = []; l.forEach((x) => { const p = out[out.length - 1]; let n = p ? num(p.b) + 1 : 0; while (p && (wd(n) > 4 || PUBLIC[str(n)])) n++; if (p && x.w === 1 && p.w === 1 && str(n) === x.d) p.b = x.d; else out.push({ a: x.d, b: x.d, w: x.w, part: x.part }); });
  return out.map((x) => (x.a === x.b ? `${short(x.a)}${x.part ? ` (${x.part})` : ''}` : `${short(x.a)} to ${short(x.b)}`));
}
const SAYS = { wait: 'not confirmed yet', maybe: 'not sure yet', no: "can't do it" };
const careWho = (c) => { const one = (k, l) => { const i = c[k]; const a = answer(c, k); return a === 'none' ? 'still to decide' : `${esc(nm(i))}${a !== 'yes' ? `, ${SAYS[a]}` : l ? `, ${LEFT[l].toLowerCase()}` : ''}`; }; return c.q ? `Morning: ${one('p', c.l)}. Afternoon: ${one('q', c.m)}` : one('p', c.l); };
const askNote = (c) => { const k = halves(c); const a = k.map((x) => answer(c, x)); return `${a.includes('maybe') && c.know ? `<p class="${c.know < today() ? 'b-warn' : 'b-soft'}">Will know by ${short(c.know)}</p>` : ''}${a.includes('wait') && c.ans ? `<p class="${c.ans < today() ? 'b-warn' : 'b-soft'}">Answer needed by ${short(c.ans)}</p>` : ''}${c.why && a.some((x) => x !== 'wait') ? `<p class="b-pre">“${esc(c.why)}”</p>` : ''}`; };
const call = (c) => halves(c).map((k) => get(c[k])).filter((h) => h && h.phone).map((h) => `<p><a href="tel:${esc(h.phone.replace(/[^\d+]/g, ''))}">Call ${esc(h.name)}, ${esc(h.phone)}</a></p>`).join('');
// The open questions for one parent, by who they're about: themselves first, then anyone they're checking with.
const about = (x) => (x.t === 'can' ? x.w : '');
function byWho(l, id) { const g = {}; l.forEach((x) => { const w = about(x) === id || x.t === 'care' ? '' : about(x); (g[w] = g[w] || []).push(x); }); return Object.entries(g).sort((a, b) => (a[0] === '' ? -1 : b[0] === '' ? 1 : a[0].localeCompare(b[0]))); }
const kidNames = () => kids().map((k) => k.name).join(' and ') || 'the kids';
const half = (c) => (c.t === 'care' && c.q && mine(c).length === 1 ? (mine(c)[0] === 'p' ? 'morning' : 'afternoon') : '');
const when = (l) => ranges(l.map((c) => ({ d: c.date, w: half(c) ? 0.5 : 1, part: half(c) })));
function askBox() {
  const l = asks(); if (!l.length) return ''; const f = [...new Set(l.map((c) => c.by).filter((x) => x && x !== me))]; const by = l.map((c) => c.ans).filter(Boolean).sort()[0]; const quiet = !l.some(due); const g = byWho(l, me);
  return `<div class="b-box ${quiet ? '' : 'b-ask'}">${quiet ? "<h2>You said you'd let them know</h2>" : ''}${g.map(([w, x]) => `<div>${quiet ? `<b>${w ? esc(nm(w)) : 'You'}</b>` : `<h2>Can ${w ? esc(nm(w)) : 'you'} have ${esc(kidNames())} on ${x.length === 1 ? 'this day' : 'these days'}?</h2>`}<p>${when(x).join('<br>')}</p>${w && !quiet ? `<p class="b-soft">Please check with ${esc(nm(w))}.${get(w).phone ? ` <a href="tel:${esc(get(w).phone.replace(/[^\d+]/g, ''))}">Call ${esc(get(w).phone)}</a>` : ''}</p>` : ''}</div>`).join('')}<p class="b-soft">${f.length ? `Asked by ${f.map((x) => esc(nm(x))).join(' and ')}. ` : ''}${by && by >= today() ? `Please answer by ${short(by)}.` : ''}</p>${by && by < today() ? `<p class="b-warn">An answer was needed by ${short(by)}.</p>` : ''}${btn('answer', quiet ? 'Update your answer' : 'Answer', '', 'main')}</div>`;
}
function answerForm() {
  const g = byWho(asks(), me); if (!g.length) return; const n = (i) => (i ? String(i) : '');
  const sec = ([w, l], i) => { const N = w ? nm(w) : ''; return `<div class="b-q" data-q="${i}"><h3 class="b-h">Can ${w ? esc(N) : 'you'} have ${esc(kidNames())}?</h3><fieldset class="b-fs"><legend class="label">Days this answer is for</legend>${l.map((c) => `<label class="b-ck b-full"><input type="checkbox" data-day="${c.date}" checked>${short(c.date)}${half(c) ? ` (${half(c)})` : ''}</label>`).join('')}</fieldset>${l.length > 1 ? '<p class="hint">Untick any days with a different answer and do them next.</p>' : ''}
  ${pickr(`ba-a${n(i)}`, w ? `${esc(N)}'s answer` : 'Your answer', [['', g.length > 1 ? 'Answer later' : 'Choose one'], ['yes', w ? 'Yes, they can' : 'Yes, I can'], ['maybe', w ? "Don't know yet" : "I'm not sure yet"], ['no', w ? "No, they can't" : "No, I can't"]], '')}${w ? '' : `<div data-on="yes" hidden>${pickr(`ba-leave${n(i)}`, 'Leave from work', [['need', 'Need to ask'], ['asked', 'Asked, waiting to hear'], ['ok', 'Approved'], ['', "Doesn't need leave"]], 'need')}</div>`}<div data-on="maybe" hidden>${fld(`ba-know${n(i)}`, 'When will you know?', '', 'date', `min="${today()}"`)}</div><div data-on="maybe no" hidden>${fld(`ba-why${n(i)}`, 'Anything to add?', '', 'text', w ? '' : 'placeholder="Waiting on the January roster"')}</div></div>`; };
  H.openSheet('Holiday care', `${g.map(sec).join('')}<p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save">Send ${g.length > 1 ? 'answers' : 'answer'}</button></div>`, { full: true, onMount: (b) => {
    b.onchange = (ev) => { if (!/^ba-a\d*$/.test(ev.target.id)) return; ev.target.closest('.b-q').querySelectorAll('[data-on]').forEach((e) => { e.hidden = !ev.target.value || !e.dataset.on.split(' ').includes(ev.target.value); }); };
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f="save"]'); if (!x || x.disabled) return; const out = []; let bad = ''; let any = false; const live1 = byWho(asks(), me);
      g.forEach(([w], i) => {
        const a = $(`ba-a${n(i)}`).value; if (!a || bad) return; any = true; const ds = [...b.querySelectorAll(`[data-q="${i}"] [data-day]:checked`)].map((e) => e.dataset.day); const know = $(`ba-know${n(i)}`).value; const who1 = w ? `${nm(w)}: ` : '';
        bad = !ds.length ? `${who1}Tick at least one day.` : a === 'maybe' && !know ? `${who1}Choose a day you'll know by.` : a === 'maybe' && know < today() ? `${who1}Choose today or later.` : ''; if (bad) return;
        const leave = w ? '' : $(`ba-leave${n(i)}`).value; const more = { know: a === 'maybe' ? know : '', why: a === 'yes' ? '' : $(`ba-why${n(i)}`).value.trim() };
        ((live1.find((z) => z[0] === w) || [0, []])[1]).filter((c) => ds.includes(c.date)).forEach((c) => { const o = { ...c, ...more }; if (c.t === 'can') { o.a = a; o.l = a === 'yes' ? leave : ''; } else mine(c).forEach((k) => { o[`${k}c`] = a; o[k === 'p' ? 'l' : 'm'] = a === 'yes' ? leave : ''; }); out.push(fresh(o)); });
      });
      if (!any) bad = 'Choose an answer.'; if (bad) { $('bf-err').textContent = bad; return; }
      x.disabled = true; await save(out); H.closeSheet(); H.toast(asks().some(due) ? 'Answer saved. A few still to go' : 'Answer saved');
    };
  } });
}
const MIGHT = { yes: 'can do it', maybe: 'not sure yet', no: "can't", wait: 'waiting on an answer', '': 'not asked yet' }; const MINE = { yes: 'You can do it', maybe: "You're not sure yet", no: "You can't", wait: "You haven't answered yet", '': "You haven't answered yet" };
// Everyone who might have a day (or a run of days with the same people and answers), each with a button to settle it.
function choiceList(ds) {
  const g = []; ds.forEach((d) => { const l = cans(d); const key = l.map((x) => [x.w, x.a, x.know, x.why].join()).join(';'); const had = g.find((x) => x.key === key); if (had) had.ds.push(d); else g.push({ key, ds: [d], l }); });
  return g.map((x) => `<div class="b-box b-choose"><h3>${ranges(x.ds.map((d) => ({ d, w: 1 }))).join('<br>')}</h3><p class="b-soft">${x.l.length} ${x.l.length === 1 ? 'person' : 'people'} to decide between</p>${x.l.map((c) => { const helper = !isAdult(c.w); const at = `data-i="${c.w}" data-d="${x.ds.join(' ')}"`; return `<div class="b-lv"><div>${chip(c.w)}${helper ? `<select class="select" data-might="${c.w}" data-d="${x.ds.join(' ')}" aria-label="Has ${esc(nm(c.w))} answered?">${[['', 'Not asked yet'], ['wait', 'Asked'], ['yes', 'Can do it'], ['maybe', 'Not sure yet'], ['no', "Can't"]].map(([k, n]) => `<option value="${k}" ${k === c.a ? 'selected' : ''}>${n}</option>`).join('')}</select>${c.ask && ['wait', 'maybe'].includes(c.a) ? `<p class="b-soft">${c.ask === me ? 'You are' : `${esc(nm(c.ask))} is`} checking with them${c.a === 'maybe' && c.know ? `, will know by ${short(c.know)}` : ''}</p>` : ''}` : `<p class="${c.a === 'no' ? 'b-warn' : ''}">${c.w === me ? MINE[c.a] : MIGHT[c.a][0].toUpperCase() + MIGHT[c.a].slice(1)}${c.a === 'maybe' && c.know ? `, will know by ${short(c.know)}` : ''}</p>`}${c.why ? `<p class="b-soft">“${esc(c.why)}”</p>` : ''}</div>${c.a === 'no' ? '' : btn('choose', c.w === me ? 'Choose me' : `Choose ${esc(nm(c.w))}`, at, c.a === 'yes' ? 'main' : '')}</div>`; }).join('')}${btn('careday', 'Change who might', `data-d="${x.ds.join(' ')}"`, 'txt')}</div>`).join('');
}
const LEFT = { need: 'Leave still to ask for', asked: 'Leave asked for', ok: 'Leave approved' };
const hand = (w, a, top, line, sub) => { const p = w && w !== '?' ? get(w) : null; return `<div class="b-hand ${p ? `pc${p.c}${a === 'yes' ? '' : ' wait'}` : 'open'}"><span>${top}</span><b>${line}</b>${sub ? `<span>${sub}</span>` : ''}</div>`; };
const hands = (say, l) => `<h3 class="sr-only">${say}</h3><div class="b-hands" aria-hidden="true">${l.join('')}</div>`; // the sentence is for screen readers, the blocks for everyone else
function careHands(b, c) {
  if (!c) return hands('Nobody down for care yet', [hand('', '', esc(b.title), `Nobody has ${esc(kidNames())} yet`)]);
  return hands(careWho(c), halves(c).map((k, i) => { const a = answer(c, k); const lv = c[k === 'p' ? 'l' : 'm']; const w = c[k]; const top = c.q ? (i ? 'Afternoon' : 'Morning') : esc(b.title);
    const K = esc(kidNames()); const N = esc(nm(w)); const I = w === me;
    if (a === 'none' || a === 'no') return hand('?', '', top, a === 'none' ? 'Still to decide' : `${I ? 'You' : N} can't have ${K}`, a === 'no' ? 'Someone else is needed' : ''); // only a yes is stated as a fact
    return hand(w, a, top, a === 'yes' ? `${I ? 'You have' : `${N} has`} ${K}` : a === 'wait' ? (I ? `Can you have ${K}?` : `Waiting on ${N}`) : I ? "You weren't sure yet" : `${N} isn't sure yet`, a === 'yes' ? LEFT[lv] || '' : 'Not confirmed yet'); }));
}
const schoolHands = (e, day) => {
  const one = (k, at) => { const id = e[k]; if (!id) return ''; const p = id !== '?' && get(id); const past = day < today(); const tag = past ? 'div' : 'button'; return `<${tag} ${past ? '' : `type="button" data-b="who" ${which(e, k, day)}`} class="b-hand ${p ? `pc${p.c}` : 'open'}"><span>${LIFT[k]}${at ? ` ${t12(at)}` : ''}</span><b>${p ? esc(nm(id)) : 'Still to decide'}</b>${past ? '' : `${CARET}<span class="sr-only">Change</span>`}</${tag}>`; };
  return e.drop || e.pick ? `<div class="b-hands">${one('drop', e.start)}${one('pick', e.end)}</div>` : '';
};
function careLine(d) {
  const b = breaks().find((x) => x.days.includes(d)); if (!b || d < today()) return ''; const c = careOf(d); if (!c && PUBLIC[d]) return '';
  if (undecided(d)) return `<h3 class="${choosing(d) ? '' : 'b-warn'}">${choosing(d) ? 'Care is still to decide' : 'Nobody can have this day yet'}</h3>${choiceList([d])}${btn('care', 'See the whole break', `data-i="${b.id}"`, 'txt')}`;
  return `<div class="b-day">${careHands(b, c)}${c ? askNote(c) + call(c) : ''}${c && c.note ? `<p class="b-pre">${esc(c.note)}</p>` : ''}<div class="b-row">${btn('careday', c ? 'Change' : 'Set care', `data-d="${d}"`, c && !halves(c).some((k) => ['none', 'no'].includes(answer(c, k))) ? 'txt' : 'box')}${btn('care', 'See the whole break', `data-i="${b.id}"`, 'txt')}</div></div>`;
}
// The whole break in one line: a square for each weekday still to come, in the colour of whoever has it. The sentence is there for screen readers.
function tally(b) {
  const l = live(b); const w = waits(b).length; const c = choices(b).length; const g = gaps(b).length; const ok = l.length - w - c - g; const mon = (d) => num(d) - wd(num(d));
  const said = l.length ? (g || w || c ? `${ok} of ${l.length} ${l.length === 1 ? 'weekday' : 'weekdays'} confirmed.${w ? ` ${w} waiting on an answer.` : ''}${c ? ` ${c} to decide between people.` : ''}${g ? ` ${g} still ${g === 1 ? 'needs' : 'need'} care.` : ''}` : l.length === 1 ? 'This day is covered.' : `All ${l.length} weekdays covered.`) : 'Only public holidays left.';
  if (l.length < 2) return `<p ${g ? 'class="b-warn"' : ''}>${said}</p>`;
  const part = (x, k) => { const a = answer(x, k); const p = get(x[k]); return p && ['yes', 'wait', 'maybe'].includes(a) ? `pc${p.c}${a === 'yes' ? '' : ' wait'}` : 'gap'; };
  const sq = l.map((d, i) => { const x = careOf(d); return `<i ${i && mon(d) !== mon(l[i - 1]) ? 'class="b-mon"' : ''}>${(choosing(d) ? ['dec'] : x ? halves(x).map((k) => part(x, k)) : ['gap']).map((k) => `<u class="${k}"></u>`).join('')}</i>`; }).join('');
  const key = [[ok, 'on', 'confirmed'], [w, 'wait', 'waiting'], [c, 'dec', 'to decide'], [g, 'gap', g === 1 ? 'needs care' : 'need care']].filter((x) => x[0]).map(([n, k, t]) => `<span><u class="${k}"></u>${n} ${t}</span>`).join('');
  return `<p class="sr-only">${said}</p><div class="b-strip ${g || w || c ? '' : `all ${just.size ? 'just' : ''}`}" aria-hidden="true">${sq}</div>${g || w || c ? `<div class="b-key" aria-hidden="true">${key}</div>` : `<p class="b-all" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.500 4.500 4.500L19 7"/></svg>${said}</p>`}`;
}
function careBox() {
  const b = breaks()[0]; if (!b) return ''; const w = adults().map((p) => [p, leaveOf(b, p.id).filter((x) => x.st !== 'ok')]).filter((x) => x[1].length);
  return `<div class="b-box"><h2>${esc(b.title)}</h2>${tally(b)}${adults().filter((p) => p.id !== me).map((p) => { const L = owes(b, p.id); if (!L.length) return ''; const by = L.map((c) => c.ans).filter(Boolean).sort()[0]; return `<p class="${by && by < today() ? 'b-warn' : ''}">Waiting on ${esc(p.name)} for ${days(new Set(L.map((c) => c.date)).size)}${by ? (by < today() ? `. An answer was needed by ${short(by)}` : `, due by ${short(by)}`) : ''}</p>`; }).join('')}${w.map(([p, l]) => `<p>${esc(p.id === me ? 'You have' : `${p.name} has`)} ${days(total(l))} of leave to confirm</p>`).join('')}${btn('care', 'Plan holiday care', `data-i="${b.id}"`, 'main')}</div>`;
}
function drawCare() {
  const l = breaks(); const b = l.find((x) => x.id === brk) || l[0];
  put('b-top', `<div class="b-row sp"><h2>Holiday care</h2>${btn('back', 'Back to dates')}</div>${l.length > 1 ? `<div class="b-brk">${l.map((x) => `<button type="button" class="b-btn" data-b="care" data-i="${x.id}" aria-pressed="${b.id === x.id}">${esc(x.title)}</button>`).join('')}</div>` : ''}`);
  if (!b) { put('b-body', `<div class="b-box"><h2>No breaks coming up</h2><p>Add school holidays or a pupil-free day to plan who has care.</p>${btn('new', 'Add a break', 'data-t="hol"', 'main')}</div>`); return; }
  const wk = {}; b.days.forEach((d) => { const m = str(num(d) - wd(num(d))); (wk[m] = wk[m] || []).push(d); });
  const nmS = (i) => (i === '?' || !i ? '?' : esc(get(i)?.name || 'Someone')); const mk = (x) => (x ? `<small>${{ need: 'Ask leave', asked: 'Asked', ok: 'Leave ✓' }[x]}</small>` : ''); const tag = (c) => { const a = halves(c).map((k) => answer(c, k)); return a.includes('no') ? "<small class=\"b-warn\">Can't</small>" : a.includes('maybe') ? '<small>Not sure</small>' : a.includes('wait') ? '<small>Waiting</small>' : mk(c.l || c.m); }; const wc = (c, k) => (['wait', 'maybe', 'no'].includes(answer(c, k)) ? ' wait' : '');
  const plans = all('school'); const extra = (d) => { const y = plans.map((p) => schoolOn(p, num(d))).find(Boolean); return y ? `<small>${y.off ? 'No school' : `${t12(y.start)}-${t12(y.end)}`}</small>` : ''; };
  const cell = (d) => {
    const c = careOf(d); const past = d < today(); const ph = PUBLIC[d]; const on = picked.has(d); const col = (i) => (get(i) ? `pc${get(i).c}` : 'none');
    const might = undecided(d) ? cans(d) : []; const sign = { yes: ' ✓', maybe: ' ?', wait: ' …', no: '', '': '' };
    const inner = might.length ? `<small class="b-dec">${choosing(d) ? 'Decide' : 'No one yet'}</small>${might.slice(0, 4).map((x) => `<b class="might mc${get(x.w).c} ${x.a}">${esc(get(x.w).name)}${sign[x.a]}</b>`).join('')}${might.length > 4 ? `<small>+${might.length - 4} more</small>` : ''}` : c ? (c.q ? `<b class="${col(c.p)}${wc(c, 'p')}">${nmS(c.p)}</b><b class="${col(c.q)}${wc(c, 'q')}">${nmS(c.q)}</b>${tag(c)}` : `<b class="${col(c.p)}${wc(c, 'p')}">${nmS(c.p)}</b>${tag(c)}`) : ph ? '<small>Public holiday</small>' : past ? '' : '<small class="b-warn">Nobody yet</small>';
    return `<button type="button" data-b="cday" data-d="${d}" aria-pressed="${on}" ${past ? 'disabled' : ''} class="${might.length ? 'dec' : ''} ${just.has(d) ? 'just' : ''}" aria-label="${long(d)}: ${might.length ? `to decide between ${might.map((x) => `${esc(get(x.w).name)}, ${MIGHT[x.a]}`).join('; ')}` : c ? careWho(c) : ph || (past ? 'past' : 'no care yet')}"><i>${fmt(d, { weekday: 'short' })}</i><span>${+d.slice(8)}</span>${inner}${extra(d)}</button>`;
  };
  const mon = (a, z) => (a.slice(5, 7) === z.slice(5, 7) ? `${+a.slice(8)} to ${fmt(z, { day: 'numeric', month: 'long' })}` : `${fmt(a, { day: 'numeric', month: 'short' })} to ${fmt(z, { day: 'numeric', month: 'short' })}`);
  const ask = adults().filter((p) => p.id !== me).map((p) => { const L = owes(b, p.id); if (!L.length) return ''; const by = L.map((c) => c.ans).filter(Boolean).sort()[0]; const kn = L.map((c) => c.know).filter(Boolean).sort(); return `<div class="b-box"><div class="b-row sp">${chip(p.id)}<b>${days(new Set(L.map((c) => c.date)).size)} not confirmed</b></div>${byWho(L, p.id).map(([w, x]) => `<p>${w ? `<b>Checking with ${esc(nm(w))}</b><br>` : ''}${ranges(x.map((c) => ({ d: c.date, w: 1 }))).join('<br>')}</p>`).join('')}${by ? `<p class="${by < today() ? 'b-warn' : 'b-soft'}">Answer needed by ${short(by)}</p>` : ''}${kn.length ? `<p class="b-soft">Said they'll know by ${short(kn[kn.length - 1])}</p>` : ''}${btn('remind', SHARE ? 'Send a reminder' : 'Copy a reminder to send', `data-i="${p.id}"`)}</div>`; }).join('');
  const ch = choices(b); const leave = adults().map((p) => { const L = leaveOf(b, p.id); if (!L.length) return ''; const grp = (k, a, t) => { const m = L.filter((x) => x.st === k); return m.length ? `<div class="b-lv"><p><b>${LEAVE[k]}, ${days(total(m))}</b><br>${ranges(m).join('<br>')}</p>${a ? btn('lv', t, `data-i="${p.id}" data-k="${k}"`) : ''}</div>` : ''; };
    return `<div class="b-box"><div class="b-row sp">${chip(p.id)}<b>${days(total(L))} of leave</b></div>${grp('need', p.id === me, 'Mark as asked')}${grp('asked', p.id === me, 'Mark as approved')}${grp('ok')}${btn('lvshare', SHARE ? 'Send leave dates' : 'Copy leave dates', `data-i="${p.id}"`, 'txt')}</div>`; }).join('');
  put('b-body', `${askBox()}<div><h2>${esc(b.title)}</h2><p class="b-soft">${b.from === b.to ? short(b.from) : `${short(b.from)} to ${short(b.to)}`}</p></div>${tally(b)}
  <p class="b-soft">Tap the days you want, then set who has them.</p>
  ${Object.entries(wk).filter(([m]) => num(m) + 4 >= num(today())).map(([m, l2]) => { const free = l2.filter((d) => d >= today() && !PUBLIC[d]); return `<div class="b-week"><div class="b-row sp"><b>${mon(m, str(num(m) + 4))}</b>${free.length > 1 ? btn('cweek', free.every((d) => picked.has(d)) ? 'Clear week' : 'Select week', `data-d="${m}"`, 'txt') : ''}</div><div class="b-cells">${[0, 1, 2, 3, 4].map((i) => { const d = str(num(m) + i); return l2.includes(d) ? cell(d) : '<span class="nil"></span>'; }).join('')}</div></div>`; }).join('')}
  ${picked.size ? `<div class="b-bar"><b>${days(picked.size)}</b><span class="b-row">${btn('cset', "Who's got them?", '', 'main')}${btn('cclear', 'Clear')}</span></div>` : ''}
  ${ch.length ? `<h2>Still to decide</h2>${choiceList(ch)}` : ''}${ask ? `<h2>Waiting on an answer</h2>${ask}` : ''}${leave ? `<h2>Leave from work</h2>${leave}` : ''}
  <div class="b-row">${b.id === 'short' ? '' : btn('holedit', 'Change these dates', `data-i="${b.id}"`)}${btn('new', 'Add a break or day off', 'data-t="hol"')}${btn('week', 'Send someone their days', 'data-k="care"')}</div><p class="b-soft">Holidays are the Victorian government school dates. Shorter days come from School days in the Family tab.</p>`);
}
function careForm(list) {
  const old = list.map((d) => careOf(d) || {}); const same = (k) => (old.every((x) => (x[k] || '') === (old[0][k] || '')) ? old[0][k] || '' : ''); const v = { p: same('p'), l: same('l'), q: same('q'), m: same('m'), note: same('note') };
  const opts = [['', 'Nobody yet'], ...adults().map((p) => [p.id, p.name]), ...all('helper').map((h) => [h.id, h.name]), ['?', 'Still to decide: a few people might'], ['+', 'Someone else, or a program…']];
  const had = new Set(list.flatMap((d) => cans(d).map((x) => x.w)));
  const askOf = (w) => { const l = all('can').filter((x) => x.w === w).sort((x, y) => (list.includes(y.date) - list.includes(x.date)) || y.updatedAt - x.updatedAt); return l.length ? l[0].ask : ''; };
  const via = (w, name) => `<div data-via="${w}" hidden>${pickr(`bc-via-${w}`, `Who'll check with ${esc(name)}?`, [['', 'I will'], ...adults().filter((x) => x.id !== me).map((x) => [x.id, x.name])], w === 'new' ? '' : askOf(w) === me ? '' : askOf(w))}</div>`;
  const tick = (h) => `<label class="b-ck"><input type="checkbox" data-may="${h.id}" ${had.has(h.id) ? 'checked' : ''}>${esc(h.id === me ? `${h.name} (you)` : h.name)}</label>`;
  const mayBox = `<fieldset class="b-fs" id="bc-may" hidden><legend class="label">Who might be able to?</legend>${[...adults(), ...all('helper')].map(tick).join('')}${fld('bc-mayname', 'Someone else', '', 'text', 'placeholder="Add a name"')}${all('helper').map((h) => via(h.id, h.name)).join('')}${via('new', 'them')}<p class="hint">Tick everyone who could. They all show on the day until you choose.</p></fieldset>`;
  const part = (k, l, w, lv) => `${pickr(`bc-${k}`, l, opts, w)}<div id="bc-${k}n" hidden>${fld(`bc-${k}name`, 'Name', '', 'text', 'placeholder="Nan, holiday program"')}</div><div id="bc-${k}l" hidden>${pickr(`bc-${k}leave`, 'Leave from work', [['need', 'Need to ask'], ['asked', 'Asked, waiting to hear'], ['ok', 'Approved'], ['', "Doesn't need leave"]], w && !lv ? '' : lv || 'need')}</div><p id="bc-${k}ask" class="hint" hidden></p>`;
  H.openSheet(list.length === 1 ? short(list[0]) : `Care for ${list.length} days`, `${part('p', v.q ? 'Morning' : "Who's got them?", v.p, v.l)}${mayBox}<label class="b-ck b-full"><input type="checkbox" id="bc-split" ${v.q ? 'checked' : ''}>Split into morning and afternoon</label><div id="bc-second" ${v.q ? '' : 'hidden'}>${part('q', 'Afternoon', v.q, v.m)}</div><div id="bc-by" hidden>${fld('bc-ans', 'Answer needed by', same('ans'), 'date')}</div>${fld('bc-note', 'Note', v.note, 'text', 'placeholder="Program starts at 8:30"')}<p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save">Save</button></div>`, { onMount: (b) => {
    const show = () => { const sp = $('bc-split').checked; $('bc-second').hidden = !sp; b.querySelector('label[for="bc-p"]').textContent = sp ? 'Morning' : "Who's got them?"; ['p', 'q'].forEach((k) => { const w = $(`bc-${k}`).value; $(`bc-${k}n`).hidden = w !== '+'; $(`bc-${k}l`).hidden = w !== me; const o = w !== me && isAdult(w); $(`bc-${k}ask`).hidden = !o; if (o) $(`bc-${k}ask`).textContent = `${get(w).name} will be asked to confirm on their own phone, and adds their own leave.`; }); const may = !sp && $('bc-p').value === '?'; $('bc-may').hidden = !may; b.querySelectorAll('[data-via]').forEach((e) => { const w = e.dataset.via; e.hidden = w === 'new' ? !$('bc-mayname').value.trim() : !b.querySelector(`[data-may="${w}"]`).checked; });
      const asked = may && ([...b.querySelectorAll('[data-via]:not([hidden]) select')].some((e) => e.value) || [...b.querySelectorAll('[data-may]:checked')].some((e) => e.dataset.may !== me && isAdult(e.dataset.may))); $('bc-by').hidden = !asked && !['p', ...(sp ? ['q'] : [])].some((k) => { const w = $(`bc-${k}`).value; return w !== me && isAdult(w); }); };
    b.onchange = (ev) => { const m = /^bc-([pq])$/.exec(ev.target.id); if (m) $(`bc-${m[1]}leave`).value = 'need'; show(); }; show();
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f="save"]'); if (!x || x.disabled) return; const sp = $('bc-split').checked; const made = [];
      const read = (k) => { let w = $(`bc-${k}`).value; if (w === '+') { const n = $(`bc-${k}name`).value.trim(); if (!n) return null; const had = [...all('helper'), ...made].find((h) => h.name.toLowerCase() === n.toLowerCase()); if (had) w = had.id; else { const h = fresh({ id: uid(), t: 'helper', name: n, c: 3 + ((all('helper').length + made.length) % 3) }); made.push(h); w = h.id; } } return [w, w === me ? $(`bc-${k}leave`).value : '']; };
      const a = read('p'); const z = sp ? read('q') : ['', '']; if (!a || !z) { $('bf-err').textContent = 'Add their name.'; return; }
      x.disabled = true; const note = $('bc-note').value.trim(); if (sp) { a[0] = a[0] || '?'; z[0] = z[0] || '?'; }
      const ans = $('bc-by').hidden ? '' : $('bc-ans').value; const may = [];
      if (!sp && a[0] === '?') {
        const ids = [...b.querySelectorAll('[data-may]:checked')].map((e) => e.dataset.may); const extra = $('bc-mayname').value.trim(); const vias = {}; ids.forEach((w) => { const e = $(`bc-via-${w}`); vias[w] = e ? e.value : ''; });
        if (extra) { const old1 = [...adults(), ...all('helper')].find((h) => h.name.toLowerCase() === extra.toLowerCase()); if (old1) { ids.push(old1.id); if (!isAdult(old1.id)) vias[old1.id] = $('bc-via-new').value; } else { const h = fresh({ id: uid(), t: 'helper', name: extra, c: 3 + (all('helper').length % 3) }); made.push(h); ids.push(h.id); vias[h.id] = $('bc-via-new').value; } }
        list.forEach((d) => { const now1 = cans(d); [...new Set(ids)].forEach((w) => { const o = now1.find((x) => x.w === w); const v1 = vias[w] || ''; if (o) { const open1 = ['', 'wait'].includes(o.a); const moved = !isAdult(w) && open1 && v1 !== (o.ask === me ? '' : o.ask); if (moved || (o.a === 'wait' && ans && o.ans !== ans)) may.push(fresh({ ...o, ask: moved ? v1 : o.ask, a: moved ? (v1 ? 'wait' : '') : o.a, ans: moved && !v1 ? '' : ans || o.ans })); } else may.push(fresh({ id: `can-${d}-${w}`, t: 'can', date: d, w, ask: isAdult(w) ? '' : v1, a: w === me ? 'maybe' : isAdult(w) || v1 ? 'wait' : '', ans: (w !== me && isAdult(w)) || v1 ? ans : '' })); }); now1.filter((x) => !ids.includes(x.w)).forEach((x) => may.push(fresh({ id: x.id, t: 'can', date: d, w: x.w, deleted: true }))); });
      }
      just = new Set(list); setTimeout(() => just.clear(), 900);
      await save([...made, ...list.map((d) => {
        const c = careOf(d); const put1 = (k, w, l) => (w === me ? ['yes', l] : !isAdult(w) ? ['', ''] : c && c[k] === w && answer(c, k) === 'yes' ? ['yes', c[k === 'p' ? 'l' : 'm']] : ['wait', '']); // a yes already given stays; anything else is asked again
        const [pc, l] = put1('p', a[0], a[1]); const [qc, m] = put1('q', z[0], z[1]); return fresh({ id: `care-${d}`, t: 'care', date: d, p: a[0], l, pc, q: z[0], m, qc, note, ans: [pc, qc].includes('wait') ? ans : '', know: '', why: '' });
      }), ...may]); picked.clear(); H.closeSheet(); draw(); H.toast(list.some((d) => { const c = careOf(d); return c && !mine(c).length && pending(c); }) ? 'Saved. Waiting on their answer' : 'Care saved');
    };
  } });
}

// ---------------- drawing
const put = (id, h) => {
  const el = $(id); if (!el || el._h === h) return; const a = document.activeElement; const on = a && a !== el && el.contains(a) && a.dataset.b ? a : null;
  const key = on && ['b', 'i', 'd', 'k', 't'].filter((k) => on.dataset[k]).map((k) => `[data-${k}="${CSS.escape(on.dataset[k])}"]`).join('');
  el._h = h; el.innerHTML = h; const next = key && el.querySelector(key); if (next) next.focus({ preventScroll: true }); // a redraw must not send the keyboard or VoiceOver back to the top
};
const btn = (a, l, x = '', c = '') => `<button type="button" class="b-btn ${c}" data-b="${a}" ${x}>${l}</button>`;
const you = (id) => `<span class="b-chip pc${get(id).c}">${esc(nm(id))}</span>`;
const open1 = (id) => !!id && (id === '?' || !here(id));
// ---- who's doing a drop-off or pick-up. Tap whoever is down for it to choose someone else, for that day only.
const LIFT = { drop: 'Drop-off', pick: 'Pick-up', both: 'Drop-off and pick-up', run: 'Taking them' };
const CARET = '<svg class="b-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
const which = (e, k, day) => `data-i="${e.id}" data-d="${day}" data-k="${k}"`;
const offer = (e, k, day) => (day < today() ? '' : btn('mine', k === 'run' ? "I'll take them" : `I'll do ${k === 'drop' ? 'drop-off' : 'pick-up'}`, which(e, k, day)));
const lift1 = (e, k, day, id = e[k]) => {
  if (!id) return ''; const l = LIFT[k]; const past = day < today(); if (open1(id)) return `<div class="b-take"><p class="b-warn">${l}: still to decide</p>${past ? '' : `<div class="b-row">${offer(e, k, day)}${btn('who', 'Someone else', which(e, k, day), 'txt')}</div>`}</div>`;
  return `<p class="b-down">${l}: ${past ? you(id) : `<button type="button" class="b-chip pc${get(id).c}" data-b="who" ${which(e, k, day)} aria-label="${l}: ${esc(nm(id))}. Change">${esc(nm(id))}${CARET}</button>`}</p>`;
};
const lifts = (e, day) => `<div class="b-downs">${lift1(e, 'drop', day)}${lift1(e, 'pick', day)}</div>`;
// The hours to show on one day of an event. A sleepover starts at 5pm on Saturday and finishes at 10am on Sunday, not both on each day.
const hours = (e, day) => { const long1 = e.to && !e.repeat && e.to > e.date; if (long1 && day !== e.date && day !== e.to) return []; if (long1 && day === e.to) return e.end ? [`Until ${t12(e.end)}`] : []; return !e.start ? [] : long1 || !e.end ? [t12(e.start)] : [t12(e.start), `to ${t12(e.end)}`]; };
const whoFor = (e) => { const l = people().filter((p) => e.who.includes(p.id)); return l.length === 1 && l[0].kind === 'child' && kids().length === 1 ? [] : l; }; // with one child, it goes without saying
function card(e, day) {
  const hrs = hours(e, day); const when = hrs.length ? `${hrs[0]}${hrs[1] ? `<small>${hrs[1]}</small>` : ''}` : 'All day'; const ps = whoFor(e);
  const place = e.place ? `<p><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place)}" target="_blank" rel="noopener noreferrer">${esc(e.place)}</a></p>` : '';
  const head = `<article class="b-item"><time>${when}</time><div><h3>${esc(e.title)}</h3>${ps.length ? `<div class="b-row">${ps.map((p) => chip(p.id)).join('')}</div>` : ''}`;
  if (e.school) return `${head}${e.off ? '<p class="b-warn">No school this day</p>' : e.changed ? '<p class="b-tag">Different times this day</p>' : ''}${e.note ? `<p class="b-pre">${esc(e.note)}</p>` : ''}${bagLine(e, day)}<div class="b-row">${btn('oneday', 'Change this day', `data-i="${e.id}" data-d="${day}"`)}${e.off || day < today() || get(`pack-${e.id}`) ? '' : btn('packlist', 'Add a bag list', `data-i="${e.id}"`, 'txt')}</div></div></article>`;
  if (e.appt) { const w = taking(e); return `${head}${place}${lift1(e, 'run', day, w)}<p class="b-soft">Appointment from the journal</p><div class="b-row">${w ? '' : btn('who', "Who's taking them?", which(e, 'run', day))}${btn('appt', 'Open', `data-i="${e.id}"`, 'txt')}</div></div></article>`; }
  const docs = all('doc').filter((d) => d.event === e.id || (e.of && d.event === e.of)).map((d) => btn('view', esc(d.title), `data-i="${d.id}"`, 'txt')).join('');
  return `${head}${e.to && !e.repeat ? `<p class="b-soft">Until ${short(e.to)}</p>` : ''}${place}${lifts(e, day)}${bagLine(e, day)}${e.notes ? `<p class="b-pre">${linked(e.notes)}</p>` : ''}${docs}${isNew(e) && (e.of || (was[e.id] && !was[e.id].gone)) ? `<p class="b-chg">${told(e).map(esc).join('<br>')}</p>` : ''}${e.of ? '<p class="b-soft">Changed for this day only</p>' : ''}${seenLine(e)}<div class="b-row">${got(e)}${btn('edit', 'Edit', `data-i="${e.id}"${e.repeat ? ` data-d="${day}"` : ''}`)}${btn('cal', 'Add to calendar', `data-i="${e.id}"`, 'txt')}${e.repeat ? btn('skip', 'Skip this day', `data-i="${e.id}" data-d="${day}"`, 'txt') : ''}</div></div></article>`;
}
// ---------------- what's coming up, a line for each thing. Tapping one opens that day, where the rest of it is.
const FEW = 8; let reach = FEW; let allOpen = false;
const taking = (a) => (get(`ap-${a.id}`) || {}).drop || '';
const tag = (id, l) => (!id ? '' : open1(id) ? `<span class="b-open">${l}: to decide</span>` : `<span class="b-chip pc${get(id).c}">${l}: ${esc(nm(id))}</span>`);
function line(x, d, again) {
  const job = x.t === 'task'; const near = num(d) - num(today()) < 2 ? `${away(d)[0].toUpperCase()}${away(d).slice(1)}` : ''; const time = job ? '' : hours(x, d).join(' ');
  const sub = job ? `Job due${near ? ` ${away(d)}` : ''}${x.owner ? '' : ', for either of you'}` : x.off ? [near, x.note].filter(Boolean).join(', ') : [near, x.changed && time ? `different times: ${time}` : time, x.place].filter(Boolean).join(', ');
  const tags = job ? (x.owner && get(x.owner) ? `<span class="b-chip pc${get(x.owner).c}">${esc(nm(x.owner))}</span>` : '') : x.off ? '' : x.appt ? tag(taking(x) || (num(d) - num(today()) < 14 ? '?' : ''), LIFT.run) : x.drop && x.drop === x.pick ? tag(x.drop, LIFT.both) : tag(x.drop, LIFT.drop) + tag(x.pick, LIFT.pick);
  return `<button type="button" class="b-next" data-b="goto" data-d="${d}"><time datetime="${d}" class="b-date ${again ? 'again' : ''}"><span>${fmt(d, { weekday: 'short' })}</span> <b>${+d.slice(8)}</b> <span>${fmt(d, { month: 'short' })}</span></time><span class="b-what"><b>${esc(x.title)}${x.off ? ': no school' : ''}${!x.appt && !x.school && isNew(x) ? '<i></i><span class="sr-only">, new</span>' : ''}</b>${sub ? `<span class="b-soft">${esc(sub[0].toUpperCase() + sub.slice(1))}</span>` : ''}${tags ? `<span class="b-tags">${tags}</span>` : ''}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`;
}
function ahead(n, ap) {
  const l = []; const had = new Set(); const r1 = readyFor(); const jobs1 = all('task').filter((t) => !t.done && !(r1 && t.id.startsWith(`ready-${r1.p.id}-`)) && t.due && num(t.due) > n && num(t.due) <= Math.max(n, num(today())) + 14);
  for (let i = n + 1; i < n + 400 && l.length <= reach; i++) { dayList(i, ap).forEach((e) => { if (!had.has(keyOf(e))) { had.add(keyOf(e)); l.push([e, str(i)]); } }); jobs1.forEach((t) => { if (num(t.due) === i) l.push([t, t.due]); }); }
  return l;
}
// ---------------- drop-offs and pick-ups nobody is down for yet, over the next two weeks, so they can be settled in one go
function undone(ap) {
  const t = num(today()); const l = [];
  for (let i = t; i < t + 14; i++) { const d = str(i); if (d === sel) continue; dayList(i, ap).forEach((e) => { if (e.off) return; if (e.appt) { if (!taking(e) || open1(taking(e))) l.push([e, d, 'run']); return; } const k = ['drop', 'pick'].filter((x) => open1(e[x])); if (k.length) l.push([e, d, k.length > 1 ? 'both' : k[0]]); }); }
  return l;
}
function decideBox(ap) {
  const l = undone(ap); if (!l.length) return ''; const o = adults().filter((p) => p.id !== me); const K = esc(kidNames());
  return `<div class="b-box b-decide"><div class="b-row sp"><h2>Still to decide</h2><span class="b-soft">Next 2 weeks</span></div><ul class="b-settle">${(allOpen ? l : l.slice(0, 3)).map(([e, d, k]) => { const at = k === 'pick' ? e.end : e.start; return `<li><p><b>${k === 'run' ? `Who's taking ${K}?` : `${LIFT[k]},`} ${short(d)}${at ? `, ${t12(at)}` : ''}</b><br><span class="b-soft">${esc(e.title)}</span></p><div class="b-row">${btn('mine', "I'll do it", which(e, k, d))}${o.map((p) => btn('take', `${esc(p.name)} will`, `${which(e, k, d)} data-w="${p.id}"`)).join('')}${btn('who', 'Someone else', which(e, k, d), 'txt')}</div></li>`; }).join('')}</ul>${l.length > 3 ? btn('allopen', allOpen ? 'Show fewer' : `Show ${l.length - 3} more`, `aria-expanded="${allOpen}"`, 'txt') : ''}</div>`;
}
function task(t) {
  const seen = t.done ? '' : seenLine(t).replace(/^<p class="b-soft">|<\/p>$/g, '');
  return `<article class="b-item b-task ${t.done ? 'done' : ''}"><button type="button" class="b-tick ${get(t.owner) ? `mc${get(t.owner).c}` : ''}" role="checkbox" aria-checked="${t.done}" aria-label="Done: ${esc(t.title)}" data-b="tick" data-i="${t.id}">${t.done ? '✓' : ''}</button><div><h3>${esc(t.title)}</h3><div class="b-row">${t.owner ? chip(t.owner) : '<span class="b-soft">Either of you</span>'}${t.due ? `<span class="${!t.done && t.due < today() ? 'b-warn' : 'b-soft'}">Due ${short(t.due)}${t.done ? '' : `, ${away(t.due)}`}</span>` : ''}</div>${t.notes ? `<p class="b-pre">${linked(t.notes)}</p>` : ''}${t.done ? `<p class="b-soft">Done by ${esc(nm(t.doneBy))}</p>` : seen ? `<p class="b-soft">${seen}</p>` : ''}${t.done || !isNew(t) ? '' : `<div class="b-row">${got(t)}</div>`}</div>${btn('edit', 'Edit', `data-i="${t.id}" aria-label="Edit ${esc(t.title)}"`, 'txt')}</article>`;
}
// What the other parent changed since you last looked, in words.
const does = (id, l, n = ' now') => (!id ? `No ${l} needed${n}` : open1(id) ? `${l[0].toUpperCase()}${l.slice(1)} is back to still to decide` : id === me ? `You're doing ${l}${n}` : `${get(id).name} is doing ${l}${n}`);
const clock = (x) => (x.start ? `${t12(x.start)}${x.end ? ` to ${t12(x.end)}` : ''}` : 'all day'); const dayOf = (x) => `${short(x.date)}${x.to && x.to !== x.date ? ` to ${short(x.to)}` : ''}`;
export function changes(o, x) {
  const l = []; const d = (k) => JSON.stringify(o[k] ?? '') !== JSON.stringify(x[k] ?? '');
  if (d('title')) l.push(`Was called ${o.title}`);
  if (x.t === 'event') {
    if (d('date') || d('to')) l.push(`Moved to ${dayOf(x)}, was ${dayOf(o)}`); if (d('start') || d('end')) l.push(`Now ${clock(x)}, was ${clock(o)}`); if (d('place')) l.push(x.place ? `Now at ${x.place}` : 'The place was removed');
    if (d('drop')) l.push(does(x.drop, 'drop-off')); if (d('pick')) l.push(does(x.pick, 'pick-up')); if ([...o.who].sort().join() !== [...x.who].sort().join()) l.push('Who needs to be there changed'); if (d('repeat') || d('until')) l.push('How often it repeats changed'); if (d('bring')) l.push(x.bring ? `Bring: ${x.bring}` : 'Nothing special to bring now');
    const off = x.skip.filter((k) => !o.skip.includes(k) && k >= today() && !stood().has(`${x.id}|${k}`)); if (off.length && !d('repeat')) l.push(`Not on ${off.map(short).join(' or ')}`);
  }
  if (x.t === 'task') { if (d('owner')) l.push(x.owner === me ? "It's your job now" : x.owner ? `${get(x.owner)?.name || 'Someone'}'s job now` : 'Either of you can do it now'); if (d('due')) l.push(x.due ? `Due ${short(x.due)}${o.due ? `, was ${short(o.due)}` : ''}` : 'No due date now'); }
  if (x.t === 'school') {
    if (d('from') && x.from) l.push(`First day is ${short(x.from)}`); if (d('start') || d('end')) l.push(`Usual day is ${clock(x)}, was ${clock(o)}`); if (d('week')) l.push('Usual days, drop-offs or pick-ups changed');
    const m = (p) => Object.fromEntries(p.special.map((y) => [y.date, JSON.stringify(y)])); const a = m(o); const b = m(x); const ds = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k] && k >= today()).sort();
    ds.slice(0, 3).forEach((k) => {
      const p = schoolOn(o, num(k)); const y = schoolOn(x, num(k)); const t = []; if (!y || y.off) t.push('no school'); else if (!p || p.off) t.push(`school is on, ${clock(y)}`); else { if (p.start !== y.start || p.end !== y.end) t.push(clock(y)); if (p.drop !== y.drop) t.push(does(y.drop, 'drop-off', '')); if (p.pick !== y.pick) t.push(does(y.pick, 'pick-up', '')); if (p.note !== y.note && y.note) t.push(`“${y.note}”`); }
      l.push(`${short(k)}: ${t.join('. ') || 'back to the usual day'}`);
    }); if (ds.length > 3) l.push(`${ds.length - 3} more ${ds.length === 4 ? 'day' : 'days'} changed`);
  }
  if (d('notes')) l.push('Notes changed'); return l.length ? l : ['Updated'];
}
const jobs = (x) => { const l = [x.drop === me && 'drop-off', x.pick === me && 'pick-up'].filter(Boolean); return l.length ? [`You're down for ${l.join(' and ')}`] : []; };
const told = (x) => (was[x.id] && !was[x.id].gone ? changes(was[x.id], x) : x.of && get(x.of) ? changes(asDay(get(x.of), x.on), x) : x.t === 'event' ? jobs(x) : x.t === 'task' && x.owner === me ? ["It's your job"] : []);
// Dates, jobs and documents the other parent has cancelled or deleted.
const lost = () => Object.values(was).filter((x) => x.gone && !get(x.id) && !(x.t === 'event' && !nextOf(x))).map((x) => [{ id: x.id, by: x.gone, title: x.title, lines: [x.of && get(x.of) && !get(x.of).skip.includes(x.on) ? 'This day is back to the usual' : x.t === 'event' ? 'This has been cancelled' : x.t === 'task' ? "This job isn't needed now" : x.t === 'doc' ? 'This document has been deleted' : 'These school days have been removed'] }, x.t === 'event' ? `Was ${short(nextOf(x))}${x.start ? ` at ${t12(x.start)}` : ''}` : x.t === 'task' ? 'To do' : x.t === 'doc' ? 'Document' : 'School days and times']);
const finished = () => all('task').filter((t) => t.done && t.doneBy && me && t.doneBy !== me && t.doneAt > now() - 3 * 864e5 && !((t.seen[me] || 0) >= t.doneAt)).map((t) => [{ id: t.id, by: t.doneBy, title: t.title, lines: ["That's done"] }, 'To do']);
const news = () => news1().map(([x, l]) => [beside(x) ? { ...x, by: beside(x) } : x, l]);
const news1 = () => lost().concat(all('event').filter((e) => isNew(e) && nextOf(e) && !inSet(e)).sort((a, b) => (nextOf(a) < nextOf(b) ? -1 : 1)).map((e) => [e, short(nextOf(e))]))
  .concat(sets(), all('task').filter((t) => isNew(t) && !t.done && !inSet(t)).map((t) => [t, 'To do']), all('doc').filter(isNew).map((d) => [d, 'Document']), all('school').filter(isNew).map((p) => [p, 'School days and times']), all('pack').filter((x) => x.on >= today() && isNew(x) && x.d[0] && get(x.p)).map((x) => [{ id: x.id, by: x.by, title: get(x.p).title, lines: [`Also bring: ${x.d[0]}`] }, short(x.on)]), finished(), careNews());
// Lists that were added in one go: the jobs for getting ready, and the term dates.
const SETS = { ready: [/^ready-/, 'Getting ready', (n) => `${days1(n, 'job')} to share, with dates`, 'To do'], terms: [/^vic\d\d-/, 'School term dates', (n) => `${days1(n, 'date')} added`, 'Dates'] };
const days1 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`; const inSet = (x) => Object.values(SETS).some(([re]) => re.test(x.id)) && !was[x.id];
const setNew = (k) => [...all('task'), ...all('event')].filter((x) => SETS[k][0].test(x.id) && isNew(x) && !was[x.id] && !x.done && !(x.t === 'event' && !nextOf(x)));
const sets = () => Object.entries(SETS).map(([k, [, title, line1, where]]) => { const l = setNew(k); return l.length ? [{ id: k, title, by: l[0].by, list: l, lines: [line1(l.length)] }, where] : null; }).filter(Boolean);
const careNew = () => { const mineNow = new Set(asks().map((x) => x.date)); return [...all('care'), ...all('can')].filter((c) => isNew(c) && c.date >= today() && !mineNow.has(c.date)); };
function careNews() {
  const l = careNew().sort((a, b) => (a.date < b.date ? -1 : 1)); if (!l.length) return []; const ds = [...new Set(l.map((c) => c.date))];
  const n = (v) => l.filter((c) => (c.t === 'can' ? [c.w, c.ask].includes(c.by) && c.a === v : halves(c).some((k) => c[k] === c.by && answer(c, k) === v))).length;
  const t = [[n('yes'), 'yes'], [n('no'), "can't"], [n('maybe'), 'not sure']].filter((x) => x[0]).map((x) => `${x[0]} ${x[1]}`).join(', ');
  return [[{ id: 'care', title: 'Holiday care', by: l[0].by, list: l, lines: [t ? `Answered: ${t}` : 'Who has these days changed'] }, ds.length === 1 ? short(ds[0]) : `${ds.length} days, from ${short(ds[0])}`]];
}
// ---------------- notifications: what the other parent's phone is told, and when
let tell = {}; // what's changed here that they haven't been told: how it was before (0 if it's new), and when
let pushOn = false; let swr = null; let sentAt = 0; let later = 0; let sending = false; let snag = ''; // snag: why the last one didn't get through
const TOLD = ['event', 'task', 'doc', 'school', 'care', 'can', 'pack'];
const phones = (w) => all('phone').filter((x) => x.who === w && x.id !== `phone-${H.device()}`);
const reachable = () => (get('relay') ? adults().filter((p) => p.id !== me && phones(p.id).length) : []);
// Called for everything saved on this phone. Ticks, skips and undos keep the time an item was last news, so they don't count.
function note(o, c) {
  if (!TOLD.includes(c.t) || c.by !== me || tell[c.id] || !reachable().length) return;
  if (c.deleted ? !o || o.deleted : !c.at || c.at === (o ? o.at : 0)) return;
  tell[c.id] = [(o && !o.deleted && whole(o)) || 0, now()];
}
const as = (id, f) => { const k = me; me = id; try { return f(); } finally { me = k; } }; // the same words the board uses, from the other parent's side
// One line for each thing, written to the person being told. q marks a question for them.
function lines(had, from) {
  const out = []; const say = (text, q, by, check) => out.push({ text, q: !!q, by, check }); const K = kidNames(); const F = get(from) ? get(from).name : 'Someone'; const ids = Object.keys(had);
  const cares = ids.map(get).filter((x) => x && (x.t === 'care' || x.t === 'can') && x.date >= today()); const open = new Set(asks().map((x) => x.id)); const dates = (l) => ranges(l).join(', ');
  byWho(cares.filter((x) => open.has(x.id)).sort((a, b) => (a.date < b.date ? -1 : 1)), me).forEach(([w, l]) => { const by = l.map((c) => c.ans).filter(Boolean).sort()[0]; say(`Can ${w ? nm(w) : 'you'} have ${K} on ${when(l).join(', ')}?`, true, by && by >= today() ? by : '', w ? nm(w) : ''); });
  const g = {}; const add1 = (w, a, know, x) => { const k = [w, a, a === 'maybe' ? know : ''].join('|'); (g[k] = g[k] || []).push(x); };
  cares.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((x) => {
    if (x.t === 'can') { if (open.has(x.id)) return; if (['yes', 'no', 'maybe'].includes(x.a) && [x.w, x.ask].includes(from)) add1(x.w, x.a, x.know, { d: x.date, w: 1 }); return; }
    const asked = mine(x); halves(x).forEach((k) => { const a = answer(x, k); if (get(x[k]) && a !== 'wait' && !asked.includes(k)) add1(x[k], a, x.know, { d: x.date, w: x.q ? 0.5 : 1, part: x.q ? (k === 'p' ? 'morning' : 'afternoon') : '' }); });
  });
  Object.entries(g).forEach(([k, l]) => { const [w, a, know] = k.split('|'); const N = nm(w); const you1 = w === me; say(a === 'yes' ? `${N} ${you1 ? 'have' : 'has'} ${K} on ${dates(l)}` : a === 'no' ? `${N} can't have ${K} on ${dates(l)}` : `${N} ${you1 ? "aren't" : "isn't"} sure yet about ${dates(l)}${know ? `, will know by ${short(know)}` : ''}`); });
  const freed = cares.filter((x) => { const o = had[x.id][0]; return x.t === 'care' && o && [o.p, o.q].includes(me) && ![x.p, x.q].includes(me); }).sort((a, b) => (a.date < b.date ? -1 : 1)); if (freed.length) say(`You don't have ${K} on ${dates(freed.map((x) => ({ d: x.date, w: 1 })))} now`);
  Object.values(SETS).forEach(([re, title, line1]) => { const l = ids.filter((id) => re.test(id) && !had[id][0] && get(id)); if (l.length > 1) { say(`${title}: ${line1(l.length)}`); l.forEach((id) => ids.splice(ids.indexOf(id), 1)); } });
  ids.forEach((id) => {
    const raw = items.get(id); const x = get(id); const o = had[id][0]; if (!raw) return; const diff = (a, b) => { const l = changes(a, b); return l[0] === 'Updated' ? '' : l.join('. '); };
    if (raw.t === 'event') {
      if (!x) { if (o && nextOf(o)) say(`${o.title}, ${short(nextOf(o))}: ${o.of && get(o.of) && !get(o.of).skip.includes(o.on) ? 'back to the usual' : 'cancelled'}`); return; }
      const d = nextOf(x); if (!d) return; const often = { weekdays: 'every weekday', weekly: 'every week', fortnightly: 'every 2 weeks', monthly: 'every month', yearly: 'every year' }[x.repeat]; const head1 = often ? x.title : `${x.title}, ${short(d)}`; const s1 = o || (x.of && get(x.of) ? asDay(get(x.of), x.on) : 0);
      if (s1) { const t = diff(s1, x); if (t) say(`${head1}: ${t}`); } else say(`New: ${x.title}, ${often ? `${often} from ` : ''}${short(d)}${x.start ? `, ${clock(x)}` : ''}${jobs(x).length ? `. ${jobs(x)[0]}` : ''}`);
    } else if (raw.t === 'task') {
      if (!x || x.done || (x.owner && x.owner !== me)) return; const t = o ? diff(o, x) : ''; if (o ? t : true) say(o ? `${x.title}: ${t}` : `${x.owner ? 'A job for you' : 'New job'}: ${x.title}${x.due ? `, by ${short(x.due)}` : ''}`);
    } else if (raw.t === 'doc') { if (x && !o) say(`New document: ${x.title}`); } else if (raw.t === 'school') {
      if (!x) say(`${o ? o.title : 'School'}: these school days have been removed`); else if (!o) say(`${x.title}: school days added${x.from ? `, from ${short(x.from)}` : ''}`); else { const t = diff(o, x); if (t) say(`${x.title}: ${t}`); }
    } else if (raw.t === 'pack' && x && x.on >= today() && x.d[0] && get(x.p) && x.d[0] !== (o ? o.d[0] : '')) say(`${get(x.p).title}, ${short(x.on)}: also bring ${x.d[0]}`);
  });
  return { F, out };
}
// Title and words for the lock screen. A question comes first, then up to four other things.
function letter({ F, out }) {
  const q = out.find((x) => x.q); const rest = out.filter((x) => x !== q); const n = q ? 3 : 4; const more = rest.length > n ? `\nand ${rest.length - n} more` : ''; const list1 = rest.slice(0, n).map((x) => x.text).join('\n') + more;
  return { title: s(q ? q.text : out.length === 1 ? `From ${F}` : `${out.length} things from ${F}`, 160), body: s(q ? `Asked by ${F}.${q.check ? ` Please check with ${q.check}.` : ''}${q.by ? ` Please answer by ${short(q.by)}.` : ''}${list1 ? `\n${list1}` : ''}` : list1, 700), n: out.length };
}
// The first thing goes straight away. Anything in the two minutes after that waits and goes together, or as soon as the app is put away.
const WAIT = 120000;
async function flush(all1) {
  const old = now() - 2 * 864e5; let ids = Object.keys(tell); ids.filter((id) => tell[id][1] < old).forEach((id) => delete tell[id]); ids = Object.keys(tell); const r = get('relay'); const to = reachable();
  if (DEMO || !ids.length || sending || !me) return; if (!r || !to.length) { tell = {}; await persist(); return; }
  if (!all1 && now() - sentAt < WAIT) { clearTimeout(later); later = setTimeout(() => flush(true), WAIT - (now() - sentAt)); return; }
  sending = true; const had = { ...tell }; let bad = '';
  try {
    for (const p of to) {
      const mine1 = me; const l = as(p.id, () => lines(had, mine1)); if (!l.out.length) continue; const m = letter(l);
      for (const ph of phones(p.id)) { const c = await Notify.post(r, ph, m); if (c === 404 || c === 410) { items.set(ph.id, cleanItem(gone(ph))); H.schedule(400); } else if (c === 0) bad = 'offline'; else if (c >= 300) bad = c > 1000 ? 'relay' : `${c}`; else sentAt = now(); }
    }
    if (bad !== 'offline') ids.forEach((id) => { if (tell[id] === had[id]) delete tell[id]; }); snag = bad === 'offline' ? snag : bad; await persist(); // with no internet it all waits for next time
  } finally { sending = false; }
}
// The school year that's on, or the next one once it's over.
const year = () => Object.keys(TERMS).find((y) => TERMS[y][3][1] >= today()) || '';
const terms = () => { const y = year(); if (!y || items.has(`vic${y.slice(2)}-0`)) return ''; return `<div class="b-box"><h2>Add the ${y} term dates</h2><p>For Victorian government schools. Students start ${long(TERMS[y][0][0])}. Preps often start later or on shorter days, so check with your school.</p><div class="b-row">${btn('terms', 'Add term dates', '', 'main')}<a href="https://www.vic.gov.au/school-term-dates-and-holidays-victoria" target="_blank" rel="noopener noreferrer">See the source</a></div></div>`; };

// A child's first day: the first school day still to come, unless school has already begun. Orientation visits back in term 4 don't count as begun.
function firstDay(p) {
  const t = num(today()); const l = [p.from, ...p.special.filter((y) => !y.off).map((y) => y.date)].filter(Boolean).sort(); return (p.from && num(p.from) < t) || l.some((d) => num(d) < t && num(d) > t - 28) ? '' : l.find((d) => num(d) >= t) || '';
}
// Sleeps until your child's first day, then until the next school holidays once they're close.
function sleeps() {
  const t = num(today()); const kid = kids()[0]; if (!kid) return ''; let d = ''; let what = ''; let at = '';
  for (const p of all('school')) {
    const from = firstDay(p); if (!from || num(from) - t > 90) continue;
    let y = null; let n = num(from); for (; n < num(from) + 14 && !(y && !y.off); n++) y = schoolOn(p, n); if (!y || y.off) continue; n--; if (d && num(d) <= n) continue;
    const names = p.who.map((i) => get(i)).filter(Boolean).map((k) => k.name).join(' and ') || kid.name; d = str(n); what = `${names} ${/ and /.test(names) ? 'start' : 'starts'} ${/school|primary|college|grammar|prep/i.test(p.title) ? 'school' : p.title}`; at = y.start;
  }
  if (!d) { const b = breaks().find((x) => BREAKS.some(([k]) => `hol-${k}` === x.id) && x.from > today() && num(x.from) - t <= 14); if (b) { d = b.from; what = `the ${b.title.toLowerCase().replace(/ \d+$/, '')}`; } }
  if (!d) return ''; const n = num(d) - t; const sub = `${long(d)}${at ? `, ${t12(at)}` : ''}`;
  return `<button type="button" class="b-sleeps pc${kid.c}" data-b="goto" data-d="${d}">${n ? `<b>${n}</b>` : ''}<span>${n ? `${n === 1 ? 'sleep' : 'sleeps'} until ${esc(what)}` : `${esc(what)} today`}<small>${sub}</small></span></button>`;
}
// ---------------- getting ready for the first day: a list of jobs to share, offered once it's in sight
const READY = (K) => [[21, 'Try on the uniform, shoes and hat', 'Leave time to swap sizes.'], [21, 'Work out who can be there on the first morning', 'Work might need some notice.'],
  [14, 'Tell the school about allergies, medicines and health needs', 'They may need a plan from your doctor.'], [14, 'Check the school has the immunisation history statement', 'You can get it from Medicare, through myGov.'], [14, 'Book before and after school care, if you need it', ''],
  [10, "Add the school's number and bell times to Good to know", "It's in the Family tab, so you both have them."], [7, 'Label everything', 'Hat, jumper, lunch box, drink bottle and bag.'], [7, 'Practise the lunch box, drink bottle and shoes', `So ${K} can manage them alone.`],
  [5, 'Do a practice run to school', "At the time you'd really go."], [1, `Tell ${K} who's dropping off and picking up`, '']];
let no = []; // offers turned down on this phone
const readyFor = () => { // the school or kinder that starts soon, and its first day
  const t = num(today()); let out = null; for (const p of all('school')) { const from = firstDay(p); if (from && num(from) - t <= 60 && (!out || from < out.from)) out = { p, from }; } return out;
};
const readyJobs = (p) => all('task').filter((x) => x.id.startsWith(`ready-${p.id}-`));
function readyBox() {
  const f = readyFor(); if (!f) return ''; const made = [...items.keys()].some((k) => k.startsWith(`ready-${f.p.id}-`)); const l = readyJobs(f.p).sort((a, b) => (b.done - a.done) || (a.doneAt - b.doneAt) || (a.due < b.due ? -1 : 1)); const done = l.filter((x) => x.done).length;
  if (!made) return num(f.from) - num(today()) < 3 || no.includes(`ready-${f.p.id}`) ? '' : `<div class="b-ready"><p><b>Getting ready</b><br><span class="b-soft">A list of jobs with dates, to share between you.</span></p><div class="b-row">${btn('ready', 'See the list', '', 'main')}${btn('readyno', 'No thanks', `data-i="${f.p.id}"`, 'txt')}</div></div>`;
  if (!l.length) return ''; const next = l.filter((x) => !x.done)[0];
  return `<button type="button" class="b-ready" data-b="tab" data-k="todo"><span class="b-row sp"><b>Getting ready</b><span class="b-soft">${done === l.length ? `All ${l.length} done` : `${done} of ${l.length} done`}</span></span><span class="b-marks" aria-hidden="true">${l.map((x) => `<i class="${x.done ? (get(x.doneBy) ? `pc${get(x.doneBy).c}` : 'on') : 'left'}"></i>`).join('')}</span>${next ? `<span class="b-soft">Next: ${esc(next.title)}${next.due ? `, by ${short(next.due)}` : ''}</span>` : ''}</button>`;
}
function readyForm() {
  const f = readyFor(); if (!f) return; const t = num(today()); const first = num(f.from); const l = READY(f.p.who.map((i) => get(i)).filter(Boolean).map((k) => k.name).join(' and ') || kidNames()).map(([n, title, notes], i) => ({ i, title, notes, due: str(Math.max(Math.min(t + 2, first), first - n)) }));
  H.openSheet('Getting ready', `<p class="b-sub">${esc(f.p.title)} starts ${long(f.from)}. Untick anything you've already done or don't need.</p><div class="b-list">${l.map((x) => `<label class="b-job"><input type="checkbox" data-n="${x.i}" checked><span><b>${esc(x.title)}</b><small>By ${short(x.due)}${x.notes ? `. ${esc(x.notes)}` : ''}</small></span></label>`).join('')}</div>${pickr('br-who', 'Whose jobs are they?', [['', 'Either of you'], ['turns', 'Take turns, one each'], ...adults().map((p) => [p.id, p.name])], '')}<p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save">Add ${l.length} jobs</button></div>`, { full: true, onMount: (b) => {
    const go = b.querySelector('[data-f="save"]'); const on = () => l.filter((x) => b.querySelector(`[data-n="${x.i}"]`).checked); b.onchange = () => { const n = on().length; go.textContent = n ? `Add ${n} ${n === 1 ? 'job' : 'jobs'}` : 'Nothing ticked'; go.disabled = !n; };
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f="save"]'); if (!x || x.disabled) return; x.disabled = true; const w = $('br-who').value; const a = adults();
      const made = on().map((y, i) => fresh({ id: `ready-${f.p.id}-${y.i}`, t: 'task', title: y.title, notes: y.notes, due: y.due, owner: w === 'turns' ? a[i % a.length].id : w })); await save(made); H.closeSheet(); H.toast(`${made.length} ${made.length === 1 ? 'job' : 'jobs'} added to To do`, { label: 'Undo', fn: () => save(made.map(gone)) });
    };
  } });
}
function drawDates() {
  const n = num(sel); let a; let len;
  if (month) { const f = num(`${sel.slice(0, 8)}01`); a = f - wd(f); len = 42; } else { const t1 = num(today()); a = n - wd(n); len = wd(t1) > 4 && a === t1 - wd(t1) ? 14 : 7; } // on a weekend, next week shows too
  const ap = appts(str(Math.min(a, n)), str(Math.max(a + len, n + 400)));
  let g = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<i>${x}</i>`).join(''); const off = new Set(breaks().flatMap((b) => b.days));
  const own = (d, ev) => { const c = d < today() || off.has(d) ? careOf(d) : null; if (c) return halves(c).map((k) => [c[k], answer(c, k), c.q ? (k === 'p' ? 'morning' : 'afternoon') : 'care']); const y = ev.find((e) => e.school && !e.off && (e.drop || e.pick)); return y ? [[y.drop, 'yes', 'drop-off'], [y.pick, 'yes', 'pick-up']] : []; };
  for (let i = a; i < a + len; i++) {
    const d = str(i); const ev = dayList(i, ap); const ps = [...new Set(ev.flatMap((e) => e.who))].slice(0, 4); const ow = own(d, ev).map(([w, a, l]) => [w && w !== '?' && get(w), a, l, w]);
    g += `<button type="button" data-b="pick" data-d="${d}" aria-pressed="${d === sel}" class="${d === today() ? 'today' : ''} ${month && d.slice(0, 7) !== sel.slice(0, 7) ? 'out' : ''}" aria-label="${long(d)}, ${ev.length} ${ev.length === 1 ? 'item' : 'items'}${ow.filter((x) => x[0]).map((x) => `, ${x[2]} ${esc(nm(x[3]))}${x[1] === 'yes' ? '' : ' not confirmed'}`).join('')}">${+d.slice(8)}<span>${ps.length ? ps.map((p) => `<b class="pc${get(p) ? get(p).c : 0}"></b>`).join('') : ev.length ? '<b class="pcx"></b>' : ''}</span>${ow.some((x) => x[0]) ? `<em>${ow.map((x) => `<u class="${x[0] ? `pc${x[0].c}${x[1] === 'yes' ? '' : ' wait'}` : ''}"></u>`).join('')}</em>` : ''}</button>`;
  }
  const t0 = num(today()); const gone = month ? today().slice(0, 7) !== sel.slice(0, 7) : t0 < a || t0 >= a + len; const title = fmt(sel, { month: 'long', year: 'numeric' });
  put('b-top', `<div class="b-one"><h2><button type="button" class="b-mth" data-b="mode" aria-expanded="${month}" aria-label="${title}. ${month ? 'Show week' : 'Show month'}">${title}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${month ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'}"/></svg></button></h2>${btn('step', '‹', 'data-k="-1" aria-label="Earlier"')}${btn('step', '›', 'data-k="1" aria-label="Later"')}${btn('add', '+', 'aria-label="Add a date"', 'main')}</div><div class="b-cal ${month ? 'm' : ''} ${opening ? 'in' : ''}">${g}</div>${gone ? btn('today', 'Back to today', '', 'txt') : ''}`);
  const nw = news(); const ev = dayList(n, ap); const due = all('task').filter((t) => !t.done && t.due && (t.due === sel || (sel === today() && t.due < sel))).sort((x, y) => x.due.localeCompare(y.due));
  const sc = H.profile().school; const places = all('school').some((p) => p.from) ? [] : sc && sc.on && Array.isArray(sc.places) && Array.isArray(sc.off) ? placesOn(sc, sel) : [];
  const soon = ahead(n, ap); const more = soon.length > reach; soon.splice(reach);
  shown = bagDay(); const bg = bagBox(shown);
  const ask1 = askBox(); const now1 = sel === today(); // on any other day, that day comes first
  put('b-body', `${stuckBox()}${now1 ? ask1 : ''}
  <h2>${now1 ? 'Today, ' : ''}${long(sel)}</h2>${PUBLIC[sel] ? `<p class="b-soft">${PUBLIC[sel]}, public holiday</p>` : ''}${places.map((p) => `<p class="b-soft">${esc(p.name)}${p.start ? `, ${t12(p.start)}${p.end ? ` to ${t12(p.end)}` : ''}` : ''}</p>`).join('')}
  ${careLine(sel)}${ev.filter((e) => e.school && !e.off).map((e) => { const o = ['drop', 'pick'].filter((k) => open1(e[k])).map((k) => offer(e, k, sel)).join(''); return schoolHands(e, sel) + (o ? `<div class="b-row b-lifts">${o}</div>` : ''); }).join('')}${shown === sel ? bg : ''}${ev.map((e) => card(e, sel)).join('')}${due.map(task).join('')}${ev.length + due.length ? '' : `<p class="b-soft">Nothing ${careLine(sel) || PUBLIC[sel] || places.length ? 'else ' : ''}on the board for this day.</p>`}${shown === sel ? '' : bg}${now1 ? sleeps() + readyBox() : ask1}
  ${nw.length ? `<div class="b-box"><div class="b-row sp"><h2>New for you</h2>${nw.length > 1 ? btn('seenall', 'Got them all', '', 'main') : ''}</div><ul class="b-new">${nw.map(([x, l]) => `<li><span><b>${esc(x.title)}</b><br><span class="b-soft">${esc(l)}, from ${esc(nm(x.by))}</span>${(x.lines || (x.t ? told(x) : [])).map((t) => `<br><span class="b-chg">${esc(t)}</span>`).join('')}</span>${btn('seen', 'Got it', `data-i="${x.id}"`)}</li>`).join('')}</ul></div>` : ''}${nudgeBox()}${decideBox(ap)}${careBox()}${soon.length ? `<div class="b-row sp"><h2>Coming up</h2>${btn('week', 'Send the week', '', 'txt')}</div><div class="b-nexts">${soon.map(([e, d], i) => line(e, d, !!i && soon[i - 1][1] === d)).join('')}</div>${more ? btn('further', 'Show more') : ''}` : ''}${all('school').length ? '' : schoolBox()}${terms()}`);
}
const stuckBox = () => { const e = stuck(); if (!e) return ''; const o = adults().filter((p) => p.id !== me).map((p) => p.name).join(' and ') || 'the other phone'; return `<div class="b-box b-stuck"><h2>Changes aren't reaching ${esc(o)}</h2><p>${esc(e.message)}</p><p class="b-soft">Everything is still saved on this phone.</p><div class="b-row">${btn('retry', 'Try again', '', 'main')}${btn('settings', 'Open settings')}</div></div>`; };
const schoolBox = () => `<div class="b-box"><h2>School days and times</h2><p>Set the usual week, then any shorter days or days off while they ease in.</p>${btn('school', 'Set up school days', '', 'main')}</div>`;
const head = (t, l) => put('b-top', `<div class="b-row sp"><h2>${t}</h2>${l ? btn('add', l, '', 'main') : ''}</div>`);
function drawTodo() {
  head('To do', 'Add a job'); const wk = str(num(today()) + 7);
  const o = all('task').filter((t) => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')); const d = all('task').filter((t) => t.done).sort((a, b) => b.doneAt - a.doneAt).slice(0, 40);
  const g = [['Overdue', o.filter((t) => t.due && t.due < today())], ['Next 7 days', o.filter((t) => t.due >= today() && t.due <= wk)], ['Later', o.filter((t) => t.due > wk)], ['No date', o.filter((t) => !t.due)]];
  put('b-body', (o.length ? g.filter((x) => x[1].length).map(([n, l]) => `<h2>${n}</h2>${l.map(task).join('')}`).join('') : '<div class="b-box"><h2>Nothing to do</h2><p>Forms to return, uniforms to order, appointments to book. Give each job an owner and a due date.</p></div>') + (d.length ? `${btn('done', `${openDone ? 'Hide' : 'Show'} done (${d.length})`, `aria-expanded="${openDone}"`)}${openDone ? d.map(task).join('') : ''}` : ''));
}
function drawDocs() {
  head('Documents', 'Upload');
  const some = all('doc').length > 3 || !!q; if (!$('b-docs') || some !== !!$('b-q')) { const b = $('b-body'); b._h = ''; put('b-body', `${some ? `<label class="label" for="b-q">Search documents</label><input class="input" id="b-q" type="search" autocomplete="off" value="${esc(q)}" placeholder="Enrolment, booklist, uniform">` : ''}<div id="b-docs"></div>`); }
  const w = q.trim().toLowerCase(); const l = all('doc').filter((d) => `${d.title} ${d.cat} ${d.notes}`.toLowerCase().includes(w)).sort((a, b) => b.added - a.added);
  put('b-docs', (l.length ? l.map((d) => { const e = get(d.event); return `<article class="b-item"><button type="button" class="b-file" data-b="view" data-i="${d.id}" aria-label="Open ${esc(d.title)}">${/^image/.test(d.type) ? 'Photo' : d.ext === 'pdf' ? 'PDF' : 'File'}</button><div><h3>${esc(d.title)}</h3><p class="b-soft">${esc(d.cat)}, added ${short(iso(new Date(d.added)))}${up.includes(d.id) && H.syncOn() ? '. Waiting to sync' : ''}</p>${e ? `<p>For ${esc(e.title)}</p>` : ''}${d.notes ? `<p class="b-pre">${linked(d.notes)}</p>` : ''}${seenLine(d)}<div class="b-row">${got(d)}${btn('view', 'Open', `data-i="${d.id}"`)}${btn('edit', 'Edit', `data-i="${d.id}"`)}</div></div></article>`; }).join('') : w ? '<p class="b-soft">No documents match that.</p>' : '<div class="b-box"><h2>No documents yet</h2><p>Upload PDFs, photos or screenshots, and link one to a date so it shows on that day too. Each one is locked with your family passphrase on this phone before it goes to your private storage.</p></div>') + (w ? '' : `<div class="b-box"><p>Dates in a letter or email? Paste the words in and pick the ones you want.</p>${btn('letter', 'Add dates from a letter')}</div>`));
}
function drawFamily() {
  head('Family', ''); const st = startSide();
  put('b-body', `<div class="b-row sp"><h2>Who's who</h2></div><div class="b-row">${btn('new', 'Add a person', 'data-t="person"')}${btn('new', 'Add a helper not in the app', 'data-t="helper"')}</div>${people().map((p) => `<div class="b-line"><span>${chip(p.id)} <span class="b-soft">${p.id === me ? 'This phone' : p.kind === 'adult' ? 'Adult' : 'Child'}</span></span><span class="b-row">${p.kind === 'adult' && p.id !== me ? btn('claim', DEMO ? `See it as ${esc(p.name)}` : 'This is me', `data-i="${p.id}"`, 'txt') : ''}${btn('edit', 'Edit', `data-i="${p.id}"`)}</span></div>`).join('')}${all('helper').map((h) => `<div class="b-line"><span>${chip(h.id)} <span class="b-soft">Not in the app</span>${h.phone ? `<br><a href="tel:${esc(h.phone.replace(/[^\d+]/g, ''))}">${esc(h.phone)}</a>` : ''}</span>${btn('edit', 'Edit', `data-i="${h.id}"`)}</div>`).join('')}
  <div class="b-row sp"><h2>Good to know</h2>${btn('new', 'Add a detail', 'data-t="info"')}</div>${all('info').sort((a, b) => a.at - b.at).map((x) => `<div class="b-line"><span><span class="b-soft">${esc(x.label)}</span><br><b class="b-pre">${linked(x.value)}</b></span><span class="b-row">${/address|where|location/i.test(x.label) ? `<a class="b-btn txt" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.value)}" target="_blank" rel="noopener noreferrer">Map</a>` : ''}${btn('sendinfo', 'Send', `data-i="${x.id}"`, 'txt')}${btn('edit', 'Edit', `data-i="${x.id}"`)}</span></div>`).join('') || '<p class="b-soft">Bell times, teacher, classroom, office number: the things you both get asked.</p>'}
  <div class="b-row sp"><h2>School days</h2>${btn('school', all('school').length ? 'Add another' : 'Set up')}</div>${all('school').map((p) => { const c = p.special.filter((y) => y.date >= today() && !swapOnly(p, y)); return `<div class="b-line"><span><b>${esc(p.title)}</b><br><span class="b-soft">Usually ${t12(p.start)} to ${t12(p.end)}, from ${p.from ? short(p.from) : 'no date yet'}${c.length ? `. ${c.length} ${c.length === 1 ? 'day' : 'days'} with different times` : ''}</span></span><span class="b-row">${btn('packlist', 'Bag list', `data-i="${p.id}"`, 'txt')}${btn('school', 'Edit', `data-i="${p.id}"`)}</span></div>`; }).join('') || '<p class="b-soft">Usual days and times, plus shorter days while they ease in.</p>'}
  <h2>Notifications</h2>${notices()}
  <h2>Open Little One on</h2><p class="b-soft">Just for this phone.</p><div class="b-row">${[['journal', 'Journal'], ['board', 'Family board']].map(([k, l]) => `<button type="button" class="b-btn" data-b="start" data-k="${k}" aria-pressed="${st === k}">${l}</button>`).join('')}</div>${terms()}`);
}
// Whether this phone can show notifications, and whether it's set to.
const able = () => !!swr && 'PushManager' in window && 'Notification' in window; const blocked = () => 'Notification' in window && Notification.permission === 'denied';
const myPhone = () => (pushOn ? get(`phone-${H.device()}`) : null); let nudge = true;
const partner = () => esc(adults().filter((p) => p.id !== me).map((p) => p.name).join(' or ') || 'your partner');
function notices() {
  const o = adults().filter((p) => p.id !== me); const r = get('relay'); const show = btn('pushshow', 'Show me one'); const why = `<p>This phone can tell you when ${partner()} adds something, changes a day or needs an answer, even with Little One closed.</p>`;
  if (DEMO || !r) return `${why}<div class="b-row">${btn('pushset', DEMO ? 'What setting it up takes' : 'Set up')}${show}</div>`;
  const them = o.map((p) => `<p class="b-soft">${esc(p.name)}: ${phones(p.id).length ? 'on' : 'not turned on yet'}</p>`).join(''); const oops = snag ? `<p class="b-warn">The last one didn't get through. ${snag === 'relay' ? "The relay isn't answering properly. Check it under Set up." : `Apple or Google turned it down (${snag}). Turn notifications off and on again on ${partner()}'s phone.`}</p>` : '';
  if (myPhone()) return `<p><b>On for this phone</b></p>${them}${oops}<div class="b-row">${btn('pushtest', 'Send a test')}${btn('pushoff', 'Turn off')}${btn('pushset', 'Set up again', '', 'txt')}</div>`;
  if (!able()) return `${why}<p class="b-soft">This browser can't do it. On an iPhone, open Little One from its Home Screen icon. It needs iOS 16.4 or later.</p>${them}`;
  return `${why}${blocked() ? '<p class="b-warn">Notifications are blocked for Little One on this phone. On an iPhone, go to Settings, Notifications, Little One, and allow them.</p>' : ''}<div class="b-row">${btn('pushon', 'Turn on for this phone', '', 'main')}${show}</div>${them}${oops}`;
}
const nudgeBox = () => (nudge && !DEMO && get('relay') && !pushOn && able() && !blocked() ? `<div class="b-box"><h2>Let this phone tell you</h2><p>When ${partner()} adds something or needs an answer, even with Little One closed.</p><div class="b-row">${btn('pushon', 'Turn on', '', 'main')}${btn('pushno', 'Not now')}</div></div>` : '');
// Keep this phone's address current. Phones change it now and then, and a new relay key needs a new one.
async function checkPush() {
  if (DEMO || !('serviceWorker' in navigator)) return; if (!swr) { swr = await navigator.serviceWorker.ready; if (area === 'board') draw(); } const r = get('relay'); if (!pushOn || !r || !able() || !me) return;
  try {
    let sub = await swr.pushManager.getSubscription(); const x = get(`phone-${H.device()}`);
    if (sub && x && x.ep === sub.endpoint && x.pub === r.pub && x.who === me) return;
    if (sub && (!x || x.pub !== r.pub)) { await sub.unsubscribe(); sub = null; } if (!sub) sub = await swr.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Notify.un64(r.pub) }); await keepPhone(sub, r);
  } catch { if (Notification.permission === 'granted') return; pushOn = false; await kvDel('boardPush'); const x = get(`phone-${H.device()}`); if (x) await save(gone(x)); else draw(); } // no internet: next time. Otherwise it has been switched off in the phone's own settings
}
async function keepPhone(sub, r) { const j = sub.toJSON(); const id = `phone-${H.device()}`; await save({ id, t: 'phone', who: me, ep: j.endpoint, k: j.keys.p256dh, a: j.keys.auth, pub: r.pub, by: me, at: 0, updatedAt: after(id) }); }
const count = (n) => { if (!pushOn || !navigator.setAppBadge) return; (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); if (area === 'board' && document.visibilityState === 'visible' && swr && swr.getNotifications) swr.getNotifications().then((l) => l.forEach((x) => x.close())).catch(() => {}); };
// What one looks like, made from what's really on the board.
function sample() {
  const o = adults().find((p) => p.id !== me); if (!o) return { title: 'Family board', body: "There's something new for you." }; const q = asks(); const x = q.length ? q : all('event').filter((e) => nextOf(e)).slice(0, 1);
  const l = lines(Object.fromEntries(x.map((y) => [y.id, [0, 0]])), o.id); return l.out.length ? letter(l) : { title: `From ${o.name}`, body: `${o.name} added something to the Family board.` };
}
function banner(m) {
  const had = $('b-note'); if (had) had.remove(); const e = document.createElement('button'); e.type = 'button'; e.id = 'b-note'; e.innerHTML = `<img src="icons/icon-192.png" alt=""><span><b>${esc(m.title)}</b><small>now</small><span>${esc(m.body)}</span></span>`;
  document.body.append(e); const go = () => { e.classList.add('off'); setTimeout(() => e.remove(), calm() ? 0 : 300); }; const t = setTimeout(go, 7000); e.onclick = () => { clearTimeout(t); go(); openBoard(); };
}
const openBoard = () => { tab = 'dates'; sel = today(); month = false; setArea('board'); };
const tidyUrl = (v) => { let u = String(v || '').trim().toLowerCase(); if (u && !/^https?:/.test(u)) u = `https://${u}`; try { u = new URL(u).origin.replace(/^http:/, 'https:'); } catch { return ''; } return RELAY.test(u) ? u : ''; };
async function relayForm() {
  const now1 = get('relay'); let key = (await kvGet('boardRelayKey')) || (now1 && now1.key) || Sync.randomId(18); if (!DEMO) await kvSet('boardRelayKey', key); else key = 'only-made-in-the-real-app'; const code = Notify.relayCode(key, location.origin === 'null' ? 'https://example.com' : location.origin);
  H.openSheet('Set up notifications', `<p>Apple won't take a notification straight from an app like this one, so it needs a small relay to hand it on. You set it up once, for both phones, and it's easiest on a computer. It's free, it's yours, and it can't read the messages.</p>
  <ol class="b-steps"><li><b>Make a free account</b> with Cloudflare, which runs the relay. <a href="https://dash.cloudflare.com/sign-up" target="_blank" rel="noopener noreferrer">Open Cloudflare</a></li><li>In <b>Workers &amp; Pages</b>, create an application, start from <b>Hello World</b>, and press <b>Deploy</b>.</li><li>Press <b>Edit code</b>, delete what's there, paste this in, and press <b>Deploy</b> again.<div class="b-row">${`<button type="button" class="b-btn" data-f="copy">Copy the code</button>`}${SHARE ? '<button type="button" class="b-btn" data-f="share">Send it to your computer</button>' : ''}</div><details><summary>See the code</summary><pre class="b-code" tabindex="0" aria-label="The code to paste">${esc(code)}</pre></details></li><li>Copy the address that ends in <b>workers.dev</b> and paste it here.${fld('br-url', 'Address', now1 ? now1.url : '', 'url', 'placeholder="little-one.yourname.workers.dev" autocapitalize="off" spellcheck="false"')}</li></ol>
  <p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save" ${DEMO ? 'disabled' : ''}>${DEMO ? 'Only works in the real app' : 'Check it and save'}</button></div>${now1 ? '<button type="button" class="btn danger block mt10" data-f="del">Stop notifications on every phone</button>' : ''}`, { full: true, onMount: (b) => {
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f]'); if (!x || x.disabled) return; const f = x.dataset.f; const err = $('bf-err');
      if (f === 'copy') { try { await navigator.clipboard.writeText(code); H.toast('Code copied'); } catch { b.querySelector('details').open = true; H.toast('Press and hold the code to copy it'); } return; }
      if (f === 'share') { try { await navigator.share({ text: code }); } catch { /* closed */ } return; }
      if (f === 'del') { await save([gone(now1), ...all('phone').map(gone)]); pushOn = false; await kvDel('boardPush'); H.closeSheet(); H.toast('Notifications are off on every phone'); return; }
      const url = tidyUrl($('br-url').value); if (!url) { err.textContent = 'Paste the whole address. It ends in workers.dev.'; return; } x.disabled = true; x.textContent = 'Checking…'; err.textContent = '';
      const a = await Notify.check(url, key); x.disabled = false; x.textContent = 'Check it and save'; if (a !== 'ok') { err.textContent = a === 'key' ? "That relay is running, but with different code. Copy the code again, paste all of it, and press Deploy." : "Nothing answered there. Check the address, and that you pressed Deploy after pasting the code."; return; }
      snag = ''; const k = now1 && now1.pub ? { pub: now1.pub, d: now1.d } : await Notify.newKeys(); await save({ id: 'relay', t: 'relay', url, key, ...k, by: me, at: 0, updatedAt: after('relay') }); await kvDel('boardRelayKey'); H.closeSheet(); H.toast('The relay works. Now turn it on for this phone'); tab = 'family'; draw();
    };
  } });
}
const startSide = () => { try { return localStorage.getItem('lo-start') === 'board' ? 'board' : 'journal'; } catch { return 'journal'; } };

function draw() {
  const n = people().length ? news().length + (asks().some(due) ? 1 : 0) : 0; count(n); const dot = $('b-dot'); if (dot) dot.hidden = !n;
  const sw = document.querySelector('button[data-area="board"]'); if (sw) sw.setAttribute('aria-label', n ? `Family board, ${n} new` : 'Family board');
  if (area !== 'board') return;
  const ready = people().length && get(me); $('b-tabs').hidden = !ready;
  if (!people().length) {
    put('b-top', '<h2>Family board</h2>');
    if (H.syncOn() && !checked) { const e = H.syncError(); put('b-body', `<div class="b-box"><h2>${e ? "Can't check the shared storage" : 'Checking the shared storage…'}</h2><p>${e ? esc(e.message) : "Seeing if your partner has already started the board."}</p>${e ? btn('retry', 'Try again', '', 'main') : ''}</div>`); return; }
    if (!$('b-s1')) put('b-body', `<div class="b-box"><h2>Set up the board</h2><p>Three names and you're going. You can add more people later.</p>${fld('b-s1', "Your child's name", H.profile().childName)}${fld('b-s2', 'Your name', H.myName())}${fld('b-s3', "Your partner's name", '')}<p id="b-err" class="b-warn" role="alert"></p>${btn('setup', 'Create the board', '', 'main')}</div>`);
    return;
  }
  if (!get(me)) { put('b-top', '<h2>Family board</h2>'); put('b-body', `<div class="b-box"><h2>Which one are you?</h2><p>So this phone can show what's new for you.</p><div class="b-row">${adults().map((p) => btn('claim', esc(p.name), `data-i="${p.id}"`, 'main')).join('')}${btn('new', 'Someone else', 'data-t="person" data-k="me"')}</div></div>`); return; }
  document.querySelectorAll('[data-btab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.btab === (tab === 'care' ? 'dates' : tab))));
  ({ dates: drawDates, todo: drawTodo, docs: drawDocs, family: drawFamily, care: drawCare })[tab]();
}
// The most each box can keep. Without this, anything longer was cut off when it saved, with no warning.
const MAX = { place: 160, bring: 200, name: 40, phone: 30, label: 80, title: 120, note: 300, value: 600, notes: 2000, pname: 40, qname: 40, mayname: 40, s1: 40, s2: 40, s3: 40 };
const max = (id) => { const n = MAX[id.replace(/^b[a-z]?-/, '')] || (/^ba-why/.test(id) ? 200 : 0); return n ? `maxlength="${n}"` : ''; };
const fld = (id, l, v = '', type = 'text', x = '') => `<div class="field"><label class="label" for="${id}">${l}</label><input class="input" id="${id}" type="${type}" value="${esc(v)}" autocomplete="off" ${x} ${max(id)}></div>`;

// ---------------- forms (in the app's own sheet)
const area2 = (id, l, v) => `<div class="field"><label class="label" for="${id}">${l}</label><textarea class="textarea" id="${id}" rows="3" ${max(id)}>${esc(v)}</textarea></div>`;
const pickr = (id, l, o, v) => `<div class="field"><label class="label" for="${id}">${l}</label><select class="select" id="${id}">${o.map(([k, n]) => `<option value="${esc(k)}" ${k === String(v ?? '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
const two = (a, b) => `<div class="b-two">${a}${b}</div>`;
const COLOURS = ['Yellow', 'Blue', 'Berry', 'Teal', 'Violet', 'Brown'];
const who = (first) => [...first, ...adults().map((p) => [p.id, p.name])];
const lift = (first) => [...who(first), ...all('helper').map((h) => [h.id, h.name])];
const isKid = (i) => { const p = get(i); return !!p && p.kind === 'child'; };
const F = {
  event: { n: 'date', k: ['title', 'date', 'to', 'start', 'end', 'place', 'drop', 'pick', 'repeat', 'until', 'bring', 'notes'],
    body: (v) => fld('bf-title', 'What is it?', v.title, 'text', 'placeholder="First day of school"') + two(fld('bf-date', 'Date', v.date, 'date'), fld('bf-to', 'Last day, if longer', v.to, 'date')) + two(fld('bf-start', 'Starts', v.start, 'time'), fld('bf-end', 'Ends', v.end, 'time'))
      + `<fieldset class="b-fs"><legend class="label">Who needs to be there?</legend>${people().map((p) => `<label class="b-ck"><input type="checkbox" data-who="${p.id}" ${(v.who || []).includes(p.id) ? 'checked' : ''}>${esc(p.name)}</label>`).join('')}</fieldset>`
      + fld('bf-place', 'Where?', v.place, 'text', 'placeholder="School hall, or an address"') + `<div id="bf-lift" ${(v.who || []).some(isKid) ? '' : 'hidden'}>${two(pickr('bf-drop', 'Drop-off', lift([['', 'Not needed'], ['?', 'Still to decide']]), v.drop), pickr('bf-pick', 'Pick-up', lift([['', 'Not needed'], ['?', 'Still to decide']]), v.pick))}</div>`
      + `<div id="bf-rep">${two(pickr('bf-repeat', 'Repeats', [['', 'Just once'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['fortnightly', 'Every 2 weeks'], ['monthly', 'Every month'], ['yearly', 'Every year']], v.repeat), `<div id="bf-un" ${v.repeat ? '' : 'hidden'}>${fld('bf-until', 'Repeat until', v.until, 'date')}</div>`)}</div>` + fld('bf-bring', 'What to bring', v.bring, 'text', 'placeholder="Goggles, towel"') + area2('bf-notes', 'Notes', v.notes),
    bad: (v) => (!v.title ? 'Give it a name.' : !v.date ? 'Choose a date.' : v.to && v.to < v.date ? 'The last day is before the first.' : v.to && v.repeat ? 'Use either a last day or a repeat, not both.' : v.start && v.end && v.end <= v.start && !(v.to > v.date) ? 'It ends before it starts.' : v.until && v.until < v.date ? 'The repeat ends before it begins.' : '') },
  task: { n: 'job', k: ['title', 'owner', 'due', 'notes'], body: (v) => fld('bf-title', 'What needs doing?', v.title, 'text', 'placeholder="Return the enrolment form"') + two(pickr('bf-owner', 'Whose job?', who([['', 'Either of you']]), v.owner), fld('bf-due', 'Due', v.due, 'date')) + area2('bf-notes', 'Notes', v.notes), bad: (v) => (v.title ? '' : 'Say what needs doing.') },
  doc: { n: 'document', k: ['title', 'cat', 'event', 'notes'], body: (v) => (v.id ? '' : `<div class="field"><label class="label" for="bf-file">File</label><input class="input" id="bf-file" type="file" accept="image/*,application/pdf,.pdf,.doc,.docx,.txt"><p class="hint">Photo, PDF or Word file, up to 10 MB.</p></div>`) + fld('bf-title', 'Name', v.title, 'text', 'placeholder="Prep booklist"') + pickr('bf-cat', 'Type', [...new Set(['School', 'Childcare', 'Health', 'Activities', 'Other', v.cat || 'School'])].map((x) => [x, x]), v.cat || 'School') + pickr('bf-event', 'Goes with a date?', [['', 'No'], ...all('event').filter((e) => (nextOf(e) && !e.of) || e.id === v.event).sort((a, b) => (a.date < b.date ? -1 : 1)).map((e) => [e.id, `${e.title}, ${short(e.date)}`])], v.event) + area2('bf-notes', 'Notes', v.notes), bad: (v) => (v.title ? '' : 'Give it a name.') },
  person: { n: 'person', k: ['name', 'kind', 'c'], body: (v) => fld('bf-name', 'Name', v.name) + two(pickr('bf-kind', 'They are', [['child', 'A child'], ['adult', 'An adult']], v.kind), pickr('bf-c', 'Colour', COLOURS.map((n, i) => [String(i), n]), String(v.c ?? people().length % 6))), bad: (v) => (v.name ? '' : 'Add a name.') },
  info: { n: 'detail', k: ['label', 'value'], body: (v) => fld('bf-label', 'What is it?', v.label, 'text', 'placeholder="Bell times"') + area2('bf-value', 'Detail', v.value), bad: (v) => (v.label && v.value ? '' : 'Fill in both boxes.') },
  hol: { n: 'break', k: ['title', 'from', 'to'], body: (v) => fld('bf-title', 'What is it?', v.title, 'text', 'placeholder="Pupil-free day" maxlength="80"') + two(fld('bf-from', 'First day off', v.from, 'date'), fld('bf-to', 'Last day off', v.to, 'date')), bad: (v) => { if (v.from && !v.to) v.to = v.from; return !v.title ? 'Give it a name.' : !v.from ? 'Choose the first day.' : v.to < v.from ? 'The last day is before the first.' : num(v.to) - num(v.from) > 90 ? 'That is longer than 90 days.' : ''; } },
  helper: { n: 'helper', k: ['name', 'phone', 'c'], body: (v) => fld('bf-phone', 'Phone number', v.phone, 'tel', 'placeholder="Optional"') + two(fld('bf-name', 'Name', v.name), pickr('bf-c', 'Colour', COLOURS.map((n, i) => [String(i), n]), String(v.c ?? 3))), bad: (v) => (v.name ? '' : 'Add a name.') },
};
// Say what really happened to a change: shared, waiting for the internet, or stuck.
const stuck = () => { const e = H.syncOn() ? H.syncError() : null; return e && e.code !== 'offline' && (!['http', 'rate', 'conflict'].includes(e.code) || now() - okAt > 6e5) ? e : null; };
const kept = () => (!H.syncOn() ? 'Saved on this phone' : navigator.onLine === false ? "Saved. It will be shared once you're back online" : stuck() ? "Saved on this phone, but it can't be shared yet" : 'Saved and shared');
const newFile = () => Sync.randomId(12);
const uid = () => `b${Date.now().toString(36)}${Sync.randomId(4)}`;
function form(t, v, claim, day) {
  const f = F[t]; const edit = !!(v.id && get(v.id)); const some = t === 'event' && edit && !!v.repeat && !!day; let one = some; const single = t === 'event' && !!v.of; // some: opened from one day of something that repeats. single: a day that has already been changed
  const label = () => (!some ? 'Save' : one ? 'Save for this day only' : 'Save for every time');
  H.openSheet(`${v.id ? 'Edit' : 'Add a'} ${f.n}`, `${some ? `<div class="b-seg" role="group" aria-label="What are you changing?"><button type="button" class="b-btn" data-f="one">Only ${short(day)}</button><button type="button" class="b-btn" data-f="all">Every time</button></div>` : ''}${t === 'event' && !v.id ? '<button type="button" class="b-btn b-wide" data-f="letter">Add dates from a letter or email</button>' : ''}${f.body(v)}<p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save">${label()}</button></div>${single && get(v.of) ? '<button type="button" class="btn ghost block mt10" data-f="usual">Back to the usual</button>' : ''}${edit ? `<button type="button" class="btn danger block mt10" data-f="del">${single ? 'Skip this day' : 'Delete'}</button>` : ''}`, { full: t === 'event', onMount: (b) => {
    let armed = false; const F1 = (k) => b.querySelector(`[data-f="${k}"]`);
    const scope = () => { // which day this is about decides which fields make sense
      const lone = one || single; $('bf-rep').hidden = lone; $('bf-to').closest('.field').hidden = lone; if (!some) return; armed = false;
      $('bf-date').value = one ? day : v.date; b.querySelector('label[for="bf-date"]').textContent = one ? 'Date' : 'First date'; F1('save').textContent = label(); F1('del').textContent = one ? 'Skip this day' : 'Delete every one'; F1('one').setAttribute('aria-pressed', String(one)); F1('all').setAttribute('aria-pressed', String(!one));
    }; if (some || single) scope();
    // Drop-off and pick-up only matter when a child is going.
    b.onchange = (ev) => { if (ev.target.id === 'bf-repeat') $('bf-un').hidden = !ev.target.value; if (ev.target.dataset.who && $('bf-lift')) $('bf-lift').hidden = ![...b.querySelectorAll('[data-who]:checked')].some((c) => isKid(c.dataset.who)); };
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f]'); if (!x || x.disabled) return; const err = $('bf-err');
      if (x.dataset.f === 'letter') { letterForm(); return; }
      if (x.dataset.f === 'one' || x.dataset.f === 'all') { one = x.dataset.f === 'one'; scope(); return; }
      if (x.dataset.f === 'usual') { const e = get(v.of); H.closeSheet(); await usualDay(v.id); H.toast('Back to the usual', { label: 'Undo', fn: () => save([{ ...v, updatedAt: after(v.id) }, { ...get(e.id), skip: [...get(e.id).skip, v.on], updatedAt: after(e.id) }]) }); return; }
      if (x.dataset.f === 'del' && one) { H.closeSheet(); await skipDay(v.id, day); return; }
      if (x.dataset.f === 'del' && single) { const e = get(v.of); H.closeSheet(); await save([gone(v), ...(e && !e.skip.includes(v.on) ? [{ ...e, skip: [...e.skip, v.on], updatedAt: after(e.id) }] : [])]); H.toast(`Skipped ${short(v.date)}`, { label: 'Undo', fn: () => save({ ...v, updatedAt: after(v.id) }) }); return; }
      if (x.dataset.f === 'del') {
        if (!armed) { armed = true; x.textContent = some ? 'Tap again to delete every one' : 'Tap again to delete'; const n = all('care').filter((c) => c.date >= today() && [c.p, c.q].includes(v.id)).length; if (n) err.textContent = `${v.name} is down for ${days(n)} of holiday care. ${n === 1 ? 'It' : 'They'}'ll need someone else.`; return; }
        const old = get(v.id); if (t === 'doc') { up = up.filter((i) => i !== old.id); del.push(old.file); await kvDel(`boardfile:${old.file}`); }
        await save(gone(old)); H.closeSheet();
        if (t === 'doc') H.toast('Document deleted'); else H.toast('Deleted', { label: 'Undo', fn: () => save({ ...old, updatedAt: after(old.id) }) }); return;
      }
      const n = Object.fromEntries(f.k.map((k) => [k, $(`bf-${k}`).value.trim()])); if (one || single) { n.repeat = ''; n.to = ''; } if (t === 'event' && !n.repeat) n.until = ''; if (t === 'event') n.who = [...b.querySelectorAll('[data-who]:checked')].map((c) => c.dataset.who); if (t === 'event' && !n.who.some(isKid)) { n.drop = ''; n.pick = ''; }
      const file = $('bf-file') && $('bf-file').files[0]; if (file && !n.title) n.title = file.name.replace(/\.[^.]+$/, '');
      const bad = t === 'doc' && !edit && !file ? 'Choose a file.' : f.bad(n); if (bad) { err.textContent = bad; return; }
      const was1 = one ? asDay(v, day) : v; const same = (k) => (Array.isArray(n[k]) ? [...n[k]].sort().join() === [...(was1[k] || [])].sort().join() : n[k] === String(was1[k] ?? ''));
      const diff = Object.fromEntries(Object.entries(n).filter(([k]) => !edit || !same(k))); // only what was changed on this form
      if (one) { H.closeSheet(); if (!Object.keys(diff).length) return; sel = n.date; tab = 'dates'; await save(justDay(get(v.id) || v, day, diff)); H.toast(kept()); return; }
      x.disabled = true; x.textContent = 'Saving…';
      try {
        const id = v.id || uid(); let o = { ...v, ...(get(v.id) || {}), ...diff, id, t }; if (single) o.own = [...o.own, ...Object.keys(diff)];
        if (file) { const r = await shrink(file); if (r.bytes.length > 10 * 1048576) throw new Error('That file is over 10 MB. Try a smaller version.'); o = { ...o, file: newFile(), type: r.type, ext: r.ext, size: r.bytes.length, added: now() }; await kvSet(`boardfile:${o.file}`, { bytes: r.bytes, type: r.type }); up.push(id); }
        if (t === 'event' && v.repeat !== n.repeat) o.skip = [];
        if (claim) { me = id; await kvSet('boardMe', me); }
        if (t === 'event') sel = n.date > today() || edit ? n.date : sel; if (t === 'event') tab = 'dates';
        if (t === 'hol') { brk = id; picked.clear(); }
        await save(fresh(o)); H.closeSheet(); H.toast(kept());
      } catch (e) { err.textContent = e.message || "That didn't save. Try again."; x.disabled = false; x.textContent = label(); }
    };
  } });
}
// ---------------- school days
const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const rowHTML = (y) => `<div class="b-sp"><div class="b-two"><label class="label">Date<input class="input" type="date" data-y="date" value="${esc(y.date)}"></label><label class="b-ck"><input type="checkbox" data-y="off" ${y.off ? 'checked' : ''}>No school</label></div><div class="b-two" data-times ${y.off ? 'hidden' : ''}><label class="label">Starts<input class="input" type="time" data-y="start" value="${esc(y.start)}"></label><label class="label">Finishes<input class="input" type="time" data-y="end" value="${esc(y.end)}"></label></div><button type="button" class="b-btn txt" data-f="rm">Remove this day</button></div>`;
const checkTimes = (a, b) => (!a || !b ? 'needs a start and a finish time' : b <= a ? 'finishes before it starts' : '');
function schoolForm(p) {
  const v = p || { title: 'School', who: kids().map((k) => k.id), from: (TERMS[year()] || [['']])[0][0], until: (TERMS[year()] || [0, 0, 0, ['', '']])[3][1], start: '08:50', end: '15:20', hols: true, week: Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, { drop: '', pick: '' }])), special: [] };
  const ppl = (d, k) => `<select class="select" data-w="${d}" data-k="${k}" aria-label="${DAYS[d]} ${k === 'drop' ? 'drop-off' : 'pick-up'}">${lift([['', k === 'drop' ? 'Drop-off' : 'Pick-up'], ['?', 'To decide']]).map(([i, n]) => `<option value="${esc(i)}" ${i === ((v.week[d] || {})[k] || '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  H.openSheet('School days and times', `${fld('bs-title', 'School', v.title, 'text', 'maxlength="80"')}<fieldset class="b-fs"><legend class="label">Who goes?</legend>${kids().map((k) => `<label class="b-ck"><input type="checkbox" data-who="${k.id}" ${v.who.includes(k.id) ? 'checked' : ''}>${esc(k.name)}</label>`).join('')}</fieldset>
  ${two(fld('bs-from', 'First day', v.from, 'date'), fld('bs-until', 'Last day', v.until, 'date'))}<h3 class="b-h">The usual week</h3>${two(fld('bs-start', 'Starts', v.start, 'time'), fld('bs-end', 'Finishes', v.end, 'time'))}
  ${[1, 2, 3, 4, 5].map((d) => `<div class="b-wk"><label class="b-ck"><input type="checkbox" data-day="${d}" ${v.week[d] ? 'checked' : ''}>${DAYS[d].slice(0, 3)}</label>${ppl(d, 'drop')}${ppl(d, 'pick')}</div>`).join('')}
  <label class="b-ck b-full"><input type="checkbox" id="bs-hols" ${v.hols ? 'checked' : ''}>Leave out Victorian school holidays and public holidays</label>
  <h3 class="b-h">Shorter days and days off</h3><p class="hint">Add each day that's different from the usual week. Every new one starts with the next school day and the last times you used.</p><div id="bs-sp">${v.special.filter((y) => !swapOnly(v, y)).map((y) => rowHTML(y.off ? y : { ...y, start: y.start || v.start, end: y.end || v.end })).join('')}</div><button type="button" class="b-btn mt10" data-f="more">Add a different day</button>
  <p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save">Save</button></div>${p ? '<button type="button" class="btn danger block mt10" data-f="del">Delete</button>' : ''}`, { full: true, onMount: (b) => {
    let armed = false; const rows = () => [...b.querySelectorAll('.b-sp')].map((e) => Object.fromEntries([...e.querySelectorAll('[data-y]')].map((i) => [i.dataset.y, i.type === 'checkbox' ? i.checked : i.value])));
    b.onchange = (ev) => { if (ev.target.dataset.y === 'off') ev.target.closest('.b-sp').querySelector('[data-times]').hidden = ev.target.checked; };
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f]'); if (!x || x.disabled) return; const f = x.dataset.f; const err = $('bf-err');
      if (f === 'rm') { x.closest('.b-sp').remove(); return; }
      if (f === 'more') {
        const l = rows(); const last = l[l.length - 1]; const used = l.map((y) => y.date).filter(Boolean).sort(); const on = [...b.querySelectorAll('[data-day]:checked')].map((d) => +d.dataset.day);
        let n = used.length ? num(used[used.length - 1]) + 1 : num($('bs-from').value || today()); for (let i = 0; i < 14 && !on.includes(wd(n) + 1); i++) n++;
        const t = [...l].reverse().find((y) => !y.off && y.start) || last; $('bs-sp').insertAdjacentHTML('beforeend', rowHTML({ date: str(n), start: (t && t.start) || $('bs-start').value, end: (t && t.end) || '' })); $('bs-sp').lastElementChild.scrollIntoView({ block: 'center' }); return;
      }
      if (f === 'del') { if (!armed) { armed = true; x.textContent = 'Tap again to delete'; return; } await save({ id: p.id, t: 'school', by: me, updatedAt: after(p.id), deleted: true }); H.closeSheet(); H.toast('Deleted', { label: 'Undo', fn: () => save({ ...p, updatedAt: after(p.id) }) }); return; }
      const g = (i) => $(i).value.trim(); const week = {}; b.querySelectorAll('[data-day]:checked').forEach((c) => { const d = c.dataset.day; const w = (k) => b.querySelector(`[data-w="${d}"][data-k="${k}"]`).value; week[d] = { drop: w('drop'), pick: w('pick') }; });
      const l = rows().filter((y) => y.date); const twice = l.find((y, i) => l.findIndex((z) => z.date === y.date) !== i); const odd = l.find((y) => !y.off && checkTimes(y.start, y.end)); const t = checkTimes(g('bs-start'), g('bs-end'));
      const bad = !g('bs-from') ? 'Choose the first day.' : g('bs-until') && g('bs-until') < g('bs-from') ? 'The last day is before the first.' : t ? `The usual week ${t}.` : !Object.keys(week).length ? 'Tick at least one day in the usual week.' : twice ? `${short(twice.date)} is listed twice.` : odd ? `${short(odd.date)} ${checkTimes(odd.start, odd.end)}.` : '';
      if (bad) { err.textContent = bad; err.scrollIntoView({ block: 'center' }); return; }
      const keep = Object.fromEntries(v.special.map((y) => [y.date, y])); x.disabled = true;
      const latest = get(v.id) || v; const pickOne = (a, b, c) => (J(c) === J(a) ? b : c); // left alone on this form: take the latest. Changed here: take this form's.
      const by = (l1) => Object.fromEntries(l1.map((y) => [y.date, y])); const asWas = (y) => { const o = keep[y.date]; return o && !o.start && !o.end && y.start === v.start && y.end === v.end ? { ...y, start: '', end: '' } : y; }; const [ka, kb, kc] = [keep, by(latest.special), by([...v.special.filter((y) => swapOnly(v, y)), ...l.map((y) => ({ ...keep[y.date], ...asWas(y) }))])]; const special = [...new Set([...Object.keys(kb), ...Object.keys(kc)])].map((d) => pickOne(ka[d], kb[d], kc[d])).filter(Boolean);
      const wk = Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, pickOne(v.week[d], latest.week[d], week[d])]).filter((y) => y[1])); const put1 = (k, c) => (p ? pickOne(v[k], latest[k], c) : c);
      await save(fresh({ id: v.id || uid(), t: 'school', title: put1('title', g('bs-title')), who: put1('who', [...b.querySelectorAll('[data-who]:checked')].map((c) => c.dataset.who)), from: put1('from', g('bs-from')), until: put1('until', g('bs-until')), start: put1('start', g('bs-start')), end: put1('end', g('bs-end')), hols: put1('hols', $('bs-hols').checked), week: wk, special }));
      const first = l.map((y) => y.date).concat(g('bs-from')).sort()[0]; if (first >= today()) sel = first; tab = 'dates'; H.closeSheet(); draw(); scrollTo(0, 0); H.toast('School days saved');
    };
  } });
}
function dayForm(p, d) {
  const y = p.special.find((k) => k.date === d) || {}; const more = get(`pack-${p.id}-${d}`); const had = more ? more.d[0] : ''; const base = schoolOn({ ...p, special: [] }, num(d)); const n = base || p; const usual = (k) => lift([['', 'As usual'], ['?', 'Still to decide']]);
  H.openSheet(short(d), `<label class="b-ck"><input type="checkbox" id="bd-off" ${y.off ? 'checked' : ''}>No school this day</label>${two(fld('bd-start', 'Starts', y.start || n.start, 'time'), fld('bd-end', 'Finishes', y.end || n.end, 'time'))}${two(pickr('bd-drop', 'Drop-off', usual(), y.drop), pickr('bd-pick', 'Pick-up', usual(), y.pick))}${fld('bd-bring', 'Also bring', had, 'text', 'placeholder="Book Week costume"')}${fld('bd-note', 'Note', y.note, 'text', 'placeholder="Pick up from the hall"')}<p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save">Save</button></div>${y.date || had ? '<button type="button" class="btn ghost block mt10" data-f="back">Back to the usual day</button>' : ''}`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f]'); if (!x || x.disabled) return; const cur = get(p.id) || p; const rest = cur.special.filter((k) => k.date !== d); const g = (i) => $(i).value.trim();
      const out = []; let bring = '';
      if (x.dataset.f === 'save') {
        const off = $('bd-off').checked; const bad = off ? '' : checkTimes(g('bd-start'), g('bd-end')); if (bad) { $('bf-err').textContent = `This day ${bad}.`; return; } bring = g('bd-bring');
        const usual1 = (a, b) => (base && a === b ? '' : a || ''); const on = (o, st, en, dr, pi, no) => JSON.stringify([!!o, usual1(st, n.start), usual1(en, n.end), dr || '', pi || '', no || '']); // hours left as usual keep following the usual week
        if (on(off, g('bd-start'), g('bd-end'), g('bd-drop'), g('bd-pick'), g('bd-note')) !== on(y.off, y.start, y.end, y.drop, y.pick, y.note)) out.push(fresh({ ...cur, special: [...rest, { date: d, off, start: usual1(g('bd-start'), n.start), end: usual1(g('bd-end'), n.end), drop: g('bd-drop'), pick: g('bd-pick'), note: g('bd-note') }] }));
      } else if (y.date) out.push(fresh({ ...cur, special: rest }));
      if (bring !== had) out.push(fresh({ id: `pack-${p.id}-${d}`, t: 'pack', p: p.id, on: d, d: [bring] }));
      x.disabled = true; if (out.length) await save(out); H.closeSheet(); if (out.length) H.toast(kept());
    };
  } });
}
function packForm(p) {
  if (!p) return; const id = `pack-${p.id}`; const v = (get(id) || { d: [] }).d; const on = [1, 2, 3, 4, 5].filter((k) => p.week[k]); const eg = { 0: 'Hat, lunch, drink bottle', 1: 'Library book', 2: 'Runners' };
  H.openSheet('What goes in the bag', `<p class="hint">Put a comma between things. They show the day before, and either of you can tick them off.</p>${[0, ...on].map((k, i) => fld(`bk-${k}`, k ? DAYS[k] : 'Every school day', v[k], 'text', `maxlength="200" ${eg[i] ? `placeholder="${eg[i]}"` : ''}`)).join('')}<div class="actions"><button type="button" class="btn primary block" data-f="save">Save</button></div>`, { full: true, onMount: (b) => {
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f="save"]'); if (!x || x.disabled) return; x.disabled = true; const d = [...((get(id) || { d: [] }).d)]; let n = 0;
      [0, ...on].forEach((k) => { const w = $(`bk-${k}`).value.trim(); if (w !== (v[k] || '')) { d[k] = w; n++; } }); // only what was changed here, on top of the latest
      if (n) await save(fresh({ id, t: 'pack', p: p.id, on: '', d })); H.closeSheet(); if (n) H.toast(kept());
    };
  } });
}
// ---------------- dates from a letter: paste the words, look over what was found, and add the ones you want
let letter1 = ''; // kept while the app is open, in case the form is closed part way
const byThen = (d) => `${short(d)}${Math.abs(num(d) - num(today())) > 183 ? ` ${d.slice(0, 4)}` : ''}`;
const whenOf = (f) => (f.until ? `Every ${fmt(f.days[0], { weekday: 'long' })}, ${byThen(f.days[0]).replace(/^\S+ /, '')} to ${byThen(f.until).replace(/^\S+ /, '')}` : f.to ? `${byThen(f.days[0])} to ${byThen(f.to)}` : f.days.length > 5 ? `${f.days.length} days, from ${byThen(f.days[0])} to ${byThen(f.days[f.days.length - 1])}` : f.days.map(byThen).join(', '));
const same1 = (v) => v.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const onBoard = (f) => !!same1(f.title) && f.days.every((d) => all('event').some((e) => falls(e, num(d)) && same1(e.title) === same1(f.title)) || all('task').some((x) => x.due === d && same1(x.title) === same1(f.title)));
function letterForm() {
  const plans = all('school').filter((p) => p.from); const can = navigator.clipboard && navigator.clipboard.readText;
  H.openSheet('Dates from a letter', '', { full: true, onMount: (b) => {
    let l = []; const names = { date: 'A date', job: 'A job to do', ...(plans.length ? { short: 'Different times', off: 'No school' } : {}) };
    const sub = (k, s1, e1) => (k === 'off' ? 'No school' : k === 'job' ? 'Due by then' : s1 && e1 ? `${t12(s1)} to ${t12(e1)}` : s1 ? t12(s1) : e1 ? `Until ${t12(e1)}` : 'No time given');
    const ask = (say) => {
      b.innerHTML = `<p class="b-sub">Paste the words from an email. For a letter on paper, take a photo, press and hold on the words in it, and copy them.</p>${can ? '<button type="button" class="b-btn b-wide" data-f="paste">Paste what I copied</button>' : ''}<div class="field"><label class="label" for="bl-text">The letter</label><textarea class="textarea" id="bl-text" rows="10" maxlength="20000" placeholder="Information night, Wednesday 10 February, 7pm in the hall">${esc(letter1)}</textarea><p class="hint">It's read on this phone and isn't sent anywhere.</p></div><p id="bf-err" class="b-warn" role="alert">${say || ''}</p><div class="actions"><button type="button" class="btn primary block" data-f="find">Find the dates</button></div>`; b.scrollTop = 0;
    };
    const row = (f, n) => `<div class="b-found" data-n="${n}"><label class="b-job"><input type="checkbox" data-on ${f.on ? 'checked' : ''}><span><b>${whenOf(f)}</b><small><span data-sub>${sub(f.kind, f.start, f.end)}</span>${f.had ? '. Already on the board' : f.maybe ? '. May have already passed' : ''}</small></span></label><div class="b-more" ${f.on ? '' : 'hidden'}>${f.odd ? "<p class=\"b-warn\">The day and the date in the letter don't match. Check which is right.</p>" : ''}<div class="field" data-name ${f.kind === 'short' || f.kind === 'off' ? 'hidden' : ''}><input class="input" data-title maxlength="120" value="${esc(f.title)}" aria-label="What is it, ${whenOf(f)}" placeholder="What is it?"></div><div class="b-two"><select class="select" data-kind aria-label="What kind of thing, ${whenOf(f)}">${Object.entries(names).map(([k, v]) => `<option value="${k}" ${k === f.kind ? 'selected' : ''}>${v}</option>`).join('')}</select><button type="button" class="b-btn txt" data-f="when" aria-expanded="false">${f.days.length === 1 && !f.to && !f.until ? 'Day and time' : 'Times'}</button></div><div data-when hidden>${f.days.length === 1 && !f.to && !f.until ? `<div class="field"><label class="label">Date<input class="input" type="date" data-date value="${f.days[0]}"></label></div>` : ''}<div class="b-two"><label class="label">Starts<input class="input" type="time" data-start value="${f.start}"></label><label class="label">Finishes<input class="input" type="time" data-end value="${f.end}"></label></div></div></div></div>`;
    const show = (past) => {
      b.innerHTML = `<p class="b-sub">Found ${l.length === 1 ? 'one thing' : `${l.length} things`}. Untick what you don't want.${past ? ` ${past === 1 ? 'One date' : `${past} dates`} that ${past === 1 ? 'has' : 'have'} already passed ${past === 1 ? 'was' : 'were'} left out.` : ''}</p><div class="b-finds">${l.map(row).join('')}</div>${plans.length > 1 ? pickr('bl-school', 'School days are for', plans.map((p) => [p.id, p.title]), plans[0].id) : ''}<label class="b-ck b-full"><input type="checkbox" id="bl-lift">Ask who's doing drop-off and pick-up</label><p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="add"></button></div><button type="button" class="btn ghost block mt10" data-f="back">Back to the letter</button>`; b.scrollTop = 0; count1();
    };
    const count1 = () => { const n = b.querySelectorAll('[data-on]:checked').length; const x = b.querySelector('[data-f="add"]'); x.textContent = n ? `Add ${n === l.length && n > 1 ? `all ${n}` : n}` : 'Nothing ticked'; x.disabled = !n; $('bl-lift').closest('label').hidden = ![...b.querySelectorAll('.b-found')].some((e) => e.querySelector('[data-on]').checked && e.querySelector('[data-kind]').value === 'date' && e.querySelector('[data-start]').value); };
    const find = () => { letter1 = $('bl-text').value; const r = findDates(letter1, today()); l = r.found.slice(0, 60).map((f) => { const had = onBoard(f); return { ...f, kind: names[f.kind] ? f.kind : 'date', had, on: !had && !f.maybe }; }); if (!l.length) { ask(!letter1.trim() ? 'Paste the letter first.' : r.past ? 'Every date in there has already passed.' : "No dates found in there. Try including the day and month, like 10 February."); return; } show(r.past); };
    ask();
    b.onchange = (ev) => { const e = ev.target.closest('.b-found'); if (!e) return; if (ev.target.matches('[data-on]')) e.querySelector('.b-more').hidden = !ev.target.checked; if (ev.target.matches('[data-kind]')) { const k = ev.target.value; e.querySelector('[data-name]').hidden = k === 'short' || k === 'off'; if (k === 'short') e.querySelector('[data-when]').hidden = false; } e.querySelector('[data-sub]').textContent = sub(e.querySelector('[data-kind]').value, e.querySelector('[data-start]').value, e.querySelector('[data-end]').value); const d1 = e.querySelector('[data-date]'); if (d1 && d1.value) e.querySelector('.b-job b').textContent = byThen(d1.value); count1(); };
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f]'); if (!x || x.disabled) return; const f = x.dataset.f; const err = (m, e) => { $('bf-err').textContent = m; if (e) e.scrollIntoView({ block: 'center' }); };
      if (f === 'paste') { try { const v = await navigator.clipboard.readText(); if (!v.trim()) { err('Nothing has been copied yet.'); return; } $('bl-text').value = v.slice(0, 20000); find(); } catch { $('bl-text').focus(); err('Press and hold in the box, then tap Paste.'); } return; }
      if (f === 'find') { find(); return; } if (f === 'back') { ask(); return; }
      if (f === 'when') { const w = x.closest('.b-found').querySelector('[data-when]'); w.hidden = !w.hidden; x.setAttribute('aria-expanded', String(!w.hidden)); return; }
      if (f !== 'add') return; const made = []; const plan = plans.length ? get(plans.length > 1 ? $('bl-school').value : plans[0].id) : null; let special = plan ? [...plan.special] : []; let school = 0; const lift2 = !$('bl-lift').closest('label').hidden && $('bl-lift').checked ? '?' : '';
      for (const e of b.querySelectorAll('.b-found')) {
        const g = l[+e.dataset.n]; if (!e.querySelector('[data-on]').checked) continue; const v = (k) => { const i = e.querySelector(`[data-${k}]`); return i ? i.value.trim() : ''; }; const kind = v('kind'); const title = v('title'); const start = v('start'); const end = v('end'); const name = whenOf(g);
        const days = e.querySelector('[data-date]') ? [v('date')] : g.days; const bad = !days[0] ? `Choose a date for ${title || name}.` : start && end && end <= start ? `${name} finishes before it starts.` : (kind === 'date' || kind === 'job') && !title ? `Say what's on ${name}.` : kind === 'short' && !start && !end ? `Add the times for ${name}, or choose something else.` : ''; if (bad) { err(bad, e); return; }
        if (kind === 'job') made.push({ id: uid(), t: 'task', title, due: g.until || g.to || days[days.length - 1], notes: g.note });
        else if (kind === 'date') { const base = { t: 'event', title, start, end, place: g.place, who: kids().map((k) => k.id), notes: g.note, drop: start ? lift2 : '', pick: start ? lift2 : '' }; if (g.until) made.push({ ...base, id: uid(), date: days[0], repeat: 'weekly', until: g.until }); else if (g.to) made.push({ ...base, id: uid(), date: days[0], ...(start ? { repeat: 'weekdays', until: g.to } : { to: g.to }) }); else days.forEach((d) => made.push({ ...base, id: uid(), date: d })); } else {
          const ds = g.until ? span(days[0], g.until).filter((d) => wd(num(d)) === wd(num(days[0]))) : g.to ? span(days[0], g.to) : days; ds.filter((d) => wd(num(d)) < 5).forEach((d) => { const y = { off: false, start: '', end: '', drop: '', pick: '', note: '', ...special.find((z) => z.date === d), date: d }; special = [...special.filter((z) => z.date !== d), kind === 'off' ? { ...y, off: true } : { ...y, off: false, start, end }]; school++; });
        }
      }
      const n = b.querySelectorAll('[data-on]:checked').length; x.disabled = true; const undo = await change([...made, ...(school ? [{ ...plan, special }] : [])].map(fresh)); letter1 = ''; tab = 'dates'; sel = today(); H.closeSheet(); draw(); scrollTo(0, 0);
      H.toast(`${n} added from the letter`, { label: 'Undo', fn: undo });
    };
  } });
}
// Phone photos become JPEGs of a sensible size, which also drops the location details photos carry.
async function shrink(f) {
  const ext = (f.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
  const raw = async () => ({ bytes: new Uint8Array(await f.arrayBuffer()), type: f.type || (ext === 'pdf' ? 'application/pdf' : 'application/octet-stream'), ext });
  if (!/^image\//.test(f.type)) return raw();
  const u = URL.createObjectURL(f);
  try {
    const im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, 2200 / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise((r) => { c.toBlob(r, 'image/jpeg', 0.86); }); return { bytes: new Uint8Array(await b.arrayBuffer()), type: 'image/jpeg', ext: 'jpg' };
  } catch (e) { throw new Error("That photo couldn't be read. Try a screenshot of it instead."); } finally { URL.revokeObjectURL(u); }
}
let viewUrl = '';
async function view(d) {
  let f = await kvGet(`boardfile:${d.file}`);
  if (!f) { if (!H.syncOn()) throw new Error("This document isn't on this phone."); H.toast('Opening…'); f = { bytes: await Sync.getDoc(H.cfg(), d.file), type: d.type }; await kvSet(`boardfile:${d.file}`, f); }
  if (viewUrl) URL.revokeObjectURL(viewUrl);
  // Only types that are safe to open get their own type; anything else is offered as a plain file to save.
  const type = ['application/pdf', 'image/jpeg', 'image/png', 'text/plain'].includes(d.type) ? d.type : 'application/octet-stream';
  const blob = new Blob([f.bytes], { type }); viewUrl = URL.createObjectURL(blob);
  const name = `${d.title.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'document'}.${d.ext || 'bin'}`; const img = /^image/.test(type);
  H.openSheet(d.title, `${img ? `<img class="b-img" src="${viewUrl}" alt="${esc(d.title)}">` : ''}${type === 'application/pdf' && !H.pdfHow() ? `<div class="actions"><a class="btn primary block" href="${viewUrl}" target="_blank" rel="noopener">Open the PDF</a></div>` : ''}<button type="button" class="btn ghost block mt10" data-f="share">Share or save a copy</button>${type === 'application/pdf' && H.pdfHow() ? `<p class="hint">${H.pdfHow()}</p>` : ''}<p class="hint">A copy you save or send is no longer locked.</p>`, { full: img, onMount: (b) => { b.onclick = (ev) => { if (ev.target.closest('[data-f="share"]')) H.shareFile(blob, name, type); }; } });
}
function ics(e) {
  const x = (v) => String(v).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'); const d = (v) => v.replace(/-/g, ''); const T = (t) => `T${t.replace(':', '')}00`; const at = (k, day, t) => (t ? `${k}:${d(day)}${T(t)}` : `${k};VALUE=DATE:${d(day)}`);
  const lift1 = (id) => (open1(id) ? 'still to decide' : get(id).name); const ones = e.repeat ? all('event').filter((y) => y.of === e.id) : []; // single days that were changed
  const entry = (y) => {
    const L = ['BEGIN:VEVENT', `UID:${e.id}@littleone`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `SUMMARY:${x(y.title)}`, at('DTSTART', y.date, y.start)];
    if (y !== e) L.push(at('RECURRENCE-ID', y.on, e.start));
    if (!y.start) L.push(at('DTEND', str(num(y.to || y.date) + 1), '')); else L.push(y.end || y.to > y.date ? at('DTEND', y.to || y.date, y.end || '23:59') : 'DURATION:PT30M');
    if (y.repeat) { L.push(`RRULE:${{ weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'FREQ=WEEKLY', fortnightly: 'FREQ=WEEKLY;INTERVAL=2', monthly: +y.date.slice(8) > 28 ? `FREQ=MONTHLY;BYMONTHDAY=${[28, 29, 30, 31].filter((k) => k <= +y.date.slice(8)).join(',')};BYSETPOS=-1` : 'FREQ=MONTHLY', yearly: 'FREQ=YEARLY' }[y.repeat]}${y.until ? `;UNTIL=${d(y.until)}${y.start ? 'T235959' : ''}` : ''}`); y.skip.filter((k) => !ones.some((o) => o.on === k)).forEach((k) => L.push(at('EXDATE', k, y.start))); }
    if (y.place) L.push(`LOCATION:${x(y.place)}`);
    const info = [y.drop && `Drop-off: ${lift1(y.drop)}`, y.pick && `Pick-up: ${lift1(y.pick)}`, y.bring && `Bring: ${y.bring}`, y.notes].filter(Boolean).join('\n'); if (info) L.push(`DESCRIPTION:${x(info)}`);
    return [...L, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x(y.title)}`, `TRIGGER:${y.start ? '-PT2H' : '-PT6H'}`, 'END:VALARM', 'END:VEVENT'];
  };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Little One//EN', ...[e, ...ones].flatMap(entry), 'END:VCALENDAR', ''].map((l) => l.replace(/(.{60})(?=.)/gu, '$1\r\n ')).join('\r\n'); // long lines are folded, as the calendar format asks
}

async function skipDay(id, d) { const e = get(id); const undo = await change(fresh({ ...e, skip: [...e.skip, d] })); H.toast(`Skipped ${short(d)}`, { label: 'Undo', fn: undo }); }
// Saves something and gives back a way to undo exactly that. Anything the other parent has changed in the meantime stays.
async function change(list) {
  await quiet; const ids = [].concat(list).map((x) => x.id); const had = ids.map((i) => items.get(i)); await save(list); const made = ids.map((i) => items.get(i));
  return () => save(had.map((o, k) => (!o || o.deleted ? gone(made[k]) : putBack(o, made[k]))));
}
function putBack(o, c) {
  const x = items.get(o.id); const time = { updatedAt: after(o.id) }; if (!x || x.deleted || c.deleted || !SPLIT[o.t]) return { ...o, ...time };
  const O = SPLIT[o.t](o); const C = SPLIT[c.t](c); const p = SPLIT[x.t](x); keysOf(O, C).forEach((k) => { if (J(O[k]) === J(C[k])) return; if (O[k] === undefined) delete p[k]; else p[k] = O[k]; });
  Object.keys(p).forEach((k) => { if (p[k] === undefined) delete p[k]; }); return JOIN[x.t]({ ...x, ...(x.by === me ? { by: o.by, at: o.at, seen: { ...o.seen, ...x.seen } } : {}), ...time }, p);
}
const gone = (x) => ({ id: x.id, t: x.t, by: me, file: x.file, updatedAt: after(x.id), deleted: true });
// Put one day back the way the rest are.
async function usualDay(id) { const x = get(id); if (!x) return; const e = get(x.of); await save([gone(x), ...(e ? [{ ...e, skip: e.skip.filter((k) => k !== x.on), updatedAt: after(e.id) }] : [])]); }
const SHARE = typeof navigator.share === 'function';
async function send(title, text, done) {
  if (SHARE) { try { await navigator.share({ text }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  try { await navigator.clipboard.writeText(text); H.toast(done); return true; } catch { H.openSheet(title, `<textarea class="textarea" rows="9" readonly aria-label="${title}">${esc(text)}</textarea><p class="hint">Press and hold to copy.</p>`); }
}
// ---------------- the week as a message, for the other parent or for someone who isn't in the app
// id: only what that person is doing, written to them. Without it, everything on the board for those days.
function weekText(a, z, id, what) {
  const K = kidNames(); const are = kids().length > 1 ? 'are' : 'is'; const N = (w) => (open1(w) ? 'still to decide' : get(w).name); const br = breaks(); const ap = appts(a, z); const out = [];
  const time = (e) => (e.start ? `${t12(e.start)}${e.end ? ` to ${t12(e.end)}` : ''}` : ''); const parts = (...l) => l.filter(Boolean).join(', ');
  const runs = (e) => { if (e.drop && e.drop === e.pick) return `. Drop-off and pick-up ${N(e.drop)}`; const l = [e.drop && `drop-off ${N(e.drop)}`, e.pick && `pick-up ${N(e.pick)}`].filter(Boolean).join(', '); return l ? `. ${l[0].toUpperCase()}${l.slice(1)}` : ''; };
  for (let n = num(a); n <= num(z); n++) {
    const d = str(n); const l = []; const c = d < today() ? null : careOf(d); const bit = (k) => (c.q ? (k === 'p' ? ' in the morning' : ' in the afternoon') : ''); const yes = (k) => answer(c, k) === 'yes';
    if (!id && PUBLIC[d]) l.push(/holiday$/.test(PUBLIC[d]) ? PUBLIC[d] : `${PUBLIC[d]}, public holiday`);
    if (id) halves(c).forEach((k) => { if (c[k] === id && answer(c, k) !== 'no') l.push(`You have ${K}${bit(k)}${yes(k) ? '' : ' (not confirmed yet)'}`); });
    else if (c) halves(c).forEach((k) => { const w = answer(c, k); l.push(w === 'none' ? `Who has ${K}${bit(k)} is still to decide` : w === 'no' ? `Nobody has ${K}${bit(k)} yet` : `${K} ${are} with ${N(c[k])}${bit(k)}${yes(k) ? '' : ' (not confirmed yet)'}`); });
    else if (d >= today() && !PUBLIC[d] && br.some((b) => b.days.includes(d))) l.push(`Nobody has ${K} yet`);
    dayList(n, ap).forEach((e) => {
      const take = e.appt && get(`ap-${e.id}`); const bring = brings(e, d); const h = hours(e, d).join(' ');
      if (id) {
        const lifts = [e.drop === id && 'drop-off', e.pick === id && 'pick-up'].filter(Boolean); const did = take && take.drop === id ? 'taking them' : lifts.length ? `doing ${lifts.join(' and ')}` : ''; if (!did && !(e.who.includes(id) && isAdult(id))) return;
        l.push(`${parts(e.title, h, e.place)}${did ? `. You're ${did}` : ''}`); if (bring.length && e.drop === id) l.push(`Bring: ${bring.join(', ')}`);
      } else if (e.off) l.push(`${e.title}: no school${e.note ? `. ${e.note}` : ''}`);
      else { l.push(`${parts(e.title, h, e.place)}${take && take.drop ? `. ${open1(take.drop) ? "Who's taking them is still to decide" : `${N(take.drop)} is taking them`}` : runs(e)}`); if (bring.length) l.push(`Bring: ${bring.join(', ')}`); }
    });
    const text = l.join('\n'); const p = out[out.length - 1]; if (!text) continue;
    if (p && p.text === text && num(p.b) === n - 1) p.b = d; else out.push({ a: d, b: d, text });
  }
  const jobs1 = all('task').filter((t) => !t.done && t.due && t.due <= z && (id ? t.owner === id : true)).sort((x, y) => (x.due < y.due ? -1 : 1)).map((t) => `${t.title}${id ? '' : t.owner ? `, ${N(t.owner)}` : ''}, by ${short(t.due)}`);
  if (!out.length && !jobs1.length) return '';
  return [`${id ? `Here's what you're down for with ${K}` : `${what} for ${K}`}, ${short(a)} to ${short(z)}`, ...out.map((x) => `${x.a === x.b ? short(x.a) : `${short(x.a)} to ${short(x.b)}`}\n${x.text}`), ...(jobs1.length ? [`To do\n${jobs1.join('\n')}`] : [])].join('\n\n');
}
function weekForm(care) {
  const t = num(today()); const mon = t - wd(t) + 7; const at = num(sel) - wd(num(sel)); const l = [[str(t), str(t + 6), `Next 7 days, to ${short(str(t + 6))}`, 'The week'], [str(mon), str(mon + 6), `Next week, from ${short(str(mon))}`, 'The week']]; let on = 0;
  if (at === mon && num(sel) > t + 6) on = 1; else if (at > mon) on = l.push([str(at), str(at + 6), `Week of ${short(str(at))}`, 'The week']) - 1;
  const bs = breaks(); const b = care ? bs.find((x) => x.id === brk) || bs[0] : bs[0]; if (b && b.days.length > 4) { const i = l.push([b.from < today() ? today() : b.from, b.to, `${b.title}, to ${short(b.to)}`, b.title]) - 1; if (care) on = i; }
  const hs = all('helper'); const whom = [['', 'Everything on the board'], ...adults().filter((p) => p.id !== me).concat(hs).map((p) => [p.id, `Only what ${p.name} is doing`])]; const first = care && hs[0] ? hs[0].id : '';
  H.openSheet('Send the week', `${pickr('bw-who', 'What should it say?', whom, first)}${pickr('bw-when', 'Which days?', l.map((x, i) => [String(i), x[2]]), String(on))}<div class="field" id="bw-msg"><label class="label" for="bw-text">Your message</label><textarea class="textarea" id="bw-text" rows="13"></textarea><p class="hint">Change anything you like before it goes.</p></div><p id="bw-none" class="b-soft" hidden></p><div class="actions"><button type="button" class="btn primary block" data-f="send">${SHARE ? 'Choose who to send it to' : 'Copy the message'}</button></div>`, { full: true, onMount: (b1) => {
    const fill = () => { const [a, z, , what] = l[+$('bw-when').value]; const id = $('bw-who').value; const text = weekText(a, z, id, what); $('bw-text').value = text; $('bw-msg').hidden = !text; $('bw-none').hidden = !!text; $('bw-none').textContent = `${id ? `${get(id).name} isn't down for anything` : 'Nothing is on the board'} for these days.`; b1.querySelector('[data-f="send"]').hidden = !text; };
    fill(); b1.onchange = (ev) => { if (ev.target.tagName === 'SELECT') fill(); };
    b1.onclick = async (ev) => { if (ev.target.closest('[data-f="send"]') && await send('Your message', $('bw-text').value.trim(), 'Message copied')) H.closeSheet(); };
  } });
}
// Put someone down for one day's drop-off, pick-up or both. For something that repeats, only this day changes.
async function take({ i, d, k }, w) {
  await quiet; const ks = k === 'both' ? ['drop', 'pick'] : [k]; const set = Object.fromEntries(ks.map((x) => [x, w])); let undo;
  if (k === 'run') { const id = `ap-${i}`; undo = await change(fresh({ ...(get(id) || { id, t: 'run' }), drop: w })); } else {
    const e = (d && get(`${i}-${d}`)) || get(i); if (!e) return;
    if (e.t === 'school') { const u = e.week[wd(num(d)) + 1] || {}; const y = { off: false, start: '', end: '', drop: '', pick: '', note: '', ...e.special.find((z) => z.date === d), date: d }; ks.forEach((x) => { y[x] = w === u[x] ? '' : w; }); undo = await change(fresh({ ...e, special: [...e.special.filter((z) => z.date !== d), y] })); } else undo = await change(e.repeat ? justDay(e, d, set) : fresh({ ...e, ...set, own: [...e.own, ...ks] }));
  }
  const l = k === 'both' ? 'drop-off and pick-up' : k === 'drop' ? 'drop-off' : 'pick-up'; const on = ` on ${short(d)}`; const N = w === me ? 'You' : get(w)?.name;
  H.toast(k === 'run' ? (N ? `${N}${w === me ? "'re" : ' is'} taking them` : "Who's taking them is still to decide") : N ? `${N}${w === me ? "'re" : ' is'} doing ${l}${on}` : w ? `${l[0].toUpperCase()}${l.slice(1)}${on} is still to decide` : `No ${l} needed${on}`, { label: 'Undo', fn: undo });
}
function whoForm({ i, d, k }) {
  const e = k === 'run' ? appts(d, d).find((a) => a.id === i) : dayList(num(d), []).find((x) => x.id === i); if (!e) return;
  const cur = k === 'run' ? taking(e) : k === 'both' ? (e.drop === e.pick ? e.drop : '') : e[k]; const at = k === 'pick' ? e.end : e.start; const u = e.school && k !== 'both' ? ((e.school.week[wd(num(d)) + 1] || {})[k] || '') : ''; const own = e.school && (e.school.special.find((y) => y.date === d) || {})[k];
  const one = (w, name, c) => `<button type="button" class="b-pick" data-f="set" data-w="${w}" aria-pressed="${cur === w}"><i class="${c}"></i><span>${name}</span>${cur === w ? TICK : ''}</button>`;
  const l = [...adults().sort((a, b) => (b.id === me) - (a.id === me)), ...all('helper')].map((p) => one(p.id, `${esc(p.name)}${p.id === me ? ' <small>You</small>' : u === p.id ? ' <small>The usual</small>' : ''}`, `pc${p.c}`)).join('');
  H.openSheet(k === 'run' ? `Who's taking ${kidNames()}?` : LIFT[k], `<p class="b-sub">${esc(e.title)}, ${short(d)}${at ? `, ${t12(at)}` : ''}${e.repeat || e.school ? '. Changes this day only.' : ''}</p><div class="b-picks">${l}<button type="button" class="b-pick" data-f="other" aria-expanded="false"><i class="add">+</i><span>Someone else</span></button><div data-new hidden>${fld('bw-name', 'Their name', '', 'text', 'placeholder="Nan, a friend\'s mum"')}<button type="button" class="btn primary block" data-f="add">Choose them</button></div>${one('?', 'Still to decide', 'none')}${k === 'run' || e.school ? '' : one('', 'Not needed', 'nil')}</div>${own && u && own !== u ? `<button type="button" class="btn ghost block mt10" data-f="set" data-w="${u}">Back to the usual, ${esc(u === me ? 'you' : u === '?' ? 'still to decide' : nm(u))}</button>` : ''}<p id="bf-err" class="b-warn" role="alert"></p>`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f]'); if (!x || x.disabled || again(ev)) return; const f = x.dataset.f;
      if (f === 'other') { const n = b.querySelector('[data-new]'); n.hidden = !n.hidden; x.setAttribute('aria-expanded', String(!n.hidden)); if (!n.hidden) $('bw-name').focus(); return; }
      let w = x.dataset.w; if (f === 'add') { const n = $('bw-name').value.trim(); if (!n) { $('bf-err').textContent = 'Add their name.'; return; } const had = [...adults(), ...all('helper')].find((h) => h.name.toLowerCase() === n.toLowerCase()); w = had ? had.id : uid(); if (!had) await save(fresh({ id: w, t: 'helper', name: n, c: 3 + (all('helper').length % 3) })); }
      tapped(ev); H.closeSheet(); if (w !== cur) await take({ i, d, k }, w);
    };
  } });
}
// Settling something moves the next one up into its place, so a second tap on the same spot straight after is ignored.
let tap = { t: 0, x: 0, y: 0 }; const tapped = (ev) => { tap = { t: Date.now(), x: ev.clientX, y: ev.clientY }; };
const again = (ev) => ev.detail > 0 && Math.abs(Date.now() - tap.t) < 400 && Math.hypot(ev.clientX - tap.x, ev.clientY - tap.y) < 30;
const MOVES = ['mine', 'take', 'who', 'seen', 'seenall', 'skip', 'choose', 'goto'];
const A = {
  week(b) { weekForm(b.dataset.k === 'care'); },
  add() { if (tab === 'todo') form('task', {}); else if (tab === 'docs') form('doc', {}); else form('event', { date: sel, who: kids().map((k) => k.id) }); },
  new(b) { const mine = b.dataset.k === 'me'; form(b.dataset.t, mine ? { kind: 'adult', name: H.myName() } : {}, mine); }, edit(b) { const x = get(b.dataset.i); if (x) form(x.t, x, false, b.dataset.d); },
  ready() { readyForm(); }, letter() { letterForm(); }, async readyno(b) { no = [...no, `ready-${b.dataset.i}`]; await kvSet('boardNo', no); draw(); }, tab(b) { tab = b.dataset.k; draw(); scrollTo(0, 0); },
  further() { reach += 10; draw(); }, allopen() { allOpen = !allOpen; draw(); },
  pick(b) { sel = b.dataset.d; draw(); }, goto(b) { sel = b.dataset.d; draw(); scrollTo(0, 0); }, today() { sel = today(); draw(); }, mode() { month = !month; opening = month; draw(); opening = false; }, done() { openDone = !openDone; draw(); },
  step(b) { const k = +b.dataset.k; if (month) { let [y, m] = sel.split('-').map(Number); m += k; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } sel = `${y}-${String(m).padStart(2, '0')}-01`; } else sel = str(num(sel) + 7 * k); draw(); },
  seen: (b) => { const i = b.dataset.i; return see(i === 'care' ? careNew() : SETS[i] ? setNew(i) : [{ id: i }]); }, seenall: () => see(news().flatMap((x) => x[0].list || [x[0]])),
  care(b) { tab = 'care'; if (brk !== b.dataset.i) picked.clear(); brk = b.dataset.i; draw(); scrollTo(0, 0); }, back() { tab = 'dates'; picked.clear(); draw(); scrollTo(0, 0); },
  cday(b) { const d = b.dataset.d; if (!picked.delete(d)) picked.add(d); draw(); }, cclear() { picked.clear(); draw(); }, cset() { careForm([...picked].sort()); }, careday(b) { careForm(b.dataset.d.split(' ')); },
  async choose(b) {
    const w = b.dataset.i; const ds = b.dataset.d.split(' '); const old = ds.map(careOf);
    await save(old.map((c) => { const x = cans(c.date).find((y) => y.w === w) || {}; const yes = x.a === 'yes' || w === me; return fresh({ ...c, p: w, pc: isAdult(w) ? (yes ? 'yes' : 'wait') : '', l: isAdult(w) && yes ? (x.a === 'yes' ? x.l : 'need') : '', ans: yes ? '' : x.ans || '', know: '', why: '' }); }));
    H.toast(`${get(w).name} chosen${ds.some((d) => pending(careOf(d))) ? '. Waiting for them to confirm' : ''}`, { label: 'Undo', fn: () => save(old.map(fresh)) });
  },
  cweek(b) { const k = breaks().find((x) => x.id === brk) || breaks()[0]; const l = live(k).filter((d) => num(d) - wd(num(d)) === num(b.dataset.d)); const full = l.every((d) => picked.has(d)); l.forEach((d) => (full ? picked.delete(d) : picked.add(d))); draw(); },
  answer() { answerForm(); },
  async sendinfo(b) { const x = get(b.dataset.i); await send(x.label, `${x.label}: ${x.value}`, 'Copied'); },
  async remind(b) {
    const k = breaks().find((x) => x.id === brk) || breaks()[0]; const L = owes(k, b.dataset.i); const by = L.map((c) => c.ans).filter(Boolean).sort()[0];
    const text = `${byWho(L, b.dataset.i).map(([w, x]) => `Can you ${w ? `check if ${nm(w)}` : 'let me know if you'} can have ${kidNames()} on ${new Set(x.map((c) => c.date)).size === 1 ? 'this day' : 'these days'}?\n${ranges(x.map((c) => ({ d: c.date, w: 1 }))).join('\n')}`).join('\n\n')}\n\n${by ? `I need to know by ${short(by)}. ` : ''}You can answer on the Family board in Little One. "Not sure yet" is fine, just add when you'll know.`;
    await send('Reminder', text, 'Reminder copied');
  },
  holedit(b) { const k = breaks().find((x) => x.id === b.dataset.i); if (k) form('hol', { id: k.id, title: k.title, from: k.from, to: k.to }); },
  async lv(b) {
    const k = breaks().find((x) => x.id === brk) || breaks()[0]; const i = b.dataset.i; const from = b.dataset.k; const to = from === 'need' ? 'asked' : 'ok';
    const old = k.days.map(careOf).filter((c) => c && c.date >= today() && ((c.p === i && c.l === from) || (c.q === i && c.m === from)));
    await save(old.map((c) => fresh({ ...c, l: c.p === i && c.l === from ? to : c.l, m: c.q === i && c.m === from ? to : c.m }))); H.toast(to === 'ok' ? 'Leave approved' : 'Marked as asked', { label: 'Undo', fn: () => save(old.map(fresh)) });
  },
  async lvshare(b) {
    const k = breaks().find((x) => x.id === brk) || breaks()[0]; const l = leaveOf(k, b.dataset.i); const text = `Leave for the ${k.title.toLowerCase()} (${days(total(l))}):\n${ranges(l).join('\n')}`;
    await send('Leave dates', text, 'Leave dates copied');
  },
  async tick(b) {
    const t = get(b.dataset.i); const at = after(t.id); const row = b.closest('.b-task'); const show = !t.done && row && !calm(); if (show) { row.classList.add('going'); b.textContent = '✓'; }
    await save({ ...t, done: !t.done, doneBy: me, doneAt: at, updatedAt: at }, show ? 520 : 0);
    if (!t.done) H.toast('Done', { label: 'Undo', fn: () => save({ ...get(t.id), done: false, updatedAt: after(t.id) }) });
  },
  pushset: () => relayForm(), pushshow: () => banner(sample()), async pushno() { nudge = false; await kvSet('boardPushNo', 1); draw(); },
  async pushon() {
    const r = get('relay'); if (!r || !swr) return; let sub; // asked for first thing, because phones only allow it straight after a tap
    try { sub = await swr.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Notify.un64(r.pub) }); } catch { if (blocked()) { draw(); throw new Error('Notifications are blocked for Little One on this phone.'); } throw new Error("That didn't turn on. Close Little One, open it again and try once more."); }
    pushOn = true; await kvSet('boardPush', 1); await keepPhone(sub, r); H.toast('Notifications are on for this phone');
  },
  async pushoff() { pushOn = false; await kvDel('boardPush'); try { const sub = swr && await swr.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch { /* already gone */ } const x = get(`phone-${H.device()}`); if (x) await save(gone(x)); else draw(); H.toast('Notifications are off for this phone'); },
  async pushtest() { const c = await Notify.post(get('relay'), get(`phone-${H.device()}`), { title: 'It works', body: 'Little One can reach this phone.', n: 0 }); snag = c === 201 || c === 0 ? '' : c > 1000 ? 'relay' : `${c}`; draw(); H.toast(c === 201 ? 'On its way. It should arrive in a few seconds' : c === 0 ? "Couldn't reach the relay. Check your internet and try again" : c > 1000 ? "The relay isn't answering properly. Check it under Set up again" : `Apple or Google turned it down (${c}). Turn notifications off and on again`); },
  packlist(b) { packForm(get(b.dataset.i)); },
  async pack(b) {
    await quiet; const { d, k } = b.dataset; const id = `bag-${d}`; const x = get(id) || { id, t: 'bag', date: d, by: me, at: 0, seen: {}, got: {} }; const o = x.got[k]; const on = !(o && o[1]); ticked = on ? k : '';
    await save({ ...x, got: { ...x.got, [k]: [Math.max(now(), (o ? o[0] : 0) + 1), on ? me : ''] }, updatedAt: after(id) }); ticked = '';
  },
  skip: (b) => skipDay(b.dataset.i, b.dataset.d),
  mine: (b) => take(b.dataset, me), take: (b) => take(b.dataset, b.dataset.w), who(b) { whoForm(b.dataset); },
  view: (b) => view(get(b.dataset.i)), appt(b) { H.openAppt(b.dataset.i); },
  cal: (b) => H.shareFile(new Blob([ics(get(b.dataset.i))], { type: 'text/calendar' }), 'date.ics', 'text/calendar'),
  async claim(b) {
    const old = get(me) ? me : ''; const go = async (i) => { me = i; was = {}; await kvSet('boardMe', me); await persist(); tab = 'dates'; draw(); scrollTo(0, 0); checkPush().catch(() => {}); }; await go(b.dataset.i);
    if (old && old !== me) H.toast(`This phone is now ${get(me).name}'s`, { label: 'Undo', fn: () => go(old) });
  }, retry() { H.schedule(0); }, settings() { const b = $('open-settings'); if (b) b.click(); },
  school(b) { schoolForm(b.dataset.i ? get(b.dataset.i) : null); }, oneday(b) { dayForm(get(b.dataset.i), b.dataset.d); },
  start(b) { try { localStorage.setItem('lo-start', b.dataset.k); } catch { /* ignore */ } draw(); },
  async setup() {
    const [c, a, p] = ['b-s1', 'b-s2', 'b-s3'].map((i) => $(i).value.trim()); if (!c || !a || !p) { $('b-err').textContent = 'Fill in all three names.'; return; }
    const id = uid(); me = `${id}a`; await kvSet('boardMe', me); await save([{ id: `${id}c`, t: 'person', name: c, kind: 'child', c: 0 }, { id: me, t: 'person', name: a, kind: 'adult', c: 1 }, { id: `${id}p`, t: 'person', name: p, kind: 'adult', c: 2 }].map(fresh));
  },
  async terms() {
    const y = year(); if (!y) return; const k = kids().map((x) => x.id); const l = TERMS[y].flatMap(([a, z], i) => [[a, `Term ${i + 1} starts${i ? '' : ' for students'}`, i ? '' : 'Preps often start later or on shorter days. Check with your school. '], [z, `Last day of Term ${i + 1}`, '']]);
    await save(l.map(([date, title, n], i) => fresh({ id: `vic${y.slice(2)}-${i}`, t: 'event', title, date, who: k, notes: `${n}Victorian government school date. Your school may add student-free days.` }))); H.toast('Term dates added');
  },
};
async function see(list) { list.forEach((x) => { delete was[x.id]; }); await save(list.map((x) => get(x.id)).filter(Boolean).map((x) => ({ ...x, seen: { ...x.seen, [me]: Math.max(now(), x.at, x.doneAt || 0) } }))); }

// ---------------- the switch, and start-up
export function setArea(a) {
  area = a === 'board' && H.allowed() ? 'board' : 'journal'; document.documentElement.dataset.area = area;
  document.querySelectorAll('[data-area]').forEach((b) => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.area === area)); });
  if (H.look) H.look(); scrollTo(0, 0); draw();
}
export async function sync(cfg) {
  let trouble = null;
  for (const id of up.slice()) {
    const d = get(id); const f = d && await kvGet(`boardfile:${d.file}`);
    try { if (f) await Sync.putDoc(cfg, d.file, f.bytes); up = up.filter((x) => x !== id); await persist(); } catch (e) { trouble = e; break; }
  }
  for (const f of del.slice()) { try { await Sync.dropDoc(cfg, f); del = del.filter((x) => x !== f); await persist(); } catch (e) { trouble = trouble || e; break; } }
  await Sync.syncBoard(cfg, { getState: () => kvGet('boardSync'), setState: (v) => kvSet('boardSync', v), merge: mergeBoard,
    snapshot: () => [...items.values()].filter((x) => !(x.t === 'doc' && up.includes(x.id))) }); // a document is announced only once its file is there
  checked = true; if (!trouble) okAt = now(); draw(); if (trouble) throw trouble; flush(false).catch(() => {}); checkPush().catch(() => {});
}
export const redraw = () => { if (H) draw(); };
export const busy = () => picked.size > 0; // part way through choosing days
export async function resetSync() { await kvDel('boardSync'); checked = false; up = all('doc').map((d) => d.id); await persist(); }
export async function init(hooks) {
  H = hooks; (await kvGet('board') || []).forEach((x) => { const c = cleanItem(x); if (c) items.set(c.id, c); });
  me = (await kvGet('boardMe')) || ''; const queue = async () => { const Q = (await kvGet('boardQ')) || {}; up = Q.up || []; del = Q.del || []; was = Q.was || {}; tell = Q.tell || {}; }; await queue(); if (windows) windows.onmessage = async () => { await queue(); await reread(); draw(); }; checked = !!(await kvGet('boardSync'));
  if (DEMO && !items.size) await seed(); pushOn = !!(await kvGet('boardPush')); nudge = !(await kvGet('boardPushNo')); no = (await kvGet('boardNo')) || [];
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true).catch(() => {}); else draw(); });
  if (!DEMO && 'serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (ev) => { if (!ev.data) return; if (ev.data.open === 'board') openBoard(); if (ev.data.open === 'board' || ev.data.push) H.schedule(0); });
  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest('button[data-area]'); if (a) { setArea(a.dataset.area); return; }
    const t = ev.target.closest('[data-btab]'); if (t) { tab = t.dataset.btab; scrollTo(0, 0); draw(); return; }
    const b = ev.target.closest('[data-b]'); if (!b || b.disabled || again(ev)) return; if (MOVES.includes(b.dataset.b)) tapped(ev); const r = A[b.dataset.b](b);
    if (r && r.then) { b.disabled = true; try { await r; } catch (e) { H.toast(e.message || "That didn't work. Try again."); } b.disabled = false; }
  });
  document.addEventListener('change', (ev) => { const w = ev.target.dataset.might; if (w) save(ev.target.dataset.d.split(' ').flatMap((d) => cans(d).filter((x) => x.w === w)).map((x) => fresh({ ...x, a: ev.target.value }))); });
  document.addEventListener('input', (ev) => { if (ev.target.id === 'b-q') { q = ev.target.value; drawDocs(); } });
  setInterval(() => { const t = today(); if (t !== lastDay || am !== early()) { if (sel === lastDay) sel = t; lastDay = t; am = early(); draw(); } }, 30000);
  setArea(startSide()); if (/[?&]open=board(&|$)/.test(location.search)) { openBoard(); history.replaceState(null, '', './'); } checkPush().catch(() => {});
}
// Demo only: a made-up family, with a few things the other parent hasn't seen yet.
async function seed() {
  const D = (n) => str(num(today()) + n); const t = now(); const P = (id, name, kind, c) => ({ id, t: 'person', name, kind, c, by: 'demoa', at: t, updatedAt: t });
  const I = (id, o, by = 'demoa', seen = {}) => ({ id, by, at: t, updatedAt: t, seen, ...o });
  [P('democ', 'M', 'child', 0), P('demoa', 'Alex', 'adult', 1), P('demob', 'Sam', 'adult', 2),
    I('d-swim', { t: 'event', title: 'Swimming lesson', date: D(1), start: '16:00', end: '16:45', place: 'Local aquatic centre', who: ['democ'], drop: 'demoa', pick: '?', repeat: 'weekly', bring: 'Goggles, towel', notes: 'Goggles are in the blue bag.' }),
    I('d-orient', { t: 'event', title: 'School orientation morning', date: D(4), start: '09:15', end: '11:00', place: 'Bayside Primary, school hall', who: ['democ', 'demoa', 'demob'], drop: 'demoa', pick: 'demoa' }),
    I('d-party', { t: 'event', title: "Birthday party for a friend", date: D(6), start: '14:00', end: '16:00', who: ['democ'], drop: 'demob', pick: 'demoa' }, 'demob'),
    I('d-form', { t: 'task', title: 'Return the enrolment form', owner: 'demoa', due: D(2) }, 'demoa', { demob: t + 1 }),
    I('d-uni', { t: 'task', title: 'Order the school uniform', owner: 'demob', due: D(9), notes: 'Two polos, one hat, size 6.' }),
    I('d-school', { t: 'school', title: 'Bayside Primary', who: ['democ'], from: '2027-01-28', until: '2027-12-17', start: '08:50', end: '15:20', hols: true, week: { 1: { drop: 'demoa', pick: 'demob' }, 2: { drop: 'demoa', pick: 'demob' }, 3: { drop: 'demob', pick: 'demoa' }, 4: { drop: 'demoa', pick: 'demoa' }, 5: { drop: 'demob', pick: '?' } }, special: [{ date: '2027-01-28', start: '09:15', end: '12:30' }, { date: '2027-01-29', start: '09:15', end: '12:30' }, { date: '2027-02-03', off: true }] }),
    I('pack-d-school', { t: 'pack', p: 'd-school', d: ['Hat, lunch, drink bottle', 'Library book', 'Runners', '', 'Reader', ''] }),
    I('d-bell', { t: 'info', label: 'Bell times', value: '8:50am and 3:20pm' }),
    I('d-nan', { t: 'helper', name: 'Nan', c: 3 }), I('d-gma', { t: 'helper', name: 'Grandma', c: 4 }),
  ].forEach((x) => { const c = cleanItem(x); if (c) items.set(c.id, c); });
  const b = breaks()[0]; const plan = [['demoa', 'ok', 'yes', 'demoa'], ['demoa', 'ok', 'yes', 'demoa'], ['d-nan', '', '', 'demoa'], ['demob', 'asked', 'yes', 'demob'], ['demob', '', 'wait', 'demoa'], ['demob', '', 'wait', 'demoa'], ['demob', '', 'wait', 'demoa'], ['demoa', '', 'wait', 'demob']];
  if (b) live(b).slice(8, 10).forEach((d) => { items.set(`care-${d}`, cleanItem(I(`care-${d}`, { t: 'care', date: d, p: '?' }))); [['demoa', 'wait'], ['demob', 'maybe'], ['d-nan', 'yes'], ['d-gma', 'wait', 'demoa']].forEach(([w, a, ask]) => items.set(`can-${d}-${w}`, cleanItem(I(`can-${d}-${w}`, { t: 'can', date: d, w, a, ask }, 'demob')))); });
  if (b) live(b).slice(0, 8).forEach((d, i) => { const [p, l, pc, by] = plan[i]; items.set(`care-${d}`, cleanItem(I(`care-${d}`, { t: 'care', date: d, p, l, pc, ans: pc === 'wait' ? str(num(today()) + 3) : '' }, by))); });
  // Sam has moved the party and called off a class, to show how that's told
  const wasOne = (id, o) => cleanItem(I(id, { t: 'event', who: ['democ'], drop: 'demob', pick: 'demob', ...o }, 'demob')); was = { 'd-party': wasOne('d-party', { title: 'Birthday party for a friend', date: D(6), start: '13:00', end: '15:00' }), 'd-dance': { ...wasOne('d-dance', { title: 'Dance class', date: D(5), start: '10:00' }), gone: 'demob' } };
  me = 'demoa'; await kvSet('boardMe', me); await persist();
}
