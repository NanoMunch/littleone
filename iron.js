// Iron from medicines, supplements and food, worked out from what's logged. Pure functions so they can be tested.
//
// Sources (checked 15 December 2026):
// - Recommended daily intake (RDI) for iron: NHMRC Nutrient Reference Values, as listed by the Better Health Channel
//   (Victoria): 9 mg (1–3 years), 10 mg (4–8), 8 mg (9–13). This is everyday intake, not a treatment dose; doses
//   prescribed for low iron are worked out by the doctor from weight and are usually much higher.
// - Iron per serve of food: WA Health, Perth Children's Hospital "Iron deficiency diet sheet" (lean beef or lamb
//   2–3 mg per 100 g, chicken, turkey or pork 1 mg per 100 g, 1 large egg 1 mg, fortified cereal 30 g 2.8 mg, rolled
//   oats 30 g 1.1 mg, lentils ½ cup 1.8 mg, kidney beans 2.0 mg, baked beans 1.4 mg, spinach raw ½ cup 0.6 mg, green
//   beans 1 mg, broccoli 0.4 mg, white bread 1 slice 0.3 mg, wholemeal 0.7 mg, pasta ½ cup 0.3 mg, peanut butter 1 tbs
//   0.5 mg, 10 cashews 0.8 mg, dried apricots 5 halves 0.8 mg, sultanas 1 tbs 0.3 mg), and the Weet-Bix panel
//   (3.0 mg per 2 biscuits, 31 g). Amounts below are for a small child's serve and are rough by design.
// - Sausage and ham (checked 1 January 2027): Canberra Health Services, "Tuckatalk: children and iron" (cooked pork or beef
//   sausage 1.3-1.6 mg per 100 g, leg ham 0.6 mg per 100 g); Australian Institute of Sport (2 thin beef sausages 1.5 mg).
// - Tip Top The One Wholemeal (checked 2 January 2027): label lists iron 4.4 mg per serve of 2 slices, 74 g (tiptop.com.au).
// - Chicken nuggets (checked 2 January 2027): not on the Steggles label. 0.9 mg per 100 g, from published figures of 0.65-1.1 mg for
//   coated chicken pieces and nuggets (patient.info tables, US frozen nuggets 0.9 mg), times 16.8 g a nugget (weighed).
// - Iron medicine and milk: give at least two hours apart (WA Health); give with vitamin C, e.g. orange juice (RCH).
import { LIMITS, entryNutrients, toUnit, doseShare } from './nutrients.js';
import { activeOn, slotsFor, isPrn, pairDoses } from './meds.js';

export const IRON_RE = /\biron\b|ferr(?:ous|ic|o)/i;
export const IRON_REF = { '1-3': 9, '4-8': 10, '9-13': 8 };
export const PORTION_SHARE = { little: 0.25, half: 0.5, most: 0.8, all: 1 };
const IRON_LIM = LIMITS.find((l) => l.key === 'iron');
const VITC_RE = /vitamin\s*c\b|vit\.?\s*c\b|ascorbic|orange|juice/i;
const DAIRY_FOODS = ['milk', 'dfmilk', 'yoghurt', 'cheese'];
const DAIRY_RE = /\bmilk\b|pediasure|calcium|dairy|yog(?:h)?urt/i;

// Iron per small child's serve (mg). Foods not listed have little iron and count as none.
export const IRON_FOOD = {
  redmeat: { mg: 1.5, serve: 'Small serve, about 65 g' },
  cheerios: { mg: 3, serve: '1 cup, 30 g, from the label' },
  fcereal: { mg: 2.8, serve: '30 g, like 2 Weet-Bix' },
  legumes: { mg: 1.7, serve: '½ cup cooked' },
  eggs: { mg: 1, serve: '1 large egg' },
  tiptop: { mg: 2.2, serve: '1 slice, 37 g, from the label (The One)' },
  cereal: { mg: 1.1, serve: '30 g oats or plain cereal' },
  greens: { mg: 0.8, serve: '½ cup' },
  sausage: { mg: 0.8, serve: '1 thin sausage, about 60 g. Count a thick one as 2' },
  chicken: { mg: 0.6, serve: 'Small serve, about 65 g' },
  fish: { mg: 0.6, serve: 'Small serve, about 65 g' },
  dried: { mg: 0.6, serve: 'Small handful' },
  bread: { mg: 0.5, serve: '1 slice' },
  nuts: { mg: 0.5, serve: '1 tbsp spread or 10 nuts' },
  veg: { mg: 0.4, serve: '½ cup' },
  pasta: { mg: 0.3, serve: '½ cup cooked' },
  nuggets: { mg: 0.15, serve: '1 nugget, about 17 g (iron is an estimate)' },
  ham: { mg: 0.3, serve: '2 slices, about 50 g' },
};

const num = (v, lo, hi) => { const n = Math.round((+v || 0) * 10) / 10; return n >= lo && n <= hi ? n : 0; };
export function cleanIron(c) {
  c = c && typeof c === 'object' ? c : {};
  return { on: typeof c.on === 'boolean' ? c.on : null, food: c.food !== false, ref: num(c.ref, 1, 200), askedAt: Math.max(0, +c.askedAt || 0), updatedAt: +c.updatedAt || 0 };
}
export const cleanIronMg = (v) => num(v, 0.1, 500);

const ironIn = (x, contentsOf) => {
  if (!x) return null;
  const ns = entryNutrients({ ...x, contents: contentsOf ? contentsOf(x) : x.contents }).filter((n) => n.key === 'iron');
  if (!ns.length) return null; const known = ns.filter((n) => !n.unknown);
  return known.length ? known.reduce((s, n) => s + n.amount, 0) : null;
};
// Iron in one dose of a plan: the amount entered on the plan, else what its saved item lists.
export function planIron(p, contentsOf) { if (!p) return null; if (p.ironMg > 0) return p.ironMg; return ironIn(p.item, contentsOf); }
export function isIronPlan(p, contentsOf) {
  if (!p || p.removed) return false;
  if (p.ironMg > 0 || IRON_RE.test(p.name || '')) return true;
  const it = p.item; return !!(it && (IRON_RE.test(it.med || '') || (it.contents || []).some((c) => IRON_RE.test(c.name || ''))));
}
export function foodIron(id, foods) {
  if (IRON_FOOD[id]) return IRON_FOOD[id];
  const f = foods && foods[id]; if (!f || !Array.isArray(f.per)) return null;
  const x = f.per.find((p) => IRON_RE.test(p.name || '')); const v = x ? toUnit(IRON_LIM, x.amount) : null;
  return v > 0 ? { mg: v, serve: 'Your serve' } : null;
}
const hm = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };

// One day. ctx: { plans, doses (meddose entries), logs (supplement and medication entries), meals (eat entries),
// foods (all foods by id), contentsOf(entry), countFood, nowMin (only for today: later doses aren't due yet) }.
export function ironDay(date, ctx) {
  const { plans = {}, doses = [], logs = [], meals = [], foods = {}, contentsOf, countFood = true, nowMin = null } = ctx;
  const items = []; const counted = new Set(); let due = 0; let given = 0; let missed = 0; let prescribed = 0; let upcoming = 0;
  for (const [pid, p] of Object.entries(plans)) {
    if (!isIronPlan(p, contentsOf)) continue;
    const mg = planIron(p, contentsOf);
    const mine = doses.filter((d) => d.planId === pid && d.date === date && !d.deleted);
    const slots = activeOn(p, date) ? slotsFor(p, date) : [];
    prescribed += (mg || 0) * slots.length;
    const add = (d, slot) => {
      const bk = d.status === 'backup' && p.backups ? p.backups[d.backupIdx] : null;
      const full = bk ? ironIn(bk, contentsOf) : mg; const amt = full == null ? null : full * doseShare(d.amount, bk ? bk.dose : p.dose);
      counted.add(`${d.id}l`);
      items.push({ kind: 'med', src: bk ? bk.med : p.name, mg: amt, time: d.takenAt || slot || '', planId: pid, slot, late: d.status === 'late', id: d.id });
    };
    const paired = pairDoses(slots, isPrn(p) ? [] : mine);
    for (const { slot: s, dose: d } of paired.rows) {
      if (d && d.status !== 'missed') { due += 1; given += 1; add(d, s); }
      else if (nowMin != null && !d && hm(s) > nowMin) upcoming += 1;
      else { due += 1; missed += 1; }
    }
    (isPrn(p) ? mine : paired.extra).filter((d) => d.status !== 'missed').forEach((d) => add(d, ''));
  }
  for (const e of logs) {
    // A supplement given from the plan is also saved as a supplement entry (the dose's id plus "l"). It's the same dose: count it once.
    if (e.deleted || e.planId || counted.has(e.id) || e.date !== date || !(e.cat === 'supplement' || e.cat === 'medication')) continue;
    const mg = ironIn(e, contentsOf);
    if (mg == null && !IRON_RE.test(e.med || '')) continue;
    items.push({ kind: 'med', src: e.med || 'Supplement', mg, time: e.time || '', id: e.id, log: true });
  }
  if (countFood) {
    for (const m of meals) {
      if (m.deleted || m.date !== date || !(m.kind === 'meal' || m.kind === 'snack')) continue;
      const share = (PORTION_SHARE[m.portion] == null ? 1 : PORTION_SHARE[m.portion]) * (m.serves > 0 ? m.serves : 1);
      for (const id of m.foods || []) {
        const f = foodIron(id, foods); if (!f || !(f.mg > 0)) continue;
        items.push({ kind: 'food', src: (foods[id] && foods[id].name) || id, foodId: id, serves: m.serves > 0 ? m.serves : 1, mg: f.mg * share, time: m.time || '', id: m.id, portion: m.portion, unsure: !!m.unsure });
      }
    }
  }
  // Timing: milk close to an iron dose, and vitamin C with it.
  const dairy = [...meals.filter((m) => !m.deleted && m.date === date && (m.foods || []).some((f) => DAIRY_FOODS.includes(f))).map((m) => ({ t: hm(m.time), what: 'Milk or dairy' })),
    ...logs.filter((e) => !e.deleted && e.date === date && DAIRY_RE.test(e.med || '')).map((e) => ({ t: hm(e.time), what: e.med }))].filter((x) => x.t != null);
  const vitc = [...logs.filter((e) => !e.deleted && e.date === date && (VITC_RE.test(e.med || '') || (e.contents || []).some((c) => VITC_RE.test(c.name || '')))).map((e) => hm(e.time)),
    ...meals.filter((m) => !m.deleted && m.date === date && (m.foods || []).includes('fruit')).map((m) => hm(m.time))].filter((t) => t != null);
  const medDoses = items.filter((i) => i.kind === 'med' && hm(i.time) != null);
  const milk = []; let withC = 0;
  for (const d of medDoses) {
    const t = hm(d.time); const near = dairy.map((x) => ({ ...x, gap: Math.abs(x.t - t) })).filter((x) => x.gap < 120).sort((a, b) => a.gap - b.gap)[0];
    if (near) milk.push({ dose: d.src, doseTime: d.time, what: near.what, gap: near.gap, after: near.t >= t });
    if (vitc.some((v) => Math.abs(v - t) <= 60)) withC += 1;
  }
  const medMg = items.filter((i) => i.kind === 'med').reduce((s, i) => s + (i.mg || 0), 0);
  const foodMg = items.filter((i) => i.kind === 'food').reduce((s, i) => s + i.mg, 0);
  items.sort((a, b) => (hm(a.time) ?? 1e4) - (hm(b.time) ?? 1e4));
  return { date, items, medMg, foodMg, total: medMg + foodMg, due, given, missed, upcoming, prescribed, unknown: items.some((i) => i.kind === 'med' && i.mg == null), milk, withC, doseCount: medDoses.length };
}

// Many days: totals, averages, sources and weeks. days: ironDay results in date order.
export function ironSummary(days) {
  const n = days.length; const sum = (k) => days.reduce((s, d) => s + d[k], 0);
  const src = new Map();
  days.forEach((d) => d.items.forEach((i) => { const k = `${i.kind}|${i.src}`; const cur = src.get(k) || { kind: i.kind, src: i.src, mg: 0, n: 0 }; cur.mg += i.mg || 0; cur.n += 1; src.set(k, cur); }));
  const total = sum('total');
  const sources = [...src.values()].sort((a, b) => b.mg - a.mg).map((s) => ({ ...s, pct: total > 0 ? Math.round((s.mg / total) * 100) : 0 }));
  const weeks = []; const wk = (date) => { const [y, m, dd] = date.split('-').map(Number); const t = new Date(y, m - 1, dd); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  days.forEach((d) => { const k = wk(d.date); let w = weeks[weeks.length - 1]; if (!w || w.week !== k) { w = { week: k, days: 0, total: 0, med: 0, food: 0, due: 0, given: 0 }; weeks.push(w); } w.days += 1; w.total += d.total; w.med += d.medMg; w.food += d.foodMg; w.due += d.due; w.given += d.given; });
  weeks.forEach((w) => { w.avg = w.total / w.days; w.medAvg = w.med / w.days; w.foodAvg = w.food / w.days; });
  return {
    n, total, avg: n ? total / n : 0, medAvg: n ? sum('medMg') / n : 0, foodAvg: n ? sum('foodMg') / n : 0,
    due: sum('due'), given: sum('given'), missedDays: days.filter((d) => d.missed > 0).map((d) => d.date), prescribedAvg: n ? sum('prescribed') / n : 0,
    milkDays: days.filter((d) => d.milk.length).map((d) => d.date), withC: sum('withC'), doses: sum('doseCount'),
    foodDays: days.filter((d) => d.foodMg > 0).length, unsure: days.reduce((s, d) => s + d.items.filter((i) => i.unsure).length, 0), unknown: days.some((d) => d.unknown),
    sources, weeks,
  };
}
