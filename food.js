// Food (simple or detailed) and the school lunch box. Pure functions only.
// Simple mode gives a rough picture by food group, with a few nutrients as "good source / some". These tiers are general
// food-group knowledge for a typical child serve, not measured values, and there are no calories or targets.
import { PUBLIC, inBreak } from './holidays.js';
export const GROUPS = { grains: 'Grains', veg: 'Vegetables', fruit: 'Fruit', dairy: 'Dairy', protein: 'Protein', other: 'Other' };
export const NUTS = { iron: 'Iron', calcium: 'Calcium', protein: 'Protein', fibre: 'Fibre' };
// tiers: 2 good source, 1 some
export const FOODS = {
  eggs: { name: 'Eggs', group: 'protein', unit: ['egg', 'eggs'], t: { protein: 2, iron: 1 } },
  bread: { name: 'Bread or toast', group: 'grains', unit: ['slice', 'slices'], t: { fibre: 1, protein: 1 } },
  // Tip Top The One Wholemeal Sandwich, 700 g. Values are for ONE slice (37 g): half the label's serve of 2 slices (74 g). The
  // vitamins and minerals, iron 4.4 mg a serve among them, are from tiptop.com.au (checked 2 January 2027).
  tiptop: { name: 'Tip Top wholemeal', group: 'grains', unit: ['slice', 'slices'], t: { iron: 2, fibre: 2, protein: 1 }, per: [
    { name: 'Energy', amount: '364.5 kJ' }, { name: 'Protein', amount: '4.2 g' }, { name: 'Fat', amount: '1.4 g' }, { name: 'Saturated fat', amount: '0.25 g' },
    { name: 'Carbohydrate', amount: '13.1 g' }, { name: 'Sugars', amount: '0.8 g' }, { name: 'Fibre', amount: '3.05 g' }, { name: 'Sodium', amount: '132 mg' },
    { name: 'Thiamin', amount: '0.15 mg' }, { name: 'Niacin', amount: '1.3 mg' }, { name: 'Vitamin B6', amount: '0.2 mg' }, { name: 'Vitamin E', amount: '1.85 mg' },
    { name: 'Iron', amount: '2.2 mg' }, { name: 'Zinc', amount: '1.35 mg' }] },
  cereal: { name: 'Cereal or porridge', group: 'grains', t: { iron: 2, fibre: 2 } },
  fcereal: { name: 'Fortified cereal', group: 'grains', t: { iron: 2, fibre: 1 } },
  // Uncle Tobys Cheerios Original (labelled Multigrain or Wholegrain in shops). ONE cup, the label's 30 g serve (checked 2 January 2027, coles.com.au).
  cheerios: { name: 'Cheerios (original)', group: 'grains', unit: ['cup', 'cups'], t: { iron: 2, calcium: 1, fibre: 1 }, per: [
    { name: 'Energy', amount: '480 kJ' }, { name: 'Protein', amount: '2.2 g' }, { name: 'Fat', amount: '0.9 g' }, { name: 'Saturated fat', amount: '0.2 g' },
    { name: 'Carbohydrate', amount: '22.9 g' }, { name: 'Sugars', amount: '4.3 g' }, { name: 'Fibre', amount: '2.4 g' }, { name: 'Sodium', amount: '78 mg' },
    { name: 'Calcium', amount: '120 mg' }, { name: 'Iron', amount: '3 mg' }] },
  yoghurt: { name: 'Yoghurt', group: 'dairy', t: { calcium: 2, protein: 1 } },
  milk: { name: 'Milk', group: 'dairy', t: { calcium: 2, protein: 1 } },
  // Dairy Farmers High Protein Full Cream Milk. ONE cup of 250 ml, from the label's per 100 ml (checked 2 January 2027, begafoodservice.com.au).
  dfmilk: { name: 'Dairy Farmers High Protein milk', group: 'dairy', unit: ['cup', 'cups'], t: { calcium: 2, protein: 2 }, per: [
    { name: 'Energy', amount: '760 kJ' }, { name: 'Protein', amount: '15 g' }, { name: 'Fat', amount: '8.5 g' }, { name: 'Saturated fat', amount: '6 g' },
    { name: 'Carbohydrate', amount: '11.25 g' }, { name: 'Sugars', amount: '11.25 g' }, { name: 'Calcium', amount: '430 mg' },
    { name: 'Riboflavin', amount: '0.425 mg' }, { name: 'Magnesium', amount: '32.5 mg' }] },
  cheese: { name: 'Cheese', group: 'dairy', t: { calcium: 2, protein: 2 } },
  fruit: { name: 'Fruit', group: 'fruit', t: { fibre: 1 } },
  dried: { name: 'Dried fruit', group: 'fruit', t: { iron: 1, fibre: 1 } },
  veg: { name: 'Vegetables', group: 'veg', t: { fibre: 1, iron: 1 } },
  greens: { name: 'Leafy greens', group: 'veg', t: { iron: 1, fibre: 1 } },
  redmeat: { name: 'Red meat', group: 'protein', t: { iron: 2, protein: 2 } },
  chicken: { name: 'Chicken', group: 'protein', t: { protein: 2, iron: 1 } },
  fish: { name: 'Fish', group: 'protein', t: { protein: 2, iron: 1 } },
  sausage: { name: 'Sausage', group: 'protein', unit: ['sausage', 'sausages'], t: { iron: 1, protein: 2 } },
  ham: { name: 'Ham', group: 'protein', t: { protein: 2 } },
  pasta: { name: 'Pasta or rice', group: 'grains', t: { protein: 1 } },
  legumes: { name: 'Beans or lentils', group: 'protein', t: { iron: 1, fibre: 2, protein: 1 } },
  nuts: { name: 'Nuts, seeds or spreads', group: 'protein', t: { iron: 1, protein: 1, fibre: 1 } },
  snack: { name: 'Snack food', group: 'other', t: {} },
  // Coles Pikelets. The pack's serve is 50 g (2 pikelets), so these are for ONE pikelet (about 25 g): half the pack's per-serve values.
  pikelet: { name: 'Pikelet (Coles)', group: 'grains', unit: ['pikelet', 'pikelets'], t: { protein: 1 }, per: [
    { name: 'Energy', amount: '231 kJ' }, { name: 'Protein', amount: '1.8 g' }, { name: 'Fat', amount: '1.1 g' }, { name: 'Carbohydrate', amount: '8.9 g' },
    { name: 'Sugars', amount: '3.6 g' }, { name: 'Fibre', amount: '1.3 g' }, { name: 'Sodium', amount: '88 mg' }] },
  // Steggles Chicken Nuggets Tempura 1 kg. The label is per 100 g and gives no nugget weight, so these are for ONE nugget of
  // 16.8 g: 5 frozen ones weighed 84 g at home (2 January 2027). Sugars and fibre: "<1 g", left out.
  nuggets: { name: 'Nuggets (Steggles tempura)', group: 'protein', unit: ['nugget', 'nuggets'], t: { protein: 1 }, per: [
    { name: 'Energy', amount: '154 kJ' }, { name: 'Protein', amount: '1.78 g' }, { name: 'Fat', amount: '2.23 g' }, { name: 'Saturated fat', amount: '0.25 g' },
    { name: 'Carbohydrate', amount: '2.42 g' }, { name: 'Sodium', amount: '70.6 mg' }] },
  // Calbee Harvest Snaps, Original. Values per 20 g serve, from the pack's nutrition panel. No iron is listed on the label.
  harvest: { name: 'Harvest Snaps (original)', group: 'other', t: { fibre: 2, protein: 1 }, per: [
    { name: 'Energy', amount: '356 kJ' }, { name: 'Protein', amount: '3.5 g' }, { name: 'Fat', amount: '3.9 g' }, { name: 'Saturated fat', amount: '0.9 g' },
    { name: 'Carbohydrate', amount: '6.6 g' }, { name: 'Sugars', amount: '0.8 g' }, { name: 'Fibre', amount: '5.1 g' }, { name: 'Sodium', amount: '68 mg' }, { name: 'Potassium', amount: '144 mg' }] },
};
const txt = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const ymd = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
export function cleanFoodCfg(c) {
  c = c && typeof c === 'object' ? c : {};
  const mode = ['off', 'simple', 'detailed'].includes(c.mode) ? c.mode : 'simple';
  const foods = {};
  for (const [id, f] of Object.entries(c.foods && typeof c.foods === 'object' ? c.foods : {})) {
    if (!/^[a-z0-9]{3,20}$/.test(id) || !f) continue; const name = txt(f.name, 40); if (!name) continue;
    const t = {}; Object.keys(NUTS).forEach((k) => { const v = +((f.t || {})[k]); if (v === 1 || v === 2) t[k] = v; });
    const per = (Array.isArray(f.per) ? f.per : []).map((x) => ({ name: txt(x && x.name, 30), amount: txt(x && x.amount, 20) })).filter((x) => x.name).slice(0, 12);
    foods[id] = { name, group: GROUPS[f.group] ? f.group : 'other', t, per, removed: !!f.removed };
  }
  return { mode, foods, updatedAt: +c.updatedAt || 0 };
}
export const allFoods = (cfg) => ({ ...FOODS, ...Object.fromEntries(Object.entries(cfg.foods).filter(([, f]) => !f.removed)) });
// Including foods taken off the list since, so meals that already used them keep their name, iron and nutrients.
export const everyFood = (cfg) => ({ ...FOODS, ...cfg.foods });
// Foods counted one by one (slices, eggs): the shared unit of everything picked, or null. Then the number is what was eaten.
export const unitOf = (ids, foods) => { const us = ids.map((id) => foods[id] && foods[id].unit); return us.length && us.every((u) => u && u[0] === us[0][0]) ? us[0] : null; };
// "½", "1½", "2"
export const halves = (n) => { const w = Math.floor(n); return n - w === 0.5 ? `${w || ''}½` : String(Math.round(n * 100) / 100); };
// A name for what was eaten when none is typed: "Tip Top wholemeal, ½ slice", "2 × Cheese", "Eggs, Bread or toast".
export function autoTitle(ids, serves, foods) {
  const names = ids.map((id) => foods[id] && foods[id].name).filter(Boolean); if (!names.length) return ''; const n = serves > 0 ? serves : 1;
  const u = names.length === 1 ? unitOf(ids, foods) : null;
  return u ? `${names[0]}, ${halves(n)} ${n > 1 ? u[1] : u[0]}` : `${n !== 1 && names.length === 1 ? `${halves(n)} × ` : ''}${names.join(', ')}`;
}
const PORT = { little: 0.25, half: 0.5, most: 0.8, all: 1 };
// meals: [{ foods:[ids], portion, serves? }]. Returns groups seen and nutrient tiers (best per nutrient, scaled down for small portions).
export function daySummary(meals, cfg) {
  const F = everyFood(cfg); const groups = new Set(); const tiers = {}; const from = {};
  for (const m of meals) for (const id of m.foods || []) {
    const f = F[id]; if (!f) continue; const p = PORT[m.portion] == null ? 1 : PORT[m.portion];
    if (p >= 0.25) groups.add(f.group);
    for (const [k, v] of Object.entries(f.t || {})) { const eff = p < 0.5 ? Math.min(v, 1) : v; if (eff > (tiers[k] || 0)) { tiers[k] = eff; from[k] = f.name; } }
  }
  return { groups, tiers, from };
}
const num = (s) => { const m = String(s || '').match(/([\d.]+)\s*([a-zµμ]+)?/i); return m ? { v: parseFloat(m[1]), u: (m[2] || '').toLowerCase().replace('μ', 'µ') } : null; };
// Detailed: totals from foods' per-serve nutrients (times serves times portion) plus supplement contents. Same name and unit add up.
export function dayTotals(meals, cfg, supplementContents = []) {
  const F = everyFood(cfg); const tot = new Map();
  const add = (name, amt, mult, src) => { const n = num(amt); if (!n || !(n.v > 0)) return; const key = `${name.toLowerCase()}|${n.u}`; const cur = tot.get(key) || { name, unit: n.u, food: 0, supp: 0 }; cur[src] += n.v * mult; tot.set(key, cur); };
  for (const m of meals) for (const id of m.foods || []) { const f = F[id]; if (!f || !f.per) continue; const mult = (PORT[m.portion] == null ? 1 : PORT[m.portion]) * (m.serves > 0 ? m.serves : 1); f.per.forEach((x) => add(x.name, x.amount, mult, 'food')); }
  supplementContents.forEach((x) => add(x.name, x.amount, 1, 'supp'));
  return Array.from(tot.values()).sort((a, b) => a.name.localeCompare(b.name));
}

// ---- school and lunch box
export const EATEN = { '0': 'Untouched', '25': 'A quarter', '33': 'A third', '50': 'Half', '75': 'Three quarters', '100': 'All' };
export const PLACE_TYPES = { school: 'School', daycare: 'Daycare', kinder: 'Kinder', fdc: 'Family day care', other: 'Other' };
// Is the place shut on holidays? By default a school or kinder is shut in school holidays, and anywhere is shut on public holidays.
export const HOLS = { school: 'Closed in school holidays', public: 'Closed on public holidays only', open: 'Open all year' };
export const holsOf = (p) => (HOLS[p.hols] ? p.hols : p.type === 'school' || p.type === 'kinder' ? 'school' : 'public');
const onHoliday = (p, d) => { const h = holsOf(p); return h !== 'open' && (!!PUBLIC[d] || (h === 'school' && inBreak(d))); };
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const cleanBreaks = (arr, dflt) => (Array.isArray(arr) ? arr : dflt).map((b) => ({ id: /^[a-z0-9]{1,12}$/.test(b && b.id) ? b.id : '', name: txt(b && b.name, 30) })).filter((b) => b.id && b.name).slice(0, 4);
export function cleanPlace(p) {
  if (!p || !/^[a-z0-9]{1,12}$/.test(p.id || '')) return null; const name = txt(p.name, 40); if (!name) return null;
  return { id: p.id, name, type: PLACE_TYPES[p.type] ? p.type : 'school', days: Array.from(new Set((Array.isArray(p.days) ? p.days : []).map(Number).filter((d) => d >= 0 && d <= 6))).sort(),
    start: HM.test(p.start || '') ? p.start : '', end: HM.test(p.end || '') ? p.end : '', pack: p.pack !== false, breaks: cleanBreaks(p.breaks, []),
    email: txt(p.email, 80), phone: txt(p.phone, 30).replace(/[^\d+ ]/g, ''), contact: txt(p.contact, 40), hols: HOLS[p.hols] ? p.hols : '', removed: !!p.removed };
}
export function cleanSchool(c) {
  c = c && typeof c === 'object' ? c : {};
  let places = (Array.isArray(c.places) ? c.places : []).map(cleanPlace).filter(Boolean).slice(0, 6);
  if (!Array.isArray(c.places) && (c.days || c.breaks || c.on)) places = [cleanPlace({ id: 'p1', name: 'School', type: 'school', days: Array.isArray(c.days) ? c.days : [1, 2, 3, 4, 5], breaks: cleanBreaks(c.breaks, [{ id: 'mt', name: 'Morning tea' }, { id: 'lu', name: 'Lunch' }]) })];
  const off = (Array.isArray(c.off) ? c.off : []).map((o) => ({ from: ymd(o && o.from) ? o.from : '', to: ymd(o && o.to) ? o.to : '', label: txt(o && o.label, 30), place: txt(o && o.place, 12) })).filter((o) => o.from).map((o) => ({ ...o, to: o.to && o.to >= o.from ? o.to : o.from })).slice(-40);
  const live = places.filter((p) => !p.removed);
  return { on: !!c.on, places: live, off, carersLunch: c.carersLunch !== false, updatedAt: +c.updatedAt || 0,
    // kept for older code paths: the first packing place's days and breaks
    days: live[0] ? live[0].days : [], breaks: live.flatMap((p) => (p.pack ? p.breaks : [])) };
}
const dow = (d) => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd).getDay(); };
const closed = (sc, p, d) => sc.off.some((o) => d >= o.from && d <= o.to && (!o.place || o.place === p.id));
export const placesOn = (sc, d) => sc.places.filter((p) => p.days.includes(dow(d)) && !closed(sc, p, d) && !onHoliday(p, d));
export const breaksOn = (sc, d) => placesOn(sc, d).filter((p) => p.pack).flatMap((p) => p.breaks.map((b) => ({ ...b, place: p.name, placeId: p.id })));
export const isSchoolDay = (sc, d) => !!sc.on && breaksOn(sc, d).length > 0;
export function nextSchoolDay(sc, from, addDays) { for (let i = 1; i <= 14; i++) { const d = addDays(from, i); if (isSchoolDay(sc, d)) return d; } return ''; }
export const ABSENCE = { unwell: 'Unwell', holiday: 'Holiday or trip', appt: 'Appointment', family: 'Family day', other: 'Other' };
export const attendId = (date, placeId) => `at${date.replace(/-/g, '')}${placeId}`;
const toM = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
// One row per place the child was due at that day: times, minutes there, and any absence. a = attendance entry or null.
export function attendRow(p, a) {
  const st = a && !a.deleted ? a : {};
  if (st.status === 'absent') return { place: p, absent: true, reason: ABSENCE[st.reason] ? st.reason : 'other', note: txt(st.note, 120), mins: 0, told: +st.told || 0 };
  const start = HM.test(st.arrive || '') ? st.arrive : p.start; const end = HM.test(st.leave || '') ? st.leave : p.end;
  let mins = start && end ? Math.max(0, toM(end) - toM(start)) : 0;
  const out = HM.test(st.outFrom || '') && HM.test(st.outTo || '') && st.outTo > st.outFrom ? { from: st.outFrom, to: st.outTo } : null;
  if (out && mins) mins = Math.max(0, mins - (toM(out.to) - toM(out.from)));
  return { place: p, absent: false, start, end, mins, out, late: start !== p.start ? start : '', early: end !== p.end ? end : '', reason: ABSENCE[st.reason] ? st.reason : '', note: txt(st.note, 120), told: +st.told || 0, changed: !!(st.arrive || st.leave || out) };
}
// Days the place was open, plus any holiday someone has logged attendance for.
export function attendDay(sc, d, getEntry) {
  if (!sc.on) return []; const open = new Set(placesOn(sc, d).map((p) => p.id));
  return sc.places.map((p) => ({ p, e: getEntry(attendId(d, p.id)) })).filter(({ p, e }) => open.has(p.id) || (e && !e.deleted && p.days.includes(dow(d)) && onHoliday(p, d) && !closed(sc, p, d))).map(({ p, e }) => attendRow(p, e));
}
export const lunchId = (date, breakId) => `lb${date.replace(/-/g, '')}${breakId}`;
export function cleanLunchItems(items) {
  return (Array.isArray(items) ? items : []).map((i) => ({ name: txt(i && i.name, 50), where: txt(i && i.where, 80), eaten: EATEN[i && i.eaten] ? String(i.eaten) : '', part: txt(i && i.part, 80), done: !!(i && i.done) })).filter((i) => i.name).slice(0, 15);
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
// Per item: how often packed, average eaten, and parts left.
export function itemStats(lunches) {
  const m = new Map();
  for (const l of lunches) for (const i of cleanLunchItems(l.items)) {
    if (i.eaten === '') continue; const k = norm(i.name); if (!k) continue;
    const s = m.get(k) || { name: i.name, n: 0, sum: 0, parts: new Map(), last: '' }; s.n++; s.sum += +i.eaten; if (i.part) s.parts.set(i.part, (s.parts.get(i.part) || 0) + 1); if (l.date > s.last) s.last = l.date; m.set(k, s);
  }
  return Array.from(m.values()).map((s) => ({ name: s.name, n: s.n, avg: Math.round(s.sum / s.n), parts: Array.from(s.parts.entries()).sort((a, b) => b[1] - a[1]).map(([p]) => p), last: s.last }));
}
// Ideas from the family's own records only: an often-left item and a better-eaten item that shares a word.
export function lunchIdeas(stats) {
  const out = []; const left = stats.filter((s) => s.n >= 2 && s.avg <= 40); const good = stats.filter((s) => s.n >= 2 && s.avg >= 75);
  const words = (s) => norm(s).split(' ').filter((w) => w.length > 2 && !['with', 'and', 'the'].includes(w));
  for (const l of left) {
    const lw = words(l.name); const alt = good.find((g) => g.name !== l.name && words(g.name).some((w) => lw.includes(w)));
    if (alt) out.push(`${l.name} mostly comes back, but ${alt.name} is usually eaten. Worth trying that instead.`);
    else if (l.parts.length) out.push(`${l.name}: usually "${l.parts[0]}". A different filling or flavour might help.`);
    else out.push(`${l.name} mostly comes back. Maybe swap it for a favourite for a while.`);
  }
  return out.slice(0, 6);
}
export function shoppingList(stats) {
  return { favourites: stats.filter((s) => s.n >= 2 && s.avg >= 75).sort((a, b) => b.avg - a.avg).map((s) => s.name), tryMore: stats.filter((s) => s.n === 1 && s.avg >= 75).map((s) => s.name), skip: stats.filter((s) => s.n >= 2 && s.avg <= 40).map((s) => s.name) };
}
export function lunchLevel(items) { const r = cleanLunchItems(items).filter((i) => i.eaten !== ''); if (!r.length) return ''; const a = r.reduce((s, i) => s + +i.eaten, 0) / r.length; return a < 40 ? 'low' : a < 80 ? 'usual' : 'big'; }
