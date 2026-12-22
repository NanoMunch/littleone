// The family board: dates, who's doing drop-off and pick-up, jobs, documents and details both parents need.
// It is its own area, reached from the switch at the top of Today. Its items are stored and synced apart from the
// health log (see "family board" in sync.js). The only thing it reads from the log's side is appointments and school places.
import { kvGet, kvSet, kvDel } from './db.js';
import * as Sync from './sync.js';
import { DEMO } from './demo.js';
import { cleanAppts, occurrences } from './home.js';
import { placesOn } from './food.js';

let H; // hooks from app.js: profile, myName, syncOn, syncError, cfg, schedule, toast, openSheet, closeSheet, shareFile, openAppt
let items = new Map(); let me = ''; let up = []; let del = []; let checked = false;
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
const fmt = (s, o) => new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', ...o }).format(new Date(`${s}T00:00:00Z`));
const long = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });
const short = (s) => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' });
const t12 = (t) => { if (!t) return ''; const [h, m] = t.split(':'); return `${+h % 12 || 12}${m === '00' ? '' : `:${m}`}${+h < 12 ? 'am' : 'pm'}`; };
const away = (s) => { const n = num(s) - num(today()); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? `${-n} days ago` : `in ${n} days`; };

// ---------------- items
const YMD = /^\d{4}-\d{2}-\d{2}$/; const HM = /^([01]\d|2[0-3]):[0-5]\d$/; const ID = /^[a-z0-9-]{2,60}$/;
const TYPES = ['event', 'task', 'doc', 'person', 'info', 'run', 'school'];
const s = (v, n) => String(v ?? '').slice(0, n);
const pid = (v) => (v === '?' || ID.test(v || '') ? v : '');
export function cleanItem(x) {
  if (!x || typeof x !== 'object' || !ID.test(x.id || '') || !TYPES.includes(x.t)) return null;
  const seen = {}; Object.entries(x.seen && typeof x.seen === 'object' ? x.seen : {}).slice(0, 20).forEach(([k, v]) => { if (ID.test(k) && +v > 0) seen[k] = +v; });
  const o = { id: x.id, t: x.t, by: pid(x.by), at: +x.at || 0, updatedAt: +x.updatedAt || 0, seen };
  if (x.deleted) { if (x.t === 'doc') o.file = s(x.file, 40); return { ...o, deleted: true }; }
  if (x.t === 'event') { if (!YMD.test(x.date || '')) return null; Object.assign(o, { title: s(x.title, 120), date: x.date, to: YMD.test(x.to || '') ? x.to : '', start: HM.test(x.start || '') ? x.start : '', end: HM.test(x.end || '') ? x.end : '', who: (Array.isArray(x.who) ? x.who : []).filter((w) => ID.test(w)).slice(0, 12), place: s(x.place, 160), drop: pid(x.drop), pick: pid(x.pick), repeat: ['weekdays', 'weekly', 'fortnightly', 'monthly', 'yearly'].includes(x.repeat) ? x.repeat : '', until: YMD.test(x.until || '') ? x.until : '', skip: (Array.isArray(x.skip) ? x.skip : []).filter((d) => YMD.test(d)).slice(-300), notes: s(x.notes, 2000) }); }
  if (x.t === 'task') Object.assign(o, { title: s(x.title, 160), owner: pid(x.owner), due: YMD.test(x.due || '') ? x.due : '', notes: s(x.notes, 2000), done: !!x.done, doneBy: pid(x.doneBy), doneAt: +x.doneAt || 0 });
  if (x.t === 'doc') Object.assign(o, { title: s(x.title, 160), cat: s(x.cat, 40), file: s(x.file, 40), type: s(x.type, 60), ext: s(x.ext, 6).replace(/[^a-z0-9]/g, ''), size: +x.size || 0, event: ID.test(x.event || '') ? x.event : '', notes: s(x.notes, 2000), added: +x.added || 0 });
  if (x.t === 'person') Object.assign(o, { name: s(x.name, 40), kind: x.kind === 'adult' ? 'adult' : 'child', c: Math.abs(Math.round(+x.c) || 0) % 6 });
  if (x.t === 'info') Object.assign(o, { label: s(x.label, 80), value: s(x.value, 600) });
  if (x.t === 'school') {
    const week = {}; [1, 2, 3, 4, 5].forEach((d) => { const w = x.week && x.week[d]; if (w) week[d] = { drop: pid(w.drop), pick: pid(w.pick) }; });
    const sp = {}; (Array.isArray(x.special) ? x.special : []).slice(0, 300).forEach((y) => { if (y && YMD.test(y.date || '')) sp[y.date] = { date: y.date, off: !!y.off, start: HM.test(y.start || '') ? y.start : '', end: HM.test(y.end || '') ? y.end : '', drop: pid(y.drop), pick: pid(y.pick), note: s(y.note, 300) }; });
    Object.assign(o, { title: s(x.title, 80) || 'School', who: (Array.isArray(x.who) ? x.who : []).filter((w) => ID.test(w)).slice(0, 12), from: YMD.test(x.from || '') ? x.from : '', until: YMD.test(x.until || '') ? x.until : '', start: HM.test(x.start || '') ? x.start : '', end: HM.test(x.end || '') ? x.end : '', hols: !!x.hols, week, special: Object.values(sp).sort((a, b) => (a.date < b.date ? -1 : 1)) });
  }
  if (x.t === 'run') Object.assign(o, { drop: pid(x.drop) });
  return o;
}
// Newest version of an item wins. "Got it" ticks are kept from both sides, so they never lose to an edit elsewhere.
export function mergeItem(a, b) {
  if (!a) return b; const seen = { ...a.seen }; for (const [k, v] of Object.entries(b.seen)) if (!(seen[k] >= v)) seen[k] = v;
  const strip = (x) => JSON.stringify({ ...x, seen: 0 });
  const w = b.updatedAt !== a.updatedAt ? (b.updatedAt > a.updatedAt ? b : a) : strip(b) > strip(a) ? b : a;
  return { ...w, seen: Object.fromEntries(Object.entries(seen).sort()) };
}
const all = (t) => [...items.values()].filter((x) => x.t === t && !x.deleted);
const get = (id) => { const x = items.get(id); return x && !x.deleted ? x : null; };
const persist = async () => { await kvSet('board', [...items.values()]); await kvSet('boardQ', { up, del }); };
async function save(list) { for (const x of [].concat(list)) { const c = cleanItem(x); if (c) items.set(c.id, c); } await persist(); H.schedule(400); draw(); }
const now = () => Date.now();
const fresh = (x) => ({ ...x, by: me, at: now(), updatedAt: now(), seen: me ? { [me]: now() } : {} });
export const boardData = () => [...items.values()];
export async function mergeBoard(list) {
  let n = 0; for (const r of Array.isArray(list) ? list : []) { const c = cleanItem(r); if (!c) continue; const o = items.get(c.id); const m = mergeItem(o, c); if (JSON.stringify(m) !== JSON.stringify(o)) { items.set(c.id, m); n++; if (m.deleted && m.t === 'doc' && m.file) await kvDel(`boardfile:${m.file}`); } }
  if (n) { await persist(); draw(); } return n;
}

const people = () => all('person').sort((a, b) => (a.kind === b.kind ? a.at - b.at || (a.id < b.id ? -1 : 1) : a.kind === 'child' ? -1 : 1));
const adults = () => people().filter((p) => p.kind === 'adult');
const kids = () => people().filter((p) => p.kind === 'child');
const nm = (id) => (id && id === me ? 'You' : get(id)?.name || 'Someone');
const chip = (id) => { const p = get(id); return p ? `<span class="b-chip pc${p.c}">${esc(p.name)}</span>` : ''; };
const isNew = (x) => !!me && x.by !== me && !((x.seen[me] || 0) >= x.at);
function seenLine(x) {
  if (x.by && x.by !== me) return `<p class="b-soft">From ${esc(nm(x.by))}</p>`;
  const o = adults().filter((p) => p.id !== me); if (!o.length || !me) return '';
  return `<p class="b-soft">${o.map((p) => ((x.seen[p.id] || 0) >= x.at ? `Seen by ${esc(p.name)}` : `${esc(p.name)} hasn't seen this yet`)).join('. ')}</p>`;
}
const got = (x) => (isNew(x) ? `<button type="button" class="b-btn main" data-b="seen" data-i="${x.id}">Got it</button>` : '');

const occurs = (e, n) => {
  const a = num(e.date); if (!(n >= a)) return false; if (!e.repeat) return n <= (e.to ? num(e.to) : a);
  if ((e.until && n > num(e.until)) || e.skip.includes(str(n))) return false;
  if (e.repeat === 'weekdays') return wd(n) < 5; if (e.repeat === 'weekly') return (n - a) % 7 === 0; if (e.repeat === 'fortnightly') return (n - a) % 14 === 0;
  if (e.repeat === 'monthly') { const d = str(n); const last = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).getUTCDate(); return +d.slice(8) === Math.min(+e.date.slice(8), last); } // the 31st falls on the last day of shorter months
  return str(n).slice(5) === e.date.slice(5);
};
const nextOf = (e) => { const t = num(today()); for (let i = 0; i < 370; i++) if (occurs(e, t + i)) return str(t + i); return ''; };
// Appointments kept in the journal show here too, so nothing has to be entered twice.
function appts(from, to) {
  const out = []; const kid = kids().map((k) => k.id).slice(0, 1);
  Object.values(cleanAppts((H.profile().home || {}).appts)).forEach((a) => occurrences(a, from, to).forEach((o) => out.push({ appt: a, id: a.id, title: [a.who, a.what].filter(Boolean).join(': '), date: o.date, start: o.time, end: '', place: a.place, who: kid })));
  return out;
}
// School days: a usual week, plus single days with their own times (shorter starts, days off). A single day always wins.
const HOLS = [['2027-03-26', '2027-04-11'], ['2027-06-26', '2027-07-11'], ['2027-09-18', '2027-10-03'], ['2027-12-18', '2028-01-27'], ['2027-03-08', '2027-03-08'], ['2027-06-14', '2027-06-14'], ['2027-11-02', '2027-11-02']];
export function schoolOn(p, n) {
  const d = str(n); const y = p.special.find((k) => k.date === d); const w = p.week[wd(n) + 1]; const b = { school: p, id: p.id, key: y ? `${p.id}|${d}` : p.id, title: p.title, who: p.who, place: '' };
  if (y) return y.off ? { ...b, who: [], start: '', end: '', off: true, note: y.note } : { ...b, start: y.start || p.start, end: y.end || p.end, drop: y.drop || (w && w.drop) || '', pick: y.pick || (w && w.pick) || '', note: y.note, changed: !!((y.start && y.start !== p.start) || (y.end && y.end !== p.end)) };
  if (!w || !p.from || d < p.from || (p.until && d > p.until) || (p.hols && HOLS.some(([a, z]) => d >= a && d <= z))) return null;
  return { ...b, start: p.start, end: p.end, drop: w.drop, pick: w.pick, note: '' };
}
const dayList = (n, ap) => [...all('school').map((p) => schoolOn(p, n)).filter(Boolean), ...all('event').filter((e) => occurs(e, n)), ...ap.filter((a) => a.date === str(n))].sort((a, b) => (a.start || '').localeCompare(b.start || ''));

// ---------------- drawing
const put = (id, h) => { const el = $(id); if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
const btn = (a, l, x = '', c = '') => `<button type="button" class="b-btn ${c}" data-b="${a}" ${x}>${l}</button>`;
const run = (id, l) => (!id ? '' : id === '?' ? `<p class="b-warn">${l}: still to decide</p>` : `<p>${l}: <b>${esc(nm(id))}</b></p>`);
function card(e, day, withDate) {
  const time = e.start ? `${t12(e.start)}${e.end ? ` to ${t12(e.end)}` : ''}` : '';
  const when = withDate ? `${short(day)}<small>${away(day)}</small>${time ? `<small>${time}</small>` : ''}` : e.start ? `${t12(e.start)}${e.end ? `<small>to ${t12(e.end)}</small>` : ''}` : 'All day';
  const place = e.place ? `<p><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place)}" target="_blank" rel="noopener noreferrer">${esc(e.place)}</a></p>` : '';
  const head = `<article class="b-item"><time>${when}</time><div><h3>${esc(e.title)}</h3>${e.who.length ? `<div class="b-row">${e.who.map(chip).join('')}</div>` : ''}`;
  if (e.school) return `${head}${e.off ? '<p class="b-warn">No school this day</p>' : e.changed ? '<p class="b-tag">Different times this day</p>' : ''}${run(e.drop, 'Drop-off')}${run(e.pick, 'Pick-up')}${e.note ? `<p class="b-pre">${esc(e.note)}</p>` : ''}<div class="b-row">${btn('oneday', 'Change this day', `data-i="${e.id}" data-d="${day}"`)}</div></div></article>`;
  if (e.appt) {
    const r = get(`ap-${e.id}`);
    return `${head}${place}${run(r && r.drop, 'Taking them')}<p class="b-soft">Appointment from the journal</p><div class="b-row">${btn('taking', r && r.drop ? 'Change who' : "Who's taking them?", `data-i="${e.id}"`)}${btn('appt', 'Open', `data-i="${e.id}"`, 'txt')}</div></div></article>`;
  }
  const docs = all('doc').filter((d) => d.event === e.id).map((d) => btn('view', esc(d.title), `data-i="${d.id}"`, 'txt')).join('');
  return `${head}${e.to && !e.repeat ? `<p class="b-soft">Until ${short(e.to)}</p>` : ''}${place}${run(e.drop, 'Drop-off')}${run(e.pick, 'Pick-up')}${e.notes ? `<p class="b-pre">${esc(e.notes)}</p>` : ''}${docs}${seenLine(e)}<div class="b-row">${got(e)}${btn('edit', 'Edit', `data-i="${e.id}"`)}${btn('cal', 'Add to calendar', `data-i="${e.id}"`, 'txt')}${e.repeat ? btn('skip', 'Skip this day', `data-i="${e.id}" data-d="${day}"`, 'txt') : ''}</div></div></article>`;
}
function task(t) {
  return `<article class="b-item b-task ${t.done ? 'done' : ''}"><button type="button" class="b-tick" role="checkbox" aria-checked="${t.done}" aria-label="Done: ${esc(t.title)}" data-b="tick" data-i="${t.id}">${t.done ? '✓' : ''}</button><div><h3>${esc(t.title)}</h3><div class="b-row">${t.owner ? chip(t.owner) : '<span class="b-soft">Either of you</span>'}${t.due ? `<span class="${!t.done && t.due < today() ? 'b-warn' : 'b-soft'}">Due ${short(t.due)}${t.done ? '' : `, ${away(t.due)}`}</span>` : ''}</div>${t.notes ? `<p class="b-pre">${esc(t.notes)}</p>` : ''}${t.done ? `<p class="b-soft">Done by ${esc(nm(t.doneBy))}</p>` : seenLine(t)}<div class="b-row">${t.done ? '' : got(t)}${btn('edit', 'Edit', `data-i="${t.id}"`)}</div></div></article>`;
}
const news = () => all('event').filter((e) => isNew(e) && nextOf(e)).sort((a, b) => (nextOf(a) < nextOf(b) ? -1 : 1)).map((e) => [e, short(nextOf(e))])
  .concat(all('task').filter((t) => isNew(t) && !t.done).map((t) => [t, 'To do']), all('doc').filter(isNew).map((d) => [d, 'Document']), all('school').filter(isNew).map((p) => [p, 'School days and times']));
const terms = () => (get('vic27-0') || today() > '2027-12-17' ? '' : `<div class="b-box"><h2>Add the 2027 term dates</h2><p>For Victorian government schools. Students start Thursday 28 January. Preps often start later or on shorter days, so check with your school.</p><div class="b-row">${btn('terms', 'Add term dates', '', 'main')}<a href="https://www.vic.gov.au/school-term-dates-and-holidays-victoria" target="_blank" rel="noopener noreferrer">See the source</a></div></div>`);

function drawDates() {
  const n = num(sel); let a; let len;
  if (month) { const f = num(`${sel.slice(0, 8)}01`); a = f - wd(f); len = 42; } else { a = n - wd(n); len = 7; }
  const ap = appts(str(Math.min(a, n)), str(Math.max(a + len, n + 400)));
  let g = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<i>${x}</i>`).join('');
  for (let i = a; i < a + len; i++) {
    const d = str(i); const ev = dayList(i, ap); const ps = [...new Set(ev.flatMap((e) => e.who))].slice(0, 4);
    g += `<button type="button" data-b="pick" data-d="${d}" aria-pressed="${d === sel}" class="${d === today() ? 'today' : ''} ${month && d.slice(0, 7) !== sel.slice(0, 7) ? 'out' : ''}" aria-label="${long(d)}, ${ev.length} ${ev.length === 1 ? 'item' : 'items'}">${+d.slice(8)}<span>${ps.length ? ps.map((p) => `<b class="pc${get(p) ? get(p).c : 0}"></b>`).join('') : ev.length ? '<b class="pcx"></b>' : ''}</span></button>`;
  }
  put('b-top', `<div class="b-row sp"><h2>${fmt(sel, { month: 'long', year: 'numeric' })}</h2>${btn('add', 'Add a date', '', 'main')}</div><div class="b-row sp"><div class="b-row">${btn('step', '‹', 'data-k="-1" aria-label="Earlier"')}${btn('today', 'Today')}${btn('step', '›', 'data-k="1" aria-label="Later"')}</div>${btn('mode', month ? 'Show week' : 'Show month')}</div><div class="b-cal ${month ? 'm' : ''}">${g}</div>`);
  const nw = news(); const ev = dayList(n, ap); const due = all('task').filter((t) => !t.done && t.due === sel);
  const sc = H.profile().school; const places = all('school').some((p) => p.from) ? [] : sc && sc.on && Array.isArray(sc.places) && Array.isArray(sc.off) ? placesOn(sc, sel) : [];
  const soon = []; const had = new Set(); for (let i = n + 1; i < n + 400 && soon.length < 6; i++) for (const e of dayList(i, ap)) if (soon.length < 6 && !had.has(e.key || e.id)) { had.add(e.key || e.id); soon.push([e, str(i)]); }
  put('b-body', `${nw.length ? `<div class="b-box"><div class="b-row sp"><h2>New for you</h2>${nw.length > 1 ? btn('seenall', 'Got them all', '', 'main') : ''}</div><ul class="b-new">${nw.map(([x, l]) => `<li><span><b>${esc(x.title)}</b><br><span class="b-soft">${esc(l)}, from ${esc(nm(x.by))}</span></span>${btn('seen', 'Got it', `data-i="${x.id}"`)}</li>`).join('')}</ul></div>` : ''}
  <h2>${sel === today() ? 'Today, ' : ''}${long(sel)}</h2>${places.map((p) => `<p class="b-soft">${esc(p.name)}${p.start ? `, ${t12(p.start)}${p.end ? ` to ${t12(p.end)}` : ''}` : ''}</p>`).join('')}
  ${ev.map((e) => card(e, sel)).join('')}${due.map(task).join('')}${ev.length + due.length ? '' : `<p class="b-soft">Nothing else on the board for this day.</p>`}
  ${soon.length ? `<h2>Coming up</h2>${soon.map(([e, d]) => card(e, d, true)).join('')}` : ''}${all('school').length ? '' : schoolBox()}${terms()}`);
}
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
  if (!$('b-q')) put('b-body', `<label class="label" for="b-q">Search documents</label><input class="input" id="b-q" type="search" autocomplete="off" value="${esc(q)}" placeholder="Enrolment, booklist, uniform"><div id="b-docs"></div>`);
  const w = q.trim().toLowerCase(); const l = all('doc').filter((d) => `${d.title} ${d.cat} ${d.notes}`.toLowerCase().includes(w)).sort((a, b) => b.added - a.added);
  put('b-docs', l.length ? l.map((d) => { const e = get(d.event); return `<article class="b-item"><button type="button" class="b-file" data-b="view" data-i="${d.id}" aria-label="Open ${esc(d.title)}">${/^image/.test(d.type) ? 'Photo' : d.ext === 'pdf' ? 'PDF' : 'File'}</button><div><h3>${esc(d.title)}</h3><p class="b-soft">${esc(d.cat)}, added ${short(iso(new Date(d.added)))}${up.includes(d.id) && H.syncOn() ? '. Waiting to sync' : ''}</p>${e ? `<p>For ${esc(e.title)}</p>` : ''}${d.notes ? `<p class="b-pre">${esc(d.notes)}</p>` : ''}${seenLine(d)}<div class="b-row">${got(d)}${btn('view', 'Open', `data-i="${d.id}"`)}${btn('edit', 'Edit', `data-i="${d.id}"`)}</div></div></article>`; }).join('') : w ? '<p class="b-soft">No documents match that.</p>' : '<div class="b-box"><h2>No documents yet</h2><p>Upload PDFs, photos or screenshots, and link one to a date so it shows on that day too. Each one is locked with your family passphrase on this phone before it goes to your private storage.</p></div>');
}
function drawFamily() {
  head('Family', ''); const st = startSide();
  put('b-body', `<div class="b-row sp"><h2>Who's who</h2>${btn('new', 'Add a person', 'data-t="person"')}</div>${people().map((p) => `<div class="b-line"><span>${chip(p.id)} <span class="b-soft">${p.id === me ? 'This phone' : p.kind === 'adult' ? 'Adult' : 'Child'}</span></span><span class="b-row">${p.kind === 'adult' && p.id !== me ? btn('claim', DEMO ? `See it as ${esc(p.name)}` : 'This is me', `data-i="${p.id}"`, 'txt') : ''}${btn('edit', 'Edit', `data-i="${p.id}"`)}</span></div>`).join('')}
  <div class="b-row sp"><h2>Good to know</h2>${btn('new', 'Add a detail', 'data-t="info"')}</div>${all('info').sort((a, b) => a.at - b.at).map((x) => `<div class="b-line"><span><span class="b-soft">${esc(x.label)}</span><br><b class="b-pre">${esc(x.value)}</b></span>${btn('edit', 'Edit', `data-i="${x.id}"`)}</div>`).join('') || '<p class="b-soft">Bell times, teacher, classroom, office number: the things you both get asked.</p>'}
  <div class="b-row sp"><h2>School days</h2>${btn('school', all('school').length ? 'Add another' : 'Set up')}</div>${all('school').map((p) => { const c = p.special.filter((y) => y.date >= today()); return `<div class="b-line"><span><b>${esc(p.title)}</b><br><span class="b-soft">Usually ${t12(p.start)} to ${t12(p.end)}, from ${p.from ? short(p.from) : 'no date yet'}${c.length ? `. ${c.length} ${c.length === 1 ? 'day' : 'days'} with different times` : ''}</span></span>${btn('school', 'Edit', `data-i="${p.id}"`)}</div>`; }).join('') || '<p class="b-soft">Usual days and times, plus shorter days while they ease in.</p>'}
  <h2>Open Little One on</h2><p class="b-soft">Just for this phone.</p><div class="b-row">${[['journal', 'Journal'], ['board', 'Family board']].map(([k, l]) => `<button type="button" class="b-btn" data-b="start" data-k="${k}" aria-pressed="${st === k}">${l}</button>`).join('')}</div>${terms()}`);
}
const startSide = () => { try { return localStorage.getItem('lo-start') === 'board' ? 'board' : 'journal'; } catch { return 'journal'; } };

function draw() {
  const n = people().length ? news().length : 0; const dot = $('b-dot'); if (dot) dot.hidden = !n;
  const sw = document.querySelector('[data-area="board"]'); if (sw) sw.setAttribute('aria-label', n ? `Family board, ${n} new` : 'Family board');
  if (area !== 'board') return;
  const ready = people().length && get(me); $('b-tabs').hidden = !ready;
  if (!people().length) {
    put('b-top', '<h2>Family board</h2>');
    if (H.syncOn() && !checked) { const e = H.syncError(); put('b-body', `<div class="b-box"><h2>${e ? "Can't check the shared storage" : 'Checking the shared storage…'}</h2><p>${e ? esc(e.message) : "Seeing if your partner has already started the board."}</p>${e ? btn('retry', 'Try again', '', 'main') : ''}</div>`); return; }
    if (!$('b-s1')) put('b-body', `<div class="b-box"><h2>Set up the board</h2><p>Three names and you're going. You can add more people later.</p>${fld('b-s1', "Your child's name", H.profile().childName)}${fld('b-s2', 'Your name', H.myName())}${fld('b-s3', "Your partner's name", '')}<p id="b-err" class="b-warn" role="alert"></p>${btn('setup', 'Create the board', '', 'main')}</div>`);
    return;
  }
  if (!get(me)) { put('b-top', '<h2>Family board</h2>'); put('b-body', `<div class="b-box"><h2>Which one are you?</h2><p>So this phone can show what's new for you.</p><div class="b-row">${adults().map((p) => btn('claim', esc(p.name), `data-i="${p.id}"`, 'main')).join('')}${btn('new', 'Someone else', 'data-t="person" data-k="me"')}</div></div>`); return; }
  document.querySelectorAll('[data-btab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.btab === tab)));
  ({ dates: drawDates, todo: drawTodo, docs: drawDocs, family: drawFamily })[tab]();
}
const fld = (id, l, v = '', type = 'text', x = '') => `<div class="field"><label class="label" for="${id}">${l}</label><input class="input" id="${id}" type="${type}" value="${esc(v)}" autocomplete="off" ${x}></div>`;

// ---------------- forms (in the app's own sheet)
const area2 = (id, l, v) => `<div class="field"><label class="label" for="${id}">${l}</label><textarea class="textarea" id="${id}" rows="3">${esc(v)}</textarea></div>`;
const pickr = (id, l, o, v) => `<div class="field"><label class="label" for="${id}">${l}</label><select class="select" id="${id}">${o.map(([k, n]) => `<option value="${esc(k)}" ${k === String(v ?? '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
const two = (a, b) => `<div class="b-two">${a}${b}</div>`;
const COLOURS = ['Yellow', 'Blue', 'Berry', 'Teal', 'Violet', 'Brown'];
const who = (first) => [...first, ...adults().map((p) => [p.id, p.name])];
const isKid = (i) => { const p = get(i); return !!p && p.kind === 'child'; };
const F = {
  event: { n: 'date', k: ['title', 'date', 'to', 'start', 'end', 'place', 'drop', 'pick', 'repeat', 'until', 'notes'],
    body: (v) => fld('bf-title', 'What is it?', v.title, 'text', 'placeholder="First day of school"') + two(fld('bf-date', 'Date', v.date, 'date'), fld('bf-to', 'Last day, if longer', v.to, 'date')) + two(fld('bf-start', 'Starts', v.start, 'time'), fld('bf-end', 'Ends', v.end, 'time'))
      + `<fieldset class="b-fs"><legend class="label">Who needs to be there?</legend>${people().map((p) => `<label class="b-ck"><input type="checkbox" data-who="${p.id}" ${(v.who || []).includes(p.id) ? 'checked' : ''}>${esc(p.name)}</label>`).join('')}</fieldset>`
      + fld('bf-place', 'Where?', v.place, 'text', 'placeholder="School hall, or an address"') + `<div id="bf-lift" ${(v.who || []).some(isKid) ? '' : 'hidden'}>${two(pickr('bf-drop', 'Drop-off', who([['', 'Not needed'], ['?', 'Still to decide']]), v.drop), pickr('bf-pick', 'Pick-up', who([['', 'Not needed'], ['?', 'Still to decide']]), v.pick))}</div>`
      + two(pickr('bf-repeat', 'Repeats', [['', 'Just once'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['fortnightly', 'Every 2 weeks'], ['monthly', 'Every month'], ['yearly', 'Every year']], v.repeat), fld('bf-until', 'Repeat until', v.until, 'date')) + area2('bf-notes', 'Notes', v.notes),
    bad: (v) => (!v.title ? 'Give it a name.' : !v.date ? 'Choose a date.' : v.to && v.to < v.date ? 'The last day is before the first.' : v.to && v.repeat ? 'Use either a last day or a repeat, not both.' : v.start && v.end && v.end <= v.start ? 'It ends before it starts.' : v.until && v.until < v.date ? 'The repeat ends before it begins.' : '') },
  task: { n: 'job', k: ['title', 'owner', 'due', 'notes'], body: (v) => fld('bf-title', 'What needs doing?', v.title, 'text', 'placeholder="Return the enrolment form"') + two(pickr('bf-owner', 'Whose job?', who([['', 'Either of you']]), v.owner), fld('bf-due', 'Due', v.due, 'date')) + area2('bf-notes', 'Notes', v.notes), bad: (v) => (v.title ? '' : 'Say what needs doing.') },
  doc: { n: 'document', k: ['title', 'cat', 'event', 'notes'], body: (v) => (v.id ? '' : `<div class="field"><label class="label" for="bf-file">File</label><input class="input" id="bf-file" type="file" accept="image/*,application/pdf,.pdf,.doc,.docx,.txt"><p class="hint">Photo, PDF or Word file, up to 10 MB.</p></div>`) + fld('bf-title', 'Name', v.title, 'text', 'placeholder="Prep booklist"') + pickr('bf-cat', 'Type', [...new Set(['School', 'Childcare', 'Health', 'Activities', 'Other', v.cat || 'School'])].map((x) => [x, x]), v.cat || 'School') + pickr('bf-event', 'Goes with a date?', [['', 'No'], ...all('event').filter((e) => nextOf(e) || e.id === v.event).sort((a, b) => (a.date < b.date ? -1 : 1)).map((e) => [e.id, `${e.title}, ${short(e.date)}`])], v.event) + area2('bf-notes', 'Notes', v.notes), bad: (v) => (v.title ? '' : 'Give it a name.') },
  person: { n: 'person', k: ['name', 'kind', 'c'], body: (v) => fld('bf-name', 'Name', v.name) + two(pickr('bf-kind', 'They are', [['child', 'A child'], ['adult', 'An adult']], v.kind), pickr('bf-c', 'Colour', COLOURS.map((n, i) => [String(i), n]), String(v.c ?? people().length % 6))), bad: (v) => (v.name ? '' : 'Add a name.') },
  info: { n: 'detail', k: ['label', 'value'], body: (v) => fld('bf-label', 'What is it?', v.label, 'text', 'placeholder="Bell times"') + area2('bf-value', 'Detail', v.value), bad: (v) => (v.label && v.value ? '' : 'Fill in both boxes.') },
  run: { n: '', k: ['drop'], body: (v) => pickr('bf-drop', "Who's taking them?", who([['', 'Not set'], ['?', 'Still to decide']]), v.drop), bad: () => '' },
};
const newFile = () => Sync.randomId(12);
const uid = () => `b${Date.now().toString(36)}${Sync.randomId(4)}`;
function form(t, v, claim) {
  const f = F[t]; const edit = !!(v.id && get(v.id));
  H.openSheet(t === 'run' ? "Who's taking them?" : `${edit ? 'Edit' : 'Add a'} ${f.n}`, `${f.body(v)}<p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save">Save</button></div>${edit && t !== 'run' ? '<button type="button" class="btn danger block mt10" data-f="del">Delete</button>' : ''}`, { full: t === 'event', onMount: (b) => {
    let armed = false;
    // Drop-off and pick-up only matter when a child is going.
    b.onchange = (ev) => { if (ev.target.dataset.who && $('bf-lift')) $('bf-lift').hidden = ![...b.querySelectorAll('[data-who]:checked')].some((c) => isKid(c.dataset.who)); };
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f]'); if (!x || x.disabled) return; const err = $('bf-err');
      if (x.dataset.f === 'del') {
        if (!armed) { armed = true; x.textContent = 'Tap again to delete'; return; }
        const old = get(v.id); if (t === 'doc') { up = up.filter((i) => i !== old.id); del.push(old.file); await kvDel(`boardfile:${old.file}`); }
        await save({ id: old.id, t, by: me, file: old.file, updatedAt: now(), deleted: true }); H.closeSheet();
        if (t === 'doc') H.toast('Document deleted'); else H.toast('Deleted', { label: 'Undo', fn: () => save({ ...old, updatedAt: now() }) }); return;
      }
      const n = Object.fromEntries(f.k.map((k) => [k, $(`bf-${k}`).value.trim()])); if (t === 'event') n.who = [...b.querySelectorAll('[data-who]:checked')].map((c) => c.dataset.who); if (t === 'event' && !n.who.some(isKid)) { n.drop = ''; n.pick = ''; }
      const file = $('bf-file') && $('bf-file').files[0]; if (file && !n.title) n.title = file.name.replace(/\.[^.]+$/, '');
      const bad = t === 'doc' && !edit && !file ? 'Choose a file.' : f.bad(n); if (bad) { err.textContent = bad; return; }
      x.disabled = true; x.textContent = 'Saving…';
      try {
        const id = v.id || uid(); let o = { ...v, ...n, id, t };
        if (file) { const r = await shrink(file); if (r.bytes.length > 10 * 1048576) throw new Error('That file is over 10 MB. Try a smaller version.'); o = { ...o, file: newFile(), type: r.type, ext: r.ext, size: r.bytes.length, added: now() }; await kvSet(`boardfile:${o.file}`, { bytes: r.bytes, type: r.type }); up.push(id); }
        if (t === 'event' && v.repeat !== n.repeat) o.skip = [];
        if (claim) { me = id; await kvSet('boardMe', me); }
        if (t === 'event') sel = n.date > today() || edit ? n.date : sel; if (t === 'event') tab = 'dates';
        await save(fresh(o)); H.closeSheet(); H.toast(H.syncOn() ? 'Saved and shared' : 'Saved on this phone');
      } catch (e) { err.textContent = e.message || "That didn't save. Try again."; x.disabled = false; x.textContent = 'Save'; }
    };
  } });
}
// ---------------- school days
const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const rowHTML = (y) => `<div class="b-sp"><div class="b-two"><label class="label">Date<input class="input" type="date" data-y="date" value="${esc(y.date)}"></label><label class="b-ck"><input type="checkbox" data-y="off" ${y.off ? 'checked' : ''}>No school</label></div><div class="b-two" data-times ${y.off ? 'hidden' : ''}><label class="label">Starts<input class="input" type="time" data-y="start" value="${esc(y.start)}"></label><label class="label">Finishes<input class="input" type="time" data-y="end" value="${esc(y.end)}"></label></div><button type="button" class="b-btn txt" data-f="rm">Remove this day</button></div>`;
const checkTimes = (a, b) => (!a || !b ? 'needs a start and a finish time' : b <= a ? 'finishes before it starts' : '');
function schoolForm(p) {
  const v = p || { title: 'School', who: kids().map((k) => k.id), from: '2027-01-28', until: '2027-12-17', start: '08:50', end: '15:20', hols: true, week: Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, { drop: '', pick: '' }])), special: [] };
  const ppl = (d, k) => `<select class="select" data-w="${d}" data-k="${k}" aria-label="${DAYS[d]} ${k === 'drop' ? 'drop-off' : 'pick-up'}">${who([['', k === 'drop' ? 'Drop-off' : 'Pick-up'], ['?', 'To decide']]).map(([i, n]) => `<option value="${esc(i)}" ${i === ((v.week[d] || {})[k] || '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  H.openSheet('School days and times', `${fld('bs-title', 'School', v.title)}<fieldset class="b-fs"><legend class="label">Who goes?</legend>${kids().map((k) => `<label class="b-ck"><input type="checkbox" data-who="${k.id}" ${v.who.includes(k.id) ? 'checked' : ''}>${esc(k.name)}</label>`).join('')}</fieldset>
  ${two(fld('bs-from', 'First day', v.from, 'date'), fld('bs-until', 'Last day', v.until, 'date'))}<h3 class="b-h">The usual week</h3>${two(fld('bs-start', 'Starts', v.start, 'time'), fld('bs-end', 'Finishes', v.end, 'time'))}
  ${[1, 2, 3, 4, 5].map((d) => `<div class="b-wk"><label class="b-ck"><input type="checkbox" data-day="${d}" ${v.week[d] ? 'checked' : ''}>${DAYS[d].slice(0, 3)}</label>${ppl(d, 'drop')}${ppl(d, 'pick')}</div>`).join('')}
  <label class="b-ck b-full"><input type="checkbox" id="bs-hols" ${v.hols ? 'checked' : ''}>Leave out 2027 Victorian school holidays and public holidays</label>
  <h3 class="b-h">Shorter days and days off</h3><p class="hint">Add each day that's different from the usual week. Every new one starts with the next school day and the last times you used.</p><div id="bs-sp">${v.special.map(rowHTML).join('')}</div><button type="button" class="b-btn" data-f="more">Add a different day</button>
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
      if (f === 'del') { if (!armed) { armed = true; x.textContent = 'Tap again to delete'; return; } await save({ id: p.id, t: 'school', by: me, updatedAt: now(), deleted: true }); H.closeSheet(); H.toast('Deleted', { label: 'Undo', fn: () => save({ ...p, updatedAt: now() }) }); return; }
      const g = (i) => $(i).value.trim(); const week = {}; b.querySelectorAll('[data-day]:checked').forEach((c) => { const d = c.dataset.day; const w = (k) => b.querySelector(`[data-w="${d}"][data-k="${k}"]`).value; week[d] = { drop: w('drop'), pick: w('pick') }; });
      const l = rows().filter((y) => y.date); const twice = l.find((y, i) => l.findIndex((z) => z.date === y.date) !== i); const odd = l.find((y) => !y.off && checkTimes(y.start, y.end)); const t = checkTimes(g('bs-start'), g('bs-end'));
      const bad = !g('bs-from') ? 'Choose the first day.' : g('bs-until') && g('bs-until') < g('bs-from') ? 'The last day is before the first.' : t ? `The usual week ${t}.` : !Object.keys(week).length ? 'Tick at least one day in the usual week.' : twice ? `${short(twice.date)} is listed twice.` : odd ? `${short(odd.date)} ${checkTimes(odd.start, odd.end)}.` : '';
      if (bad) { err.textContent = bad; err.scrollIntoView({ block: 'center' }); return; }
      const keep = Object.fromEntries(v.special.map((y) => [y.date, y])); x.disabled = true;
      await save(fresh({ id: v.id || uid(), t: 'school', title: g('bs-title'), who: [...b.querySelectorAll('[data-who]:checked')].map((c) => c.dataset.who), from: g('bs-from'), until: g('bs-until'), start: g('bs-start'), end: g('bs-end'), hols: $('bs-hols').checked, week, special: l.map((y) => ({ ...keep[y.date], ...y })) }));
      const first = l.map((y) => y.date).concat(g('bs-from')).sort()[0]; if (first >= today()) sel = first; tab = 'dates'; H.closeSheet(); draw(); scrollTo(0, 0); H.toast('School days saved');
    };
  } });
}
function dayForm(p, d) {
  const y = p.special.find((k) => k.date === d) || {}; const n = schoolOn({ ...p, special: [] }, num(d)) || p; const usual = (k) => who([['', 'As usual'], ['?', 'Still to decide']]);
  H.openSheet(short(d), `<label class="b-ck"><input type="checkbox" id="bd-off" ${y.off ? 'checked' : ''}>No school this day</label>${two(fld('bd-start', 'Starts', y.start || n.start, 'time'), fld('bd-end', 'Finishes', y.end || n.end, 'time'))}${two(pickr('bd-drop', 'Drop-off', usual(), y.drop), pickr('bd-pick', 'Pick-up', usual(), y.pick))}${fld('bd-note', 'Note', y.note, 'text', 'placeholder="Pick up from the hall"')}<p id="bf-err" class="b-warn" role="alert"></p><div class="actions"><button type="button" class="btn primary block" data-f="save">Save</button></div>${y.date ? '<button type="button" class="btn ghost block mt10" data-f="back">Back to the usual day</button>' : ''}`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-f]'); if (!x || x.disabled) return; const rest = p.special.filter((k) => k.date !== d); const g = (i) => $(i).value.trim();
      if (x.dataset.f === 'save') { const off = $('bd-off').checked; const bad = off ? '' : checkTimes(g('bd-start'), g('bd-end')); if (bad) { $('bf-err').textContent = `This day ${bad}.`; return; } rest.push({ date: d, off, start: g('bd-start'), end: g('bd-end'), drop: g('bd-drop'), pick: g('bd-pick'), note: g('bd-note') }); }
      x.disabled = true; await save(fresh({ ...p, special: rest })); H.closeSheet(); H.toast('Saved');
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
  H.openSheet(d.title, `${img ? `<img class="b-img" src="${viewUrl}" alt="${esc(d.title)}">` : ''}${type === 'application/pdf' ? `<div class="actions"><a class="btn primary block" href="${viewUrl}" target="_blank" rel="noopener">Open the PDF</a></div>` : ''}<button type="button" class="btn ghost block mt10" data-f="share">Share or save a copy</button><p class="hint">A copy you save or send is no longer locked.</p>`, { full: img, onMount: (b) => { b.onclick = (ev) => { if (ev.target.closest('[data-f="share"]')) H.shareFile(blob, name, type); }; } });
}
function ics(e) {
  const x = (v) => String(v).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'); const d = (v) => v.replace(/-/g, ''); const T = (t) => `T${t.replace(':', '')}00`;
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Little One//EN', 'BEGIN:VEVENT', `UID:${e.id}@littleone`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `SUMMARY:${x(e.title)}`];
  if (e.start) L.push(`DTSTART:${d(e.date)}${T(e.start)}`, e.end ? `DTEND:${d(e.to || e.date)}${T(e.end)}` : 'DURATION:PT30M'); else L.push(`DTSTART;VALUE=DATE:${d(e.date)}`, `DTEND;VALUE=DATE:${d(str(num(e.to || e.date) + 1))}`);
  if (e.repeat) { L.push(`RRULE:${{ weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'FREQ=WEEKLY', fortnightly: 'FREQ=WEEKLY;INTERVAL=2', monthly: +e.date.slice(8) > 28 ? `FREQ=MONTHLY;BYMONTHDAY=${[28, 29, 30, 31].filter((k) => k <= +e.date.slice(8)).join(',')};BYSETPOS=-1` : 'FREQ=MONTHLY', yearly: 'FREQ=YEARLY' }[e.repeat]}${e.until ? `;UNTIL=${d(e.until)}${e.start ? 'T235959' : ''}` : ''}`); e.skip.forEach((k) => L.push(e.start ? `EXDATE:${d(k)}${T(e.start)}` : `EXDATE;VALUE=DATE:${d(k)}`)); }
  if (e.place) L.push(`LOCATION:${x(e.place)}`);
  L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x(e.title)}`, `TRIGGER:${e.start ? '-PT2H' : '-PT6H'}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''); return L.join('\r\n');
}

const A = {
  add() { if (tab === 'todo') form('task', {}); else if (tab === 'docs') form('doc', {}); else form('event', { date: sel, who: kids().map((k) => k.id) }); },
  new(b) { const mine = b.dataset.k === 'me'; form(b.dataset.t, mine ? { kind: 'adult', name: H.myName() } : {}, mine); }, edit(b) { const x = get(b.dataset.i); if (x) form(x.t, x); },
  pick(b) { sel = b.dataset.d; draw(); }, today() { sel = today(); draw(); }, mode() { month = !month; draw(); }, done() { openDone = !openDone; draw(); },
  step(b) { const k = +b.dataset.k; if (month) { let [y, m] = sel.split('-').map(Number); m += k; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } sel = `${y}-${String(m).padStart(2, '0')}-01`; } else sel = str(num(sel) + 7 * k); draw(); },
  seen: (b) => see([get(b.dataset.i)]), seenall: () => see(news().map((x) => x[0])),
  async tick(b) { const t = get(b.dataset.i); await save({ ...t, done: !t.done, doneBy: me, doneAt: now(), updatedAt: now() }); },
  async skip(b) { const e = get(b.dataset.i); await save(fresh({ ...e, skip: [...e.skip, b.dataset.d] })); H.toast(`Skipped ${short(b.dataset.d)}`, { label: 'Undo', fn: () => save(fresh({ ...get(e.id), skip: e.skip })) }); },
  view: (b) => view(get(b.dataset.i)), appt(b) { H.openAppt(b.dataset.i); }, taking(b) { const id = `ap-${b.dataset.i}`; form('run', get(id) || { id }); },
  cal: (b) => H.shareFile(new Blob([ics(get(b.dataset.i))], { type: 'text/calendar' }), 'date.ics', 'text/calendar'),
  async claim(b) { me = b.dataset.i; await kvSet('boardMe', me); tab = 'dates'; draw(); scrollTo(0, 0); }, retry() { H.schedule(0); },
  school(b) { schoolForm(b.dataset.i ? get(b.dataset.i) : null); }, oneday(b) { dayForm(get(b.dataset.i), b.dataset.d); },
  start(b) { try { localStorage.setItem('lo-start', b.dataset.k); } catch { /* ignore */ } draw(); },
  async setup() {
    const [c, a, p] = ['b-s1', 'b-s2', 'b-s3'].map((i) => $(i).value.trim()); if (!c || !a || !p) { $('b-err').textContent = 'Fill in all three names.'; return; }
    const id = uid(); me = `${id}a`; await kvSet('boardMe', me); await save([{ id: `${id}c`, t: 'person', name: c, kind: 'child', c: 0 }, { id: me, t: 'person', name: a, kind: 'adult', c: 1 }, { id: `${id}p`, t: 'person', name: p, kind: 'adult', c: 2 }].map(fresh));
  },
  async terms() {
    const k = kids().map((x) => x.id); const l = [['2027-01-28', 'Term 1 starts for students', 'Preps often start later or on shorter days. Check with your school. '], ['2027-03-25', 'Last day of Term 1'], ['2027-04-12', 'Term 2 starts'], ['2027-06-25', 'Last day of Term 2'], ['2027-07-12', 'Term 3 starts'], ['2027-09-17', 'Last day of Term 3'], ['2027-10-04', 'Term 4 starts'], ['2027-12-17', 'Last day of Term 4']];
    await save(l.map(([date, title, n], i) => fresh({ id: `vic27-${i}`, t: 'event', title, date, who: k, notes: `${n || ''}Victorian government school date. Your school may add student-free days.` }))); H.toast('Term dates added');
  },
};
async function see(list) { await save(list.filter(Boolean).map((x) => ({ ...x, seen: { ...x.seen, [me]: Math.max(now(), x.at) } }))); }

// ---------------- the switch, and start-up
export function setArea(a) {
  area = a === 'board' && H.allowed() ? 'board' : 'journal'; document.documentElement.dataset.area = area;
  document.querySelectorAll('[data-area]').forEach((b) => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.area === area)); });
  scrollTo(0, 0); draw();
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
  checked = true; draw(); if (trouble) throw trouble;
}
export const redraw = () => { if (H) draw(); };
export async function resetSync() { await kvDel('boardSync'); checked = false; up = all('doc').map((d) => d.id); await persist(); }
export async function init(hooks) {
  H = hooks; (await kvGet('board') || []).forEach((x) => { const c = cleanItem(x); if (c) items.set(c.id, c); });
  me = (await kvGet('boardMe')) || ''; const Q = (await kvGet('boardQ')) || {}; up = Q.up || []; del = Q.del || []; checked = !!(await kvGet('boardSync'));
  if (DEMO && !items.size) await seed();
  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest('button[data-area]'); if (a) { setArea(a.dataset.area); return; }
    const t = ev.target.closest('[data-btab]'); if (t) { tab = t.dataset.btab; scrollTo(0, 0); draw(); return; }
    const b = ev.target.closest('[data-b]'); if (!b || b.disabled) return; const r = A[b.dataset.b](b);
    if (r && r.then) { b.disabled = true; try { await r; } catch (e) { H.toast(e.message || "That didn't work. Try again."); } b.disabled = false; }
  });
  document.addEventListener('input', (ev) => { if (ev.target.id === 'b-q') { q = ev.target.value; drawDocs(); } });
  setInterval(() => { const t = today(); if (t !== lastDay) { if (sel === lastDay) sel = t; lastDay = t; draw(); } }, 30000);
  setArea(startSide());
}
// Demo only: a made-up family, with a few things the other parent hasn't seen yet.
async function seed() {
  const D = (n) => str(num(today()) + n); const t = now(); const P = (id, name, kind, c) => ({ id, t: 'person', name, kind, c, by: 'demoa', at: t, updatedAt: t });
  const I = (id, o, by = 'demoa', seen = {}) => ({ id, by, at: t, updatedAt: t, seen, ...o });
  [P('democ', 'M', 'child', 0), P('demoa', 'Alex', 'adult', 1), P('demob', 'Sam', 'adult', 2),
    I('d-swim', { t: 'event', title: 'Swimming lesson', date: D(1), start: '16:00', end: '16:45', place: 'Local aquatic centre', who: ['democ'], drop: 'demoa', pick: '?', repeat: 'weekly', notes: 'Goggles are in the blue bag.' }),
    I('d-orient', { t: 'event', title: 'School orientation morning', date: D(4), start: '09:15', end: '11:00', place: 'Bayside Primary, school hall', who: ['democ', 'demoa', 'demob'], drop: 'demoa', pick: 'demoa' }),
    I('d-party', { t: 'event', title: "Birthday party for a friend", date: D(6), start: '14:00', end: '16:00', who: ['democ'], drop: 'demob', pick: 'demob' }, 'demob'),
    I('d-form', { t: 'task', title: 'Return the enrolment form', owner: 'demoa', due: D(2) }, 'demoa', { demob: t + 1 }),
    I('d-uni', { t: 'task', title: 'Order the school uniform', owner: 'demob', due: D(9), notes: 'Two polos, one hat, size 6.' }),
    I('d-school', { t: 'school', title: 'Bayside Primary', who: ['democ'], from: '2027-01-28', until: '2027-12-17', start: '08:50', end: '15:20', hols: true, week: { 1: { drop: 'demoa', pick: 'demob' }, 2: { drop: 'demoa', pick: 'demob' }, 3: { drop: 'demob', pick: 'demoa' }, 4: { drop: 'demoa', pick: 'demoa' }, 5: { drop: 'demob', pick: '?' } }, special: [{ date: '2027-01-28', start: '09:15', end: '12:30' }, { date: '2027-01-29', start: '09:15', end: '12:30' }, { date: '2027-02-03', off: true }] }),
    I('d-bell', { t: 'info', label: 'Bell times', value: '8:50am and 3:20pm' }),
  ].forEach((x) => { const c = cleanItem(x); if (c) items.set(c.id, c); });
  me = 'demoa'; await kvSet('boardMe', me); await persist();
}
