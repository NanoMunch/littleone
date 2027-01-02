// Finds the dates in a letter or an email, so they don't have to be typed in one at a time. It only reads the words it's given:
// nothing is sent anywhere, and nothing is added until you've looked it over.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']; const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const num = (s) => Date.parse(`${s}T00:00:00Z`) / 864e5; const str = (n) => new Date(n * 864e5).toISOString().slice(0, 10); const wd = (n) => (n + 3) % 7;
const MON = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?';
const DAY = '(?:mon|tues?|wed(?:s|nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?\\b\\.?,?';
const D = '\\d{1,2}(?: ?(?:st|nd|rd|th))?(?!\\d|[:.]\\d|\\/| ?(?:am|pm)\\b)'; // a day of the month, not the start of a time
const SEP = ' ?(?:,|&|-|\\band\\b|\\bto\\b|\\buntil\\b|\\btill\\b|\\bthrough\\b) ?(?:and )?'; const YR = '(?:,? ?(20\\d\\d)\\b)?';
const RANGE = /^ ?(?:-|to|until|till|through) ?$/i;
// Each way of writing a date. The day comes first in Australia, so 2/3 is the second of March.
const WAYS = [
  ['iso', /\b(20\d\d)-(\d\d)-(\d\d)\b/gi],
  ['slash', new RegExp(`(?:\\b(${DAY}) ?)?\\b(\\d{1,2})(?:\\/(\\d{1,2})(?:\\/(20\\d\\d|\\d\\d))?|[.-](\\d{1,2})[.-](20\\d\\d|\\d\\d))\\b(?![/:.]?\\d| ?(?:am|pm)\\b)`, 'gi')],
  ['every', new RegExp(`\\b(${DAY.replace('\\b\\.?,?', 's?\\b')}) (?:in|during|throughout|of|for|all through) ((?:${MON})(?: ?(?:,|&|and) ?${MON})*)${YR}`, 'gi')],
  ['dayfirst', new RegExp(`(?:\\b(?:${DAY}) ?)?(?:\\bthe )?\\b${D}(?:${SEP}(?:(?:${DAY}) ?)?(?:the )?${D})* ?(?:of )?(${MON})${YR}`, 'gi')],
  ['monthfirst', new RegExp(`(?:\\b(?:${DAY}) ?)?\\b(${MON}) ${D}(?: ?(?:,|&|-|\\band\\b|\\bto\\b) ?(?:and )?${D}(?! ?(?:${MON})))*${YR}`, 'gi')],
  ['loose', new RegExp(`\\b(${DAY}) ?(?:the )?(\\d{1,2})(?: ?(st|nd|rd|th))?(?!\\d|[:.]\\d|\\/| ?(?:am|pm)\\b| ?(?:-|to) ?\\d{1,2}(?:[:.]\\d\\d| ?[ap]m))\\b`, 'gi')],
];
const NAMED = new RegExp(`\\b(?:sessions?|weeks?|days?|terms?|grades?|years?|rooms?|parts?|rounds?|blocks?|visits?|class(?:es)?|groups?|levels?|units?|stages?|steps?|numbers?|no|pages?|gates?|bus|prep) ?(?:\\d{1,3}(?!\\d)(?: ?(?:,|&|and|\\/|-) ?\\d{1,2}(?!\\d))*)(?![/:.]\\d| ?(?:st|nd|rd|th|am|pm)\\b| ?(?:of )?${MON})`, 'gi');
const mon = (s) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1; const day = (s) => DAYS.indexOf(s.slice(0, 3).toLowerCase());
const real = (y, m, d) => { if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return 0; const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 ? t / 864e5 : 0; };

// A letter often leaves out the year. It's the next time that date comes round, unless it was only just, and the day of the week settles it if there is one.
function place(d, m, y, w, now) {
  if (y) { const n = real(y < 100 ? 2000 + +y : +y, m, d); return n ? { n, odd: w !== undefined && w >= 0 && wd(n) !== w } : null; }
  const Y = +str(now).slice(0, 4); const all = [Y - 1, Y, Y + 1].map((k) => real(k, m, d)).filter(Boolean); if (!all.length) return null;
  const next = all.find((n) => n >= now - 14) || all[all.length - 1]; if (!(w >= 0)) return { n: next, maybe: all.some((n) => n < now && n > now - 90) }; // a date from the last few months could mean either
  const fit = all.filter((n) => wd(n) === w && n >= now - 200); return fit.length ? { n: fit.find((n) => n >= now - 14) || fit[fit.length - 1] } : { n: next, odd: true };
}

// ---------------- times
const H = (h, m, p, like) => { let k = +h; if (k > 23 || +(m || 0) > 59) return ''; if (p) { if (k > 12) return k < 24 ? hm(k, m) : ''; k = (k % 12) + (/^p/i.test(p) ? 12 : 0); } else if (k < 13 && !like) k = k >= 1 && k <= 6 ? k + 12 : k; return hm(k, m); }; // with no am or pm, 7 to 11 is the morning and 1 to 6 the afternoon
const hm = (h, m) => `${String(h).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;
const T = '(\\d{1,2})(?:[:.](\\d\\d))? ?(am|pm|noon|midday)?'; const SPAN = new RegExp(`\\b${T} ?(?:-|to|until|till|and) ?${T}\\b(?![:/]?\\d)`, 'gi'); const ONE = /\b(?:(\d{1,2})[:.](\d\d) ?(am|pm)?|(\d{1,2}) ?(am|pm)|(12 )?(noon|midday))\b(?![/:]?\d)/gi;
function timesIn(x) {
  const late = /\b(?:night|evening|dinner|disco|tonight)\b/i.test(x); const H1 = (h, m, p) => H(h, m, p || (late && +h > 4 && +h < 12 ? 'pm' : '')); const out = []; let left = x; const blank = (i, l) => { left = left.slice(0, i) + ' '.repeat(l) + left.slice(i + l); };
  for (const m of x.matchAll(SPAN)) {
    const [all, a, b, p, c, d, q] = m; if (!(b || p || d || q) && !(/\b(?:from|between) ?$/i.test(x.slice(0, m.index)) && +a < 13 && +c < 13 && !/^ ?(?:years?|yrs?|months?|people|kids|children|weeks?|days?|of)\b/i.test(x.slice(m.index + all.length)))) continue; const P = /noon|midday/i.test(p || '') ? 'pm' : p; const Q = /noon|midday/i.test(q || '') ? 'pm' : q;
    const end = Q ? H(c, d, Q) : H1(c, d, P && +c < 12 && +c >= +a ? P : ''); let start = H(a, b, P || Q); if (!P && Q && start >= end) start = H(a, b, 'am'); if (!P && !Q) start = H1(a, b); if (!start || !end || end <= start) continue; out.push({ i: m.index, l: all.length, start, end }); blank(m.index, all.length);
  }
  for (const m of left.matchAll(ONE)) { const t = m[7] ? '12:00' : m[1] ? H1(m[1], m[2], m[3]) : H(m[4], 0, m[5]); if (t) out.push({ i: m.index, l: m[0].length, start: t, end: '' }); }
  return out.sort((a, b) => a.i - b.i);
}
const ENDS = /(?:finish(?:es|ing)?|ends?|ending|until|till|conclud(?:e|es|ing)|dismiss(?:ed|al)?|pick(?:ed)?[- ]?up|collect(?:ed|ion)?|home)(?: time)?(?: (?:is|are|will be|be|at|by|from|from school))*:? ?(?:at )?$/i;
// Several times near one date become a start and a finish.
function clockOf(ts, x) {
  const two = ts.find((t) => t.end); if (two) return { start: two.start, end: two.end }; let start = ''; let end = '';
  ts.forEach((t) => { if (ENDS.test(x.slice(0, t.i)) || /^ ?\(?(?:finish|dismissal|pick[- ]?up|home time|close)\b/i.test(x.slice(t.i + t.l))) end = end || t.start; else if (!start) start = t.start; }); if (start && end && end <= start) end = ''; return { start, end };
}

// ---------------- what a date is for
const OFF = /\b(?:no school|no classes|pupil[- ]free|student[- ]free|curriculum day|planning day|report writing day|school (?:is |will be )?closed|(?:do|does|will|are|is)(?:n't| not) (?:need to |be |required to )*(?:attend|come|at school|in school)|(?:don't|won't) (?:attend|come)|not (?:required|needed|expected) at (?:school|kinder)|(?:we|centre|service|kinder|childcare|child care) (?:is|are|will be) closed|rest days?|no preps?\b|no foundation\b)/i;
const BY = /(?:\bby|\bbefore|\bdue(?: (?:on|by|back(?: by)?))?|\bno later than|\bdeadline(?: is)?|\bclos(?:e|es|ing)(?: on)?(?: date)?(?: is)?|\breturned by|\bback by):? ?(?:the )?(?:close of business |cob |end of day )?(?:on )?$/i;
const SHORT = /\b(?:finish(?:es|ing)?|dismiss(?:ed|al)|attend(?:s|ing|ance)?|half[- ]days?|short(?:er)? days?|early|staggered|settling|transition into|first (?:day|week|few)s?|start(?:s|ing)? school)\b/i;
const SCHOOL = /\b(?:preps?|foundation|students?|children|school|kinder|class(?:es)?)\b/i;
const WHERE = /(?:^|\b)(?:where|venue|location|place)\b ?[:-] ?(.{2,80})$/i; const SPOT = "(?:room|building|gate) (?:\\d{1,3}[a-z]?|[a-z]\\d{0,2})|(?:[A-Za-z0-9'&]+ ){0,4}(?:hall|library|gym|gymnasium|oval|theatre|auditorium|office|classrooms?|room|cent(?:re|er)|court|playground|chapel|church|pool|park|kindergarten|kinder|building|staffroom)"; const ROOM = new RegExp(`\\b(?:in|at) (?:the |our )?(${SPOT})\\b|[,@-] ?(?:the |our )?(${SPOT})(?= *(?:[.,;)]|$))`, 'i');
const LABEL = /^(?:when|date|dates|time|times|day|who|what|where|venue|location|place|save the date)\b ?[:-]? ?$/i; const PART = /^(?:(?:session|group|day|week|part|round|block|visit|class|week of)s? ?[a-z0-9]{1,3}|(?:first|second|third|fourth|final|last) (?:session|visit|week))$/i;
const LEAD = /^(?:(?:hi|hello|hey|dear|good (?:morning|afternoon|evening))\b[^,.!:-]{0,40}[,.!:-]+ ?|(?:save the date[!:.-]*|(?:just |this is to )?let(?:ting)? you know(?: that)?|(?:just )?(?:a )?(?:friendly |quick )?reminder(?: about| of| that)?:?|please (?:note|be aware|remember)(?: that)?|please|reminder(?: that)?:?|just a reminder(?: that)?|a reminder(?: that)?|don't forget(?: that)?|remember(?: that)?|note(?: that)?:?|also|and|but|or|so|then|the|a|an|our|your|we (?:will be|are|will) (?:holding|having|hosting|running)|there (?:is|are|will be)|this is|it's|(?:is|are)(?! you| we)|on|at|from|by|to|for|of|in|with|between|starting|commencing|beginning|when|date|dates|time|times|what|event)\b ?)|^[-:,;.!?&)|/ ]+/i;
const TAIL = /(?:(?:,|\band) ?(?:starts?|finish(?:es)?|ends?)|\b(?:is|are|was|will be|will|be|being|held|takes? place|taking place|happening|scheduled|runs?|running|on|at|from|by|to|for|of|in|with|between|until|till|and|or|the|our|your|this|next|every|each|starting|commencing|beginning|due back|due|cob|close of business|before|both|all|no later than|closes?|when|where)|[-:,;.!?&(|/ ])$/i;
function tidy(x) {
  let t = x.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/\b(?:when|where|what|dates?|times?|day|venue|location|event)\s*:/gi, ' ').replace(/\s*([,;:])(?:\s*[,;:])+/g, '$1').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 12; i++) { const b = t; t = t.replace(LEAD, '').trim(); if (t === b) break; } for (let i = 0; i < 12; i++) { const b = t; t = t.replace(TAIL, '').trim(); if (t === b) break; }
  t = t.replace(/ an?$/, '').replace(/\b(?:is|are|on|at|from|by|will be|held) ?,/gi, ',').replace(/ ?-? ([,;:.!?)])/g, '$1').replace(/\( /g, '('); const cut = t.lastIndexOf('('); if (cut > t.lastIndexOf(')')) t = (words(t.slice(0, cut)) ? t.slice(0, cut) : t.slice(cut + 1)).trim(); if (!t.includes('(')) t = t.replace(/\)/g, ''); return t ? t[0].toUpperCase() + t.slice(1) : '';
}
const ROW = /^(?:(?:when|what|who|where|session|dates?|times?|day|event|venue|location|activity|details|notes|term|week|group)\b[ |/]*)+$/i; // the top row of a table
const VERB = /\b(start|begin|commenc|resum|finish|end|conclud)(?:s|es|ing|e)?$/i;
const words = (t) => (t.match(/[A-Za-z]{2,}/g) || []).length; const MAX = 90;
// A long sentence is cut back to the part that matters most, at a comma or a full stop.
const brief = (t) => { if (t.length <= MAX) return t; const l = t.split(/[,;:.!?] /).map(tidy).filter((p) => words(p) > 1); const k = l.find((p) => p.length <= MAX) || l[0] || t; return k.length <= MAX ? k : `${k.slice(0, MAX).replace(/ \S*$/, '')}…`; };

function clean(text) {
  return String(text || '').normalize('NFKC').replace(/\r\n?/g, '\n').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\b([ap])\. ?m\b\.?/gi, '$1m').replace(/(\d) ?([ap]) ?m\b/gi, '$1$2m').replace(/\bo'clock\b/gi, '')
    .replace(/\t+/g, ' | ').replace(/[^\S\n]+/g, ' ').slice(0, 20000);
}
// Lines broken in the middle of a sentence are joined again, then everything is split into sentences.
function units(text) {
  const out = []; let gap = true;
  clean(text).split('\n').forEach((raw) => {
    const x = raw.replace(/^[\s>|]+/, '').replace(/^\s*(?:[•·▪◦●‣*o]|-(?= )|\d{1,2}[.)](?= [A-Z]))\s+/, '').trim(); if (!x) { gap = true; return; } const p = out[out.length - 1];
    const open = p && !gap && !/[.!?:]$/.test(p) && (/(?:\b(?:on|at|from|by|the|and|to|is|are|for|of|in|a|or|between|until|with)|,|-|&)$/i.test(p) || (/^[a-z]/.test(x) && p.length > 24) || new RegExp(`\\b${DAY}$`, 'i').test(p) && /^\d/.test(x) && p.length > 24 || new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?$`, 'i').test(p) && new RegExp(`^${MON}`, 'i').test(x));
    if (open) out[out.length - 1] = `${p} ${x}`; else out.push(x); gap = false;
  });
  return out.flatMap((x) => x.replace(/([a-z0-9)][.!?]) (?=[A-Z"(])/g, '$1\n').split('\n')).flatMap((x) => x.match(/.{1,500}(?= |$)|.{1,500}/g) || []).map((x) => x.trim()).filter(Boolean); // nothing is ever a sentence of more than 500 letters, so junk can't slow it down
}
// The dates in one sentence: where each is written, and every day it stands for.
function datesIn(x, now, ctx) {
  const out = []; let left = x.replace(NAMED, (m) => m.replace(/\d/g, '\u0001')); const take = (i, l, v) => { out.push({ i, l, ...v }); left = left.slice(0, i) + '\u0001'.repeat(l) + left.slice(i + l); };
  for (const [kind, re] of WAYS) for (const m of [...left.matchAll(re)]) {
    const i = m.index; const l = m[0].length; const before = x.slice(0, i); const next = x.slice(i + l);
    if (kind === 'iso') { const n = real(+m[1], +m[2], +m[3]); if (n) take(i, l, { days: [n] }); continue; }
    if (kind === 'slash') { const mo = +(m[3] || m[5]); const y = m[4] || m[6]; if (!y && !m[1] && (/^ ?(?:years?|yrs?|days?|hours?|cups?|of|price|students?|classes|camp)\b/i.test(next) || /\bcomposite ?$/i.test(before) || (+m[2] === 24 && mo === 7))) continue; const r = place(+m[2], mo, y, m[1] ? day(m[1]) : undefined, now); if (r) take(i, l, { days: [r.n], odd: r.odd && m[1], maybe: r.maybe }); continue; }
    if (kind === 'every') { const w = day(m[1]); const ds = []; (m[2].match(new RegExp(MON, 'gi')) || []).forEach((mm) => { const r = place(1, mon(mm), m[3], undefined, now - 27); if (r) for (let n = r.n; str(n).slice(0, 7) === str(r.n).slice(0, 7); n++) if (wd(n) === w) ds.push(n); }); if (ds.length) take(i, l, { days: ds }); continue; }
    if (kind === 'loose') { const w = day(m[1]); const d = +m[2]; let n = 0; if (ctx.month) { const r = place(d, ctx.month, ctx.year, w, now); if (r && !r.odd) n = r.n; } if (!n && d <= 31) for (let k = now - 7; k < now + (m[3] ? 120 : 60); k++) if (wd(k) === w && +str(k).slice(8) === d) { n = k; break; } if (n) take(i, l, { days: [n] }); continue; }
    // one month, with one or more days before or after it
    if (kind === 'monthfirst' && /^(?:may|mar|march)$/.test(m[1])) continue; const mm = mon(m[1]); const y = m[2]; const body = m[0].replace(new RegExp(`${y || '\u0002'}$`), ''); const bits = [...body.matchAll(new RegExp(`(?:(${DAY}) ?)?(?:the )?\\b(\\d{1,2})(?: ?(?:st|nd|rd|th)\\b)?(?!\\d)`, 'gi'))]; if (!mm || !bits.length) continue;
    const got = []; let bad = false; let odd = false; let maybe = false; bits.forEach((b, k) => { const w = b[1] ? day(b[1]) : kind === 'monthfirst' && !k ? (body.match(new RegExp(`^${DAY}`, 'i')) ? day(body) : undefined) : undefined; const r = place(+b[2], mm, y, w, now); if (!r) { bad = true; return; } odd = odd || !!(r.odd && w >= 0); maybe = maybe || !!r.maybe; const sep = k ? body.slice(bits[k - 1].index + bits[k - 1][0].length, b.index) : ''; got.push({ n: r.n, run: /-|to|until|till|through/i.test(sep) }); });
    if (bad && !got.length) continue; const days = []; let to = 0; if (got.length === 2 && /\bbetween (?:the )?$/i.test(before)) got[1].run = true; got.forEach((g, k) => { if (g.run && got.length === 2 && g.n > got[0].n) to = g.n; else if (g.run && g.n > got[k - 1].n) for (let n = got[k - 1].n + 1; n <= g.n; n++) days.push(n); else days.push(g.n); }); take(i, l, to ? { days, to } : { days, odd, maybe });
  }
  // two dates with a dash between them are the first and last day
  out.sort((a, b) => a.i - b.i); const later = (n, n0) => { let d = str(n); while (num(d) <= n0) d = `${+d.slice(0, 4) + 1}${d.slice(4)}`; return num(d); };
  for (let k = 0; k < out.length - 1; k++) { const b = out[k + 1]; if (RANGE.test(x.slice(out[k].i + out[k].l, b.i).replace(/\([^)]*\)/, '')) && b.days.length === 1 && !b.to && b.days[0] <= out[k].days[0] && !/20\d\d/.test(x.slice(b.i, b.i + b.l))) b.days[0] = later(b.days[0], out[k].days[0]); }
  for (let k = 0; k < out.length - 1; k++) { const a = out[k]; const b = out[k + 1]; if (!a.to && !b.to && a.days.length === 1 && b.days.length === 1 && b.days[0] > a.days[0] && b.days[0] - a.days[0] < 400 && RANGE.test(x.slice(a.i + a.l, b.i).replace(/^ ?\([^)]*\)/, ''))) out.splice(k, 2, { i: a.i, l: b.i + b.l - a.i, days: a.days, to: b.days[0], odd: a.odd || b.odd }); }
  if (/\b(?:moved|changed|rescheduled|postponed|brought forward|pushed back)\b/i.test(x)) out.forEach((d) => { if (d.to) { d.days = [d.to]; d.to = 0; } }); // from one day to another, not from one until the other
  return out;
}

export function findDates(text, today) {
  const now = num(today); const ctx = { month: 0, year: 0 }; const all = units(text).map((x) => {
    const head = new RegExp(`^(${MON}) ?(20\\d\\d)?$`, 'i').exec(x); if (head) { ctx.month = mon(head[1]); ctx.year = head[2] || 0; return { x, ds: [], ts: [], month: true }; }
    let ds = datesIn(x, now, ctx); if (!ds.length && ctx.month) { const m = /^(\d{1,2})(?:st|nd|rd|th)?(?: ?[-:|] ?| )(?=[A-Z])/.exec(x); const r = m && place(+m[1], ctx.month, ctx.year, undefined, now); if (r) ds = [{ i: 0, l: m[0].length, days: [r.n] }]; }
    let y = x; ds.forEach((d) => { y = y.slice(0, d.i) + ' '.repeat(d.l) + y.slice(d.i + d.l); }); const ts = timesIn(y); let raw = y; ts.forEach((t) => { raw = raw.slice(0, t.i) + ' '.repeat(t.l) + raw.slice(t.i + t.l); });
    let rest = raw; [...ds, ...ts].forEach((d) => { const m = /(?:\b(?:on|at|from|by|between|until|till|to|starting|commencing|beginning|the)\b ?)+$/i.exec(rest.slice(0, d.i).trimEnd()); if (m) rest = rest.slice(0, m.index) + ' '.repeat(m[0].length) + rest.slice(m.index + m[0].length); }); return { x, y, rest, raw, ds, ts };
  });
  const plainLine = (u) => u && !u.ds.length && !u.ts.length && !u.month && !WHERE.test(u.x) && !ROW.test(u.x) && words(u.x) > 0; const titleOf = (u) => brief(tidy(u.x)); const used = new Set(); const found = [];
  const bare = all.map((u) => !!u.ds.length && !words(tidy(u.rest).replace(LABEL, ''))); const few = bare.filter(Boolean).length;
  const after = few > 1 && all.every((u, i) => { if (!bare[i]) return true; let k = i + 1; while (all[k] && !all[k].ds.length && all[k].ts.length && !words(tidy(all[k].rest || ''))) k++; return plainLine(all[k]) && all[k].x.length < 80; }); // a table that gives the date first, then what it's for
  let head = '';
  all.forEach((u, i) => {
    if (!u.ds.length) { if (plainLine(u) && u.x.length < 70 && !/[.!?]$/.test(u.x) && !ROW.test(u.x)) head = titleOf(u); return; }
    const first = tidy(u.rest.slice(0, u.ds[0].i)); const labelled = u.ds.length > 1 && words(first) > 0; const near = all[i + 1]; let ts = u.ts; let tx = u.y; if (!ts.length && near && !near.ds.length && near.ts.length && (bare[i] || !words(tidy(near.rest).replace(LABEL, '')))) { ts = near.ts; tx = near.x; near.lent = true; }
    u.ds.forEach((d, k) => {
      const from = k ? u.ds[k - 1].i + u.ds[k - 1].l : 0; const to = k < u.ds.length - 1 ? u.ds[k + 1].i : u.x.length;
      // which time goes with which date: the one after it, or before it if the line starts with a time, or the only one there is
      const early = ts === u.ts && ts.length && ts[0].i < u.ds[0].i && u.ds.length > 1 && ts.length >= u.ds.length; let mine = u.ds.length === 1 || ts !== u.ts ? ts : ts.filter((t) => (early ? t.i >= from && t.i < d.i : t.i >= d.i && t.i < to)); if (!mine.length && (ts.length === 1 || ts.every((t) => t.i < u.ds[0].i || t.i > u.ds[u.ds.length - 1].i))) mine = ts;
      const clock = clockOf(mine, tx); const before = u.x.slice(0, d.i);
      const aside = (/^ *\(([^)]{3,40})\)/.exec(u.rest.slice(d.i, to)) || [])[1]; let own = u.ds.length === 1 ? u.rest : labelled ? (k ? u.rest.slice(from, d.i).replace(/^ *\([^)]*\)/, '') : u.rest.slice(from, d.i)) : u.rest.slice(d.i, to); if (labelled && k && !words(tidy(own))) own = u.rest.slice(0, u.ds[0].i); let where = ''; const w = WHERE.exec(own.trim()) || [all[i + 1], all[i + 2], all[i + 3]].filter((n) => n && !n.ds.length).map((n) => WHERE.exec(n.x)).find(Boolean); if (w) where = tidy(w[1]); else { const r = ROOM.exec(own); if (r) { where = tidy(r[1] || r[2]); if (words(tidy(own.replace(r[0], ' '))) > 0) own = own.replace(r[0], ' '); } }
      let title = tidy(own); if (LABEL.test(title)) title = ''; if (!words(title) && u.ds.length > 1) { title = tidy(u.rest); if (LABEL.test(title)) title = ''; }
      if (labelled && aside && words(title)) title = `${title} (${aside})`; const base = (labelled && k ? first.replace(VERB, '').trim() : '') || head; if (VERB.test(title) && words(title) < 2 && base) title = `${base} ${title.toLowerCase()}`;
      if (!words(title)) { let n = i + 1; while (all[n] && !all[n].ds.length && all[n].ts.length && !words(tidy(all[n].rest || ''))) n++; const prev = all[i - 1]; const nxt = all[n]; if (!after && plainLine(prev) && !used.has(i - 1)) { title = titleOf(prev); used.add(i - 1); } else if (plainLine(nxt) && !used.has(n)) { title = titleOf(nxt); used.add(n); } else if (near && near.lent && words(tidy(near.rest))) title = tidy(near.rest); else title = head; }
      else if (PART.test(title) && head && head !== title) title = `${head}: ${title}`;
      const due = BY.test(before.replace(/ ?\($/, '')) || BY.test(u.raw.slice(0, d.i).trimEnd()); const off = OFF.test(u.x); if (due && words(title) < 3 && found.length && found[found.length - 1].title && /^(?:rsvp|bookings?|due|return|replies|tickets?)/i.test(title || 'due')) title = `${title || 'Due'}: ${found[found.length - 1].title}`;
      const weekly = d.to && new RegExp(`\\b(?:(?:every|each) (${DAY})|(${DAY.replace('\\b\\.?,?', 's\\b')}))`, 'i').exec(u.x); let { days } = d; let until = 0; let span = d.to || 0; if (weekly) { const wk = day(weekly[1] || weekly[2]); let n = d.days[0]; while (wd(n) !== wk) n++; if (n <= d.to) { days = [n]; until = d.to; span = 0; } }
      if (until) { const t1 = tidy(own.replace(weekly[0], ' ')); if (words(t1)) title = t1; }
      const kind = off ? 'off' : due ? 'job' : clock.end && clock.end <= '15:45' && (span || days.length > 1 || wd(days[0]) < 5) && SHORT.test(u.x) && !/\b(?:full[- ](?:time|days?)|normal (?:times|hours))\b/i.test(u.x) && SCHOOL.test(`${u.x} ${head}`) ? 'short' : 'date';
      found.push({ from: i, either: /\bor\b/i.test(u.x), days: days.map(str), to: span ? str(span) : '', until: until ? str(until) : '', start: clock.start, end: clock.end, title: brief(title), place: where.slice(0, 120), note: u.x.length > title.length + 24 ? u.x.slice(0, 400) : '', kind, odd: !!d.odd, maybe: !!d.maybe && !d.to });
    });
  });
  // the same thing said twice is one date, and anything that's already happened is left out
  const past = (f) => (f.to || f.until || f.days[f.days.length - 1]) < today; const same = new Map();
  for (let k = found.length - 1; k > 0; k--) { const a = found[k - 1]; const b = found[k]; if (a.from === b.from && !a.either && !a.to && !b.to && !a.until && !b.until && ['title', 'start', 'end', 'place', 'kind'].every((q) => a[q] === b[q])) { a.days = [...new Set([...a.days, ...b.days])].sort(); a.odd = a.odd || b.odd; found.splice(k, 1); } }
  found.filter((f) => !past(f)).forEach((f) => { f.days = f.days.filter((d) => d >= today || f.to || f.until); const k = [f.days.join(), f.to, f.kind === 'off' ? '' : f.title.toLowerCase().replace(/[^a-z0-9]/g, '')].join('|'); const h = same.get(k); if (!h) same.set(k, f); else { if (!h.start) { h.start = f.start; h.end = f.end; } if (!h.place) h.place = f.place; } });
  return { found: [...same.values()].map(({ from, either, ...f }) => f).sort((a, b) => (a.days[0] < b.days[0] ? -1 : a.days[0] > b.days[0] ? 1 : 0)), past: found.filter(past).length };
}
