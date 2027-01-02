import { DEMO, startOwnLink, demoUrl, realUrl } from './demo.js';
import { seedDemo } from './demoseed.js';
import { startTour, endTour } from './tour.js';
import { getAllEntries, putEntries, kvGet, kvSet, kvDel, clearDemo } from './db.js';
import * as Sync from './sync.js';
import * as Board from './board.js';
import { PRODUCTS, productFor, scaledNutrients, productDose, fmtAmount, standardUnits } from './products.js';
import { AGE_GROUPS, dayCheck, fmtNum, doseCount, doseShare, scaleAmount, entryNutrients, LIMITS, isLiquidName } from './nutrients.js';
import { WHAT, WHY, REPAIR, CUP, CUP_TAGS, SUPPORT, tipsFor, cupTips, momentSummary, childLink, cupLink } from './me.js';
import { cleanHome, mergeHome, variantFor, stepStatus, routineWeek, occurrences, upcoming, followUps, reminders, apptIcs, carerView, tickId, REPEATS } from './home.js';
import { DETAILS, DETAIL_NUMS, cleanDetail, cleanNum, hasDetail as hasMoment, detailText, detailTitle, momentCards, tallyStats, tallyNotes } from './moments.js';
import { watchIcons } from './icons.js';
import { GROUPS, NUTS, FOODS, cleanFoodCfg, allFoods, daySummary, dayTotals, EATEN, cleanSchool, isSchoolDay, nextSchoolDay, placesOn, breaksOn, PLACE_TYPES, HOLS, holsOf, everyFood, unitOf, halves, autoTitle, ABSENCE, attendId, attendDay, lunchId, cleanLunchItems, itemStats, lunchIdeas, shoppingList, lunchLevel } from './food.js';
import { REASONS, SOON, prnStatus, temps as tempReadings, unwellDays, reasonLabel, spells, sickChart, doseMs, atMs } from './sick.js';
import { ribbonParts, ribbonSVG } from './ribbon.js';
import { WITH_KINDS, PORTIONS, EAT_LEVELS, cleanWith, eatLevel, meals as mealsOf, breakdown as dayBreakdown, withMins, withTotals, withNotes, autoEatLevel } from './daylog.js';
import { EFFECTS, DAY_NAMES, retestInfo, reminderIcs, slotsFor, cleanPlans, mergePlans, activeOn, isPrn, doseId, todayRows, cleanItem, sameNutrient, adherence, changePoints, beforeAfter, missedLink, effectCounts } from './meds.js';
import { listedFor } from './meds-info.js';
import { IRON_RE, IRON_REF, IRON_FOOD, PORTION_SHARE, cleanIron, cleanIronMg, planIron, isIronPlan, foodIron, ironDay, ironSummary } from './iron.js';
import { moveTargets, moveTotals, moveNudge, screenCounted, screenNote, pramMins } from './moves.js';
import { growthPercentile, valueAtPercentile, ageMonths, pctText, ageText, normCdf } from './growth.js';

export const APP_VERSION = '1.62.0';

// ---------------------------------------------------------------- constants
export const CATS = [
  { k: 'behaviour', label: 'Behaviour', em: '🌊', ph: 'e.g. Meltdown when leaving the park' },
  { k: 'emotion', label: 'Emotion', em: '💛', ph: 'e.g. Worried about going to kinder' },
  { k: 'sleep', label: 'Sleep', em: '🌙', ph: 'e.g. Woke at 2am, hard to settle' },
  { k: 'eating', label: 'Eating', em: '🍎', ph: 'e.g. Only ate the fruit at lunch' },
  { k: 'health', label: 'Health', em: '🤒', ph: 'e.g. Runny nose and a cough' },
  { k: 'medication', label: 'Medicine', em: '💊', ph: 'e.g. For a fever' },
  { k: 'supplement', label: 'Supplement', em: '🫙', ph: 'e.g. With breakfast' },
  { k: 'bloodtest', label: 'Blood test', em: '🧪', ph: 'e.g. Iron studies ordered by the GP' },
  { k: 'growth', label: 'Height & weight', em: '📏', ph: 'e.g. Measured at the GP or at home' },
  { k: 'appointment', label: 'Appointment', em: '🩺', ph: 'e.g. GP check-up' },
  { k: 'social', label: 'Social', em: '🤝', ph: 'e.g. Played well with a new friend' },
  { k: 'development', label: 'Development', em: '🌱', ph: 'e.g. Wrote their name for the first time' },
  { k: 'lesson', label: 'Lessons & sport', em: '🏊', ph: 'e.g. Swimming lesson' },
  { k: 'school', label: 'Kinder & school', em: '🎒', ph: 'e.g. Day at kinder' },
  { k: 'selfcare', label: 'Self-care', em: '🪥', ph: 'e.g. Brushed teeth' },
  { k: 'tantrum', label: 'Tantrum', em: '🌋', ph: 'e.g. At the shops' },
  { k: 'win', label: 'Win', em: '⭐', ph: 'e.g. Used words to say they were upset' },
  { k: 'other', label: 'Other', em: '📝', ph: 'A short description' },
];
export const CAT = Object.fromEntries(CATS.map((c) => [c.k, c]));
// Things logged outside the Log form. They have their own places to add them, but each is part of the day, so History shows them.
const HCATS = [{ k: 'activity', label: 'Outdoors & play', em: '🏃' }, { k: 'screen', label: 'Screen time', em: '📺' }, { k: 'with', label: 'People', em: '👪' }, { k: 'day', label: 'The day', em: '📝' }];
const HCAT = Object.fromEntries(HCATS.map((c) => [c.k, c]));
export const SOURCES = [
  { k: 'parent', label: 'Parents', em: '👤' },
  { k: 'family', label: 'Family', em: '👪' },
  { k: 'teacher', label: 'Teacher', em: '🏫' },
  { k: 'carer', label: 'Carer', em: '🤲' },
  { k: 'doctor', label: 'Doctor', em: '🩺' },
  { k: 'other', label: 'Other', em: '💬' },
];
export const SRC = Object.fromEntries(SOURCES.map((s) => [s.k, s]));
export const TODS = [
  { k: 'Morning', em: '🌅' }, { k: 'Midday', em: '☀️' }, { k: 'Afternoon', em: '🌤' },
  { k: 'Evening', em: '🌆' }, { k: 'Night', em: '🌙' }, { k: 'Overnight', em: '🌑' },
];
const TOD_RANK = { Overnight: 0, Morning: 1, Midday: 2, Afternoon: 3, Evening: 4, Night: 5 };
export const SEV = { 1: 'Mild', 2: 'Moderate', 3: 'High' };
const EXTRA_FIELDS = { sleep: ['time'], health: ['temp', 'time'], medication: ['med', 'dose', 'time'], supplement: ['med', 'dose', 'time'], appointment: ['time'], bloodtest: [], growth: ['height', 'weight'] };
// Areas where a concern level doesn't apply (shown without one, and left out of concern counts).
export const NO_CONCERN = new Set(['win', 'supplement', 'bloodtest', 'growth', 'lesson', 'school', 'selfcare']);
export const noConcern = (e) => NO_CONCERN.has(e.cat) || !e.sev;
export const ITEM_LABEL = { medication: 'Medicine', supplement: 'Supplement' };
const ITEM_PLURAL = { medication: 'medicines', supplement: 'supplements' };

// ---------------------------------------------------------------- overnight sleep
// Sleep entries can be marked "went to sleep" (sleep: 'bed') or "woke up" (sleep: 'wake'), each with a time.
// A bedtime followed by the next wake-up 3–16 hours later makes one night.
export const SLEEP_GUIDES = {
  '3-5': { lo: 600, hi: 780, short: '10–13 h', text: '10–13 hours a day for ages 3–5, including naps' },
  '5-13': { lo: 540, hi: 660, short: '9–11 h', text: '9–11 hours a night for ages 5–13' },
};
const SLEEP_KINDS = [['bed', '😴', 'Went to sleep'], ['wake', '☀️', 'Woke up'], ['waking', '🌙', 'Night wake-up'], ['', '📝', 'Something else']];
const SLEEP_KIND_KEYS = ['bed', 'wake', 'waking'];
export const QUICK_AWAKE = '3–5';
function kindForTod(tod) { return tod === 'Evening' || tod === 'Night' ? 'bed' : tod === 'Morning' ? 'wake' : tod === 'Overnight' ? 'waking' : ''; }
// Minutes awake from text such as "3–5" (uses the middle) or "15".
export function parseAwake(s) {
  const t = String(s || ''); const m = /(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/.exec(t);
  if (m) return (+m[1] + +m[2]) / 2;
  const n = parseFloat(t); return isFinite(n) ? n : 0;
}
function todForTime(t) {
  const m = /^(\d{1,2}):/.exec(t || ''); if (!m) return null; const h = +m[1];
  if (h < 5) return 'Overnight'; if (h < 11) return 'Morning'; if (h < 13) return 'Midday';
  if (h < 17) return 'Afternoon'; if (h < 20) return 'Evening'; return 'Night';
}
export function fmtDur(mins) { const t = Math.round(mins); const h = Math.floor(t / 60); const m = t % 60; return !h ? `${m} min` : m ? `${h} h ${m} min` : `${h} h`; }
function evtTime(e, fallback) {
  const [y, mo, d] = String(e.date).split('-').map(Number);
  const m = /^(\d{1,2}):(\d{2})/.exec(e.time || '');
  if (m) return new Date(y, mo - 1, d, +m[1], +m[2]).getTime();
  return fallback ? new Date(y, mo - 1, d, fallback, 0).getTime() : null;
}
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
// The usual night wake-up: a wake-up that happens most nights, counted on every night in its periods unless a wake-up
// was logged near that time or the night is marked as not having it. Set in Settings, What I track.
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
export function cleanUsualWake(c) {
  c = c && typeof c === 'object' ? c : {};
  const periods = (Array.isArray(c.periods) ? c.periods : []).filter((p) => p && DAY_RE.test(p.from)).map((p) => ({ from: p.from, to: DAY_RE.test(p.to || '') ? p.to : '' })).slice(-20);
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(c.time || '') ? c.time : '22:45';
  const aw = Math.round(+c.awake); const awake = c.awake !== '' && c.awake != null && aw >= 0 && aw <= 240 ? aw : 5;
  const skip = [...new Set((Array.isArray(c.skip) ? c.skip : []).filter((d) => DAY_RE.test(d)))].sort().slice(-400);
  return { periods, time, awake, skip, updatedAt: +c.updatedAt || 0 };
}
const usualWake = () => cleanUsualWake(S.profile && S.profile.usualWake);
export const usualWakeOn = () => usualWake().periods.some((p) => !p.to);
const uwCovers = (u, night) => !u.skip.includes(night) && u.periods.some((p) => night >= p.from && (!p.to || night <= p.to));
export function sleepNights(list) {
  const uw = usualWake(); const [uh, um] = uw.time.split(':').map(Number);
  const ev = list.filter((e) => e.cat === 'sleep' && (e.sleep === 'bed' || e.sleep === 'wake'))
    .map((e) => ({ e, t: evtTime(e) })).filter((x) => x.t != null).sort((a, b) => a.t - b.t);
  const wakings = list.filter((e) => e.cat === 'sleep' && (!e.sleep || e.sleep === 'waking'))
    .map((e) => ({ t: evtTime(e, e.tod === 'Overnight' ? 2 : 0), mins: e.sleep === 'waking' ? parseAwake(e.awake) : 0 })).filter((w) => w.t != null);
  const nights = []; let bed = null;
  for (const x of ev) {
    if (x.e.sleep === 'bed') { bed = x; continue; }
    if (!bed) continue;
    const mins = Math.round((x.t - bed.t) / 60000);
    if (mins >= 180 && mins <= 960) {
      const during = wakings.filter((w) => w.t > bed.t && w.t < x.t);
      // The usual wake-up, if it's set for this night, wasn't logged near its time, and they were asleep by then.
      let assumed = false;
      if (uw.periods.length && uwCovers(uw, bed.e.date)) {
        const [y, mo, d] = bed.e.date.split('-').map(Number); const ut = new Date(y, mo - 1, d + (uh < 12 ? 1 : 0), uh, um).getTime();
        if (ut > bed.t + 15 * 60000 && ut < x.t && !during.some((w) => Math.abs(w.t - ut) <= 75 * 60000)) { during.push({ t: ut, mins: uw.awake, assumed: true }); assumed = true; }
      }
      const awake = Math.round(during.reduce((a, w) => a + w.mins, 0));
      nights.push({ date: bed.e.date, wakeDate: x.e.date, bed: hhmm(bed.t), wake: hhmm(x.t), mins: mins - awake, inBed: mins, awake, wakings: during.length, assumed, bedId: bed.e.id, wakeId: x.e.id });
      bed = null;
    } else if (mins > 960) bed = null;
  }
  return nights;
}
function clockAvg(times, wrap) {
  const mins = times.map((t) => { const [h, m] = t.split(':').map(Number); const v = h * 60 + m; return wrap && v < 720 ? v + 1440 : v; });
  const avg = Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) % 1440;
  return `${pad(Math.floor(avg / 60))}:${pad(avg % 60)}`;
}
export function sleepSummary(nights) {
  if (!nights.length) return null;
  return {
    n: nights.length, avg: nights.reduce((a, b) => a + b.mins, 0) / nights.length,
    bed: clockAvg(nights.map((x) => x.bed), true), wake: clockAvg(nights.map((x) => x.wake), false),
    woke: nights.filter((x) => x.wakings).length,
    wakings: nights.reduce((a, b) => a + b.wakings, 0), awake: nights.reduce((a, b) => a + b.awake, 0),
  };
}
export function wokeText(n) {
  if (!n.wakings) return '';
  return `woke ${n.wakings === 1 ? 'once' : n.wakings === 2 ? 'twice' : n.wakings + ' times'}${n.awake ? ` (about ${Math.round(n.awake)} min awake)` : ''}`;
}
// Without a choice in Settings, the guideline follows the child's age (5 and over: 9–11 hours a night).
function autoGuideKey() { const b = String(S.profile.childBirth || ''); if (!/^\d{4}-\d{2}/.test(b)) return '3-5'; const [y, m] = b.split('-').map(Number); const n = new Date(); return (n.getFullYear() - y) * 12 + (n.getMonth() + 1 - m) >= 60 ? '5-13' : '3-5'; }
export function sleepGuide() { const k = S.profile.sleepGuide || autoGuideKey(); return k === 'off' ? null : SLEEP_GUIDES[k] || SLEEP_GUIDES['3-5']; }

// ---------------------------------------------------------------- blood tests
// Each blood test entry holds a list of results: { name, value, unit, low, high }.
// Normal ranges come from the report itself (they differ between labs and ages), never from the app.
export const LAB_PRESETS = [
  { name: 'Ferritin', unit: 'µg/L' }, { name: 'Haemoglobin', unit: 'g/L' }, { name: 'Iron', unit: 'µmol/L' },
  { name: 'Transferrin saturation', unit: '%' }, { name: 'Vitamin D', unit: 'nmol/L' }, { name: 'Vitamin B12', unit: 'pmol/L' },
  { name: 'Folate', unit: 'nmol/L' }, { name: 'CRP', unit: 'mg/L' },
];
export const FLAG_LABEL = { low: 'Low', high: 'High', ok: 'In range' };
export function labNum(v) { const m = String(v ?? '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : NaN; }
export function labFlag(r) {
  const v = labNum(r.value); const lo = labNum(r.low); const hi = labNum(r.high);
  if (!isFinite(v)) return '';
  if (isFinite(lo) && v < lo) return 'low';
  if (isFinite(hi) && v > hi) return 'high';
  return isFinite(lo) || isFinite(hi) ? 'ok' : '';
}
export function labRange(r) {
  const lo = String(r.low || '').trim(); const hi = String(r.high || '').trim();
  if (lo && hi) return `${lo}–${hi}`; if (lo) return `${lo} or more`; if (hi) return `up to ${hi}`; return '';
}
const labKey = (n) => String(n || '').trim().toLowerCase();
export function labSeries(list) {
  const map = new Map();
  for (const e of list) {
    if (e.cat !== 'bloodtest' || !Array.isArray(e.results)) continue;
    for (const r of e.results) {
      const name = String((r && r.name) || '').trim(); const value = String((r && r.value) || '').trim();
      if (!name || !value) continue;
      const k = labKey(name);
      if (!map.has(k)) map.set(k, { name, unit: '', points: [] });
      map.get(k).points.push({ date: e.date, value, num: labNum(value), unit: String(r.unit || '').trim(), low: String(r.low || '').trim(), high: String(r.high || '').trim(), flag: labFlag(r), created: e.createdAt || 0 });
    }
  }
  const out = Array.from(map.values());
  out.forEach((s) => {
    s.points.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.created - b.created));
    s.latest = s.points[s.points.length - 1];
    s.unit = s.latest.unit || (s.points.find((p) => p.unit) || {}).unit || '';
  });
  return out.sort((a, b) => (a.latest.date !== b.latest.date ? (a.latest.date < b.latest.date ? 1 : -1) : a.name.localeCompare(b.name)));
}
// Chart scale: fit the results, and include a normal-range edge only when it's near them,
// so a wide range (e.g. ferritin 20–200) doesn't flatten the trend.
export function labDomain(nums, lo, hi) {
  const dmin = Math.min(...nums); const dmax = Math.max(...nums);
  const span = Math.max(dmax - dmin, Math.abs(dmax) * 0.2, 1);
  const near = (b) => isFinite(b) && b >= dmin - 1.5 * span && b <= dmax + 1.5 * span;
  const showLo = near(lo); const showHi = near(hi);
  const vals = nums.concat(showLo ? [lo] : [], showHi ? [hi] : []);
  let vmin = Math.min(...vals); let vmax = Math.max(...vals);
  if (vmin === vmax) { vmin -= 1; vmax += 1; }
  const pad = (vmax - vmin) * 0.16; vmax += pad; vmin = vmin >= 0 ? Math.max(0, vmin - pad) : vmin - pad;
  return { vmin, vmax, showLo, showHi };
}
function lastRangeFor(name) {
  const s = labSeries(live()).find((x) => labKey(x.name) === labKey(name)); if (!s) return null;
  const r = s.points.slice().reverse().find((p) => p.low || p.high) || {};
  return { unit: s.unit, low: r.low || '', high: r.high || '' };
}
export const contentsText = (e) => (Array.isArray(e.contents) ? e.contents.map((c) => [c.name, c.amount].filter((v) => String(v || '').trim()).join(' ')).filter(Boolean).join(', ') : '');
const flagHTML = (f) => (f ? `<span class="flag ${f}">${f === 'low' ? '↓ ' : f === 'high' ? '↑ ' : ''}${FLAG_LABEL[f]}</span>` : '');
function ironCounts(all, prevDate, date) {
  const iron = all.filter((e) => (e.cat === 'supplement' || e.cat === 'medication')
    && (/iron|ferr/i.test(e.med || '') || (Array.isArray(e.contents) && e.contents.some((c) => /iron|ferr/i.test(c.name || '')))));
  return { between: prevDate ? iron.filter((e) => e.date > prevDate && e.date <= date).length : 0, since: iron.filter((e) => e.date > date).length };
}

// ---------------------------------------------------------------- helpers
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strong = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export const parseYmd = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
// The year only when it helps: not for last week's dates just because it's January. (Reports always show it.)
const needsYear = (d) => d.getFullYear() !== new Date().getFullYear() && Math.abs(d - Date.now()) > 183 * 86400000;
export function fmtDayLong(s) {
  const d = parseYmd(s); const o = { weekday: 'long', day: 'numeric', month: 'long' };
  if (needsYear(d)) o.year = 'numeric';
  return d.toLocaleDateString('en-AU', o);
}
export function fmtDayShort(s) {
  const d = parseYmd(s); const o = { weekday: 'short', day: 'numeric', month: 'short' };
  if (needsYear(d)) o.year = 'numeric';
  return d.toLocaleDateString('en-AU', o).replace(',', '');
}
export const fmtDateFull = (s) => parseYmd(s).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
export function fmtTime(t) {
  const m = String(t || '').match(/^(\d{1,2}):(\d{2})/); if (!m) return '';
  const h = +m[1]; return `${((h + 11) % 12) + 1}:${m[2]}${h >= 12 ? 'pm' : 'am'}`;
}
export function fmtTemp(t) { const n = parseFloat(String(t).replace(',', '.')); return isFinite(n) ? `${n.toFixed(1)} °C` : String(t); }
function ago(ms) {
  if (!ms) return 'never';
  const s = (Date.now() - ms) / 1000;
  if (s < 50) return 'just now';
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) { const h = Math.round(s / 3600); return `${h} hour${h > 1 ? 's' : ''} ago`; }
  const d = Math.round(s / 86400); return `${d} day${d > 1 ? 's' : ''} ago`;
}
function currentTod() {
  const h = new Date().getHours();
  if (h < 5) return 'Overnight'; if (h < 11) return 'Morning'; if (h < 13) return 'Midday';
  if (h < 17) return 'Afternoon'; if (h < 20) return 'Evening'; return 'Night';
}
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
const siteUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
const possessive = (n) => (n ? `${n}'s` : '');
export const srcKey = (e) => (e.src && SRC[e.src] ? e.src : 'parent');
export function srcLabel(e) {
  const k = srcKey(e);
  if (k === 'parent') return e.srcName || e.by || 'Parent';
  if (k === 'family') return e.srcName || 'Family';
  return e.srcName || SRC[k].label;
}
// What to show as an entry's heading. The description is optional when something else describes
// the entry (a medicine or supplement, a temperature, or notes).
export function headline(e, allowNotes = true) {
  if (e.cat === 'sleep' && SLEEP_KIND_KEYS.includes(e.sleep)) return { text: `${{ bed: 'Went to sleep', wake: 'Woke up', waking: 'Woke in the night' }[e.sleep]}${e.time ? ` at ${fmtTime(e.time)}` : ''}`, from: 'sleep' };
  const t = String(e.title || '').trim();
  if (t) return { text: t, from: 'title' };
  const res = Array.isArray(e.results) ? e.results.filter((r) => r && String(r.name || '').trim()).map((r) => String(r.name).trim()) : [];
  if (res.length) return { text: res.length > 3 ? `${res.slice(0, 3).join(', ')} and ${res.length - 3} more` : res.length > 1 ? `${res.slice(0, -1).join(', ')} and ${res[res.length - 1]}` : res[0], from: 'results' };
  if (DETAILS[e.cat] && !String(e.notes || '').trim() && hasMoment(e.cat, e.dt, e)) return { text: detailTitle(e), from: 'detail' };
  const med = String(e.med || '').trim();
  if (med) return { text: [med, String(e.dose || '').trim()].filter(Boolean).join(', '), from: 'med' };
  if (String(e.temp || '').trim()) return { text: `Temperature ${fmtTemp(e.temp)}`, from: 'temp' };
  if (e.cat === 'growth' && (String(e.height || '').trim() || String(e.weight || '').trim())) return { text: growthText(e), from: 'growth' };
  const n = String(e.notes || '').trim();
  if (n && allowNotes) {
    const first = n.split('\n')[0].trim();
    const short = first.length > 70 ? first.slice(0, 68).replace(/\s+\S*$/, '') + '…' : first;
    return { text: short, from: short === n ? 'notes-all' : 'notes' };
  }
  return { text: (CAT[e.cat] || CAT.other).label, from: 'cat' };
}
function applySizes(root) {
  $$('[data-w]', root).forEach((el) => { el.style.width = el.dataset.w + '%'; });
  $$('[data-h]', root).forEach((el) => { el.style.height = el.dataset.h + '%'; });
}

// ---------------------------------------------------------------- state
const S = {
  entries: new Map(),
  deviceId: '', myName: '', profile: { childName: '', updatedAt: 0 },
  sync: null, members: {}, lastSyncAt: 0, syncStatus: 'off', syncError: null,
  tab: 'today',
  hist: { cat: 'all', q: '', limit: 60, days: 1, open: new Set(), groups: new Map() },
  insightRange: '30',
  exp: null, lastPdf: null, pdfUrl: null,
  hiddenItems: {},
  // Family members ("helpers") use the app with their own code: S.role 'helper', S.fam their storage and key.
  role: 'parent', fam: null, famErr: null, famSeen: {},
  // Care time: a private record on this phone only. It is never added to the synced log or any sync file.
  care: [], careRun: null, actRun: null, scrRun: null, me: [], meView: 'checkin', timeRange: '7',
  track: loadTrack(), fold: {}, plan: null,
};
// What this phone shows. Only a display choice on this phone (localStorage), never synced.
const TRACK_CARDS = [['dayfeel', 'How did today feel?'], ['activity', 'Outdoors and active play'], ['screen', 'Screen time'], ['tally', 'Quick taps'], ['meds', 'Medicines and supplements'], ['routine', "Tonight's routine"], ['plan', 'Days ahead'], ['appt', 'Appointments'], ['ask', 'Carer questions'], ['setup', 'Getting set up list'], ['timer', 'Timers']];
function loadTrack() {
  try { const t = JSON.parse(localStorage.getItem('lo-track') || '{}') || {}; const arr = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, 40) : []); return { openCards: !!t.openCards, hide: arr(t.hide), hideCats: arr(t.hideCats), histAll: !!t.histAll }; }
  catch { return { openCards: false, hide: [], hideCats: [], histAll: false }; }
}
function saveTrack() { try { localStorage.setItem('lo-track', JSON.stringify(S.track)); } catch { /* ignore */ } }
const cardHidden = (k) => S.track.hide.includes(k);
const foldOpen = (k, dflt) => (S.fold[k] !== undefined ? S.fold[k] : !!(S.track.openCards || dflt));
// A card that shows one summary line and opens to its detail.
function foldCard(key, title, summary, body, dflt, cls, act) {
  const open = foldOpen(key, dflt);
  return `<div class="card fold ${cls || ''}" data-fold="${key}"><div class="fold-top"><button type="button" class="fold-head" data-foldtoggle="${key}" aria-expanded="${open}"><span class="fold-title">${esc(title)}</span><span class="fold-sum">${esc(summary || '')}</span><span class="fold-chev" aria-hidden="true"></span></button>${act ? `<button type="button" class="chip fold-act" ${act.attr}>${esc(act.label)}</button>` : ''}</div><div class="fold-body"${open ? '' : ' hidden'}>${body}</div></div>`;
}
function setupFolds() {
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-foldtoggle]'); if (!t) return;
    const k = t.dataset.foldtoggle; const wrap = t.closest('[data-fold]'); const body = wrap && $('.fold-body', wrap); if (!body) return;
    const open = body.hidden; S.fold[k] = open; body.hidden = !open; t.setAttribute('aria-expanded', String(open));
  });
}
const live = () => Array.from(S.entries.values()).filter((e) => e && !e.deleted && e.date && e.cat !== 'dayfeel' && e.cat !== 'tally' && e.cat !== 'tick' && e.cat !== 'ask' && e.cat !== 'activity' && e.cat !== 'screen' && e.cat !== 'feedback' && e.cat !== 'meddose' && e.cat !== 'sidefx' && e.cat !== 'with' && e.cat !== 'eat' && e.cat !== 'temp' && e.cat !== 'sickday' && e.cat !== 'lunch' && e.cat !== 'attend');

// ---------------------------------------------------------------- height and weight
// Height in centimetres and weight in kilograms, as typed ("104.5", "104,5", "17.2 kg"). Returns NaN when
// it isn't a believable measurement for a child.
export function growthNum(v, kind) {
  const m = String(v ?? '').replace(',', '.').match(/\d+(\.\d+)?/); const n = m ? parseFloat(m[0]) : NaN;
  const [lo, hi] = kind === 'height' ? [30, 200] : [2, 120];
  return isFinite(n) && n >= lo && n <= hi ? n : NaN;
}
const trimNum = (n) => String(Math.round(n * 100) / 100);
export function growthText(e) {
  const h = growthNum(e.height, 'height'); const w = growthNum(e.weight, 'weight');
  return [isFinite(h) ? `Height ${trimNum(h)} cm` : '', isFinite(w) ? `Weight ${trimNum(w)} kg` : ''].filter(Boolean).join(', ');
}
// Series shaped like the blood test ones so the same line chart can draw them.
export function growthSeries(list) {
  const mk = (kind, name, unit) => {
    const pts = list.filter((e) => e.cat === 'growth' && isFinite(growthNum(e[kind], kind))).map((e) => {
      const num = growthNum(e[kind], kind);
      return { date: e.date, value: trimNum(num), num, unit, low: '', high: '', flag: '', created: e.createdAt || 0 };
    }).sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.created - b.created));
    return pts.length ? { name, unit, points: pts, latest: pts[pts.length - 1] } : null;
  };
  return [mk('height', 'Height', 'cm'), mk('weight', 'Weight', 'kg')].filter(Boolean);
}
// Plain-language change between the last two measurements, and a yearly rate when they are 3+ months apart.
export function growthChange(s) {
  if (s.points.length < 2) return '';
  const a = s.points[s.points.length - 2]; const b = s.latest;
  const d = Math.round((b.num - a.num) * 100) / 100;
  const days = Math.round((parseYmd(b.date) - parseYmd(a.date)) / 86400000);
  let t = d === 0 ? `Same as on ${fmtDateFull(a.date)}` : `${d > 0 ? 'Up' : 'Down'} ${trimNum(Math.abs(d))} ${s.unit} from ${a.value} ${s.unit} on ${fmtDateFull(a.date)}`;
  if (days >= 90) { const yr = (d / days) * 365; t += ` (about ${Math.round(Math.abs(yr) * 10) / 10} ${s.unit} a year ${yr < 0 ? 'down' : 'up'})`; }
  return t;
}

// ---------------------------------------------------------------- how the day felt
// One tap a day. Ratings are stored as small synced entries (cat 'dayfeel') that stay out of History, counts,
// the PDF and the CSV, and feed the sleep comparison in Insights.
export const DAYFEEL = [[1, '😌', 'Calm and easy'], [2, '🙂', 'Mostly fine'], [3, '😣', 'Bumpy'], [4, '😖', 'Hard']];
const dayEntries = () => Array.from(S.entries.values()).filter((e) => e && !e.deleted && e.cat === 'dayfeel' && e.date);
const dayfeelEntries = () => dayEntries().filter((e) => e.rating >= 1 && e.rating <= 4);
// What the day looked like: a few optional taps. Stored on the same small daily entry as the rating.
export const DAYTAGS = [
  { k: 'outdoors', em: '🌳', label: 'Time outdoors', good: true }, { k: 'play', em: '🏃', label: 'Active play', good: true },
  { k: 'connect', em: '💞', label: 'One-on-one time', good: true }, { k: 'calmam', em: '🌅', label: 'Calm morning', good: true },
  { k: 'bedroutine', em: '🛁', label: 'Bedtime routine', good: true }, { k: 'lowscreen', em: '📵', label: 'Low screen time', good: true },
  { k: 'unwell', em: '🤒', label: 'Unwell' }, { k: 'changed', em: '🔀', label: 'Routine changed' },
  { k: 'busy', em: '👥', label: 'Busy or visitors' }, { k: 'bigday', em: '🎒', label: 'Big day out' },
];
const TAG = Object.fromEntries(DAYTAGS.map((t) => [t.k, t]));
const DAYTAGS_UI = DAYTAGS.filter((t) => t.k !== 'outdoors' && t.k !== 'play'); // those two come from the activity card
const activityEntries = () => Array.from(S.entries.values()).filter((e) => e && !e.deleted && e.cat === 'activity' && e.date && (e.kind === 'outdoors' || e.kind === 'play'));
const tagSource = () => dayEntries().concat(activityEntries());
// date -> Set of tags from everyone's entries
export function dayTagMap(list) {
  const m = new Map();
  for (const e of list) {
    if (e.cat === 'activity' && (e.kind === 'outdoors' || e.kind === 'play')) { const st = m.get(e.date) || new Set(); st.add(e.kind); m.set(e.date, st); continue; } if (!Array.isArray(e.tags) || !e.tags.length) continue; const st = m.get(e.date) || new Set(); e.tags.forEach((t) => { if (TAG[t]) st.add(t); }); m.set(e.date, st); }
  return m;
}
// date -> average of everyone's rating that day
export function dayRatings(list) {
  const m = new Map();
  for (const e of list) { const r = m.get(e.date) || { sum: 0, n: 0 }; r.sum += e.rating; r.n++; m.set(e.date, r); }
  return new Map(Array.from(m, ([d, r]) => [d, r.sum / r.n]));
}
const myDayfeel = (date) => dayEntries().find((e) => e.date === date && e.byDev === S.deviceId);
async function setDayTag(date, key) {
  const mine = myDayfeel(date); const now = Date.now(); let e;
  const had = mine && Array.isArray(mine.tags) ? mine.tags : [];
  const tags = had.includes(key) ? had.filter((t) => t !== key) : [...had, key];
  if (mine) e = tags.length || mine.rating ? { ...mine, tags, updatedAt: now } : { id: mine.id, deleted: true, updatedAt: now, by: S.myName || '' };
  else e = { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, date, tod: 'Evening', cat: 'dayfeel', tags, src: 'parent', srcName: S.myName || 'Me', title: '', notes: '', sev: 0 };
  if (!tags.length) delete e.tags;
  S.entries.set(e.id, e); await putEntries([e]); scheduleSync();
}
async function setDayFeel(date, rating) {
  const mine = myDayfeel(date); const now = Date.now(); let e;
  if (mine && mine.rating === rating) e = (mine.tags && mine.tags.length) ? (() => { const x = { ...mine, updatedAt: now }; delete x.rating; return x; })() : { id: mine.id, deleted: true, updatedAt: now, by: S.myName || '' };
  else if (mine) e = { ...mine, rating, updatedAt: now };
  else e = { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, date, tod: 'Evening', cat: 'dayfeel', rating, src: 'parent', srcName: S.myName || 'Me', title: '', notes: '', sev: 0 };
  await saveActivity(e);
}
function dayFeelButtons(date) {
  const mine = myDayfeel(date);
  return DAYFEEL.map(([v, em, l]) => `<button type="button" class="feel" data-feel="${v}" data-date="${date}" aria-pressed="${!!mine && mine.rating === v}" aria-label="${esc(l)}"><span class="em" aria-hidden="true">${em}</span><span class="fl">${esc(l)}</span></button>`).join('');
}
function renderDayCard() {
  const box = $('#dayfeel-card'); if (!box) return;
  if (isHelper() || cardHidden('dayfeel')) { box.innerHTML = ''; return; }
  const t = today();
  const others = dayfeelEntries().filter((e) => e.date === t && e.byDev !== S.deviceId);
  const mineToday = myDayfeel(t); const myTags = new Set(mineToday && Array.isArray(mineToday.tags) ? mineToday.tags : []);
  const otherTags = Array.from(new Set(dayEntries().filter((e) => e.date === t && e.byDev !== S.deviceId).flatMap((e) => (Array.isArray(e.tags) ? e.tags : [])))).filter((k) => TAG[k] && !myTags.has(k));
  const alsoText = others.length ? `${others.map((e) => `${esc(e.srcName || e.by || 'Partner')}: ${esc(DAYFEEL[e.rating - 1][2].toLowerCase())}`).join(', ')}` : '';
  const dsum = mineToday && DAYFEEL[mineToday.rating - 1] ? `${DAYFEEL[mineToday.rating - 1][1]} ${DAYFEEL[mineToday.rating - 1][2]}` : 'Not rated yet';
  box.innerHTML = foldCard('dayfeel', 'How did today feel?', dsum, `
    <div class="feel-row" role="group" aria-label="How did today feel?">${dayFeelButtons(t)}</div>
    <p class="hint feel-hint">${alsoText ? `Also rated: ${alsoText}. ` : ''}Tap again to clear. <button type="button" class="link-btn" data-act="feel-catchup">Rate recent days</button></p>
    <details class="feel-more"${S.feelOpen ? ' open' : ''}><summary>What did today look like?${myTags.size ? ` <span class="n">${myTags.size} picked</span>` : ''}</summary>
      <p class="hint">Optional taps. Over time these show what goes with calmer days.</p>
      <div class="chips" role="group" aria-label="What today looked like">${DAYTAGS_UI.map((t) => `<button type="button" class="chip" data-daytag="${t.k}" aria-pressed="${myTags.has(t.k)}">${t.em} ${esc(t.label)}</button>`).join('')}</div>
      ${otherTags.length ? `<p class="hint">Also added: ${otherTags.map((k) => esc(TAG[k].label)).join(', ')}.</p>` : ''}</details>`, !mineToday, 'feel-card');
  box.onclick = async (ev) => {
    const b = ev.target.closest('[data-feel]');
    if (b) { await setDayFeel(b.dataset.date, +b.dataset.feel); renderDayCard(); renderOutlook(); if (S.tab === 'insights') renderInsights(); return; }
    const sm = ev.target.closest('summary'); if (sm) { S.feelOpen = !sm.parentElement.open; return; }
    const tg = ev.target.closest('[data-daytag]');
    if (tg) { S.feelOpen = true; await setDayTag(today(), tg.dataset.daytag); renderDayCard(); renderOutlook(); return; }
    if (ev.target.closest('[data-act="feel-catchup"]')) openFeelCatchup();
  };
}
function openFeelCatchup(only) {
  const days = []; if (only) days.push(only); else for (let i = 0; i < 21; i++) days.push(addDays(today(), -i));
  openSheet(only ? 'How did the day feel?' : 'Rate recent days', only ? `<div class="feel-day" data-day="${only}"><div class="feel-date">${esc(fmtDayLong(only))}</div><div class="feel-row">${dayFeelButtons(only)}</div></div><p class="hint">Tap the same one again to clear it.</p>` : `<p class="hint intro">Look back over the last few weeks and tap how each day felt. Even a rough guess helps the sleep comparison in Insights. Skip any you can't remember.</p>
    ${days.map((d) => `<div class="feel-day" data-day="${d}"><div class="feel-date">${esc(fmtDayShort(d))}</div><div class="feel-row">${dayFeelButtons(d)}</div></div>`).join('')}`, {
    full: !only,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const f = ev.target.closest('[data-feel]'); if (!f) return;
        await setDayFeel(f.dataset.date, +f.dataset.feel);
        $('.feel-row', f.closest('.feel-day')).innerHTML = dayFeelButtons(f.dataset.date);
        renderDayCard(); if (S.tab === 'insights') renderInsights();
      };
    },
  });
}

// ---------------------------------------------------------------- outdoors and active play (shared)
// Minutes of outdoor time and active play, kept as small synced entries (cat 'activity') that stay out of History and the PDF.
const ACT_KINDS = { outdoors: { em: '🌳', label: 'Outdoors' }, play: { em: '🏃', label: 'Active play' } };
const todOf = (hhmm) => (hhmm ? todForTime(hhmm) : '') || 'Midday';
function whoChoices() {
  const me = { src: 'parent', name: S.myName || 'Me' };
  const out = [me];
  const add = (src, name) => { name = String(name || '').trim(); if (name && !out.some((x) => x.name === name)) out.push({ src, name }); };
  parentNames('').forEach((n) => add('parent', n));
  peopleList(false).forEach(([, x]) => add(x.role, x.name));
  return out;
}
let histTimer = null;
async function saveActivity(e) {
  const prev = S.entries.get(e.id); S.entries.set(e.id, e);
  try { await putEntries([e]); } catch (err) { if (prev) S.entries.set(e.id, prev); else S.entries.delete(e.id); toast(`Couldn't save on this phone: ${err.message || err}. Try again.`); throw err; }
  scheduleSync(); if (S.tab === 'history') { clearTimeout(histTimer); histTimer = setTimeout(() => { if (S.tab === 'history') renderHistory(); }, 30); }
}
function newActivity(f) {
  const now = Date.now();
  return { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'activity', title: '', notes: '', sev: 0, src: f.src || 'parent', srcName: f.srcName || S.myName || 'Me', kind: f.kind, mins: f.mins, date: f.date, time: f.time || '', end: f.end || '', tod: todOf(f.time), pram: f.pram || undefined };
}
async function deleteActivity(e) { await saveActivity({ id: e.id, deleted: true, updatedAt: Date.now(), by: S.myName || '' }); }
function actTargets() { return moveTargets(ageMonths(S.profile.childBirth, today())); }
const cleanActRun = (r) => (r && ACT_KINDS[r.kind] && +r.start > 0 && +r.start <= Date.now() + 60000 ? { kind: r.kind, start: +r.start, acc: Math.max(0, +r.acc || 0), resumedAt: +r.resumedAt || +r.start, paused: !!r.paused } : null);
export function renderActivityCard() {
  const box = $('#activity-card'); if (!box) return;
  if (isHelper() || cardHidden('activity')) { box.innerHTML = ''; return; }
  const t = today(); const all = activityEntries(); const tot = moveTotals(all, t); const tg = actTargets();
  const todays = all.filter((e) => e.date === t).sort((a, b) => (b.time || '').localeCompare(a.time || '') || b.createdAt - a.createdAt);
  const min = (m) => (m >= 60 ? fmtDur(m) : `${Math.round(m)} min`);
  const bar = (label, got, goal, note) => `<div class="act-prog"><div class="act-head"><span>${label}</span><span class="act-num">${min(got)} of ${min(goal)}</span></div><div class="bar"><div class="track"><div class="fill" data-w="${Math.max(got ? 3 : 0, Math.min(100, Math.round((got / Math.max(1, goal)) * 100)))}"></div></div></div>${note ? `<p class="hint person-kinds">${note}</p>` : ''}</div>`;
  let targets = '';
  if (tg) {
    targets = (tg.band === 'school'
      ? bar('Active', tot.moving, tg.moving, 'Moderate to vigorous activity: outdoors and active play together, not time in the pram.')
      : bar('Moving about', tot.moving, tg.moving, 'Outdoors and active play together, spread through the day. Time in the pram isn\'t counted.')
        + (tg.band === 'toddler' ? '' : bar('Energetic play', tot.play, tg.energetic, 'Running, jumping, climbing: puffing a bit.')))
      + bar('Outdoors', tot.outdoors, tg.outdoors, 'A suggestion, not an official guideline.');
  } else if (!S.profile.childBirth) targets = '<p class="hint">Set your child\'s birth month in Settings to see daily targets.</p>';
  const nudge = tg ? moveNudge(tg, tot, new Date().getHours()) : '';
  const quick = (k) => `<div class="act-row"><span class="act-name"><span aria-hidden="true">${ACT_KINDS[k].em}</span> ${ACT_KINDS[k].label}${tot[k] ? ` <small>${min(tot[k])} today</small>` : ''}</span>
    <span class="act-btns">${[10, 30, 60].map((m) => `<button type="button" class="chip" data-actq="${k}:${m}">+${m}</button>`).join('')}<button type="button" class="chip" data-actother="${k}">Other</button>${k === 'outdoors' ? '<button type="button" class="chip" data-actother="outdoors" data-actpram="1">In the pram</button>' : ''}</span></div>`;
  const rows = todays.map((e) => `<button type="button" class="time-row" data-actedit="${esc(e.id)}"><span><b>${ACT_KINDS[e.kind].em} ${ACT_KINDS[e.kind].label}</b><small>${pramMins(e) ? `${pramMins(e) < e.mins ? `${min(pramMins(e))} in the pram` : 'In the pram'} · ` : ''}${esc(srcLabel(e))}${e.time ? ` · ${esc(fmtTime(e.time))}${e.end ? ` to ${esc(fmtTime(e.end))}` : ''}` : ''}</small></span><span class="dur">${e.mins ? min(e.mins) : 'some'}</span></button>`).join('');
  const sum = tot.moving || tot.outdoors ? [tot.outdoors ? `${min(tot.outdoors)} outdoors` : '', tot.play ? `${min(tot.play)} active play` : ''].filter(Boolean).join(' · ') + (tg ? ` · ${Math.round(tot.moving)} of ${Math.round(tg.moving)} min moving` : '') : 'Nothing yet';
  box.innerHTML = foldCard('activity', 'Outdoors and active play', sum, `${targets}
    ${nudge ? `<p class="outlook-tip"><b>Might help:</b> ${esc(nudge)}</p>` : ''}
    ${quick('outdoors')}${quick('play')}${rows ? `<div class="act-list">${rows}</div>` : ''}
    <p class="hint">${tg ? `Based on the Australian 24-hour movement guidelines for ${esc(tg.label)}. ` : ''}Shared with everyone using this log. <button type="button" class="chip" data-actother="outdoors" data-actday="1">Add for another day</button></p>`, false, 'act-card', { label: '+30 outdoors', attr: 'data-actq="outdoors:30"' });
  applySizes(box);
  box.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    const refresh = () => { renderActivityCard(); renderOutlook(); if (S.tab === 'insights') renderInsights(); };
    if (b.dataset.actq) { const [k, m] = b.dataset.actq.split(':'); await saveActivity(newActivity({ kind: k, mins: +m, date: today(), time: '' })); refresh(); toast(`Added ${m} min`, { label: 'Undo', fn: async () => { const last = activityEntries().filter((e) => e.byDev === S.deviceId && e.kind === k && e.mins === +m).sort((a, c) => c.createdAt - a.createdAt)[0]; if (last) { await deleteActivity(last); refresh(); } } }); }
    else if (b.dataset.actother) openActivitySheet(null, b.dataset.actother, !!b.dataset.actday, !!b.dataset.actpram);
    else if (b.dataset.actedit) { const e = S.entries.get(b.dataset.actedit); if (e) openActivitySheet(e, e.kind, false); }
  };
}


// ---------------------------------------------------------------- one-tap counters (shared)
// Whining and "I don't love you": a tap each, kept as small synced entries (cat 'tally') out of History and the PDF.
const TALLY = { whine: { em: '😩', label: 'Whining' }, notlove: { em: '💔', label: 'Said they don\'t love me' } };
const tallyEntries = () => Array.from(S.entries.values()).filter((e) => e && !e.deleted && e.cat === 'tally' && e.date && TALLY[e.kind]);
export function renderTallyCard() {
  const box = $('#tally-card'); if (!box) return;
  if (isHelper() || cardHidden('tally')) { box.innerHTML = ''; return; }
  const st = tallyStats(tallyEntries(), today());
  const sum = st.whine.today || st.notlove.today ? [st.whine.today ? `${st.whine.today} whining` : '', st.notlove.today ? `${st.notlove.today} tough words` : ''].filter(Boolean).join(' · ') : 'Tap to count';
  box.innerHTML = foldCard('tally', 'Quick taps', sum, `<div class="act-row tally-row">${Object.entries(TALLY).map(([k, v]) => `<button type="button" class="chip tally-btn" data-tally="${k}"><span aria-hidden="true">${v.em}</span> ${esc(v.label)} <b>${st[k].today || ''}</b></button>`).join('')}</div>
    <p class="hint">One tap each time it happens. Shared with everyone using this log.</p>`, true, 'act-card');
  box.onclick = async (ev) => {
    const b = ev.target.closest('[data-tally]'); if (!b) return; const k = b.dataset.tally; const now = Date.now();
    const e = { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'tally', kind: k, title: '', notes: '', sev: 0, src: 'parent', srcName: S.myName || 'Me', date: today(), time: nowHHMM(), tod: todOf(nowHHMM()) };
    await saveActivity(e); renderTallyCard(); if (S.tab === 'insights') renderInsights();
    toast(`${TALLY[k].label} counted`, { label: 'Undo', fn: async () => { await deleteActivity(e); renderTallyCard(); if (S.tab === 'insights') renderInsights(); } });
  };
}
function tallyInsightHTML() {
  if (isHelper()) return '';
  const list = tallyEntries(); if (!list.length) return '';
  const st = tallyStats(list, today()); const nt = tallyNotes(st);
  const line = (k) => `<div class="kv"><span>${TALLY[k].em} ${esc(TALLY[k].label)}</span><span>${st[k].week} this week · ${st[k].prev} the week before</span></div>`;
  return `<div class="card"><h3 class="card-title">Whining and tough words</h3>${line('whine')}${line('notlove')}
    ${nt.notes.length ? `<p class="hint">${nt.notes.map(esc).join(' ')}</p>` : '<p class="hint">Nothing stands out. Counts alone don\'t say much, so this only speaks up if a pattern builds.</p>'}
    ${nt.tips.length ? `<p class="outlook-tip"><b>Might help:</b> ${nt.tips.map(esc).join(' ')}</p>` : ''}</div>`;
}
function momentsInsightHTML() {
  if (isHelper()) return '';
  return momentCards(live(), today()).map((c) => `<div class="card"><h3 class="card-title">${esc(c.title)}</h3><p class="hint">${c.facts.map(esc).join(' ')}</p>${c.tips.length ? `<p class="outlook-tip"><b>Might help:</b> ${c.tips.map(esc).join(' ')}</p>` : ''}</div>`).join('');
}


const minText = (m) => (m >= 60 ? fmtDur(m) : `${Math.round(m)} min`);
// ---------------------------------------------------------------- Time with people, eating, and the day breakdown
const allEntries = () => Array.from(S.entries.values());
function whoSuggestions() {
  const seen = new Map(); const add = (n) => { const k = String(n || '').trim(); if (k && !seen.has(k.toLowerCase())) seen.set(k.toLowerCase(), k); };
  if (!isHelper()) { peopleList(false).forEach(([, x]) => add(x.name)); }
  allEntries().forEach((e) => { if (e && !e.deleted && e.cat === 'with') add(e.who); });
  return Array.from(seen.values()).slice(0, 14);
}
const withToday = () => allEntries().filter((e) => e && !e.deleted && e.cat === 'with' && cleanWith(e) && e.date === today()).sort((a, b) => String(a.time || '99').localeCompare(String(b.time || '99')));
function withRowText(e) { const c = cleanWith(e); const span = c.time ? `${fmtTime(c.time)}${c.end ? ` to ${fmtTime(c.end)}` : ''}` : ''; return { title: `${WITH_KINDS[c.kind]}: ${c.who}`, sub: [span, c.mins && !c.end ? `${c.mins} min` : c.mins ? minText(c.mins) : '', c.note].filter(Boolean).join(' · ') }; }
export function renderWithCard() {
  const box = $('#with-card'); if (!box) return;
  const list = withToday();
  const totalMins = list.reduce((a, e) => a + withMins(e), 0);
  const sum = list.length ? `${list.length} logged${totalMins ? ` · ${minText(totalMins)}` : ''}` : 'Who they were with';
  const rows = list.map((e) => { const r = withRowText(e); return `<button type="button" class="time-row" data-withedit="${esc(e.id)}"><span><b>${esc(r.title)}</b><small>${esc(r.sub)}</small></span></button>`; }).join('');
  box.innerHTML = foldCard('with', 'Time with people', sum, `${rows || '<p class="hint">Who they were with, and for how long.</p>'}
    <div class="chips mt10">${Object.entries(WITH_KINDS).map(([k, l]) => `<button type="button" class="chip" data-withadd="${k}">${esc(l)}</button>`).join('')}</div>`, list.length > 0, 'act-card', { label: 'Add', attr: 'data-withadd="one"' });
  box.onclick = (ev) => {
    const a = ev.target.closest('[data-withadd]'); const ed = ev.target.closest('[data-withedit]');
    if (a) openWithSheet(null, a.dataset.withadd); else if (ed) openWithSheet(S.entries.get(ed.dataset.withedit));
  };
}
function openWithSheet(cur, kind) {
  const c = cur ? cleanWith(cur) : null; const k0 = c ? c.kind : (WITH_KINDS[kind] ? kind : 'one');
  const sug = whoSuggestions(); const date = c ? c.date : today();
  openSheet(c ? 'Edit time with people' : 'Time with people', `
    <div class="field"><label class="label" for="wp-who">Who</label><input class="input" id="wp-who" maxlength="40" autocomplete="off" value="${esc(c ? c.who : '')}" placeholder="e.g. Auntie">
      <div class="chips mt10">${sug.map((n) => `<button type="button" class="chip" data-wpwho="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>
    <div class="field"><span class="label">What</span><div class="chips" id="wp-kinds">${Object.entries(WITH_KINDS).map(([k, l]) => `<button type="button" class="chip" data-wpkind="${k}" aria-pressed="${k === k0}">${esc(l)}</button>`).join('')}</div></div>
    <div class="field"><label class="label" for="wp-date">Date</label><input class="input" id="wp-date" type="date" value="${esc(date)}" max="${esc(today())}"></div>
    <div class="field two"><div><label class="label" for="wp-start">From</label><input class="input" id="wp-start" type="time" value="${esc(c ? c.time : '')}"></div><div><label class="label" for="wp-end">To</label><input class="input" id="wp-end" type="time" value="${esc(c ? c.end : '')}"></div></div>
    <div class="field"><label class="label" for="wp-mins">Or minutes</label><input class="input" id="wp-mins" type="number" inputmode="numeric" min="0" max="1440" value="${c && !c.end && c.mins ? c.mins : ''}" placeholder="e.g. 20"></div>
    <div class="field"><label class="label" for="wp-note">Note (optional)</label><input class="input" id="wp-note" maxlength="200" autocomplete="off" value="${esc(c ? c.note : '')}"></div>
    <div class="actions"><button type="button" class="btn primary" data-act="wp-save">Save</button>${c ? '<button type="button" class="btn ghost" data-act="wp-del">Delete</button>' : ''}</div>`);
  let kind0 = k0; const b = $('#sheet-body'); b.oncount = null;
  b.onclick = async (ev) => {
    const w = ev.target.closest('[data-wpwho]'); const kk = ev.target.closest('[data-wpkind]'); const a = ev.target.closest('[data-act]');
    if (w) { $('#wp-who', b).value = w.dataset.wpwho; return; }
    if (kk) { kind0 = kk.dataset.wpkind; $$('[data-wpkind]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === kk))); return; }
    if (!a) return;
    if (a.dataset.act === 'wp-del' && cur) { await deleteActivity(cur); closeSheet(); afterDayLog(); return; }
    if (a.dataset.act !== 'wp-save') return;
    const who = $('#wp-who', b).value.trim(); if (!who) { toast('Add who it was with.'); return; }
    const d = $('#wp-date', b).value || today(); const st = $('#wp-start', b).value; const en = $('#wp-end', b).value; const mins = Math.max(0, Math.min(1440, Math.round(+$('#wp-mins', b).value || 0)));
    if (!st && !en && !mins) { toast('Add a start and end, or minutes.'); return; }
    const now = Date.now();
    const e = { ...(cur || { id: Sync.randomId(12), createdAt: now, by: S.myName || '', byDev: S.deviceId, src: isHelper() ? 'family' : 'parent', srcName: S.myName || 'Me', title: '', sev: 0 }), cat: 'with', updatedAt: now, kind: kind0, who, date: d, time: st || '', end: st && en ? en : '', mins: st && en ? 0 : mins, notes: $('#wp-note', b).value.trim(), tod: todOf(st) };
    await saveActivity(e); closeSheet(); afterDayLog();
  };
}
function afterDayLog() { renderWithCard(); renderEatCard(); renderBreakdownCard(); renderOutlook(); renderIronCard(); if (isSimple()) renderSimple(); if (S.tab === 'history') renderHistory(); }

// Eating: one tap for the day, plus meals and snacks if wanted. Parents only.
const mealsToday = () => mealsOf(allEntries(), today());
export function renderEatCard() {
  const box = $('#eat-card'); if (!box) return;
  if (isHelper()) { box.innerHTML = ''; return; }
  const lvl = eatLevel(allEntries(), today()); const ms = mealsToday(); const auto = lvl ? '' : autoEatLevel(ms);
  const sum = [lvl ? EAT_LEVELS[lvl] : auto ? `${EAT_LEVELS[auto]} so far` : '', ms.length ? `${ms.length} meal${ms.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ') || 'How they ate';
  const on = foodCfg().mode !== 'off';
  box.innerHTML = foldCard('eat', 'How they ate', sum, `${on ? '<div class="eat-add"><button type="button" class="btn ghost" data-eatadd="meal">+ Meal</button><button type="button" class="btn ghost" data-eatadd="snack">+ Snack</button></div>' : ''}
    ${ms.length ? `<h4 class="eat-sub">So far</h4>${ms.map((m) => `<button type="button" class="time-row" data-eatedit="${esc(m.id)}"><span><b>${m.kind === 'snack' ? 'Snack' : 'Meal'}${m.title ? `: ${esc(m.title)}` : ''}</b><small>${esc([m.time ? fmtTime(m.time) : '', PORTIONS[m.portion], m.note].filter(Boolean).join(' · '))}</small></span></button>`).join('')}${on ? foodSummaryHTML(ms) : ''}` : ''}
    <h4 class="eat-sub">Overall today</h4><div class="chips" role="group" aria-label="How they ate today">${Object.entries(EAT_LEVELS).map(([k, l]) => `<button type="button" class="chip${!lvl && auto === k ? ' auto' : ''}" data-eatlvl="${k}" aria-pressed="${lvl === k}">${esc(l)}${!lvl && auto === k ? ' (from meals)' : ''}</button>`).join('')}</div>
    <p class="hint"><button type="button" class="linkish" data-eatnote="1">Write a longer eating note</button></p>`, false, 'act-card');
  box.onclick = async (ev) => {
    if (ev.target.closest('[data-eatnote]')) { openLogFor('eating'); return; }
    const l = ev.target.closest('[data-eatlvl]'); const a = ev.target.closest('[data-eatadd]'); const ed = ev.target.closest('[data-eatedit]');
    if (l) {
      const now = Date.now(); const k = l.dataset.eatlvl;
      if (lvl === k) { const cur = allEntries().filter((e) => e && !e.deleted && e.cat === 'eat' && e.kind === 'level' && e.date === today()); for (const e of cur) await deleteActivity(e); }
      else await saveActivity({ id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'eat', kind: 'level', level: k, title: '', notes: '', sev: 0, src: 'parent', srcName: S.myName || 'Me', date: today(), time: nowHHMM(), tod: todOf(nowHHMM()) });
      afterDayLog();
    } else if (a) openMealSheet(null, a.dataset.eatadd); else if (ed) openMealSheet(S.entries.get(ed.dataset.eatedit));
  };
}
// "How many": a stepper for 2 slices, 2 eggs and so on.
function countHTML(id, v, label, hint) {
  return `<div class="field"><span class="label" data-count-label="${id}">${esc(label)}</span><div class="count-step" data-count="${id}"><button type="button" class="chip" data-cstep="-0.5" aria-label="Half fewer">−</button><output id="${id}" data-v="${v}">${halves(v)}</output><button type="button" class="chip" data-cstep="0.5" aria-label="Half more">+</button></div>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}</div>`;
}
// "How many slices" when everything picked is counted in slices
const countLabel = (b, id, u) => { const l = $(`[data-count-label="${id}"]`, b); if (l) l.textContent = u ? `How many ${u[1]}` : 'How many'; };
const countVal = (b, id) => { const o = $(`#${id}`, b); return o ? +o.dataset.v || 1 : 1; };
function countClick(ev, b) {
  const s = ev.target.closest('[data-cstep]'); if (!s) return false;
  const o = $('output', s.closest('[data-count]')); const v = Math.max(0.5, Math.min(12, Math.round(((+o.dataset.v || 1) + +s.dataset.cstep) * 2) / 2));
  o.dataset.v = v; o.textContent = halves(v); if (typeof b.oncount === 'function') b.oncount(); return true;
}
function openMealSheet(cur, kind) {
  const k0 = cur ? cur.kind : (kind === 'snack' ? 'snack' : 'meal'); let portion = cur ? cur.portion : 'most';
  openSheet(cur ? 'Edit meal' : 'Meal or snack', `
    <div class="field"><span class="label">Type</span><div class="chips">${[['meal', 'Meal'], ['snack', 'Snack']].map(([k, l]) => `<button type="button" class="chip" data-mkind="${k}" aria-pressed="${k === k0}">${l}</button>`).join('')}</div></div>
    ${foodCfg().mode !== 'off' ? `<div class="field"><span class="label">What was in it</span><div class="chips" id="ml-foods">${Object.entries(everyFood(foodCfg())).filter(([k, f]) => !f.removed || (cur && (cur.foods || []).includes(k))).map(([k, f]) => `<button type="button" class="chip" data-mfood="${esc(k)}" aria-pressed="${!!(cur && (cur.foods || []).includes(k))}">${esc(f.name)}</button>`).join('')}</div><p class="hint">Rough picture only. Add your own foods in Settings, Food logging.</p></div>` : ''}
    <div class="field"><label class="label" for="ml-title">What (optional)</label><input class="input" id="ml-title" maxlength="60" autocomplete="off" value="${esc(cur ? cur.title : '')}" placeholder="e.g. Pasta"></div>
    <div class="field"><label class="label" for="ml-time">Time</label><input class="input" id="ml-time" type="time" value="${esc(cur ? cur.time : nowHHMM())}"><p class="hint when-note" data-when hidden></p></div>
    ${foodCfg().mode !== 'off' ? countHTML('ml-n', cur && cur.serves > 0 ? cur.serves : 1, 'How many', 'For example ½ a slice, or 2 eggs. Each food above counts this many times.') : ''}
    <div class="field"><span class="label">How much was eaten</span><div class="chips">${Object.entries(PORTIONS).map(([k, l]) => `<button type="button" class="chip" data-mport="${k}" aria-pressed="${k === portion}">${l}</button>`).join('')}</div></div>
    <div class="field"><label class="label" for="ml-note">Note (optional)</label><input class="input" id="ml-note" maxlength="200" autocomplete="off" value="${esc(cur ? cur.notes : '')}"></div>
    <div class="actions"><button type="button" class="btn primary" data-act="ml-save">Save</button>${cur ? '<button type="button" class="btn ghost" data-act="ml-del">Delete</button>' : ''}</div>`);
  let kind0 = k0; const b = $('#sheet-body'); if (!cur) whenNote(b, '#ml-time', true);
  const foods = everyFood(foodCfg()); const picked = () => $$('[data-mfood][aria-pressed="true"]', b).map((x) => x.dataset.mfood); let portSet = !!cur;
  const showPort = () => $$('[data-mport]', b).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.mport === portion)));
  // Counted foods: the number is what was eaten, so it starts at All and half a slice counts as half a slice.
  const units = () => { const u = unitOf(picked(), foods); countLabel(b, 'ml-n', u); if (!portSet) { portion = u ? 'all' : 'most'; showPort(); } };
  units();
  b.onclick = async (ev) => {
    if (countClick(ev, b)) return;
    const mf = ev.target.closest('[data-mfood]'); if (mf) { mf.setAttribute('aria-pressed', String(mf.getAttribute('aria-pressed') !== 'true')); units(); return; }
    const mk = ev.target.closest('[data-mkind]'); const mp = ev.target.closest('[data-mport]'); const a = ev.target.closest('[data-act]');
    if (mk) { kind0 = mk.dataset.mkind; $$('[data-mkind]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === mk))); return; }
    if (mp) { portion = mp.dataset.mport; portSet = true; showPort(); return; }
    if (!a) return;
    if (a.dataset.act === 'ml-del' && cur) { await deleteActivity(cur); closeSheet(); afterDayLog(); return; }
    if (a.dataset.act !== 'ml-save') return;
    const now = Date.now(); const at = cur ? { date: cur.date, time: $('#ml-time', b).value || nowHHMM() } : landsOn($('#ml-time', b).value, true); const tm = at.time;
    const ids = $('#ml-foods', b) ? picked() : (cur && cur.foods) || []; const n = $('#ml-n', b) ? countVal(b, 'ml-n') : (cur && cur.serves) || 1; const typed = $('#ml-title', b).value.trim();
    // A name the app made up is made again, so it doesn't still say 2 slices after the number is changed.
    const was = cur ? (cur.foods || []) : []; const names = was.map((id) => foods[id] && foods[id].name).filter(Boolean).join(', ');
    const made = cur && typed === cur.title && [names, `${cur.serves} × ${names}`, autoTitle(was, cur.serves, foods)].some((x) => x && x.slice(0, 60) === typed);
    const title = !typed || made ? autoTitle(ids, n, foods).slice(0, 60) : typed;
    const e = { ...(cur || { id: Sync.randomId(12), createdAt: now, by: S.myName || '', byDev: S.deviceId, src: 'parent', srcName: S.myName || 'Me', sev: 0, date: at.date }), cat: 'eat', updatedAt: now, kind: kind0, portion, unsure: cur && cur.unsure && portion === cur.portion ? true : undefined, foods: ids, serves: n !== 1 ? n : 0, title, notes: $('#ml-note', b).value.trim(), time: tm, tod: todOf(tm) };
    await saveActivity(e); closeSheet(); afterDayLog();
  };
}

// The day so far as one timeline.
function dayExtras(date) {
  const out = []; const plans = medPlans();
  allEntries().forEach((e) => {
    if (!e || e.deleted || e.date !== date) return;
    if (e.cat === 'meddose' && (e.status === 'taken' || e.status === 'late' || e.status === 'backup')) out.push({ time: e.takenAt || '', kind: 'med', text: `${(plans[e.planId] && plans[e.planId].name) || 'Medicine'} ${e.status === 'late' ? 'given late' : 'given'}${Array.isArray(e.reasons) && e.reasons.length ? ` (${e.reasons.map(reasonLabel).join(', ')})` : ''}` });
    else if (e.cat === 'activity' && ACT_KINDS[e.kind]) out.push({ time: e.time || '', kind: 'act', text: `${ACT_KINDS[e.kind].label}${e.mins ? `, ${minText(e.mins)}` : ''}` });
    else if (e.cat === 'screen' && SCR_KINDS[e.kind]) out.push({ time: e.time || '', kind: 'scr', text: `Screen: ${SCR_KINDS[e.kind].label}${e.mins ? `, ${minText(e.mins)}` : ''}` });
    else if (e.cat === 'lunch' && cleanLunchItems(e.items).length) { const br = schoolCfg().breaks.find((x) => x.id === e.breakId); const r = cleanLunchItems(e.items).filter((i) => i.eaten !== ''); out.push({ time: '', kind: 'eat', text: `Lunch box${br ? ` (${br.name})` : ''}: ${cleanLunchItems(e.items).map((i) => i.name).join(', ')}${r.length ? `, ${({ low: 'low', usual: 'usual', big: 'big' })[e.level] || ''} eating` : ''}` }); }
    else if (e.cat === 'temp') out.push({ time: e.time || '', kind: 'temp', text: `Temperature ${e.value}°` });
    else if (e.cat === 'sickday' && Array.isArray(e.reasons) && e.reasons.length) out.push({ time: '', kind: 'sick', text: `Unwell: ${e.reasons.map(reasonLabel).join(', ')}` });
    else if (e.cat === 'tick' && e.at && !e.skip && !e.member) out.push({ time: hmFromMs(e.at), kind: 'rt', text: 'Routine step done' });
    else if (CAT[e.cat] && e.cat !== 'eating' && !['dayfeel', 'tally', 'ask', 'activity', 'screen', 'meddose', 'sidefx', 'with', 'eat', 'feedback', 'temp', 'sickday', 'lunch'].includes(e.cat)) out.push({ time: e.time || '', kind: 'log', cat: e.cat, text: `${CAT[e.cat].label}${e.title ? `: ${e.title}` : ''}` });
  });
  return out;
}
function breakdownHTML(date) {
  const rows = dayBreakdown(allEntries(), date, [...dayExtras(date), ...attendDay(schoolCfg(), date, attEntry).map((r) => ({ time: r.absent ? '' : r.start, to: r.absent ? '' : r.end, kind: 'with', text: attendText(r) }))]);
  if (!rows.length) return '<p class="hint">Nothing logged for this day yet.</p>';
  return `<ul class="bd-list">${rows.map((r) => `<li class="bd-${r.kind} tg-${{ eat: 'food', act: 'food', scr: 'sleep', rt: 'sleep', med: 'health', temp: 'health', sick: 'health', with: 'people' }[r.kind] || (r.cat ? groupOf(`cat:${r.cat}`) : 'people')}"><span class="tg-dot" aria-hidden="true"></span><span class="bd-time">${r.time ? esc(fmtTime(r.time)) : ''}${r.to ? `<small>to ${esc(fmtTime(r.to))}</small>` : ''}</span><span class="bd-text">${esc(r.text)}</span></li>`).join('')}</ul>`;
}
export function renderBreakdownCard() {
  const box = $('#breakdown-card'); if (!box) return;
  const rows = dayBreakdown(allEntries(), today(), dayExtras(today()));
  box.innerHTML = foldCard('breakdown', 'Day breakdown', rows.length ? `${rows.length} so far` : 'Builds as you log', breakdownHTML(today()), false, 'act-card');
}
function openDayBreakdown(date) { openSheet(date === today() ? 'Today' : fmtDayLong(date), breakdownHTML(date)); }

// ---------------------------------------------------------------- Today tab: what needs attention, set-up list, quick links, order
S.attn = {};
function setAttn(k, v) { S.attn[k] = !!v; const d = $('#today-dot'); if (d) d.hidden = !Object.values(S.attn).some(Boolean); }
async function openPeople() { await openSettings(); setTimeout(() => { const el = $('[data-act="fam-add"]') || $('[data-act="fam-setup"]'); if (el) el.scrollIntoView({ block: 'center' }); }, 50); }



// ---------------------------------------------------------------- Food settings and the rough food picture
const foodCfg = () => cleanFoodCfg(S.profile.food);
const schoolCfg = () => cleanSchool(S.profile.school);
async function saveFood(c) { S.profile = { ...S.profile, food: cleanFoodCfg({ ...c, updatedAt: Date.now() }), updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(300); }
async function saveSchool(c) { S.profile = { ...S.profile, school: cleanSchool({ ...c, updatedAt: Date.now() }), updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(300); }
const TIER = ['not logged today', 'some', 'good source'];
function suppToday(nutrient) {
  return allEntries().filter((e) => e && !e.deleted && e.cat === 'supplement' && e.date === today() && (fullContents(e) || []).some((c) => String(c.name || '').toLowerCase() === nutrient)).map((e) => e.med);
}
function foodSummaryHTML(ms) {
  const cfg = foodCfg(); if (!ms.some((m) => (m.foods || []).length)) return '';
  if (cfg.mode === 'detailed') {
    const supp = allEntries().filter((e) => e && !e.deleted && e.cat === 'supplement' && e.date === today()).flatMap((e) => { const n = e.product ? 1 : doseCount(e.dose, e.med).n; return (fullContents(e) || []).map((c) => (n === 1 ? c : { ...c, amount: scaleAmount(c.amount, n) })); });
    const tot = dayTotals(ms, cfg, supp);
    const sm = daySummary(ms, cfg);
    return `<div class="food-sum"><p><b>Food groups:</b> ${Object.entries(GROUPS).filter(([k]) => k !== 'other').map(([k, l]) => `${esc(l)} ${sm.groups.has(k) ? '✓' : '–'}`).join(' · ')}</p>${tot.length ? `<p class="hint"><b>Totals today</b> (food + supplements): ${esc(tot.map((t) => `${t.name} ${+(t.food + t.supp).toFixed(1)} ${t.unit}${t.supp && t.food ? ` (${+t.food.toFixed(1)} from food)` : ''}`).join(', '))}</p>` : '<p class="hint">Add nutrient amounts to your foods in Settings, Food logging, to see totals.</p>'}</div>`;
  }
  const sm = daySummary(ms, cfg);
  const miss = Object.entries(GROUPS).filter(([k]) => k !== 'other' && !sm.groups.has(k)).map(([, l]) => l);
  const iron = suppToday('iron');
  return `<div class="food-sum"><p><b>Food groups:</b> ${Object.entries(GROUPS).filter(([k]) => k !== 'other' && sm.groups.has(k)).map(([, l]) => `${esc(l)} ✓`).join(' · ') || 'none yet'}${miss.length ? ` <small>· not logged: ${esc(miss.join(', ').toLowerCase())}</small>` : ''}</p>
    <p class="hint">${['iron', 'calcium'].map((k) => `${NUTS[k]}: ${TIER[sm.tiers[k] || 0]}${sm.from[k] ? ` (${esc(sm.from[k].toLowerCase())})` : ''}${k === 'iron' && iron.length ? `, plus ${esc(iron.join(', '))}` : ''}`).join(' · ')}. A rough guide from food groups, not exact amounts.</p></div>`;
}
function openFoodSettings() {
  let cfg = foodCfg();
  const draw = () => {
    const mine = Object.entries(cfg.foods).filter(([, f]) => !f.removed);
    $('#sheet-body').innerHTML = `<div class="field"><span class="label">How much detail</span><div class="chips">${[['off', 'Off'], ['simple', 'Simple'], ['detailed', 'Detailed']].map(([k, l]) => `<button type="button" class="chip" data-fmode="${k}" aria-pressed="${cfg.mode === k}">${l}</button>`).join('')}</div>
      <p class="hint">${cfg.mode === 'off' ? 'Just the Low, Usual or Big tap for the day.' : cfg.mode === 'simple' ? 'Tap what was in each meal for a rough picture by food group, with iron and calcium as a guide. No numbers or calories.' : 'Foods can hold nutrient amounts per serve, and the day shows totals with supplements included. No calories.'}</p></div>
      ${cfg.mode !== 'off' ? `<h4 class="feel-sub">My foods</h4>${mine.length ? mine.map(([id, f]) => `<div class="kv"><span><b>${esc(f.name)}</b><small>${esc(GROUPS[f.group])}${f.per.length ? ` · ${esc(f.per.map((x) => `${x.name} ${x.amount}`).join(', '))}` : ''}</small></span><button type="button" class="chip" data-fdel="${id}">Remove</button></div>`).join('') : '<p class="hint">The common foods are built in. Add your own, like a favourite cereal.</p>'}
      <div class="field mt10"><input class="input" id="fd-name" maxlength="40" placeholder="Food name, e.g. Weet-Bix" autocomplete="off">
      <div class="chips mt10">${Object.entries(GROUPS).map(([k, l]) => `<button type="button" class="chip" data-fgrp="${k}" aria-pressed="false">${l}</button>`).join('')}</div>
      ${cfg.mode === 'detailed' ? '<input class="input mt10" id="fd-per" maxlength="200" placeholder="Per serve, e.g. Iron 2.8 mg, Calcium 30 mg" autocomplete="off"><p class="hint">From the packet\'s nutrition panel.</p>' : `<div class="chips mt10">${['iron', 'calcium'].map((k) => `<button type="button" class="chip" data-ftier="${k}" aria-pressed="false">Good source of ${NUTS[k].toLowerCase()}</button>`).join('')}</div>`}
      ${cfg.mode !== 'detailed' && ironOn() ? '<input class="input mt10" id="fd-per" maxlength="60" placeholder="Iron per serve (optional), e.g. Iron 2.8 mg" autocomplete="off">' : ''}
      <button type="button" class="btn dark block mt10" data-act="fd-add">Add food</button></div>` : ''}`;
  };
  openSheet('Food logging', ''); draw();
  let grp = 'other'; const tiers = {};
  $('#sheet-body').onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const ds = b.dataset;
    if (ds.fmode) { cfg = { ...cfg, mode: ds.fmode }; await saveFood(cfg); draw(); renderEatCard(); }
    else if (ds.fgrp) { grp = ds.fgrp; $$('[data-fgrp]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }
    else if (ds.ftier) { tiers[ds.ftier] = tiers[ds.ftier] ? 0 : 2; b.setAttribute('aria-pressed', String(!!tiers[ds.ftier])); }
    else if (ds.fdel) { cfg.foods[ds.fdel] = { ...cfg.foods[ds.fdel], removed: true }; await saveFood(cfg); draw(); }
    else if (ds.act === 'fd-add') {
      const name = $('#fd-name').value.trim(); if (!name) { toast('Add the food name'); return; }
      const per = ($('#fd-per') ? $('#fd-per').value : '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/^(.*?)\s+([\d.]+\s*[a-zµμ]*)$/i); return m ? { name: m[1], amount: m[2] } : null; }).filter(Boolean);
      const id = `f${Sync.randomId(8).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10)}`;
      cfg.foods[id] = { name, group: grp, t: { ...tiers }, per }; await saveFood(cfg); cfg = foodCfg(); grp = 'other'; Object.keys(tiers).forEach((k) => delete tiers[k]); draw(); toast(`${name} added`);
    }
  };
}
// ---------------------------------------------------------------- School and lunch box
const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function openSchoolSettings() {
  let sc = schoolCfg();
  const save = async () => { await saveSchool(sc); sc = schoolCfg(); renderLunchCard(); renderCareLine(); renderToday(); };
  const draw = () => {
    $('#sheet-body').innerHTML = `<label class="check"><input type="checkbox" id="sc-on"${sc.on ? ' checked' : ''}> Use school, care and lunch box</label>
      <label class="check"><input type="checkbox" id="sc-cl"${sc.carersLunch ? ' checked' : ''}> Carers can see lunch box lists (in Days ahead)</label>
      <h4 class="feel-sub">Places</h4>${sc.places.map((p) => `<button type="button" class="set-row" data-pled="${p.id}"><span><b>${esc(p.name)}</b><small>${esc([PLACE_TYPES[p.type], p.days.map((d) => DAYN[d]).join(' '), p.start && p.end ? `${fmtTime(p.start)}–${fmtTime(p.end)}` : '', p.pack && p.breaks.length ? `${p.breaks.length} lunch box break${p.breaks.length === 1 ? '' : 's'}` : 'no lunch box'].filter(Boolean).join(' · '))}</small></span><span aria-hidden="true">›</span></button>`).join('') || '<p class="hint">Add the school, daycare or kinder they go to.</p>'}
      ${sc.places.length < 6 ? '<button type="button" class="btn dark block mt10" data-act="pl-add">Add a place</button>' : ''}
      <h4 class="feel-sub">Days off and holidays</h4>${sc.off.filter((o) => o.to >= today()).map((o) => `<div class="kv"><span>${esc(o.label || 'Day off')} <small>${esc(fmtDayLong(o.from))}${o.to !== o.from ? ` to ${esc(fmtDayLong(o.to))}` : ''}${o.place ? ` · ${esc((sc.places.find((p) => p.id === o.place) || {}).name || '')}` : ' · all places'}</small></span><button type="button" class="chip" data-offdel="${esc(o.from)}|${esc(o.place)}">Remove</button></div>`).join('') || '<p class="hint">None coming up.</p>'}
      <div class="row2 mt10"><div><label class="label" for="off-from">First day</label><input class="input" type="date" id="off-from"></div><div><label class="label" for="off-to">Last day (optional)</label><input class="input" type="date" id="off-to"></div></div>
      <label class="label mt10" for="off-l">What for (optional)</label><input class="input" id="off-l" maxlength="30" placeholder="e.g. Term break">
      <select class="select mt10" id="off-pl" aria-label="Which place"><option value="">All places</option>${sc.places.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
      <button type="button" class="chip mt10" data-act="off-add">Add days off</button>`;
  };
  openSheet('School, care and lunch box', ''); draw();
  const b = $('#sheet-body');
  b.onchange = async (ev) => { if (ev.target.id === 'sc-on') { sc.on = ev.target.checked; await save(); } else if (ev.target.id === 'sc-cl') { sc.carersLunch = ev.target.checked; await save(); toast(sc.carersLunch ? 'Carers will see lunch box lists' : 'Lunch box lists are just for you'); } };
  b.onclick = async (ev) => {
    const x = ev.target.closest('button'); if (!x) return; const ds = x.dataset;
    if (ds.pled) openPlaceSheet(ds.pled);
    else if (ds.act === 'pl-add') openPlaceSheet('');
    else if (ds.offdel) { const [f, pl] = ds.offdel.split('|'); sc.off = sc.off.filter((o) => !(o.from === f && o.place === pl)); await save(); draw(); }
    else if (ds.act === 'off-add') { const f = $('#off-from', b).value; if (!f) { toast('Choose a start date'); return; } sc.off.push({ from: f, to: $('#off-to', b).value || f, label: $('#off-l', b).value.trim(), place: $('#off-pl', b).value }); await save(); draw(); }
  };
}
function openPlaceSheet(id) {
  const sc = schoolCfg(); const cur = sc.places.find((p) => p.id === id);
  const p = cur ? { ...cur, breaks: cur.breaks.map((x) => ({ ...x })) } : { id: '', name: '', type: 'school', days: [1, 2, 3, 4, 5], start: '08:45', end: '15:15', pack: true, breaks: [{ id: '', name: 'Morning tea' }, { id: '', name: 'Lunch' }], email: '', phone: '', contact: '' };
  const draw = () => {
    $('#sheet-body').innerHTML = `<div class="field"><label class="label" for="pl-name">Name</label><input class="input" id="pl-name" maxlength="40" value="${esc(p.name)}" placeholder="e.g. St Mary's Primary"></div>
      <div class="field"><span class="label">Type</span><div class="chips">${Object.entries(PLACE_TYPES).map(([k, l]) => `<button type="button" class="chip" data-pltype="${k}" aria-pressed="${p.type === k}">${l}</button>`).join('')}</div></div>
      <div class="field"><span class="label">Days</span><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="chip" data-plday="${d}" aria-pressed="${p.days.includes(d)}">${DAYN[d]}</button>`).join('')}</div></div>
      <div class="field two"><div><label class="label" for="pl-s">Usual start</label><input class="input" id="pl-s" type="time" value="${esc(p.start)}"></div><div><label class="label" for="pl-e">Usual finish</label><input class="input" id="pl-e" type="time" value="${esc(p.end)}"></div></div>
      <div class="field"><span class="label">Holidays</span><div class="chips">${Object.entries(HOLS).map(([k, l]) => `<button type="button" class="chip" data-plhols="${k}" aria-pressed="${holsOf(p) === k}">${l}</button>`).join('')}</div><p class="hint">Uses Victorian dates. Days it's closed aren't counted as attended.</p></div>
      <label class="check"><input type="checkbox" id="pl-pack"${p.pack ? ' checked' : ''}> We pack a lunch box for here</label>
      ${p.pack ? `<div class="field"><span class="label">Breaks with food</span>${p.breaks.map((br, i) => `<div class="row2 mt10"><input class="input" data-brname="${i}" maxlength="30" value="${esc(br.name)}" aria-label="Break name"><button type="button" class="chip" data-brdel="${i}">Remove</button></div>`).join('')}${p.breaks.length < 4 ? '<button type="button" class="chip mt10" data-act="br-add">Add a break</button>' : ''}</div>` : ''}
      <div class="field"><span class="label">Contact for absences (optional)</span><input class="input" id="pl-c" maxlength="40" value="${esc(p.contact)}" placeholder="Teacher or office, e.g. Ms Lee"><input class="input mt10" id="pl-em" type="email" maxlength="80" value="${esc(p.email)}" placeholder="Email"><input class="input mt10" id="pl-ph" type="tel" maxlength="30" value="${esc(p.phone)}" placeholder="Mobile for texts (optional)"></div>
      <button type="button" class="btn primary block" data-act="pl-save">Save</button>${cur ? '<button type="button" class="btn danger block mt10" data-act="pl-del">Remove this place</button>' : ''}`;
  };
  openSheet(cur ? cur.name : 'Add a place', ''); draw();
  const b = $('#sheet-body');
  const grab = () => { p.name = $('#pl-name', b).value.trim(); p.start = $('#pl-s', b).value; p.end = $('#pl-e', b).value; p.pack = $('#pl-pack', b).checked; p.contact = $('#pl-c', b).value.trim(); p.email = $('#pl-em', b).value.trim(); p.phone = $('#pl-ph', b).value.trim(); $$('[data-brname]', b).forEach((x) => { const i = +x.dataset.brname; if (p.breaks[i]) p.breaks[i].name = x.value.trim() || p.breaks[i].name; }); };
  b.onchange = (ev) => { if (ev.target.id === 'pl-pack') { grab(); draw(); } };
  b.onclick = async (ev) => {
    const x = ev.target.closest('button'); if (!x) return; const ds = x.dataset; grab();
    if (ds.pltype) { p.type = ds.pltype; draw(); }
    else if (ds.plhols) { p.hols = ds.plhols; draw(); }
    else if (ds.plday) { const d = +ds.plday; p.days = p.days.includes(d) ? p.days.filter((y) => y !== d) : [...p.days, d]; draw(); }
    else if (ds.brdel) { p.breaks.splice(+ds.brdel, 1); draw(); }
    else if (ds.act === 'br-add') { p.breaks.push({ id: '', name: p.breaks.length === 2 ? 'Afternoon tea' : 'Snack' }); draw(); }
    else if (ds.act === 'pl-del') { const all = schoolCfg(); all.places = all.places.map((y) => (y.id === id ? { ...y, removed: true } : y)); await saveSchool(all); openSchoolSettings(); }
    else if (ds.act === 'pl-save') {
      if (!p.name) { toast('Add a name'); return; }
      const all = schoolCfg(); const rid = () => Sync.randomId(6).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6) || 'x';
      p.id = p.id || `p${rid()}`; p.breaks = p.breaks.map((br) => ({ ...br, id: br.id || `b${rid()}` }));
      all.places = cur ? all.places.map((y) => (y.id === id ? p : y)) : [...all.places, p]; all.on = true;
      await saveSchool(all); renderLunchCard(); renderCareLine(); openSchoolSettings(); toast('Saved');
    }
  };
}
const lunchEntry = (date, br) => { const e = S.entries.get(lunchId(date, br)); return e && !e.deleted ? e : null; };
function lunchItemsKnown() {
  const m = new Map(); allEntries().forEach((e) => { if (e && !e.deleted && e.cat === 'lunch') cleanLunchItems(e.items).forEach((i) => { const k = i.name.toLowerCase(); if (!m.has(k) || i.where) m.set(k, { name: i.name, where: i.where || (m.get(k) || {}).where || '' }); }); });
  return Array.from(m.values()).slice(0, 30);
}
async function saveLunch(date, br, patch) {
  const id = lunchId(date, br); const cur = S.entries.get(id); const now = Date.now();
  await saveActivity({ ...(cur && !cur.deleted ? cur : { id, createdAt: now, cat: 'lunch', date, breakId: br, title: '', sev: 0, src: 'parent', time: '' }), ...patch, deleted: false, updatedAt: now, by: S.myName || '', byDev: S.deviceId, srcName: S.myName || 'Me' });
}
const lunchPhotoKey = (date, when) => `lbph:${date}:${when}`;
async function resizePhoto(file) {
  const url = URL.createObjectURL(file);
  try { const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const sc = Math.min(1, 640 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.6);
  } finally { URL.revokeObjectURL(url); }
}
async function setLunchPhoto(date, when, file) {
  const data = await resizePhoto(file); await kvSet(lunchPhotoKey(date, when), data);
  const idx = (await kvGet('lbphotos').catch(() => null)) || {}; idx[lunchPhotoKey(date, when)] = date; await kvSet('lbphotos', idx);
}
async function dropLunchPhotos(date) { const idx = (await kvGet('lbphotos').catch(() => null)) || {}; for (const k of Object.keys(idx)) if (idx[k] === date) { await kvDel(k).catch(() => {}); delete idx[k]; } await kvSet('lbphotos', idx); }
async function pruneLunchPhotos() { const idx = (await kvGet('lbphotos').catch(() => null)) || {}; const cut = addDays(today(), -7); for (const k of Object.keys(idx)) if (idx[k] < cut) { await kvDel(k).catch(() => {}); delete idx[k]; } await kvSet('lbphotos', idx).catch(() => {}); }
function lunchWhen() {
  const sc = schoolCfg(); if (!sc.on) return null; const hr = new Date().getHours(); const t = today();
  const tom = nextSchoolDay(sc, t, addDays);
  const unrated = isSchoolDay(sc, t) && breaksOn(sc, t).some((br) => { const e = lunchEntry(t, br.id); return e && cleanLunchItems(e.items).length && !e.rated; });
  return { sc, t, tom, pack: hr >= 15 && tom === addDays(t, 1), rate: hr >= 15 && unrated };
}
export function renderLunchCard() {
  const box = $('#lunch-card'); if (!box) return;
  const w = lunchWhen(); if (!w || isHelper()) { box.innerHTML = ''; S.lunchNow = false; return; }
  const sec = (date, label) => `<h4 class="feel-sub">${esc(label)}</h4>${breaksOn(w.sc, date).map((br) => { const e = lunchEntry(date, br.id); const items = e ? cleanLunchItems(e.items) : [];
    return `<div class="lb-break"><b>${esc(br.name)}</b>${placesOn(w.sc, date).filter((p) => p.pack).length > 1 ? ` <small>${esc(br.place)}</small>` : ''}${items.length ? `<ul class="lb-items">${items.map((i, ix) => `<li><button type="button" class="lb-tick" data-lbtick="${date}|${br.id}|${ix}" aria-pressed="${i.done}" aria-label="Packed ${esc(i.name)}"></button><span>${esc(i.name)}${i.where ? `<small>${esc(i.where)}</small>` : ''}${i.eaten !== '' ? `<small>${esc(EATEN[i.eaten])}${i.part ? `, ${esc(i.part)}` : ''}</small>` : ''}</span></li>`).join('')}</ul>${e.note ? `<p class="hint">${esc(e.note)}</p>` : ''}${e.listBy && e.listBy !== S.myName ? `<p class="hint">List from ${esc(e.listBy)}</p>` : ''}` : '<p class="hint">Nothing planned yet.</p>'}</div>`; }).join('')}`;
  const showT = isSchoolDay(w.sc, w.t);
  const sum = w.rate ? 'How did it go?' : w.pack ? 'Pack for tomorrow' : w.tom ? `Next: ${fmtDayLong(w.tom)}` : 'No school days coming up';
  box.innerHTML = foldCard('lunch', 'Lunch box', sum, `${w.tom ? sec(w.tom, `${w.tom === addDays(w.t, 1) ? 'Tomorrow' : fmtDayLong(w.tom)}`) : ''}
    <div class="chips mt10">${w.tom ? `<button type="button" class="chip" data-lb="plan|${w.tom}">Plan ${w.tom === addDays(w.t, 1) ? "tomorrow's" : 'the next'} box</button>` : ''}${showT ? `<button type="button" class="chip" data-lb="rate|${w.t}">How today's box went</button>` : ''}<button type="button" class="chip" data-lb="other|">Another day</button><button type="button" class="chip" data-lb="tips|">Ideas and shopping list</button></div>
    ${showT ? sec(w.t, 'Today') : ''}`, w.pack || w.rate, 'act-card', w.rate ? { label: 'Rate', attr: `data-lb="rate|${w.t}"` } : w.pack ? { label: 'Plan', attr: `data-lb="plan|${w.tom}"` } : null);
  S.lunchNow = w.pack || w.rate;
  setAttn('lunch', w.rate);
  box.onclick = async (ev) => {
    const tk = ev.target.closest('[data-lbtick]');
    if (tk) { const [d, br, ix] = tk.dataset.lbtick.split('|'); const e = lunchEntry(d, br); if (!e) return; const items = cleanLunchItems(e.items); items[+ix].done = !items[+ix].done; await saveLunch(d, br, { items }); renderLunchCard(); return; }
    const b = ev.target.closest('[data-lb]'); if (!b) return; const [k, d] = b.dataset.lb.split('|');
    if (k === 'plan') openPackSheet(d); else if (k === 'rate') openRateSheet(d); else if (k === 'tips') openLunchTips();
    else if (k === 'other') openSheet('Which day?', `<input class="input" type="date" id="lb-day" value="${esc(addDays(today(), 1))}"><div class="actions mt10"><button type="button" class="btn primary" data-act="lb-pl">Plan</button><button type="button" class="btn ghost" data-act="lb-rt">Rate</button></div>`, { onMount: (sb) => { sb.onclick = (e2) => { const a = e2.target.closest('[data-act]'); if (!a) return; const dd = $('#lb-day', sb).value; if (!dd) return; if (a.dataset.act === 'lb-pl') openPackSheet(dd); else openRateSheet(dd); }; } });
  };
}
async function photoImg(date, when) { const d = await kvGet(lunchPhotoKey(date, when)).catch(() => null); return d ? `<img class="lb-photo" src="${d}" alt="${when === 'am' ? 'Packed' : 'Came home'} lunch box">` : ''; }
async function openPackSheet(date) {
  const sc0 = schoolCfg(); const sc = { ...sc0, breaks: breaksOn(sc0, date).length ? breaksOn(sc0, date) : sc0.breaks }; const known = lunchItemsKnown(); const lists = {}; const notes = {};
  sc.breaks.forEach((br) => { const e = lunchEntry(date, br.id); lists[br.id] = e ? cleanLunchItems(e.items) : []; notes[br.id] = e ? e.note || '' : ''; });
  const prev = allEntries().filter((e) => e && !e.deleted && e.cat === 'lunch' && e.date < date && cleanLunchItems(e.items).length).sort((a, b) => b.date.localeCompare(a.date))[0];
  const am = await photoImg(date, 'am');
  const draw = () => {
    $('#sheet-body').innerHTML = `${prev ? `<button type="button" class="chip" data-act="lb-copy">Copy ${esc(fmtDayLong(prev.date))}'s box</button>` : ''}
      ${sc.breaks.map((br) => `<div class="lb-break"><h4 class="feel-sub">${esc(br.name)}</h4>${lists[br.id].map((i, ix) => `<div class="kv"><span>${esc(i.name)}${i.where ? `<small>${esc(i.where)}</small>` : ''}</span><button type="button" class="chip" data-lbdel="${br.id}|${ix}">Remove</button></div>`).join('')}
        <div class="row2 mt10"><input class="input" data-lbname="${br.id}" maxlength="50" placeholder="Add an item" autocomplete="off" list="lb-known"><input class="input" data-lbwhere="${br.id}" maxlength="80" placeholder="Where it is" aria-label="Where it is (optional)" autocomplete="off"></div>
        <button type="button" class="chip mt10" data-lbadd="${br.id}">Add</button>
        <input class="input mt10" data-lbnote="${br.id}" maxlength="120" placeholder="Note for whoever packs (optional)" value="${esc(notes[br.id])}"></div>`).join('')}
      <datalist id="lb-known">${known.map((k) => `<option value="${esc(k.name)}">`).join('')}</datalist>
      ${known.length ? `<div class="chips mt10">${known.slice(0, 12).map((k, i) => `<button type="button" class="chip" data-lbq="${i}">+ ${esc(k.name)}</button>`).join('')}</div><p class="hint">Quick add goes to ${esc(sc.breaks[sc.breaks.length > 1 ? 1 : 0].name)}.</p>` : ''}
      <div class="field mt10"><span class="label">Packed photo (optional, stays on this phone)</span>${am}<input type="file" accept="image/*" capture="environment" id="lb-am" aria-label="Photo of the packed lunch box"></div>
      <button type="button" class="btn primary block" data-act="lb-save">Save</button>`;
  };
  openSheet(`Lunch box, ${fmtDayLong(date)}`, ''); draw();
  const b = $('#sheet-body');
  const keepNotes = () => $$('[data-lbnote]', b).forEach((x) => { notes[x.dataset.lbnote] = x.value; });
  b.onchange = async (ev) => { if (ev.target.id === 'lb-am' && ev.target.files[0]) { await setLunchPhoto(date, 'am', ev.target.files[0]); toast('Photo saved on this phone'); } };
  b.onclick = async (ev) => {
    const x = ev.target.closest('button'); if (!x) return; const ds = x.dataset; keepNotes();
    if (ds.lbadd) { const n = $(`[data-lbname="${ds.lbadd}"]`, b).value.trim(); if (!n) return; const kn = known.find((k) => k.name.toLowerCase() === n.toLowerCase()); lists[ds.lbadd].push({ name: n, where: $(`[data-lbwhere="${ds.lbadd}"]`, b).value.trim() || (kn ? kn.where : ''), eaten: '', part: '', done: false }); draw(); }
    else if (ds.lbq) { const k = known[+ds.lbq]; const br = sc.breaks[sc.breaks.length > 1 ? 1 : 0].id; lists[br].push({ name: k.name, where: k.where, eaten: '', part: '', done: false }); draw(); }
    else if (ds.lbdel) { const [br, ix] = ds.lbdel.split('|'); lists[br].splice(+ix, 1); draw(); }
    else if (ds.act === 'lb-copy' && prev) { sc.breaks.forEach((br) => { const e = lunchEntry(prev.date, br.id); if (e) lists[br.id] = cleanLunchItems(e.items).map((i) => ({ ...i, eaten: '', part: '', done: false })); }); draw(); }
    else if (ds.act === 'lb-save') { for (const br of sc.breaks) if (lists[br.id].length || lunchEntry(date, br.id)) await saveLunch(date, br.id, { items: lists[br.id], note: notes[br.id].trim(), listBy: S.myName || '' }); closeSheet(); renderLunchCard(); renderToday(); toast('Lunch box saved'); }
  };
}
async function openRateSheet(date) {
  const sc0 = schoolCfg(); const sc = { ...sc0, breaks: breaksOn(sc0, date).length ? breaksOn(sc0, date) : sc0.breaks }; const lists = {}; sc.breaks.forEach((br) => { const e = lunchEntry(date, br.id); lists[br.id] = e ? cleanLunchItems(e.items) : []; });
  if (!Object.values(lists).some((l) => l.length)) { openPackSheet(date); toast('Add what was packed first'); return; }
  const am = await photoImg(date, 'am'); const pm = await photoImg(date, 'pm');
  const draw = () => {
    $('#sheet-body').innerHTML = `<div class="lb-photos">${am || '<p class="hint">No packed photo</p>'}${pm || '<label class="lb-add">Came home photo<input type="file" accept="image/*" capture="environment" id="lb-pm"></label>'}</div>
      ${sc.breaks.filter((br) => lists[br.id].length).map((br) => `<h4 class="feel-sub">${esc(br.name)}</h4>${lists[br.id].map((i, ix) => `<div class="lb-rate"><b>${esc(i.name)}</b><div class="chips">${Object.entries(EATEN).map(([k, l]) => `<button type="button" class="chip" data-lbe="${br.id}|${ix}|${k}" aria-pressed="${i.eaten === k}">${l}</button>`).join('')}</div><input class="input mt10" data-lbpart="${br.id}|${ix}" maxlength="80" placeholder="e.g. ate the bread, left the filling" value="${esc(i.part)}"></div>`).join('')}`).join('')}
      <p class="hint">Photos are deleted once you save.</p><button type="button" class="btn primary block" data-act="lb-rsave">Save</button>`;
  };
  openSheet(`How the lunch box went, ${fmtDayLong(date)}`, ''); draw();
  const b = $('#sheet-body');
  const keep = () => $$('[data-lbpart]', b).forEach((x) => { const [br, ix] = x.dataset.lbpart.split('|'); lists[br][+ix].part = x.value.trim(); });
  b.onchange = async (ev) => { if (ev.target.id === 'lb-pm' && ev.target.files[0]) { keep(); await setLunchPhoto(date, 'pm', ev.target.files[0]); openRateSheet(date); } };
  b.onclick = async (ev) => {
    const x = ev.target.closest('button'); if (!x) return; keep();
    if (x.dataset.lbe) { const [br, ix, k] = x.dataset.lbe.split('|'); lists[br][+ix].eaten = lists[br][+ix].eaten === k ? '' : k; draw(); return; }
    if (x.dataset.act !== 'lb-rsave') return;
    for (const br of sc.breaks) if (lists[br.id].length) await saveLunch(date, br.id, { items: lists[br.id], rated: lists[br.id].some((i) => i.eaten !== ''), level: lunchLevel(lists[br.id]) });
    await dropLunchPhotos(date); closeSheet(); renderLunchCard(); renderToday(); renderBreakdownCard(); toast('Saved');
  };
}
function openLunchTips() {
  const st = itemStats(allEntries().filter((e) => e && !e.deleted && e.cat === 'lunch')); const ideas = lunchIdeas(st); const sh = shoppingList(st);
  const list = (t, a) => (a.length ? `<h4 class="feel-sub">${t}</h4><p>${esc(a.join(', '))}</p>` : '');
  openSheet('Lunch box ideas', st.length ? `${list('Reliable favourites', sh.favourites)}${list('Eaten once, worth trying again', sh.tryMore)}${list('Often comes back', sh.skip)}
    ${ideas.length ? `<h4 class="feel-sub">Ideas from your records</h4><ul class="tip-list">${ideas.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
    <h4 class="feel-sub">Every item</h4>${st.sort((a, b) => b.avg - a.avg).map((x) => `<div class="kv"><span>${esc(x.name)}<small>packed ${x.n} time${x.n === 1 ? '' : 's'}${x.parts.length ? ` · ${esc(x.parts[0])}` : ''}</small></span><span>${x.avg}% eaten</span></div>`).join('')}
    <button type="button" class="btn ghost block mt10" data-act="lb-copylist">Copy shopping list</button>` : '<p class="hint">Once a few lunch boxes have been rated, this shows what gets eaten, what comes back, and ideas based on your own records.</p>', { onMount: (b) => { b.onclick = async (ev) => { if (!ev.target.closest('[data-act="lb-copylist"]')) return; const t = `Lunch box shopping\nFavourites: ${sh.favourites.join(', ')}\nTry again: ${sh.tryMore.join(', ')}`; try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast("Couldn't copy on this phone"); } }; } });
}


// ---------------------------------------------------------------- Attendance: where they are today, absences and part-days
const attEntry = (id) => { const e = S.entries.get(id); return e && !e.deleted ? e : null; };
const minsTxt = (m) => (m >= 60 ? fmtDur(m) : `${m} min`);
function attendText(r) {
  if (r.absent) return `Absent from ${r.place.name}: ${ABSENCE[r.reason].toLowerCase()}${r.note ? ` (${r.note})` : ''}`;
  const times = r.start && r.end ? ` ${fmtTime(r.start)}–${fmtTime(r.end)}` : '';
  return `At ${r.place.name}${times}${r.out ? `, out ${fmtTime(r.out.from)}–${fmtTime(r.out.to)}` : ''}${r.reason ? ` for ${ABSENCE[r.reason].toLowerCase()}` : ''}${r.note ? ` (${r.note})` : ''}${r.mins ? ` · ${minsTxt(r.mins)}` : ''}`;
}
async function saveAttend(date, placeId, patch) {
  const id = attendId(date, placeId); const cur = S.entries.get(id); const now = Date.now();
  if (patch === null) { if (cur && !cur.deleted) await saveActivity({ id, deleted: true, updatedAt: now, by: S.myName || '' }); return; }
  await saveActivity({ ...(cur && !cur.deleted ? cur : { id, createdAt: now, cat: 'attend', date, placeId, title: '', sev: 0, src: 'parent', time: '' }), ...patch, deleted: false, updatedAt: now, by: S.myName || '', byDev: S.deviceId, srcName: S.myName || 'Me' });
}
export function renderCareLine() {
  const box = $('#care-line'); if (!box) return;
  if (isHelper()) { box.innerHTML = ''; return; }
  const rows = attendDay(schoolCfg(), today(), attEntry); if (!rows.length) { box.innerHTML = ''; return; }
  box.innerHTML = rows.map((r) => `<div class="care-line${r.absent ? ' absent' : ''}"><span>${esc(r.absent ? `Away from ${r.place.name} today: ${ABSENCE[r.reason].toLowerCase()}` : `Today: ${r.place.name}${r.start && r.end ? `, ${fmtTime(r.start)}–${fmtTime(r.end)}` : ''}${r.out ? `, out ${fmtTime(r.out.from)}–${fmtTime(r.out.to)}` : ''}`)}${r.told ? ' <small>· school told</small>' : ''}</span><button type="button" class="chip" data-care="${r.place.id}">${r.absent || r.changed ? 'Change' : 'Not going or part day'}</button></div>`).join('');
  box.onclick = (ev) => { const b = ev.target.closest('[data-care]'); if (b) openAttendSheet(today(), b.dataset.care); };
}
function tellMessage(date, place, r) {
  const who = S.profile.childName || 'our child'; const day = date === today() ? 'today' : date === addDays(today(), 1) ? 'tomorrow' : `on ${fmtDayLong(date)}`;
  const hi = place.contact ? `Hi ${place.contact},` : 'Hi,';
  let what;
  if (r.absent) what = `${who} will be away ${day}${r.reason && r.reason !== 'other' ? ` (${ABSENCE[r.reason].toLowerCase()}${r.note ? `: ${r.note}` : ''})` : r.note ? ` (${r.note})` : ''}.`;
  else { const bits = []; if (r.late) bits.push(`will arrive at ${fmtTime(r.late)}`); if (r.out) bits.push(`will be out from ${fmtTime(r.out.from)} to ${fmtTime(r.out.to)}`); if (r.early) bits.push(`will be picked up at ${fmtTime(r.early)}`); what = `${who} ${bits.join(' and ') || 'has a change'} ${day}${r.reason ? ` (${ABSENCE[r.reason].toLowerCase()}${r.note ? `: ${r.note}` : ''})` : ''}.`; }
  return `${hi}\n\n${what}\n\nThanks,\n${S.myName || ''}`.trim();
}
function openAttendSheet(date, placeId) {
  const sc = schoolCfg(); const place = sc.places.find((p) => p.id === placeId); if (!place) return;
  const cur = attEntry(attendId(date, placeId)) || {}; let mode = cur.status === 'absent' ? 'absent' : (cur.arrive || cur.leave || cur.outFrom) ? 'part' : 'absent'; let reason = cur.reason || '';
  const draw = () => {
    $('#sheet-body').innerHTML = `<p class="hint">${esc(place.name)}${place.start && place.end ? `, usually ${fmtTime(place.start)}–${fmtTime(place.end)}` : ''} · ${esc(date === today() ? 'today' : fmtDayLong(date))}</p>
      <div class="chips"><button type="button" class="chip" data-amode="absent" aria-pressed="${mode === 'absent'}">Not going</button><button type="button" class="chip" data-amode="part" aria-pressed="${mode === 'part'}">Part of the day</button></div>
      ${mode === 'part' ? `<div class="field two mt10"><div><label class="label" for="at-a">Arrived or arriving</label><input class="input" id="at-a" type="time" value="${esc(cur.arrive || '')}"></div><div><label class="label" for="at-l">Picked up</label><input class="input" id="at-l" type="time" value="${esc(cur.leave || '')}"></div></div>
        <div class="field two"><div><label class="label" for="at-of">Out from</label><input class="input" id="at-of" type="time" value="${esc(cur.outFrom || '')}"></div><div><label class="label" for="at-ot">Back at</label><input class="input" id="at-ot" type="time" value="${esc(cur.outTo || '')}"></div></div><p class="hint">Fill in only what changed.</p>` : ''}
      <div class="field"><span class="label">Reason</span><div class="chips">${Object.entries(ABSENCE).map(([k, l]) => `<button type="button" class="chip" data-areason="${k}" aria-pressed="${reason === k}">${l}</button>`).join('')}</div></div>
      <div class="field"><label class="label" for="at-n">Note (optional)</label><input class="input" id="at-n" maxlength="120" value="${esc(cur.note || '')}" placeholder="e.g. Dentist at 10"></div>
      <div class="actions"><button type="button" class="btn primary" data-act="at-save">Save</button>${cur.status || cur.arrive || cur.leave || cur.outFrom ? '<button type="button" class="btn ghost" data-act="at-clear">Went as usual</button>' : ''}</div>
      ${place.email || place.phone ? `<div class="actions mt10">${place.email ? '<button type="button" class="btn ghost" data-act="at-email">Save and email the school</button>' : ''}${place.phone ? '<button type="button" class="btn ghost" data-act="at-sms">Save and text</button>' : ''}</div>` : '<p class="hint">Add a teacher or office email in Settings, School, care and lunch box, to send a message from here.</p>'}`;
  };
  openSheet('Attendance', ''); draw();
  const b = $('#sheet-body');
  const grabPatch = () => { const note = $('#at-n', b).value.trim(); if (mode === 'absent') return { status: 'absent', reason: reason || 'other', note, arrive: '', leave: '', outFrom: '', outTo: '' }; return { status: 'partial', reason, note, arrive: $('#at-a', b).value, leave: $('#at-l', b).value, outFrom: $('#at-of', b).value, outTo: $('#at-ot', b).value }; };
  b.onclick = async (ev) => {
    const x = ev.target.closest('button'); if (!x) return; const ds = x.dataset;
    if (ds.amode) { const n = $('#at-n', b).value; mode = ds.amode; draw(); $('#at-n', b).value = n; return; }
    if (ds.areason) { reason = reason === ds.areason ? '' : ds.areason; $$('[data-areason]', b).forEach((y) => y.setAttribute('aria-pressed', String(y.dataset.areason === reason))); return; }
    if (ds.act === 'at-clear') { await saveAttend(date, placeId, null); closeSheet(); afterAttend(); return; }
    if (!['at-save', 'at-email', 'at-sms'].includes(ds.act)) return;
    const patch = grabPatch(); await saveAttend(date, placeId, patch);
    if (patch.status === 'absent' && patch.reason === 'unwell') await markSick(date, [], false);
    if (ds.act !== 'at-save') {
      const r = attendDay(schoolCfg(), date, attEntry).find((y) => y.place.id === placeId) || { ...patch, absent: patch.status === 'absent' };
      const msg = tellMessage(date, place, r);
      if (ds.act === 'at-email') window.location.href = `mailto:${encodeURIComponent(place.email)}?subject=${encodeURIComponent(`${S.profile.childName || 'Absence'}: ${date === today() ? 'today' : fmtDayLong(date)}`)}&body=${encodeURIComponent(msg)}`;
      else window.location.href = `sms:${place.phone.replace(/\s/g, '')}&body=${encodeURIComponent(msg)}`;
      await saveAttend(date, placeId, { told: Date.now() });
    }
    closeSheet(); afterAttend(); toast('Saved');
  };
}
function afterAttend() { renderCareLine(); renderLunchCard(); renderBreakdownCard(); renderToday(); if (S.tab === 'history') renderHistory(); }
function attendInsightHTML() {
  const sc = schoolCfg(); if (!sc.on || !sc.places.length) return '';
  // Count only from the first day anything was logged in the app, so a newly added place isn't filled in backwards.
  const first = allEntries().reduce((m, e) => (e && !e.deleted && e.date && e.date < m ? e.date : m), today());
  const span = Math.round((Date.parse(today()) - Date.parse(first)) / 86400000) + 1;
  const days = Math.max(1, Math.min(S.insightRange === 'all' ? 3650 : +S.insightRange, span)); const per = new Map(); const abs = new Map(); let missedMins = 0;
  for (let i = 0; i < days; i++) { const d = addDays(today(), -i); attendDay(sc, d, attEntry).forEach((r) => { const k = r.place.name; const v = per.get(k) || { days: 0, mins: 0 }; if (!r.absent) { v.days++; v.mins += r.mins; } per.set(k, v); if (r.absent) abs.set(r.reason, (abs.get(r.reason) || 0) + 1); const full = r.place.start && r.place.end ? (+r.place.end.slice(0, 2) * 60 + +r.place.end.slice(3)) - (+r.place.start.slice(0, 2) * 60 + +r.place.start.slice(3)) : 0; if (!r.absent && full && r.mins < full) missedMins += full - r.mins; }); }
  if (!per.size) return '';
  const wk = days / 7;
  return `<div class="card"><h3 class="card-title">School and care</h3>${Array.from(per.entries()).map(([k, v]) => `<p>${esc(k)}: ${v.days} day${v.days === 1 ? '' : 's'}${v.mins ? `, about ${fmtDur(Math.round(v.mins / wk))} a week` : ''}</p>`).join('')}
    ${abs.size ? `<p class="hint">Days away: ${esc(Array.from(abs.entries()).map(([r, n]) => `${ABSENCE[r].toLowerCase()} ${n}`).join(', '))}.</p>` : ''}${missedMins ? `<p class="hint">Part days: about ${esc(fmtDur(missedMins))} missed in total.</p>` : ''}<p class="hint">${days < (S.insightRange === 'all' ? 3650 : +S.insightRange) ? `Since you started logging (${days} day${days === 1 ? '' : 's'}).` : `Last ${days} days.`}</p></div>`;
}

// ---------------------------------------------------------------- Sick days: dose timers, temperatures, reasons
const DOSE_COLS = ['a', 'b', 'c', 'd'];
const allE = () => Array.from(S.entries.values());
function prnPlans() { return Object.entries(medPlans()).filter(([, p]) => !p.removed && isPrn(p) && activeOn(p, today())); }
function sickMarker(date) { const e = S.entries.get(`sick${date.replace(/-/g, '')}`); return e && !e.deleted ? e : null; }
function sickNow() {
  const now = Date.now(); const doses = medDoses();
  const meds = prnPlans().map(([id, p], i) => ({ id, p, c: DOSE_COLS[i % 4], st: prnStatus(p, doses.filter((d) => d.planId === id), now) })).filter((x) => x.st);
  const rs = tempReadings(allE()).filter((r) => now - r.ms < 86400000 && r.ms <= now + SOON);
  return { meds, rs, marker: sickMarker(today()), active: meds.length > 0 || rs.length > 0 || !!sickMarker(today()) };
}
// A clock time, with the day when it isn't today: "2:10 am tomorrow".
const whenMs = (ms) => { const d = ymd(new Date(ms)); return `${fmtTime(hmFromMs(ms))}${d === today() ? '' : d === addDays(today(), 1) ? ' tomorrow' : d === addDays(today(), -1) ? ' yesterday' : ` ${fmtDayShort(d)}`}`; };
// How an as-needed medicine stands. Without a gap set by the parents the app can't say a dose is OK, so it only says when the last was.
const prnNext = (st) => (!st.canNow ? `next from ${whenMs(st.next)}${st.reason === 'max' ? ' (24-hour limit)' : ''}` : st.known ? 'can be given now' : agoMs(st.last));
const agoMs = (ms) => { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 60 ? `${m} min ago` : `${fmtDur(m)} ago`; };
export function renderSickStrip() {
  const box = $('#sick-strip'); if (!box) return;
  if (isHelper()) { box.innerHTML = ''; return; }
  const k = sickNow(); if (!k.active) { box.innerHTML = ''; return; }
  const last = k.rs[k.rs.length - 1];
  const lines = k.meds.map((x) => `<div class="ss-row"><b>${esc(x.p.name)}</b><span class="${!x.st.canNow ? 'ss-wait' : x.st.known ? 'ss-ok' : ''}">last ${esc(whenMs(x.st.last))} · ${esc(prnNext(x.st))}${x.st.max24 ? ` · ${x.st.count} of ${x.st.max24}` : ''}</span></div>`).join('');
  const reasons = k.marker ? `<div class="ss-row"><b>Unwell</b><span>${k.marker.reasons && k.marker.reasons.length ? esc(k.marker.reasons.map(reasonLabel).join(', ')) : '<button type="button" class="link-btn" data-sick="why">Add what\'s going on</button>'}</span></div>` : '';
  const marks = []; const doses = medDoses(); const cut = Date.now() - 86400000;
  k.meds.forEach((x) => doses.filter((d) => d.planId === x.id && d.status !== 'missed').forEach((d) => { const ms = doseMs(d); if (ms >= cut) marks.push({ ms, gapH: x.p.gapH, letter: x.p.name.slice(0, 1).toUpperCase(), c: x.c }); }));
  const key = `<span class="sc-key"><i class="k-temp"></i>Temperature</span>${k.meds.map((x) => `<span class="sc-key"><i data-c="${x.c}"></i>${esc(x.p.name)}</span>`).join('')}`;
  box.innerHTML = `<div class="card sick-strip">${lines}${reasons}<div class="ss-row"><b>Last temp</b><span>${last ? `${last.value}° at ${esc(fmtTime(last.time || hmFromMs(last.ms)))} (${agoMs(last.ms)})` : 'none logged'}${k.rs.length || marks.length ? '' : ' <button type="button" class="sc-plus sc-plus-in" data-sick="temp" aria-label="Add a temperature">+</button>'}</span></div></div>
<div class="card sick-box${k.rs.length || marks.length ? '' : ' hidden-box'}" data-sick="open"><div class="sc-head"><span class="sc-keys">${key}</span><button type="button" class="sc-plus" data-sick="temp" aria-label="Add a temperature">+</button></div>${sickChart(k.rs, marks, Math.max(Date.now(), ...k.rs.map((r) => r.ms), ...marks.map((m) => m.ms)))}</div>`;
  box.onclick = (ev) => { const b = ev.target.closest('[data-sick]'); if (!b) return; ev.stopPropagation(); if (b.dataset.sick === 'temp') openTempSheet(); else if (b.dataset.sick === 'why') openUnwellSheet(); else openSickDay(today()); };
}
function reasonChips(sel, other) {
  return `<div class="chips" data-reasons>${Object.entries(REASONS).map(([k, l]) => `<button type="button" class="chip" data-rs="${k}" aria-pressed="${sel.has(k)}">${esc(l)}</button>`).join('')}</div>
    <input class="input mt10" id="rs-other" maxlength="40" autocomplete="off" placeholder="Something else (optional)" value="${esc(other || '')}">`;
}
function pickReasons(b, sel) { const r = Array.from(sel); const o = $('#rs-other', b).value.trim(); if (o) r.push(`o:${o.slice(0, 40)}`); return r; }
async function saveTemp(value, time, note, date = today(), edit = null) {
  const now = Date.now();
  await saveActivity({ id: edit ? edit.id : Sync.randomId(12), createdAt: edit ? edit.createdAt || now : now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'temp', value: String(value), date, time, tod: todOf(time), title: '', notes: note || '', sev: 0, src: 'parent', srcName: S.myName || 'Me' });
}
async function markSick(date, reasons, replace) {
  const id = `sick${date.replace(/-/g, '')}`; const cur = S.entries.get(id); const now = Date.now();
  const rs = replace ? reasons : Array.from(new Set([...((cur && !cur.deleted && cur.reasons) || []), ...reasons]));
  if (!rs.length && replace) { if (cur && !cur.deleted) await saveActivity({ id, deleted: true, updatedAt: now, by: S.myName || '' }); return; }
  await saveActivity({ id, createdAt: cur && cur.createdAt ? cur.createdAt : now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'sickday', reasons: rs, date, time: '', title: '', notes: '', sev: 0, src: 'parent', srcName: S.myName || 'Me' });
}
function afterSick() { renderSickStrip(); renderMedsCard(); renderBreakdownCard(); renderOutlook(); renderToday(); if (S.tab === 'history') renderHistory(); }
function openTempSheet(edit, fromHist) {
  // edit: an existing temperature entry to change or delete
  openSheet(edit ? 'Edit temperature' : 'Temperature', `<div class="field two"><div><label class="label" for="tp-v">Temperature (°C)</label><input class="input" id="tp-v" type="number" inputmode="decimal" step="0.1" min="34" max="43" placeholder="e.g. 38.2"></div><div><label class="label" for="tp-t">Time</label><input class="input" id="tp-t" type="time" value="${nowHHMM()}"></div></div>
    <p class="hint when-note" data-when hidden></p>${edit ? `<div class="field"><label class="label" for="tp-d">Date</label><input class="input" id="tp-d" type="date" max="${today()}" value="${esc(edit.date)}"></div>` : ''}
    <div class="field"><label class="label" for="tp-n">Note (optional)</label><input class="input" id="tp-n" maxlength="120" autocomplete="off" placeholder="e.g. ear thermometer, after a dose"></div>
    <button type="button" class="btn primary block" data-act="tp-save">Save</button>${edit ? '<button type="button" class="btn ghost block mt10" data-act="tp-del">Delete this temperature</button>' : ''}`, { onMount: (b) => {
    if (edit) { $('#tp-v', b).value = edit.value; $('#tp-t', b).value = edit.time; $('#tp-n', b).value = edit.notes || ''; }
    else { whenNote(b, '#tp-t'); setTimeout(() => { const v = $('#tp-v', b); if (v) v.focus(); }, 80); }
    b.onclick = async (ev) => {
      const del = ev.target.closest('[data-act="tp-del"]');
      if (edit && del) { if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Tap again to delete'; return; } await deleteActivity({ id: edit.id }); closeSheet(); afterSick(); toast(`Deleted ${edit.value}°`); if (!fromHist) openSickDay(edit.date); return; }
      if (!ev.target.closest('[data-act="tp-save"]')) return;
      const v = parseFloat($('#tp-v', b).value); if (!(v >= 34 && v <= 43)) { toast('Enter a temperature between 34 and 43 °C'); return; }
      const tv = $('#tp-t', b).value || nowHHMM(); const { date, time } = edit ? { date: $('#tp-d', b).value || edit.date, time: tv } : quickTime(tv);
      if (atMs(date, time) > Date.now() + SOON) { toast("That time hasn't happened yet. Check the date and time."); return; }
      await saveTemp(v.toFixed(1), time, $('#tp-n', b).value.trim(), date, edit); closeSheet(); afterSick(); toast(`Temperature saved${date === today() ? '' : ` for ${fmtDayShort(date)}`}`); if (edit && !fromHist) openSickDay(date); };
  } });
}
// Change when a dose was given or how much, or delete it. Works for as-needed doses and for ones on the daily plan.
// back: what to open afterwards (the sick day by default, nothing from History).
function openDoseEdit(d, fromHist, back) {
  const p = medPlans()[d.planId]; const name = (d.status === 'backup' && d.backupName) || (p ? p.name : 'Dose'); const cur = d.takenAt || d.slot; const prn = !p || isPrn(p);
  const bk = d.status === 'backup' && p ? p.backups[d.backupIdx] : null; const usual = (bk ? bk.dose : p && p.dose) || '';
  const mg = p && !bk && isIronPlan(p, fullContents) ? planIron(p, fullContents) : null;
  const after = () => { if (back) back(); else if (!fromHist && prn) openSickDay(d.date); };
  openSheet(`Edit ${name}`, `${prn ? '' : `<p class="hint">${esc(fmtDayLong(d.date))}, the ${esc(fmtTime(d.slot))} dose.</p>`}<div class="field two"><div><label class="label" for="de-t">Time given</label><input class="input" id="de-t" type="time" value="${esc(cur)}"></div><div><label class="label" for="de-a">Amount given</label><input class="input" id="de-a" maxlength="40" autocomplete="off" value="${esc(d.amount || usual)}" placeholder="e.g. 5 ml"></div></div>
    ${prn ? `<div class="field"><label class="label" for="de-d">Date</label><input class="input" id="de-d" type="date" max="${today()}" value="${esc(d.date)}"></div>` : ''}${mg ? '<p class="hint" data-fe aria-live="polite"></p>' : ''}
    <button type="button" class="btn primary block" data-act="de-save">Save</button><button type="button" class="btn ghost block mt10" data-act="de-del">${prn ? 'Delete this dose' : 'Not given after all'}</button>`, { onMount: (b) => {
    const fe = () => { const n = $('[data-fe]', b); if (n) n.textContent = `Counts as ${mgText(mg * doseShare($('#de-a', b).value, usual), false)} of iron${usual ? ` (the usual ${usual} is ${mgText(mg, false)})` : ''}.`; };
    b.oninput = fe; fe();
    b.onclick = async (ev) => {
      const del = ev.target.closest('[data-act="de-del"]');
      if (del) { if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = prn ? 'Tap again to delete' : 'Tap again to clear it'; return; } await removeDose(d.id); closeSheet(); afterSick(); toast(`${prn ? 'Deleted' : 'Cleared'} ${name} at ${fmtTime(cur)}`); after(); return; }
      if (!ev.target.closest('[data-act="de-save"]')) return;
      const t = $('#de-t', b).value; if (!t) { toast('Add the time it was given'); return; } const date = prn ? $('#de-d', b).value || d.date : d.date; const amt = ($('#de-a', b).value || '').trim().slice(0, 40);
      if (atMs(date, t) > Date.now() + SOON) { toast("That time hasn't happened yet. Check the date and time."); return; }
      const now = Date.now(); let next = { ...d, takenAt: t, amount: amt || undefined, updatedAt: now };
      if (prn && (t !== cur || date !== d.date)) {
        // The date and time are part of an as-needed dose's id, so it moves to a new entry and the old one is removed.
        const nid = doseId(d.planId, date, t); const there = S.entries.get(nid);
        if (nid !== d.id && there && !there.deleted) { toast(`There's already a dose of ${name} at ${fmtTime(t)}`); return; }
        next = { ...next, id: nid, date, slot: t, time: t, tod: todOf(t), deleted: undefined };
        if (nid !== d.id) { await saveActivity(next); await saveActivity({ id: d.id, deleted: true, updatedAt: now, by: S.myName || '' }); await linkDoseLog(d.id, null); }
      }
      await saveActivity(next); await relinkDose(next);
      closeSheet(); afterSick(); toast(`${name}: ${[t !== cur ? fmtTime(t) : '', date !== d.date ? fmtDayShort(date) : '', amt].filter(Boolean).join(' · ') || 'saved'}`); after();
    };
  } });
}
function openPrnSheet(id) {
  const p = medPlans()[id]; if (!p) return; const sel = new Set((sickMarker(today()) || {}).reasons || []);
  const st = prnStatus(p, medDoses().filter((d) => d.planId === id), Date.now());
  openSheet(`Give ${p.name}`, `${st && !st.canNow ? `<p class="hint warn-line">By the times you set, the next dose is from ${esc(whenMs(st.next))}${st.reason === 'max' ? ' (the 24-hour limit is reached)' : ''}. Check the label or with your doctor or pharmacist if unsure.</p>` : st ? `<p class="hint">Last given ${esc(whenMs(st.last))}, ${esc(agoMs(st.last))}.${st.known ? '' : ' No gap between doses is set for this one, so check the label.'}</p>` : ''}
    <div class="field two"><div><label class="label" for="pd-t">Time given</label><input class="input" id="pd-t" type="time" value="${nowHHMM()}"></div><div><label class="label" for="pd-a">Amount given</label><input class="input" id="pd-a" maxlength="40" autocomplete="off" value="${esc(p.dose || '')}" placeholder="e.g. 5 ml"></div></div>
    <p class="hint when-note" data-when hidden></p>
    <div class="field"><span class="label">What's it for? (optional)</span>${reasonChips(sel)}</div>
    <div class="field"><label class="label" for="pd-temp">Temperature now (optional)</label><input class="input" id="pd-temp" type="number" inputmode="decimal" step="0.1" min="34" max="43" placeholder="e.g. 38.4"></div>
    <div class="actions"><button type="button" class="btn primary" data-act="pd-save">Save</button><button type="button" class="btn ghost" data-act="pd-just">Just the dose</button></div>`, { onMount: (b) => {
    whenNote(b, '#pd-t');
    b.onclick = async (ev) => {
      const c = ev.target.closest('[data-rs]'); if (c) { const k = c.dataset.rs; if (sel.has(k)) sel.delete(k); else sel.add(k); c.setAttribute('aria-pressed', String(sel.has(k))); return; }
      const a = ev.target.closest('[data-act]'); if (!a) return; const { date, time: at } = quickTime($('#pd-t', b).value || nowHHMM());
      const reasons = a.dataset.act === 'pd-save' ? pickReasons(b, sel) : []; const amount = ($('#pd-a', b).value || '').trim(); const tv = parseFloat($('#pd-temp', b).value);
      await setDose(id, date, at, 'taken', { at, reasons, amount, keep: true });
      if (reasons.length) await markSick(date, reasons, false);
      if (a.dataset.act === 'pd-save' && tv >= 34 && tv <= 43) await saveTemp(tv.toFixed(1), at, `with ${p.name}`, date);
      closeSheet(); afterSick(); toast(`${p.name} logged at ${fmtTime(at)}${date === today() ? '' : ' yesterday'}`, { label: 'Undo', fn: async () => { await removeDose(doseId(id, date, at)); afterSick(); toast('Dose removed'); } });
    };
  } });
}
function openUnwellSheet() {
  const m = sickMarker(today()); const sel = new Set(((m && m.reasons) || []).filter((r) => REASONS[r])); const other = ((m && m.reasons) || []).find((r) => String(r).startsWith('o:'));
  openSheet('Unwell today', `<div class="field"><span class="label">What's going on?</span>${reasonChips(sel, other ? other.slice(2) : '')}</div>
    <div class="actions"><button type="button" class="btn primary" data-act="uw-save">Save</button><button type="button" class="btn ghost" data-act="uw-temp">Add a temperature</button></div>
    <button type="button" class="btn ghost block mt10" data-act="uw-note">Write a full health note</button>
    ${m ? '<button type="button" class="btn ghost block mt10" data-act="uw-clear">Not unwell today after all</button>' : ''}
    <p class="hint">Shows in History and Insights. Little One records; it doesn't diagnose.</p>`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const c = ev.target.closest('[data-rs]'); if (c) { const k = c.dataset.rs; if (sel.has(k)) sel.delete(k); else sel.add(k); c.setAttribute('aria-pressed', String(sel.has(k))); return; }
      const a = ev.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'uw-note') { openLogFor('health'); return; }
      if (a.dataset.act === 'uw-clear') { await markSick(today(), [], true); closeSheet(); afterSick(); return; }
      const rs = pickReasons(b, sel); await markSick(today(), rs.length ? rs : ['unsure'], true);
      if (a.dataset.act === 'uw-temp') { openTempSheet(); afterSick(); return; }
      closeSheet(); afterSick(); toast('Marked as unwell today');
    };
  } });
}
function sickDayHTML(date) {
  const reasons = Array.from(unwellDays(allE()).get(date) || []);
  const rs = tempReadings(allE()).filter((r) => r.date === date);
  const plans = medPlans(); const ds = medDoses().filter((d) => d.date === date && d.status !== 'missed' && plans[d.planId] && isPrn(plans[d.planId])).sort((a, b) => doseMs(a) - doseMs(b));
  const rows = [...rs.map((r) => { const e = S.entries.get(r.id); return { ms: r.ms, t: `${r.value}°${e && e.notes ? ` · ${e.notes}` : ''}`, id: e && e.cat === 'temp' ? r.id : '' }; }), ...ds.map((d) => ({ ms: doseMs(d), t: `${plans[d.planId].name} given${d.amount ? ` · ${d.amount}` : ''}`, did: d.id }))].sort((a, b) => a.ms - b.ms);
  const end = date === today() ? Math.max(Date.now(), ...rs.map((r) => r.ms), ...ds.map(doseMs)) : atMs(date, '23:59');
  const ids = Array.from(new Set(ds.map((d) => d.planId)));
  const marks = ds.map((d) => ({ ms: doseMs(d), gapH: plans[d.planId].gapH, letter: plans[d.planId].name.slice(0, 1).toUpperCase(), c: DOSE_COLS[ids.indexOf(d.planId) % 4] }));
  return `${reasons.length ? `<p><b>Unwell:</b> ${esc(reasons.map(reasonLabel).join(', '))}</p>` : ''}
    ${rs.length || ds.length ? `<div class="sick-box sick-box-lg"><div class="sc-head"><span class="sc-keys"><span class="sc-key"><i class="k-temp"></i>Temperature</span>${ids.map((id, i) => `<span class="sc-key"><i data-c="${DOSE_COLS[i % 4]}"></i>${esc(plans[id].name)}</span>`).join('')}</span></div>${sickChart(rs, marks, end, { height: 90 })}</div>` : ''}
    ${rows.length ? `<ul class="bd-list">${rows.map((r) => `<li>${r.id || r.did ? `<button type="button" class="sd-row" ${r.id ? `data-tedit="${esc(r.id)}"` : `data-dedit="${esc(r.did)}"`}>` : ''}<span class="bd-time">${esc(fmtTime(hmFromMs(r.ms)))}</span><span class="bd-text">${esc(r.t)}</span>${r.id || r.did ? '<span class="sd-go" aria-hidden="true">›</span></button>' : ''}</li>`).join('')}</ul>${rows.some((r) => r.id || r.did) ? '<p class="hint">Tap a reading or dose to change or delete it.</p>' : ''}` : '<p class="hint">No temperatures or doses logged for this day.</p>'}`;
}
function openSickDay(date) {
  openSheet(date === today() ? 'Sick day today' : `Sick day, ${fmtDayLong(date)}`, `${sickDayHTML(date)}${date === today() ? '<div class="actions mt10"><button type="button" class="btn primary" data-act="sd-temp">Add a temperature</button><button type="button" class="btn ghost" data-act="sd-why">What\'s going on</button></div>' : ''}`, { onMount: (b) => {
    b.onclick = (ev) => { const te = ev.target.closest('[data-tedit]'); if (te) { const e = S.entries.get(te.dataset.tedit); if (e) openTempSheet(e); return; } const de = ev.target.closest('[data-dedit]'); if (de) { const e = S.entries.get(de.dataset.dedit); if (e) openDoseEdit(e); return; } const a = ev.target.closest('[data-act]'); if (!a) return; if (a.dataset.act === 'sd-temp') openTempSheet(); else if (a.dataset.act === 'sd-why') openUnwellSheet(); };
  } });
}
function unwellInsightHTML() {
  const days = unwellDays(allE()); if (!days.size) return '';
  const from = S.insightRange === 'all' ? '0000' : addDays(today(), -(+S.insightRange - 1));
  const inR = Array.from(days.keys()).filter((d) => d >= from); if (!inR.length) return '';
  const sp = spells(inR); const cnt = new Map();
  inR.forEach((d) => days.get(d).forEach((r) => cnt.set(r, (cnt.get(r) || 0) + 1)));
  const top = Array.from(cnt.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const byMonth = new Map(); inR.forEach((d) => byMonth.set(d.slice(0, 7), (byMonth.get(d.slice(0, 7)) || 0) + 1));
  const months = Array.from(byMonth.entries()).sort().slice(-6); const mx = Math.max(...months.map((x) => x[1]));
  return `<div class="card"><h3 class="card-title">Unwell days</h3><p>${inR.length} unwell day${inR.length === 1 ? '' : 's'} in ${sp.length} spell${sp.length === 1 ? '' : 's'}${sp.length ? `, the longest ${Math.max(...sp.map((x) => x.days))} day${Math.max(...sp.map((x) => x.days)) === 1 ? '' : 's'}` : ''}.</p>
    ${months.length > 1 ? `<div class="mini-bars">${months.map(([m, n]) => `<div class="mb"><span class="mb-bar" data-w="${Math.round((n / mx) * 100)}"></span><small>${esc(new Date(m + '-15').toLocaleDateString('en-AU', { month: 'short' }))} · ${n}</small></div>`).join('')}</div>` : ''}
    ${top.length ? `<p class="hint">What it was for, as noted: ${esc(top.map(([r, n]) => `${reasonLabel(r)} ${n}`).join(', '))}.</p>` : ''}</div>`;
}
// ---------------------------------------------------------------- Updates list
async function openUpdates() {
  openSheet('Updates', '<p class="hint">Loading…</p>');
  let log = null; try { const r = await fetch('BUILDLOG.json', { cache: 'no-cache' }); log = await r.json(); } catch { /* offline */ }
  const list = log && Array.isArray(log.changelog) ? log.changelog.slice().reverse() : [];
  const b = $('#sheet-body'); if (!b) return;
  const top = `<p>This phone has version <b>${APP_VERSION}</b>.</p><button type="button" class="btn ghost block" data-upd="check">Check for a new version</button><p class="hint" data-upd-msg aria-live="polite">New versions load by themselves when you open the app.</p>`;
  b.onclick = async (ev) => {
    const c = ev.target.closest('[data-upd="check"]'); if (!c) return; const say = (t) => { const m = $('[data-upd-msg]', b); if (m) m.textContent = t; };
    setBusy(c, true, 'Checking…'); const r = await checkForUpdate();
    if (r === 'new') { say('Found a new version. Loading it now…'); for (let i = 0; i < 40 && !updateReady; i++) await new Promise((ok) => { setTimeout(ok, 500); }); if (updateReady) { loadNewVersion(); return; } }
    setBusy(c, false); say(r === 'same' ? 'You have the latest version.' : r === 'new' ? "It's still downloading. It will load next time you open the app." : "Couldn't check. Try again when you're online.");
  };
  if (!list.length) { b.innerHTML = `${top}<p class="hint">The list of updates isn't available right now. It will show next time you are online.</p>`; return; }
  const draw = (q) => { const ql = q.toLowerCase(); $('#upd-list', b).innerHTML = list.filter((x) => !ql || String(x.notes).toLowerCase().includes(ql)).map((x) => { const m = String(x.notes).match(/^(\d+\.\d+\.\d+)\s*(.*)$/s); return `<details class="upd"><summary><b>${esc(m ? m[1] : '')}</b> <small>${esc(x.date ? fmtDayLong(x.date) : '')}</small><span>${esc((m ? m[2] : x.notes).split('. ')[0].replace(/^(.{86}\S*)\s.*$/s, '$1…'))}</span></summary><p>${esc(m ? m[2] : x.notes)}</p></details>`; }).join('') || '<p class="hint">Nothing matches.</p>'; };
  b.innerHTML = `${top}<input class="input mt10" id="upd-q" type="search" placeholder="Search updates, e.g. tiles" autocomplete="off"><div id="upd-list" class="mt10"></div>`;
  draw(''); $('#upd-q', b).oninput = (e) => draw(e.target.value);
}
async function whatsNewNote() {
  const seen = await kvGet('seenVersion').catch(() => null);
  if (seen && seen !== APP_VERSION) toast(`Updated to ${APP_VERSION}`, { label: "What's new", fn: openUpdates });
  if (seen !== APP_VERSION) kvSet('seenVersion', APP_VERSION).catch(() => {});
}

// ---------------------------------------------------------------- Log tiles (each person picks their own, saved on this phone)
const CARD_RENDER = () => ({ 'timer-card': renderTimerCard, 'meds-card': renderMedsCard, 'routine-card': renderRoutineCard, 'appt-card': renderApptCard, 'ask-card': renderAskCard, 'plan-card': renderPlanCard, 'dayfeel-card': renderDayCard, 'eat-card': renderEatCard, 'with-card': renderWithCard, 'activity-card': renderActivityCard, 'screen-card': renderScreenCard, 'tally-card': renderTallyCard, 'lunch-card': renderLunchCard });
function tileDefs() {
  const d = {
    ate: { label: 'Ate', em: '🍽', card: 'eat-card', parent: true },
    sleep: { label: 'Slept', em: '🌙', cat: 'sleep' },
    played: { label: 'Played', em: '🏃', card: 'activity-card', parent: true },
    with: { label: 'With someone', em: '👥', card: 'with-card' },
    meds: { label: 'Medicines and supplements', em: '💊', card: 'meds-card', parent: true },
    mood: { label: 'Mood', em: '🙂', card: 'dayfeel-card', parent: true },
    unwell: { label: 'Unwell', em: '🤒', fn: 'unwell' },
    temp: { label: 'Temperature', em: '🌡', fn: 'temp', parent: true },
    lunch: { label: 'Lunch box', em: '🎒', card: 'lunch-card', parent: true },
    screen: { label: 'Screen time', em: '📺', card: 'screen-card', parent: true },
    taps: { label: 'Quick taps', em: '😩', card: 'tally-card', parent: true },
    timer: { label: 'Timer', em: '⏱', card: 'timer-card', parent: true },
    routine: { label: 'Bedtime routine', short: 'Routine', em: '🛁', card: 'routine-card' },
    plans: { label: 'Days ahead', em: '📅', card: 'plan-card' },
    appts: { label: 'Appointments', em: '🩺', card: 'appt-card', parent: true },
    ask: { label: 'Carer questions', short: 'Questions', em: '💬', card: 'ask-card', parent: true },
  };
  CATS.forEach((c) => { if (c.k === 'medication' || c.k === 'supplement') return; if (c.k === 'eating') return; if (c.k !== 'health' && c.k !== 'sleep') d[`cat:${c.k}`] = { label: c.label, em: c.em, cat: c.k }; });
  if (isHelper()) Object.keys(d).forEach((k) => { if (d[k].parent) delete d[k]; });
  return d;
}
// Colour groups: tiles of a kind sit together and share an icon colour.
const TILE_GROUPS = ['food', 'sleep', 'mood', 'health', 'people'];
const GROUP_OF = { ate: 'food', played: 'food', 'cat:eating': 'food', 'cat:selfcare': 'food', sleep: 'sleep', screen: 'sleep', 'cat:sleep': 'sleep', routine: 'sleep',
  mood: 'mood', taps: 'mood', 'cat:tantrum': 'mood', 'cat:behaviour': 'mood', 'cat:emotion': 'mood',
  meds: 'health', unwell: 'health', appts: 'health', 'cat:health': 'health', 'cat:medication': 'health', 'cat:supplement': 'health', 'cat:bloodtest': 'health', 'cat:growth': 'health', 'cat:appointment': 'health' };
const groupOf = (k) => GROUP_OF[k] || 'people';
const GROUP_NAME = { food: 'Food and play', sleep: 'Sleep and screens', mood: 'Feelings', health: 'Health', people: 'People and wins' };
const tilesGrouped = () => { try { return localStorage.getItem('lo-tiles-free') !== '1'; } catch { return true; } };
const orderTiles = (list) => (tilesGrouped() ? TILE_GROUPS.flatMap((g) => list.filter((k) => groupOf(k) === g)) : list);
const TILE_DEFAULT = ['ate', 'sleep', 'played', 'with', 'meds', 'mood', 'unwell', 'cat:tantrum', 'cat:behaviour', 'screen', 'cat:win'];
const TILE_DEFAULT_HELPER = ['sleep', 'with', 'routine', 'plans', 'unwell', 'cat:behaviour', 'cat:win', 'cat:tantrum'];
function chosenTiles() {
  const d = tileDefs(); let list = null;
  try { list = JSON.parse(localStorage.getItem(isHelper() ? 'lo-tiles-h' : 'lo-tiles') || 'null'); } catch { /* ignore */ }
  if (!Array.isArray(list)) list = isHelper() ? TILE_DEFAULT_HELPER : TILE_DEFAULT;
  list = Array.from(new Set(list.map((k) => (k === 'cat:eating' ? 'ate' : k)))); // Eating and Ate were the same screen; now one tile
  return list.filter((k) => d[k]).slice(0, 11);
}
function saveTiles(list) { try { localStorage.setItem(isHelper() ? 'lo-tiles-h' : 'lo-tiles', JSON.stringify(list)); } catch { /* ignore */ } }
function tileBtn(k, t) { return `<button type="button" class="tile tg-${groupOf(k)}" data-tile="${esc(k)}"><span class="tile-ic" aria-hidden="true">${t.em}</span><span>${esc(t.short || t.label)}</span></button>`; }
function renderTiles() {
  const box = $('#tiles'); if (!box) return;
  const d = tileDefs();
  const more = '<button type="button" class="tile" data-tile="more"><span class="tile-ic" aria-hidden="true">•••</span><span>More</span></button>';
  const rows = displayCfg().tiles === 'rows'; box.classList.toggle('tiles-rows', rows);
  if (rows) {
    const list = chosenTiles(); const groups = TILE_GROUPS.map((g) => [g, list.filter((k) => groupOf(k) === g)]).filter(([, ks]) => ks.length);
    box.innerHTML = groups.map(([g, ks], i) => `<div class="tile-grp"><h3 class="tile-grp-h">${esc(GROUP_NAME[g])}</h3><div class="tiles-in">${ks.map((k) => tileBtn(k, d[k])).join('')}${i === groups.length - 1 ? more : ''}</div></div>`).join('') || `<div class="tiles-in">${more}</div>`;
  } else box.innerHTML = orderTiles(chosenTiles()).map((k) => tileBtn(k, d[k])).join('') + more;
  box.onclick = (ev) => { const b = ev.target.closest('[data-tile]'); if (b) openTile(b.dataset.tile); };
}
function restoreSheetCard() {
  if (!S.sheetCard) return; const id0 = S.sheetCard; const el = document.getElementById(id0); S.sheetCard = null; if (id0 === 'meds-card') { S.medView = null; renderMedsCard(); }
  if (el) $('#card-store').appendChild(el);
  renderToday();
}
function openTile(k) {
  if (k === 'more') { openMoreTiles(); return; }
  const t = tileDefs()[k]; if (!t) return;
  if (t.cat) { openQuick(t.cat); return; }
  if (t.fn === 'unwell') { if (isHelper()) openLogFor('health'); else openUnwellSheet(); return; }
  if (t.fn === 'temp') { openTempSheet(); return; }
  if (k === 'meds' && !S.medView) { openSheet('Medicines and supplements', '<div class="tiles tiles-2"><button type="button" class="tile tg-health" data-mv="supplement"><span class="tile-ic" aria-hidden="true">🧪</span><span>Supplements</span></button><button type="button" class="tile tg-health" data-mv="medicine"><span class="tile-ic" aria-hidden="true">💊</span><span>Medicine</span></button></div>', { onMount: (b) => { b.onclick = (ev) => { const x = ev.target.closest('[data-mv]'); if (!x) return; closeSheet(); S.medView = x.dataset.mv; openTile('meds'); }; } }); return; }
  const el = document.getElementById(t.card); if (!el) return;
  const fn = CARD_RENDER()[t.card];
  const key = (el.querySelector('[data-fold]') || {}).dataset; if (key && key.fold) S.fold[key.fold] = true;
  if (fn) fn();
  const f = el.querySelector('[data-fold]'); if (f) S.fold[f.dataset.fold] = true; if (fn) fn();
  openSheet(t.label, '<div id="tile-slot"></div>');
  if (!el.innerHTML.trim()) { $('#tile-slot').innerHTML = `<p class="hint">Nothing to show here right now.${t.card === 'routine-card' && !isHelper() ? ' Add a bedtime routine in Settings.' : ''}</p>`; return; }
  $('#tile-slot').appendChild(el); S.sheetCard = t.card; $('#now-sec').hidden = !$('#now').children.length;
}
function openLogFor(cat) {
  closeSheet(); S.fromTile = true; switchTab('log'); $('#log-form').classList.add('from-tile');
  const b = $(`#log-form .cat-btn[data-cat="${cat}"]`);
  if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
}
// While typing, the bottom bar and Feedback button step aside, so they can't ride up with the keyboard
// and sit over a Save button.
function watchTyping() {
  const r = document.documentElement; let t = 0; const touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const isField = (el) => el && (el.matches('textarea, select, [contenteditable="true"]') || (el.matches('input') && !/^(button|checkbox|radio|submit|range|color|file)$/i.test(el.type)));
  const set = () => { clearTimeout(t); t = setTimeout(() => { const kb = window.visualViewport ? window.visualViewport.height < window.innerHeight * 0.8 : false; r.classList.toggle('typing', kb || (touch && isField(document.activeElement))); }, 60); };
  document.addEventListener('focusin', set); document.addEventListener('focusout', set);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', set);
}
// ---- One-tap logging. Tap a tile, tap what happened, and it's saved. A message offers Undo and Add detail.
const QUICK_CATS = new Set(['sleep', 'behaviour', 'emotion', 'tantrum', 'win', 'social', 'development', 'selfcare', 'lesson', 'school', 'other']);
const SIZED = new Set(['behaviour', 'emotion', 'tantrum']);
function quickOptions(cat) {
  if (cat === 'sleep') {
    const h = new Date().getHours();
    const o = { wake: ['☀️', 'Woke up', 'wake'], bed: ['🌙', 'Went to sleep', 'bed'], waking: ['👀', 'Night wake-up', 'waking'] };
    const order = h >= 5 && h < 12 ? ['wake', 'bed', 'waking'] : h >= 23 || h < 5 ? ['waking', 'bed', 'wake'] : ['bed', 'waking', 'wake'];
    return order.map((k) => ({ em: o[k][0], label: o[k][1], set: { sleep: o[k][2], ...(k === 'waking' ? { awake: QUICK_AWAKE } : {}) } }));
  }
  if (SIZED.has(cat)) return [['Small', 1], ['Medium', 2], ['Big', 3]].map(([l, s]) => ({ em: CAT[cat].em, label: `${l} ${CAT[cat].label.toLowerCase()}`, set: { sev: s } }));
  return [{ em: CAT[cat].em, label: `Save ${cat === 'win' ? 'a win' : CAT[cat].label.toLowerCase()}`, set: {} }];
}
function quickTime(off) {
  // Returns { date, time } for "now", "n minutes ago" or a picked clock time (a time later than now means yesterday).
  if (typeof off === 'string') { const t = off; const n = new Date(); const later = hmMin(t) > n.getHours() * 60 + n.getMinutes() + 15; return { date: later ? addDays(today(), -1) : today(), time: t }; }
  const d = new Date(Date.now() - off * 60000); return { date: ymd(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
// A line under a time box that says when the entry will land on yesterday. nightOnly: just for the hours after midnight, for
// meals, which people sometimes log a little ahead.
const lateNight = (t) => new Date().getHours() < 5 && quickTime(t).date !== today();
const landsOn = (t, nightOnly) => (!t || (nightOnly && !lateNight(t)) ? { date: today(), time: t || nowHHMM() } : quickTime(t));
function whenNote(b, sel, nightOnly) {
  const i = $(sel, b); const n = $('[data-when]', b); if (!i || !n) return;
  const draw = () => { const { date } = landsOn(i.value, nightOnly); n.hidden = date === today(); n.textContent = n.hidden ? '' : `That's later than now, so it saves as yesterday, ${fmtDayShort(date)}.`; };
  i.addEventListener('input', draw); i.addEventListener('change', draw); draw();
}
function openQuick(cat) {
  if (!QUICK_CATS.has(cat)) { openLogFor(cat); return; }
  const opts = quickOptions(cat); let when = 0;
  const title = cat === 'sleep' ? 'Sleep' : CAT[cat].label;
  const draw = () => `${cat === 'sleep' ? '' : `<input class="input" id="q-what" maxlength="160" autocomplete="off" placeholder="${esc(CAT[cat].ph)}" aria-label="What happened (optional)">`}
    <div class="q-opts">${opts.map((o, i) => `<button type="button" class="q-opt${i === 0 ? ' first' : ''}" data-q="${i}"><span class="q-em" aria-hidden="true">${o.em}</span><span><b>${esc(o.label)}</b>${i === 0 ? '<small>Tap to save</small>' : ''}</span></button>`).join('')}</div>
    <div class="q-when" role="group" aria-label="When">${[[0, 'Now'], [10, '10 min ago'], [30, '30 min ago'], ['pick', 'Pick…']].map(([v, l]) => `<button type="button" class="chip" data-qw="${v}" aria-pressed="${when === v || (v === 'pick' && typeof when === 'string')}">${l}</button>`).join('')}</div>
    <input class="input" type="time" id="q-time"${typeof when === 'string' ? '' : ' hidden'} value="${typeof when === 'string' ? when : nowHHMM()}">
    <p class="q-more"><button type="button" class="linkish" data-qfull="1">${cat === 'sleep' ? 'Nap or something else' : 'More detail'}</button></p>`;
  openSheet(title, draw(), { onMount: (b) => {
    b.onclick = async (ev) => {
      const w = ev.target.closest('[data-qw]');
      if (w) { const v = w.dataset.qw; const keep = ($('#q-what', b) || {}).value || ''; when = v === 'pick' ? ($('#q-time', b).value || nowHHMM()) : +v; b.innerHTML = draw(); if ($('#q-what', b)) $('#q-what', b).value = keep; if (v === 'pick') $('#q-time', b).focus(); return; }
      if (ev.target.closest('[data-qfull]')) { openLogFor(cat); return; }
      const q = ev.target.closest('[data-q]'); if (!q) return;
      if (typeof when === 'string') when = $('#q-time', b).value || when;
      const o = opts[+q.dataset.q]; const { date, time } = quickTime(when); const what = (($('#q-what', b) || {}).value || '').trim();
      const now = Date.now();
      const e = { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, date, tod: todForTime(time) || currentTod(), time, cat,
        src: homeSrc(), srcName: S.myName || 'Me', title: what.slice(0, 160), notes: '', sev: NO_CONCERN.has(cat) ? 1 : 0, ...o.set };
      S.entries.set(e.id, e);
      try { await putEntries([e]); } catch (err) { toast("Couldn't save on this phone: " + (err.message || err)); return; }
      scheduleSync(); closeSheet(); renderDependent();
      const label = cat === 'sleep' ? o.label : `${CAT[cat].label}${SIZED.has(cat) ? ` (${o.label.split(' ')[0].toLowerCase()})` : ''}`;
      toastSaved(`${label} · ${fmtTime(time)}${date !== today() ? ' yesterday' : ''}${cat === 'sleep' && o.set.sleep === 'wake' ? sleptLine(e) : ''}`, e.id);
    };
  } });
}
function sleptLine(wake) {
  // "· slept 11 h 5 min" when last night's bedtime is logged.
  const bed = allEntries().filter((x) => x && !x.deleted && x.cat === 'sleep' && x.sleep === 'bed' && x.time && (x.date === wake.date || x.date === addDays(wake.date, -1)))
    .map((x) => ({ x, at: Date.parse(`${x.date}T${x.time}`) })).filter((y) => y.at < Date.parse(`${wake.date}T${wake.time}`)).sort((p, q) => q.at - p.at)[0];
  if (!bed) return ''; const mins = Math.round((Date.parse(`${wake.date}T${wake.time}`) - bed.at) / 60000);
  return mins > 0 && mins < 18 * 60 ? ` · slept ${fmtDur(mins)}` : '';
}
function toastSaved(msg, id) {
  toast(msg, { label: 'Undo', fn: async () => { const prev = S.entries.get(id); if (!prev) return; const tomb = { id, deleted: true, updatedAt: Date.now(), by: S.myName || '' }; S.entries.set(id, tomb); await putEntries([tomb]); scheduleSync(); renderDependent(); toast('Removed'); } },
    { label: 'Add detail', fn: () => openEntry(id) });
}
function openMoreTiles() {
  const d = tileDefs(); const mine = new Set(chosenTiles());
  const rest = TILE_GROUPS.flatMap((g) => Object.keys(d).filter((k) => !mine.has(k) && groupOf(k) === g));
  openSheet('More', `<div class="tiles tiles-more">${rest.map((k) => tileBtn(k, d[k])).join('')}</div>
    <button type="button" class="btn ghost block mt10" data-act="tiles-edit">Choose my tiles</button>
    <p class="hint">Pick the ones you use most for the Today screen. Your partner can pick their own on their phone.</p>`);
  $('#sheet-body').onclick = (ev) => { const b = ev.target.closest('[data-tile]'); if (b) { closeSheet(); openTile(b.dataset.tile); return; } if (ev.target.closest('[data-act="tiles-edit"]')) openTileEditor(); };
}
function openTileEditor() {
  const d = tileDefs(); let list = orderTiles(chosenTiles()); let grouped = tilesGrouped();
  const draw = () => {
    if (grouped) list = TILE_GROUPS.flatMap((g) => list.filter((k) => groupOf(k) === g));
    $('#sheet-body').innerHTML = `<p class="hint">Up to 11 tiles, plus More. Use the arrows to change the order.</p>
      <ol class="tile-edit">${list.map((k, i) => `<li><span><span class="tg-dot tg-${groupOf(k)}" aria-hidden="true"></span>${d[k].em} ${esc(d[k].label)}</span><span class="act-btns"><button type="button" class="chip" data-tup="${i}" aria-label="Move up"${i ? '' : ' disabled'}>↑</button><button type="button" class="chip" data-tdown="${i}" aria-label="Move down"${i < list.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="chip" data-toff="${esc(k)}">Remove</button></span></li>`).join('')}</ol>
      <label class="check"><input type="checkbox" id="tg-keep"${grouped ? ' checked' : ''}> Keep colour groups together</label>
      <h4 class="feel-sub">Add a tile</h4><div class="chips">${TILE_GROUPS.flatMap((g) => Object.keys(d).filter((k) => !list.includes(k) && groupOf(k) === g)).map((k) => `<button type="button" class="chip tg-${groupOf(k)}" data-ton="${esc(k)}"${list.length >= 11 ? ' disabled' : ''}>${d[k].em} ${esc(d[k].label)}</button>`).join('')}</div>
      <div class="actions mt10"><button type="button" class="btn primary" data-act="tiles-save">Save</button><button type="button" class="btn ghost" data-act="tiles-reset">Back to the usual set</button></div>`;
  };
  openSheet('Choose my tiles', ''); draw();
  $('#sheet-body').onclick = (ev) => {
    if (ev.target.id === 'tg-keep') { grouped = ev.target.checked; draw(); return; }
    const b = ev.target.closest('button'); if (!b) return; const ds = b.dataset;
    if (ds.tup) { const i = +ds.tup; [list[i - 1], list[i]] = [list[i], list[i - 1]]; draw(); }
    else if (ds.tdown) { const i = +ds.tdown; [list[i + 1], list[i]] = [list[i], list[i + 1]]; draw(); }
    else if (ds.toff) { list = list.filter((x) => x !== ds.toff); draw(); }
    else if (ds.ton && list.length < 11) { list.push(ds.ton); draw(); }
    else if (ds.act === 'tiles-reset') { list = (isHelper() ? TILE_DEFAULT_HELPER : TILE_DEFAULT).slice(); draw(); }
    else if (ds.act === 'tiles-save') { try { localStorage.setItem('lo-tiles-free', grouped ? '0' : '1'); } catch { /* ignore */ } saveTiles(list); closeSheet(); renderTiles(); toast('Tiles saved on this phone'); }
  };
}

// Today: Now (only what needs you), Log tiles, the day, worth knowing. Cards not needed right now wait in a hidden store
// and open in a sheet from their tile, so nothing shows twice.
const NOW_ORDER = ['timer-card', 'lunch-card', 'meds-card', 'routine-card', 'appt-card', 'ask-card', 'plan-card'];
function nowWanted(id) {
  const el = document.getElementById(id); if (!el || !el.innerHTML.trim()) return false;
  if (id === 'timer-card') return !!(S.actRun || S.scrRun || S.careRun);
  if (id === 'meds-card') return !!(S.attn.meds || S.medsSoon);
  if (id === 'routine-card') return !!(S.attn.routine || S.rtWindow || (isHelper() && el.innerHTML.trim()));
  if (id === 'appt-card') return !!S.attn.appt;
  if (id === 'ask-card') return !!S.attn.ask;
  if (id === 'lunch-card') return !!S.lunchNow;
  if (id === 'plan-card') return isHelper();
  return false;
}
// ---- Morning and evening prompts (parents only). Morning: confirm last night from the usual pattern.
// Evening, from 6pm: a short wrap-up of how the day went, any dose not ticked, and the lunch box.
const GUESS_MIN_NIGHTS = 5; const WRAP_FROM_H = 18;
function dismissed(k) { try { return localStorage.getItem(`lo-pr-${k}`) === today(); } catch { return false; } }
function dismiss(k) { try { localStorage.setItem(`lo-pr-${k}`, today()); } catch { /* ignore */ } }
const median = (xs) => { const s = xs.slice().sort((p, q) => p - q); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mhm = (m) => { const x = ((Math.round(m / 5) * 5) % 1440 + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
function sleepEntries() { return allEntries().filter((e) => e && !e.deleted && e.cat === 'sleep' && e.time && (e.sleep === 'bed' || e.sleep === 'wake')); }
function bedFor(es, d) { // the bedtime for the night that ends on morning d
  return es.filter((e) => e.sleep === 'bed' && ((e.date === addDays(d, -1) && hmMin(e.time) >= 15 * 60) || (e.date === d && hmMin(e.time) < 5 * 60)))
    .sort((p, q) => (p.date + p.time < q.date + q.time ? 1 : -1))[0];
}
export function sleepPattern(es = sleepEntries(), t = today()) {
  const beds = []; const wakes = [];
  for (let i = 1; i <= 14; i++) {
    const d = addDays(t, -i); const w = es.filter((e) => e.sleep === 'wake' && e.date === d && hmMin(e.time) >= 4 * 60 && hmMin(e.time) < 12 * 60).sort((p, q) => (p.time < q.time ? -1 : 1))[0]; const b = bedFor(es, d);
    if (w && b) { beds.push(b.date === d ? hmMin(b.time) + 1440 : hmMin(b.time)); wakes.push(hmMin(w.time)); }
  }
  if (beds.length < GUESS_MIN_NIGHTS) return null;
  return { bed: mhm(median(beds)), wake: mhm(median(wakes)), n: beds.length };
}
function morningGuess() {
  if (isHelper()) return null; const h = new Date().getHours(); if (h < 5 || h >= 12 || dismissed('am')) return null;
  const es = sleepEntries(); const t = today();
  if (es.some((e) => e.sleep === 'wake' && e.date === t)) return null;
  const p = sleepPattern(es, t); if (!p) return null;
  if (hmMin(p.wake) > nowMin()) return null; // not their usual wake time yet
  return { p, bed: bedFor(es, t) };
}
function wrapItems() {
  if (isHelper() || new Date().getHours() < WRAP_FROM_H || dismissed('pm')) return null;
  const t = today(); const out = [];
  if (!myDayfeel(t) && !dismissed('pm-feel')) out.push({ k: 'feel' });
  const plans = Object.fromEntries(Object.entries(medPlans()).filter(([, p]) => activeOn(p, t)));
  todayRows(plans, medDoses().filter((d) => d.date === t), t, nowMin()).filter((r) => !r.status && hmMin(r.slot) <= nowMin()).slice(0, 3).forEach((r) => out.push({ k: 'dose', r }));
  const w = lunchWhen(); if (w && w.rate && !dismissed('pm-lunch')) out.push({ k: 'lunch' });
  return out.length ? out : null;
}
function renderPrompts() {
  const box = $('#prompt-card'); if (!box) return;
  S.wrapDoses = new Set(); S.wrapLunch = false;
  const g = morningGuess(); const w = !g && wrapItems();
  if (g) {
    const { p, bed } = g; const wake = hmMin(p.wake) > nowMin() ? nowHHMM() : p.wake;
    box.innerHTML = `<div class="card prompt guess"><div class="pr-top"><span aria-hidden="true">🌙</span><b>Last night</b><button type="button" class="pr-x" data-pr="am-x" aria-label="Not now">✕</button></div>
      <p>${bed ? `Asleep at <b>${esc(fmtTime(bed.time))}</b>. Woke about <b>${esc(fmtTime(wake))}</b>?` : `Asleep about <b>${esc(fmtTime(p.bed))}</b>, woke about <b>${esc(fmtTime(wake))}</b>`}<small>Based on the last ${p.n} nights</small></p>
      <div class="pr-btns"><button type="button" class="now-btn go" data-pr="am-ok">That's right</button><button type="button" class="now-btn" data-pr="am-adj">Adjust</button></div></div>`;
  } else if (w) {
    w.filter((i) => i.k === 'dose').forEach((i) => S.wrapDoses.add(`${i.r.id}|${i.r.slot}`)); S.wrapLunch = w.some((i) => i.k === 'lunch');
    const row = (i) => {
      if (i.k === 'feel') return `<div class="pr-q"><small>How was today?</small><div class="pr-feel">${DAYFEEL.map(([v, , l]) => `<button type="button" data-pr="feel|${v}">${esc(({ 1: 'Easy', 2: 'Mostly fine', 3: 'Bumpy', 4: 'Hard' })[v] || l)}</button>`).join('')}</div></div>`;
      if (i.k === 'dose') return `<div class="pr-q row"><small>${esc(i.r.plan.name)} · ${esc(fmtTime(i.r.slot))}</small><span><button type="button" class="pr-b" data-pr="dose|${esc(i.r.id)}|${i.r.slot}|taken">Given</button><button type="button" class="pr-b o" data-pr="dose|${esc(i.r.id)}|${i.r.slot}|missed">Missed</button></span></div>`;
      return '<div class="pr-q row"><small>Lunch box came home</small><span><button type="button" class="pr-b" data-pr="lunch">Rate it</button><button type="button" class="pr-b o" data-pr="lunch-x">Skip</button></span></div>';
    };
    box.innerHTML = `<div class="card prompt wrapup"><div class="pr-top"><span aria-hidden="true">✨</span><b>Wrap up today</b><small>${w.length} quick one${w.length === 1 ? '' : 's'}</small></div>${w.map(row).join('')}<button type="button" class="pr-done" data-pr="pm-x">Done for today</button></div>`;
  } else box.innerHTML = '';
  box.onclick = async (ev) => {
    const b = ev.target.closest('[data-pr]'); if (!b) return; const [k, x, y, z] = b.dataset.pr.split('|');
    if (k === 'am-x') { dismiss('am'); renderToday(); return; }
    if (k === 'am-adj') { openQuick('sleep'); return; }
    if (k === 'am-ok' && g) {
      const now = Date.now(); const list = []; const t = today(); const wake = hmMin(g.p.wake) > nowMin() ? nowHHMM() : g.p.wake;
      const mk = (date, time, sleep) => ({ id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, date, tod: todForTime(time) || currentTod(), time, cat: 'sleep', sleep, src: homeSrc(), srcName: S.myName || 'Me', title: '', notes: '', sev: 0 });
      if (!g.bed) list.push(mk(hmMin(g.p.bed) >= 15 * 60 ? addDays(t, -1) : t, g.p.bed, 'bed'));
      const we = mk(t, wake, 'wake'); list.push(we);
      list.forEach((e) => S.entries.set(e.id, e)); await putEntries(list); scheduleSync(); renderDependent();
      toast(`Last night logged${sleptLine(we)}`, { label: 'Undo', fn: async () => { const tombs = list.map((e) => ({ id: e.id, deleted: true, updatedAt: Date.now(), by: S.myName || '' })); tombs.forEach((e) => S.entries.set(e.id, e)); await putEntries(tombs); scheduleSync(); renderDependent(); toast('Removed'); } }, { label: 'Add detail', fn: () => openEntry(we.id) });
      return;
    }
    if (k === 'feel') { await setDayFeel(today(), +x); renderDependent(); toast('Saved how today went'); return; }
    if (k === 'dose') { await setDose(x, today(), y, z, { keep: true }); renderMedsCard(); renderToday(); return; }
    if (k === 'lunch') { openRateSheet(today()); return; }
    if (k === 'lunch-x') { dismiss('pm-lunch'); renderToday(); return; }
    if (k === 'pm-x') { dismiss('pm'); renderToday(); }
  };
}
// Now is a short list: one line and one button for each thing that needs you. The full card opens in a sheet.
const NOW_META = { 'timer-card': ['⏱', 'Timer running', 'Open'], 'lunch-card': ['🎒', 'Lunch box', 'Open'], 'meds-card': ['💊', 'Medicines and supplements', 'Open'], 'routine-card': ['🛁', 'Bedtime routine', 'Open'], 'appt-card': ['🩺', 'Appointments', 'Open'], 'ask-card': ['💬', 'Carer questions', 'Open'], 'plan-card': ['📅', 'Days ahead', 'Open'] };
function dueDoseRows() {
  if (isHelper()) return [];
  const t = today(); const plans = Object.fromEntries(Object.entries(medPlans()).filter(([, p]) => activeOn(p, t)));
  const nm = nowMin();
  return todayRows(plans, medDoses().filter((d) => d.date === t), t, nm).filter((r) => !r.status && (r.overdue || (hmMin(r.slot) - nm >= 0 && hmMin(r.slot) - nm <= SOON_MIN)));
}
function nowRows() {
  const rows = [];
  NOW_ORDER.forEach((id) => {
    if (S.sheetCard === id || !nowWanted(id)) return;
    const el = document.getElementById(id); const [em, t0, btn] = NOW_META[id];
    if (id === 'meds-card') {
      const due = dueDoseRows().filter((r) => !(S.wrapDoses && S.wrapDoses.has(`${r.id}|${r.slot}`)));
      if (due.length) { due.slice(0, 3).forEach((r) => rows.push({ id, em, title: r.plan.name, sub: `${r.plan.dose ? `${r.plan.dose} · ` : ''}${r.overdue ? `due ${fmtTime(r.slot)}, ${r.overdue >= 60 ? fmtDur(r.overdue) : `${r.overdue} min`} ago` : `due ${fmtTime(r.slot)} · in ${hmMin(r.slot) - nowMin()} min`}`, btn: 'Given', act: `given|${r.id}|${r.slot}`, hi: !!r.overdue })); }
      return;
    }
    const title = (($('.fold-title', el) || {}).textContent || '').trim() || t0;
    const sub = (($('.fold-sum', el) || {}).textContent || '').trim();
    let s2 = sub; if (id === 'lunch-card') { const w = lunchWhen(); if (S.wrapLunch && w && w.pack) s2 = 'Pack for tomorrow'; else if (S.wrapLunch) return; }
    rows.push({ id, em, title, sub: s2, btn: id === 'routine-card' && !/done|of/.test(sub) ? 'Start' : btn, act: `open|${id}` });
  });
  // Sunday from 4pm: a one-line recap of the week, opening Insights
  const n = new Date();
  if (!isHelper() && n.getDay() === 0 && n.getHours() >= 16 && !dismissed('week')) { const c = weekSummary(); if (c.length) rows.push({ id: 'week', em: '📈', title: 'Your week', sub: c.slice(0, 2).map((x) => `${x.label} ${x.big}`).join(' · '), btn: 'See', act: 'week|' }); }
  return rows;
}
function openCardSheet(id) {
  const el = document.getElementById(id); if (!el) return;
  const f = el.querySelector('[data-fold]'); if (f) S.fold[f.dataset.fold] = true;
  const fn = CARD_RENDER()[id]; if (fn) fn();
  const title = (($('.fold-title', el) || {}).textContent || '').trim() || NOW_META[id][1];
  openSheet(title, '<div id="tile-slot"></div>');
  $('#tile-slot').appendChild(el); S.sheetCard = id; renderToday();
}
// ---- Simple version. For a partner who'd rather not learn the whole app: their Today shows one short list of what
// you'd like logged ("Please log today"), four big buttons and History. Set from any parent's phone by the name the
// other person uses in the app; it reaches their phone through sync. Anything either of you logs ticks off by itself.
const SIMPLE_ASKS = [['sleep', 'Wake-up and bedtime', ''], ['meds', 'Medicines and supplements', 'Each one due today'], ['lunch', 'Lunch', 'On school days'], ['day', 'How the day went', 'From 4pm'], ['meals', 'Every meal', 'Breakfast, lunch and dinner'], ['with', 'Time with people', 'Who they spent time with']];
const SIMPLE_ASK_DEFAULT = { sleep: true, meds: true, lunch: true, day: true, meals: false, with: false };
const SIMPLE_BTN_DEFAULT = ['ate', 'sleep', 'mood', 'cat:other'];
export function cleanSimple(c) {
  c = c && typeof c === 'object' ? c : {};
  const seen = new Set(); const names = [];
  (Array.isArray(c.names) ? c.names : []).forEach((n) => { const v = String(n || '').trim().slice(0, 40); const k = v.toLowerCase(); if (v && !seen.has(k)) { seen.add(k); names.push(v); } });
  const asks = {}; SIMPLE_ASKS.forEach(([k]) => { asks[k] = c.asks && typeof c.asks[k] === 'boolean' ? c.asks[k] : SIMPLE_ASK_DEFAULT[k]; });
  const btns = [...new Set((Array.isArray(c.buttons) ? c.buttons : SIMPLE_BTN_DEFAULT).filter((k) => typeof k === 'string' && k && k.length < 40))].slice(0, 4);
  return { names: names.slice(0, 8), asks, buttons: btns.length ? btns : SIMPLE_BTN_DEFAULT.slice(), updatedAt: +c.updatedAt || 0 };
}
const simpleCfg = () => cleanSimple(S.profile && S.profile.simple);
async function saveSimple(c) { S.profile = { ...S.profile, simple: cleanSimple({ ...c, updatedAt: Date.now() }), updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(300); }
const sameName = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const simpleListed = () => !isHelper() && !DEMO && !!String(S.myName || '').trim() && simpleCfg().names.some((n) => sameName(n, S.myName));
const simpleOffHere = () => { try { return localStorage.getItem('lo-simple-off') === '1'; } catch { return false; } };
export const isSimple = () => !isHelper() && ((simpleListed() && !simpleOffHere()) || !!S.simplePreview);
function simpleCandidates() {
  const out = []; const add = (n) => { n = String(n || '').trim(); if (n && !sameName(n, S.myName) && !out.some((x) => sameName(x, n))) out.push(n); };
  simpleCfg().names.forEach(add);
  Object.values(S.members || {}).sort((p, q) => (q.at || 0) - (p.at || 0)).forEach((m) => add(m && m.name));
  peopleList(false).filter(([, x]) => x.role === 'parent').forEach(([, x]) => add(x.name));
  return out;
}
function simpleBtnDefs() { const d = tileDefs(); if (d.sleep) d.sleep = { ...d.sleep, label: 'Sleep' }; if (d.meds) d.meds = { ...d.meds, short: 'Meds' }; if (d['cat:other']) d['cat:other'] = { ...d['cat:other'], label: 'Note', short: 'Note', em: '📝' }; delete d.timer; delete d.taps; delete d.ask; delete d.plans; return d; }
const latest = (xs) => xs.slice().sort((p, q) => (p.time < q.time ? 1 : -1))[0];
export function simpleItems(t = today(), nm = nowMin()) {
  const c = simpleCfg(); const a = c.asks; const items = [];
  const es = allEntries().filter((e) => e && !e.deleted && e.date === t);
  const by = (e) => (e && e.by && !sameName(e.by, S.myName) ? ` · logged by ${e.by}` : '');
  const meal = (from, to) => latest(es.filter((e) => e.cat === 'eat' && e.kind === 'meal' && e.time && hmMin(e.time) >= from && hmMin(e.time) < to));
  if (a.sleep) {
    const w = latest(es.filter((e) => e.cat === 'sleep' && e.sleep === 'wake' && e.time && hmMin(e.time) < 13 * 60));
    items.push({ k: 'wake', at: 0, from: 0, em: '☀️', title: 'Woke up', sub: w ? `${fmtTime(w.time)}${by(w)}` : 'This morning', done: !!w, edit: w && w.id, btn: 'Log' });
    const b = latest(es.filter((e) => e.cat === 'sleep' && e.sleep === 'bed' && e.time && hmMin(e.time) >= 15 * 60));
    items.push({ k: 'bed', at: 19 * 60, from: 19 * 60, em: '🌙', title: 'Bedtime', sub: b ? `Asleep ${fmtTime(b.time)}${by(b)}` : 'Asleep tonight', done: !!b, edit: b && b.id, btn: 'Log' });
  }
  if (a.meds) {
    const plans = Object.fromEntries(Object.entries(medPlans()).filter(([, p]) => activeOn(p, t)));
    todayRows(plans, medDoses().filter((d) => d.date === t), t, nm).forEach((r) => {
      const sub = r.status ? (r.status === 'missed' ? 'Marked as missed' : `Given${r.dose && r.dose.takenAt ? ` ${fmtTime(r.dose.takenAt)}` : ''}${by(r.dose)}`) : `${r.plan.dose ? `${r.plan.dose} · ` : ''}${fmtTime(r.slot)}`;
      items.push({ k: `dose|${r.id}|${r.slot}`, at: hmMin(r.slot), from: hmMin(r.slot) - SOON_MIN, em: '💊', title: r.plan.name, sub, done: !!r.status, btn: 'Given' });
    });
  }
  let lunchDone = false;
  if (a.lunch) {
    const sc = schoolCfg(); const att = isSchoolDay(sc, t) ? attendDay(sc, t, attEntry) : [];
    if (isSchoolDay(sc, t) && !(att.length && att.every((r) => r.absent))) {
      const boxes = breaksOn(sc, t).map((br) => lunchEntry(t, br.id)).filter((e) => e && cleanLunchItems(e.items).length);
      if (boxes.length) { const done = boxes.every((e) => e.rated); items.push({ k: 'lunchbox', at: 15 * 60, from: 15 * 60, em: '🎒', title: 'Lunch box', sub: done ? 'Rated' : 'How much came back?', done, btn: 'Rate' }); }
      else { const m = meal(10.5 * 60, 15 * 60); items.push({ k: 'meal|Lunch|660', at: 12.5 * 60, from: 11 * 60, em: '🍽', title: 'Lunch', sub: m ? `${PORTIONS[m.portion] || 'Logged'}${by(m)}` : 'How much did they eat?', done: !!m, edit: m && m.id, btn: 'Log' }); }
      lunchDone = true;
    }
  }
  if (a.meals) {
    [['Breakfast', 0, 10.5 * 60, 7 * 60, 0], ['Lunch', 10.5 * 60, 15 * 60, 12.5 * 60, 11 * 60], ['Dinner', 15.5 * 60, 24 * 60, 17.5 * 60, 16.5 * 60]].forEach(([l, f, to, at, from]) => {
      if (l === 'Lunch' && lunchDone) return;
      const m = meal(f, to); items.push({ k: `meal|${l}|${at}`, at, from, em: '🍽', title: l, sub: m ? `${PORTIONS[m.portion] || 'Logged'}${by(m)}` : 'How much did they eat?', done: !!m, edit: m && m.id, btn: 'Log' });
    });
  }
  if (a.with) { const w = latest(es.filter((e) => e.cat === 'with')); items.push({ k: 'with', at: 15 * 60, from: 0, em: '👥', title: 'Time with people', sub: w ? `${w.who || 'Logged'}${by(w)}` : 'Who they spent time with', done: !!w, edit: w && w.id, btn: 'Log' }); }
  if (a.day) { const f = myDayfeel(t); items.push({ k: 'day', at: 16 * 60, from: 16 * 60, em: '🙂', title: 'How was the day?', sub: f && f.rating ? (DAYFEEL.find(([v]) => v === f.rating) || [])[2] || 'Logged' : 'One tap', done: !!(f && f.rating), btn: 'Log' }); }
  return items.sort((p, q) => p.at - q.at).map((i) => ({ ...i, later: !i.done && nm < i.from, sub: !i.done && nm < i.from && i.from > 0 && !i.k.startsWith('dose|') ? `From ${fmtTime(mhm(i.from))}` : i.sub }));
}
export function renderSimple() {
  const on = isSimple(); const r = document.documentElement; r.toggleAttribute('data-simple', on);
  const box = $('#simple-card'); if (!box) return;
  if (!on) { box.innerHTML = ''; return; }
  if (['insights', 'time', 'export'].includes(S.tab)) switchTab('today');
  const items = simpleItems(); const done = items.filter((i) => i.done).length; const all = items.length && done === items.length;
  const d = simpleBtnDefs(); const btns = simpleCfg().buttons.filter((k) => d[k]);
  const who = S.profile.childName || 'Their';
  const row = (i) => `<div class="sl-row${i.done ? ' done' : ''}"><span class="sl-ic" aria-hidden="true">${i.em}</span>${i.done && i.edit ? `<button type="button" class="sl-t" data-sl="edit|${esc(i.edit)}">` : '<span class="sl-t">'}<b>${esc(i.title)}</b><small>${esc(i.sub)}</small>${i.done && i.edit ? '</button>' : '</span>'}${i.done ? '<span class="sl-tick">✓ Done</span>' : `<button type="button" class="sl-btn${i.later ? ' o' : ''}" data-sl="${esc(i.k)}">${esc(i.btn)}</button>`}</div>`;
  box.innerHTML = `${S.simplePreview ? '<p class="sl-preview">Preview of the simple version. <button type="button" class="linkish" data-sl="unpreview">End preview</button></p>' : ''}
    ${!items.length ? '' : all ? `<div class="card simple-done"><span class="sd-check" aria-hidden="true">✓</span><b>All logged for today</b><small>Thanks! ${esc(S.profile.childName ? `${S.profile.childName}'s` : 'The')} day is complete.</small><button type="button" class="linkish" data-sl="hist">See today in History</button></div>`
      : `<div class="card simple-list"><div class="sl-head"><b>Please log today</b><small>${done} of ${items.length} done</small></div><div class="sl-prog" aria-hidden="true"><b></b></div>${items.map(row).join('')}</div>`}
    <p class="sl-else">${items.length ? 'Something else happened?' : `Log something for ${esc(who === 'Their' ? 'today' : who)}`}</p>
    <div class="simple-big">${btns.map((k) => `<button type="button" class="sb-btn tg-${groupOf(k)}" data-sl="tile|${esc(k)}"><span class="sb-ic" aria-hidden="true">${d[k].em}</span><span>${esc(d[k].short || d[k].label)}</span></button>`).join('')}</div>
    ${S.simplePreview ? '' : '<p class="sl-foot">Simple version · <button type="button" class="linkish" data-sl="full">Use the full app</button></p>'}`;
  const pb = $('.sl-prog b', box); if (pb) pb.style.setProperty('width', `${Math.round((done / Math.max(1, items.length)) * 100)}%`);
  box.onclick = async (ev) => {
    const b = ev.target.closest('[data-sl]'); if (!b) return; const [k, x, y] = b.dataset.sl.split('|');
    if (k === 'tile') openTile(x);
    else if (k === 'edit') openEntry(x);
    else if (k === 'wake' || k === 'bed') openSimpleTime(k);
    else if (k === 'dose') { await setDose(x, today(), y, 'taken', { keep: true }); renderMedsCard(); renderToday(); const p = medPlans()[x]; toast(`${p ? p.name : 'Dose'} given · ${fmtTime(nowHHMM())}`, { label: 'Undo', fn: async () => { await removeDose(doseId(x, today(), y)); renderMedsCard(); renderToday(); } }); }
    else if (k === 'lunchbox') openRateSheet(today());
    else if (k === 'meal') openSimpleMeal(x);
    else if (k === 'with') openWithSheet(null);
    else if (k === 'day') openSimpleDay();
    else if (k === 'hist') switchTab('history');
    else if (k === 'full') { try { localStorage.setItem('lo-simple-off', '1'); } catch { /* ignore */ } renderToday(); renderTab(); toast('Full app on this phone. To go back: Settings, then Simple version.'); }
    else if (k === 'unpreview') { S.simplePreview = false; renderToday(); renderTab(); }
  };
}
function simpleOpts(opts, hi = -1) { return `<p class="hint">Tap one. It saves straight away.</p><div class="q-opts">${opts.map(([v, l, em], i) => `<button type="button" class="q-opt${i === hi ? ' first' : ''}" data-so="${esc(String(v))}">${em ? `<span class="q-em" aria-hidden="true">${em}</span>` : ''}<span><b>${esc(l)}</b></span></button>`).join('')}</div>`; }
async function simpleSave(e) { S.entries.set(e.id, e); try { await putEntries([e]); } catch (err) { toast("Couldn't save on this phone: " + (err.message || err)); return false; } scheduleSync(); closeSheet(); renderDependent(); return true; }
const simpleEntry = (x) => { const now = Date.now(); return { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, src: homeSrc(), srcName: S.myName || 'Me', title: '', notes: '', sev: 0, ...x }; };
function openSimpleTime(kind) {
  const draw = (pick) => `${simpleOpts([[0, 'Just now'], [10, '10 minutes ago'], [30, '30 minutes ago'], ['pick', 'Pick a time']], 0)}${pick ? `<div class="field mt10"><input class="input" type="time" id="so-time" value="${nowHHMM()}"></div><div class="actions"><button type="button" class="btn primary" data-so="save">Save</button></div>` : ''}`;
  openSheet(kind === 'wake' ? 'Woke up' : 'Bedtime', draw(false), { onMount: (b) => {
    b.onclick = async (ev) => {
      const o = ev.target.closest('[data-so]'); if (!o) return; const v = o.dataset.so;
      if (v === 'pick') { b.innerHTML = draw(true); $('#so-time', b).focus(); return; }
      const { date, time } = v === 'save' ? quickTime($('#so-time', b).value || nowHHMM()) : quickTime(+v);
      const e = simpleEntry({ cat: 'sleep', sleep: kind, date, time, tod: todForTime(time) || currentTod() });
      if (await simpleSave(e)) toastSaved(`${kind === 'wake' ? 'Woke up' : 'Asleep'} · ${fmtTime(time)}${kind === 'wake' ? sleptLine(e) : ''}`, e.id);
    };
  } });
}
function openSimpleMeal(label) {
  openSheet(label, simpleOpts(Object.entries(PORTIONS).map(([k, l]) => [k, l])), { onMount: (b) => {
    b.onclick = async (ev) => {
      const o = ev.target.closest('[data-so]'); if (!o) return; const time = nowHHMM();
      const e = simpleEntry({ cat: 'eat', kind: 'meal', title: label, portion: o.dataset.so, foods: [], date: today(), time, tod: todForTime(time) || currentTod() });
      if (await simpleSave(e)) { afterDayLog(); toastSaved(`${label} · ${PORTIONS[o.dataset.so]}`, e.id); }
    };
  } });
}
function openSimpleDay() {
  openSheet('How was the day?', simpleOpts(DAYFEEL.map(([v, em, l]) => [v, l, em])), { onMount: (b) => {
    b.onclick = async (ev) => { const o = ev.target.closest('[data-so]'); if (!o) return; closeSheet(); await setDayFeel(today(), +o.dataset.so); renderDependent(); toast('Saved how today went'); };
  } });
}
function simpleFieldHTML() {
  const c = simpleCfg(); const cands = simpleCandidates(); const d = simpleBtnDefs();
  const keys = [...c.buttons.filter((k) => d[k]), ...['ate', 'sleep', 'mood', 'cat:other', 'meds', 'unwell', 'temp', 'with', 'played', 'cat:tantrum', 'cat:behaviour', 'cat:win', 'routine', 'lunch', 'screen'].filter((k) => d[k] && !c.buttons.includes(k))];
  return `<p class="hint">For anyone who'd rather not learn the whole app. Their Today shows a short list of what you'd like logged, four big buttons and History. Anything either of you logs ticks off by itself.</p>
    <h4 class="feel-sub">Who gets it</h4>
    ${cands.length ? `<div class="chips">${cands.map((n) => `<button type="button" class="chip" data-simname="${esc(n)}" aria-pressed="${c.names.some((x) => sameName(x, n))}">${esc(n)}</button>`).join('')}</div>` : ''}
    <div class="sim-add"><input class="input" id="sim-name" maxlength="40" autocomplete="off" placeholder="Their name in the app"><button type="button" class="chip" data-simadd="1">Add</button></div>
    <p class="hint">Use the name they entered on their phone. It switches on there the next time it syncs.</p>
    <h4 class="feel-sub">What I'd like logged each day</h4>
    ${SIMPLE_ASKS.map(([k, l, h]) => `<label class="check"><input type="checkbox" data-simask="${k}"${c.asks[k] ? ' checked' : ''}> <span>${esc(l)}${h ? ` <small class="muted">${esc(h)}</small>` : ''}</span></label>`).join('')}
    <h4 class="feel-sub">Big buttons <small class="muted">(up to 4)</small></h4>
    <div class="chips">${keys.map((k) => `<button type="button" class="chip" data-simbtn="${esc(k)}" aria-pressed="${c.buttons.includes(k)}">${d[k].em} ${esc(d[k].short || d[k].label)}</button>`).join('')}</div>
    <div class="act-btns mt10"><button type="button" class="chip" data-simprev="1">Preview on this phone</button></div>
    ${simpleListed() ? `<h4 class="feel-sub">This phone</h4><div class="chips"><button type="button" class="chip" data-simhere="on" aria-pressed="${!simpleOffHere()}">Simple version</button><button type="button" class="chip" data-simhere="off" aria-pressed="${simpleOffHere()}">Full app</button></div>` : ''}`;
}
async function simpleSettingsClick(ev, sec) {
  const n = ev.target.closest('[data-simname]'); const add = ev.target.closest('[data-simadd]'); const ask = ev.target.closest('[data-simask]'); const bt = ev.target.closest('[data-simbtn]'); const here = ev.target.closest('[data-simhere]'); const prev = ev.target.closest('[data-simprev]');
  if (!(n || add || ask || bt || here || prev)) return false;
  const c = simpleCfg();
  if (prev) { S.simplePreview = true; closeSheet(); switchTab('today'); renderToday(); renderTab(); window.scrollTo(0, 0); return true; }
  if (here) { try { localStorage.setItem('lo-simple-off', here.dataset.simhere === 'off' ? '1' : '0'); } catch { /* ignore */ } }
  else if (n) { const v = n.dataset.simname; c.names = c.names.some((x) => sameName(x, v)) ? c.names.filter((x) => !sameName(x, v)) : [...c.names, v]; await saveSimple(c); toast(c.names.some((x) => sameName(x, v)) ? `Simple version on for ${v}` : `Simple version off for ${v}`); }
  else if (add) { const v = ($('#sim-name', sec) || {}).value.trim(); if (!v) { toast('Type the name they use in the app.'); return true; } if (sameName(v, S.myName)) { toast("That's your name. Use Preview to try it on this phone."); return true; } if (!c.names.some((x) => sameName(x, v))) c.names.push(v); await saveSimple(c); toast(`Simple version on for ${v}`); }
  else if (ask) { c.asks[ask.dataset.simask] = !!ask.checked; await saveSimple(c); }
  else if (bt) { const k = bt.dataset.simbtn; if (c.buttons.includes(k)) { if (c.buttons.length <= 1) { toast('Keep at least one button.'); return true; } c.buttons = c.buttons.filter((x) => x !== k); } else { if (c.buttons.length >= 4) { toast('Up to 4 buttons. Turn one off first.'); return true; } c.buttons.push(k); } await saveSimple(c); }
  sec.innerHTML = simpleFieldHTML(); renderToday(); renderTab();
  return true;
}
// ---- Iron: from iron medicines and supplements (amount per dose set once on the plan) and from food (rough amounts
// per small child's serve). The daily reference is the recommended intake for their age, not a treatment dose.
const ironCfg = () => cleanIron(S.profile && S.profile.iron);
async function saveIron(c) { S.profile = { ...S.profile, iron: cleanIron({ ...ironCfg(), ...c, updatedAt: Date.now() }), updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(300); }
const ironPlans = (date = today()) => Object.entries(medPlans()).filter(([, p]) => !p.removed && isIronPlan(p, fullContents) && (!date || activeOn(p, date)));
// Until it's switched on or off by hand, iron shows while there's an iron plan (including its days off and after it ends), or
// an iron supplement or medicine has been given in the last 30 days, so it doesn't vanish when a plan is changed.
const ironInUse = () => {
  if (ironPlans('').length) return true; const from = addDays(today(), -30);
  for (const e of S.entries.values()) if (e && !e.deleted && e.date >= from && (e.cat === 'supplement' || e.cat === 'medication') && IRON_RE.test(e.med || '')) return true;
  return false;
};
export const ironOn = () => !isHelper() && (ironCfg().on === null ? ironInUse() : ironCfg().on);
function ironAgeKey() {
  const b = /^(\d{4})-(\d{2})/.exec(S.profile.childBirth || ''); if (!b) return AGE_GROUPS[S.profile.nrvAge] ? S.profile.nrvAge : '4-8';
  const n = new Date(); const yrs = (n.getFullYear() - +b[1]) + (n.getMonth() + 1 - +b[2]) / 12;
  return yrs < 4 ? '1-3' : yrs < 9 ? '4-8' : '9-13';
}
const ironRef = () => ironCfg().ref || IRON_REF[ironAgeKey()];
const ironRefText = () => (ironCfg().ref ? `${fmtNum(ironRef())} mg a day (your setting)` : `${IRON_REF[ironAgeKey()]} mg a day, the recommended intake for ${AGE_GROUPS[ironAgeKey()]}`);
const mgText = (v, est) => (v == null ? 'amount not set' : `${est ? 'about ' : ''}${fmtNum(Math.round(v * 10) / 10)} mg`);
export function ironDays(from, to) {
  const es = allEntries().filter((e) => e && !e.deleted && e.date >= from && e.date <= to); const by = new Map();
  es.forEach((e) => { if (!by.has(e.date)) by.set(e.date, []); by.get(e.date).push(e); });
  const ctx = { plans: medPlans(), foods: everyFood(foodCfg()), contentsOf: (x) => fullContents(x), countFood: ironCfg().food };
  const out = []; const t = today();
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const xs = by.get(d) || [];
    out.push(ironDay(d, { ...ctx, doses: xs.filter((e) => e.cat === 'meddose'), logs: xs.filter((e) => e.cat === 'supplement' || e.cat === 'medication'), meals: xs.filter((e) => e.cat === 'eat'), nowMin: d === t ? nowMin() : null }));
    if (out.length > 800) break;
  }
  return out;
}
// The blood test prompt: once, for a test logged after tracking started or after the last answer.
const IRON_SINCE = Date.parse('2026-12-15T12:00:00');
function ironTestToAsk() {
  const since = Math.max(ironCfg().askedAt || 0, IRON_SINCE);
  return live().filter((e) => e.cat === 'bloodtest' && (e.createdAt || 0) > since && e.date >= addDays(today(), -30) && (!Array.isArray(e.results) || !e.results.length || e.results.some((r) => /ferritin|iron|haemoglobin|hemoglobin|transferrin/i.test((r && r.name) || '')))).sort((x, y) => (x.date < y.date ? 1 : -1))[0] || null;
}
export function renderIronCard() {
  const box = $('#iron-card'); if (!box) return;
  if (!ironOn() || S.tab !== 'today') { if (!ironOn()) box.innerHTML = ''; if (!ironOn()) return; }
  const d = ironDays(today(), today())[0]; const ref = ironRef();
  const scale = Math.max(ref * 1.25, d.total * 1.05, d.prescribed * 1.05, 1);
  const bt = ironTestToAsk(); const noAmt = ironPlans().filter(([, p]) => planIron(p, fullContents) == null);
  box.innerHTML = `<div class="card iron-card" role="button" tabindex="0" data-ir="open" aria-label="Iron today: ${esc(mgText(d.total, d.foodMg > 0))}. Open iron">
    <div class="ir-head"><span class="ir-t">Iron today</span><button type="button" class="chip ir-add" data-ir="food">+ Food</button></div>
    <div class="ir-row"><span class="ir-big">${fmtNum(Math.round(d.total * 10) / 10)}<small> mg</small></span>
      <span class="ir-bar" aria-hidden="true"><i class="ir-med"></i><i class="ir-food"></i><b class="ir-ref"></b></span></div>
    <p class="ir-leg"><span class="ir-dot med"></span>Medicine ${esc(mgText(d.medMg, false))}${d.due || d.upcoming ? ` · ${d.given} of ${d.due + d.upcoming} dose${d.due + d.upcoming === 1 ? '' : 's'}` : ''} <span class="ir-dot food"></span>Food ${esc(ironCfg().food ? mgText(d.foodMg, true) : 'off')}</p>
    ${d.milk.length ? `<p class="ir-tip">${esc(`${d.milk[0].what} at ${fmtTime(mhm(d.milk[0].doseTime ? hmMin(d.milk[0].doseTime) + (d.milk[0].after ? d.milk[0].gap : -d.milk[0].gap) : 0))}, ${d.milk[0].gap} min ${d.milk[0].after ? 'after' : 'before'} the iron dose. Iron medicine is best given 2 hours apart from milk.`)}</p>` : ''}
    ${noAmt.length ? `<p class="ir-tip"><button type="button" class="linkish" data-ir="plan|${esc(noAmt[0][0])}">Add how much iron is in each ${esc(noAmt[0][1].name)} dose</button></p>` : ''}
    ${bt ? `<div class="ir-ask"><span>New blood test on ${esc(fmtDayShort(bt.date))}. Keep tracking iron?</span><span class="ir-ask-b"><button type="button" class="chip" data-ir="keep">Keep</button><button type="button" class="chip" data-ir="stop">Turn off</button></span></div>` : ''}
  </div>`;
  const pct = (v) => `${Math.min(100, (v / scale) * 100).toFixed(1)}%`;
  const m = $('.ir-med', box); const f = $('.ir-food', box); const r = $('.ir-ref', box);
  if (m) m.style.setProperty('width', pct(d.medMg || 0)); if (f) f.style.setProperty('width', pct(d.foodMg)); if (r) r.style.setProperty('left', pct(ref));
  box.onclick = async (ev) => {
    const b = ev.target.closest('[data-ir]'); if (!b) return; const [k, x] = b.dataset.ir.split('|');
    if (k === 'food') { ev.stopPropagation(); openIronFood(); }
    else if (k === 'plan') { ev.stopPropagation(); openMedSheet(x); }
    else if (k === 'keep' || k === 'stop') { ev.stopPropagation(); await saveIron({ askedAt: Date.now(), ...(k === 'stop' ? { on: false } : {}) }); renderIronCard(); toast(k === 'stop' ? 'Iron tracking off. Turn it back on in Settings, What I track.' : 'Still tracking iron'); }
    else openIronSheet();
  };
  box.onkeydown = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList.contains('iron-card')) { ev.preventDefault(); openIronSheet(); } };
}
function ironWeekHTML() {
  const days = ironDays(addDays(today(), -6), today()); const ref = ironRef();
  const top = Math.max(ref * 1.2, ...days.map((d) => d.total)) || 1;
  return `<div class="ir-week" aria-label="Iron, last 7 days">${days.map((d) => `<span class="ir-col" data-h="${(d.total / top * 100).toFixed(1)}" data-m="${d.total ? (d.medMg / d.total * 100).toFixed(1) : 0}"><span class="ir-stack"><i class="ir-food"></i><i class="ir-med"></i></span><small>${esc(DAY_NAMES[new Date(`${d.date}T12:00`).getDay()].slice(0, 2))}</small></span>`).join('')}<b class="ir-wref" data-h="${(ref / top * 100).toFixed(1)}"></b></div>`;
}
function openIronSheet() {
  const d = ironDays(today(), today())[0]; const ws = ironSummary(ironDays(addDays(today(), -6), today()));
  const row = (i) => `<${i.kind === 'food' ? `button type="button" data-irf="${esc(i.id)}"` : 'div'} class="ir-src"><span class="ir-dot ${i.kind}"></span><span class="ir-n"><b>${esc(i.kind === 'food' ? autoTitle([i.foodId], i.serves, everyFood(foodCfg())) || i.src : i.src)}</b><small>${esc([i.time ? fmtTime(i.time) : '', i.kind === 'food' ? (i.unsure ? 'not sure how much' : `ate ${(PORTIONS[i.portion] || '').toLowerCase()}`) : (i.late ? 'given late' : 'given')].filter(Boolean).join(' · '))}</small></span><span class="ir-mg">${esc(mgText(i.mg, i.kind === 'food'))}</span></${i.kind === 'food' ? 'button' : 'div'}>`;
  openSheet('Iron', `
    <div class="ir-sum"><span class="ir-big">${fmtNum(Math.round(d.total * 10) / 10)}<small> mg today</small></span><small>Reference: ${esc(ironRefText())}</small></div>
    ${d.items.length ? `<div class="card ir-list">${d.items.map(row).join('')}</div>` : '<p class="hint">Nothing with iron logged yet today.</p>'}
    ${d.upcoming ? `<p class="hint">${d.upcoming} iron dose${d.upcoming === 1 ? '' : 's'} still to come today.</p>` : ''}
    ${d.missed ? `<p class="hint">${d.missed} iron dose${d.missed === 1 ? '' : 's'} not ticked off yet.</p>` : ''}
    <div class="actions"><button type="button" class="btn primary" data-irs="food">+ Iron food</button><button type="button" class="btn ghost" data-irs="report">Iron report</button></div>
    <h4 class="eat-sub">Last 7 days</h4>${ironWeekHTML()}
    <p class="ir-leg"><span class="ir-dot med"></span>Medicine and supplements <span class="ir-dot food"></span>Food (about) <span class="ir-dash"></span>Reference</p>
    <p class="hint">Average ${esc(mgText(ws.avg, ws.foodAvg > 0))} a day${ws.due ? `, iron doses given ${ws.given} of ${ws.due}` : ''}${ws.doses && ws.withC ? `, ${ws.withC} with vitamin C` : ''}.</p>
    ${ws.missedDays.filter((d) => d < today()).length ? `<p class="hint">An iron dose wasn't ticked as given on: ${ws.missedDays.filter((d) => d < today()).map((d) => `<button type="button" class="linkish" data-irday="${d}">${esc(fmtDayShort(d))}</button>`).join(', ')}. Tap a day to fill it in.</p>` : ''}
    <p class="hint">Food amounts are rough guides for a small child's serve. A dose prescribed for low iron is usually well above the reference line, on purpose. Change iron settings in Settings, What I track.</p>`, {
    onMount: (b) => {
      $$('.ir-col', b).forEach((c) => { c.querySelector('.ir-stack').style.setProperty('height', `${c.dataset.h}%`); c.querySelector('.ir-med').style.setProperty('height', `${c.dataset.m}%`); });
      const wr = $('.ir-wref', b); if (wr) wr.style.setProperty('bottom', `calc(${wr.dataset.h}% * 0.85 + 18px)`);
      b.onclick = (ev) => {
        const f = ev.target.closest('[data-irf]'); if (f) { const e = S.entries.get(f.dataset.irf); if (e) openMealSheet(e); return; }
        const day = ev.target.closest('[data-irday]'); if (day) { openDoseDay(day.dataset.irday); return; }
        const x = ev.target.closest('[data-irs]'); if (!x) return;
        if (x.dataset.irs === 'food') openIronFood(); else { S.exp = ironPreset(); closeSheet(); switchTab('export'); }
      };
    },
  });
}
function openIronFood() {
  const foods = allFoods(foodCfg());
  const list = [...Object.keys(IRON_FOOD).filter((k) => foods[k]), ...Object.keys(foods).filter((k) => !IRON_FOOD[k] && foodIron(k, foods))].map((k) => [k, foods[k].name, foodIron(k, foods)]).sort((x, y) => y[2].mg - x[2].mg);
  let pick = ''; let por = 'unsure'; let porSet = false;
  const ports = [['little', 'A little'], ['half', 'Half'], ['most', 'Most'], ['all', 'All'], ['unsure', 'Not sure']];
  const est = () => { const f = pick && foodIron(pick, foods); return f ? f.mg * (por === 'unsure' ? 0.5 : PORTION_SHARE[por]) * countVal($('#sheet-body'), 'fo-n') : 0; };
  openSheet('Iron food', `<p class="hint">Pick what they had. Amounts are rough guides for a small child's serve.</p>
    <div class="ir-foods">${list.map(([k, n, f]) => `<button type="button" class="ir-fo" data-fo="${esc(k)}" aria-pressed="false"><span><b>${esc(n)}</b><small>${esc(f.serve)}</small></span><span class="ir-mg">about ${esc(fmtNum(f.mg))} mg</span></button>`).join('')}</div>
    ${countHTML('fo-n', 1, 'How many', 'For example ½ a slice, or 2 eggs.')}
    <div class="field"><span class="label">How much did they eat?</span><div class="chips">${ports.map(([k, l]) => `<button type="button" class="chip" data-fp="${k}" aria-pressed="${k === por}">${l}</button>`).join('')}</div><p class="hint">Not sure counts as half a serve.</p></div>
    <div class="field"><label class="label" for="fo-time">Time</label><input class="input" id="fo-time" type="time" value="${nowHHMM()}"><p class="hint when-note" data-when hidden></p></div>
    <div class="actions sticky-save"><button type="button" class="btn primary" data-act="fo-save" disabled>Choose a food</button></div>
    <p class="hint"><button type="button" class="linkish" data-act="fo-own">Add your own food with iron from its label</button></p>`, {
    onMount: (b) => {
      const sync = () => { const s = $('[data-act="fo-save"]', b); if (!s) return; s.disabled = !pick; s.textContent = pick ? `Save · about ${fmtNum(Math.round(est() * 10) / 10)} mg` : 'Choose a food'; };
      b.oncount = sync; whenNote(b, '#fo-time', true);
      b.onclick = async (ev) => {
        if (countClick(ev, b)) return;
        const fo = ev.target.closest('[data-fo]'); const fp = ev.target.closest('[data-fp]'); const a = ev.target.closest('[data-act]');
        if (fo) { pick = fo.dataset.fo; $$('[data-fo]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === fo))); const u = unitOf([pick], foods); countLabel(b, 'fo-n', u);
          if (!porSet) { por = u ? 'all' : 'unsure'; $$('[data-fp]', b).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.fp === por))); } sync(); return; }
        if (fp) { por = fp.dataset.fp; porSet = true; $$('[data-fp]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === fp))); sync(); return; }
        if (!a) return;
        if (a.dataset.act === 'fo-own') { openFoodSettings(); return; }
        if (a.dataset.act !== 'fo-save' || !pick) return;
        const { date, time } = landsOn($('#fo-time', b).value, true); const m = hmMin(time); const now = Date.now();
        const kind = (m >= 390 && m <= 570) || (m >= 690 && m <= 810) || (m >= 1020 && m <= 1170) ? 'meal' : 'snack';
        const e = { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, src: 'parent', srcName: S.myName || 'Me', sev: 0, cat: 'eat', kind, title: autoTitle([pick], countVal(b, 'fo-n'), foods).slice(0, 60), foods: [pick], serves: countVal(b, 'fo-n') !== 1 ? countVal(b, 'fo-n') : 0, portion: por === 'unsure' ? 'half' : por, unsure: por === 'unsure' ? true : undefined, notes: '', date, time, tod: todOf(time) };
        const mg = est(); // before the form goes
        await saveActivity(e); closeSheet(); afterDayLog(); renderIronCard();
        toast(`${foods[pick].name} · about ${fmtNum(Math.round(mg * 10) / 10)} mg iron`, { label: 'Undo', fn: async () => { await deleteActivity(e); afterDayLog(); renderIronCard(); } });
      };
      sync();
    },
  });
}
function ironFieldHTML() {
  const c = ironCfg(); const on = ironOn(); const ps = ironPlans('');
  return `<h3>Iron</h3><p class="hint">A daily total of iron from iron medicines, supplements and food, on Today and in reports.</p>
    <label class="toggle"><span>Track iron<small>${c.on === null ? (on ? 'On because you give or log iron' : 'Off') : ''}</small></span><span class="switch"><input type="checkbox" data-iron="on" ${on ? 'checked' : ''}><span></span></span></label>
    <label class="toggle"><span>Count iron from food<small>Rough amounts for a small child's serve</small></span><span class="switch"><input type="checkbox" data-iron="food" ${c.food ? 'checked' : ''}><span></span></span></label>
    <div class="field"><label class="label" for="ir-ref">Daily reference (mg)</label><input class="input" id="ir-ref" type="number" inputmode="decimal" min="1" max="200" step="0.5" placeholder="${IRON_REF[ironAgeKey()]}" value="${c.ref || ''}">
    <p class="hint">Leave blank for ${IRON_REF[ironAgeKey()]} mg, the recommended daily intake for ${esc(AGE_GROUPS[ironAgeKey()])} (NHMRC). That's for everyday eating, not a treatment dose. Doses prescribed for low iron are worked out by the doctor and are usually much higher.</p></div>
    ${ps.length ? `<p class="hint">Iron in each dose: ${ps.map(([id, p]) => `<button type="button" class="linkish" data-ironplan="${esc(id)}">${esc(p.name)}: ${esc(mgText(planIron(p, fullContents), false))}</button>`).join(', ')}.</p>` : ''}`;
}
async function ironSettingsClick(ev, sec) {
  const t = ev.target.closest('[data-iron]'); const pl = ev.target.closest('[data-ironplan]');
  if (pl) { openMedSheet(pl.dataset.ironplan); return true; }
  if (!t) return false;
  if (t.dataset.iron === 'on') await saveIron({ on: !!t.checked, askedAt: Date.now() }); else if (t.dataset.iron === 'food') await saveIron({ food: !!t.checked });
  sec.innerHTML = ironFieldHTML(); renderIronCard(); return true;
}
// The day ribbon under the header (Daylight look only): last night's sleep, school and care, meals, doses and the rest, on one line.
function renderRibbon() {
  const box = $('#day-ribbon'); if (!box) return;
  if (isHelper() || isSimple()) { box.innerHTML = ''; return; }
  const t = today(); const list = live(); const mm = (x) => { const [h, m] = x.split(':').map(Number); return h * 60 + m; }; const now = mm(nowHHMM());
  const nights = sleepNights(list); const last = nights.find((n) => n.wakeDate === t);
  const sleeps = nights.filter((n) => n.wakeDate === t || n.date === t).map((n) => ({ from: n.date === t ? mm(n.bed) : 0, to: n.wakeDate === t ? mm(n.wake) : 1440 }));
  const bed = list.filter((e) => e.cat === 'sleep' && e.sleep === 'bed' && e.date === t && e.time && !nights.some((n) => n.bedId === e.id)).map((e) => mm(e.time)).sort((a, b) => b - a)[0];
  if (bed != null && bed < now) sleeps.push({ from: bed, to: now });
  const rows = dayBreakdown(allEntries(), t, [...dayExtras(t), ...attendDay(schoolCfg(), t, attEntry).filter((r) => !r.absent).map((r) => ({ time: r.start, to: r.end, kind: 'with', text: '' }))])
    // Bedtime and wake-up are already the sleep block, so they don't get a dot as well.
    .filter((r) => r.cat !== 'sleep').map((r) => (r.cat ? { ...r, lane: groupOf(`cat:${r.cat}`) } : r));
  const ate = mealsOf(allEntries(), t).length;
  const line = [last ? `slept ${fmtDur(last.mins)}` : '', ate ? `ate ${ate === 1 ? 'once' : ate === 2 ? 'twice' : `${ate} times`}` : ''].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()) || 'Nothing logged yet today';
  box.innerHTML = `<button type="button" class="rb-btn" aria-label="${esc(`${line}. Open the day breakdown`)}">${ribbonSVG(ribbonParts(rows, sleeps, now))}<span class="rb-line">${esc(line)}</span></button>`;
  $('button', box).onclick = () => openDayBreakdown(t);
}
export function renderToday() {
  const panel = $('#tab-today'); if (!panel) return;
  renderRibbon(); renderSimple(); renderSickStrip(); renderIronCard(); renderLunchCard(); renderCareLine(); renderPrompts();
  const now = $('#now'); const store = $('#card-store');
  NOW_ORDER.forEach((id) => { const el = document.getElementById(id); if (!el || S.sheetCard === id) return; if (el.parentNode !== store) store.appendChild(el); });
  const rows = nowRows();
  now.innerHTML = rows.length ? `<div class="card now-list">${rows.map((r) => `<div class="now-row${r.hi ? ' hi' : ''}"><span class="now-ic" aria-hidden="true">${r.em}</span><button type="button" class="now-txt" data-nact="${r.id === 'week' ? 'week|' : `open|${r.id}`}"><b>${esc(r.title)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</button><button type="button" class="now-btn${r.act.startsWith('given') ? ' go' : ''}" data-nact="${esc(r.act)}">${esc(r.btn)}</button></div>`).join('')}</div>` : '';
  now.onclick = async (ev) => {
    const b = ev.target.closest('[data-nact]'); if (!b) return; const [k, x, y] = b.dataset.nact.split('|');
    if (k === 'open') openCardSheet(x);
    else if (k === 'week') { dismiss('week'); switchTab('insights'); }
    else if (k === 'given') { await setDose(x, today(), y, 'taken', { keep: true }); renderMedsCard(); renderToday(); const p = medPlans()[x]; toast(`${p ? p.name : 'Dose'} given · ${fmtTime(nowHHMM())}`, { label: 'Undo', fn: async () => { await removeDose(doseId(x, today(), y)); renderMedsCard(); renderToday(); } }); }
  };
  $('#now-sec').hidden = !rows.length;
  const oc = $('#outlook-card'); $('#know-sec').hidden = !(oc && oc.innerHTML.trim());
  renderTiles();
  renderSetupCard();
}
function renderSetupCard() {
  const box = $('#setup-card'); if (!box) return;
  if (isHelper() || DEMO || cardHidden('setup')) { box.innerHTML = ''; return; }
  const h = home(); const items = [];
  if (!S.profile.childName) items.push(['name', "Add your child's name and birth date", 'It tailors the guidance to their age.', 'Open settings']);
  if (!Object.values(h.routine.variants).some((v) => !v.removed)) items.push(['routine', 'Add a bedtime routine', 'A checklist anyone can follow, with notes on where things are.', 'Add']);
  if (!Object.keys(medPlans()).length) items.push(['meds', 'Add a medicine or supplement', 'Daily reminders and how it relates to the day.', 'Add']);
  if (!Object.values(h.appts).some((a) => !a.removed)) items.push(['appt', 'Add an appointment', 'With reminders and a prompt for how it went.', 'Add']);
  if (!familyMembers(false).length) items.push(['people', 'Invite a carer or family member', 'Choose what they can see.', 'Invite']);
  if (!items.length) { box.innerHTML = ''; return; }
  const i = (S.setupAt || 0) % items.length; const [k0, t0, d0, b0] = items[i];
  box.innerHTML = `<div class="card setup-card"><div class="setup-top"><span>Getting set up · ${i + 1} of ${items.length}</span><span class="setup-dots" aria-hidden="true">${items.map((_, j) => `<i${j === i ? ' class="on"' : ''}></i>`).join('')}</span></div>
    <b class="setup-t">${esc(t0)}</b><small class="setup-d">${esc(d0)}</small>
    <div class="setup-act"><button type="button" class="btn primary sm" data-setup="${k0}">${esc(b0)}</button>${items.length > 1 ? '<button type="button" class="chip" data-setup="next">Next</button>' : ''}<button type="button" class="chip" data-setup="hide">Hide</button></div></div>`;
  box.onclick = (ev) => {
    const b = ev.target.closest('[data-setup]'); if (!b) return; const k = b.dataset.setup;
    if (k === 'next') { S.setupAt = i + 1; renderSetupCard(); return; }
    if (k === 'name') openSettings(); else if (k === 'routine') openRoutineEditor(); else if (k === 'meds') openMedManage(); else if (k === 'appt') openApptSheet('', {}); else if (k === 'people') openPeople();
    else if (k === 'hide') { S.track.hide = Array.from(new Set([...S.track.hide, 'setup'])); saveTrack(); renderSetupCard(); toast('Hidden. You can bring it back in Settings, What I track.'); }
  };
}

// ---------------------------------------------------------------- bedtime routine, days ahead, appointments, carer questions
// Shared between parents (inside the profile). Carers only receive what is opted in, locked with their own key.
const home = () => cleanHome(S.profile && S.profile.home);
async function saveHome(h) { S.profile = { ...S.profile, home: cleanHome(h), updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(300); renderHomeCards(); }
const planData = () => (isHelper() && S.plan && !S.plan.empty ? S.plan : null);
const whoId = () => (isHelper() && S.fam ? S.fam.id : '');
const hmMin = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return h * 60 + m; };
const hmFromMs = (ms) => `${pad(new Date(ms).getHours())}:${pad(new Date(ms).getMinutes())}`;
function ticksFor(date) {
  const out = {};
  if (isHelper() && S.plan && Array.isArray(S.plan.ticks)) S.plan.ticks.forEach((k) => { if (k && k.date === date) out[k.stepId] = { at: k.at, skip: !!k.skip, by: k.by }; });
  S.entries.forEach((e) => { if (e && e.cat === 'tick' && !e.deleted && e.date === date) out[e.stepId] = { at: e.at, skip: !!e.skip, by: e.by }; });
  return out;
}
async function tickStep(date, step, mode, at) {
  // at: when it was actually done (ms). Defaults to now; "Change time" passes an earlier or later time.
  const id = tickId(date, step.id, whoId()); const now = Date.now(); const when = at || now; const hm = hmFromMs(when);
  if (mode === 'clear') await deleteActivity({ id });
  else await saveActivity({ id, createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'tick', stepId: step.id, at: when, skip: mode === 'skip', title: '', notes: '', sev: 0, src: 'parent', srcName: S.myName || 'Me', date, time: hm, tod: todOf(hm) });
  renderRoutineCard(); renderToday(); if (S.tab === 'insights') renderInsights(); if (S.tab === 'history') renderHistory();
  if (mode === 'done' && !at) toast(`${step.text} done ${fmtTime(hm)}`, { label: 'Change time', fn: () => openTickTime(date, step) });
}
function openTickTime(date, step, force, after) {
  const tk = ticksFor(date)[step.id]; const cur = tk ? hmFromMs(tk.at) : (step.time || nowHHMM());
  openSheet(`${step.text}: done at`, `<div class="field"><label class="label" for="tk-time">Time it was done</label><input class="input" type="time" id="tk-time" value="${cur}"></div>
    <button type="button" class="btn primary block" data-act="tk-save">Save time</button>`, { onMount: (b) => {
    b.onclick = async (ev) => {
      if (!ev.target.closest('[data-act="tk-save"]')) return; const v = $('#tk-time', b).value; if (!v) return;
      const [y, mo, d] = date.split('-').map(Number); let ms = new Date(y, mo - 1, d, +v.slice(0, 2), +v.slice(3)).getTime();
      if (hmMin(v) < 5 * 60 && hmMin(step.time) >= 12 * 60) ms += 86400000; // just after midnight belongs to the same night
      closeSheet(); await tickStep(date, step, force || (tk && tk.skip ? 'skip' : 'done'), ms); toast(`${step.text}: ${fmtTime(v)}`);
      if (after) after();
    };
  } });
}
// An earlier night's routine from History: each step's time, and a way to fix it.
function openRoutineNight(date) {
  const r = isHelper() ? (planData() && planData().routine) : home().routine; if (!r) return;
  const steps = {}; Object.values(r.variants || {}).forEach((v) => (v.steps || []).forEach((s) => { steps[s.id] = s; }));
  const v = variantFor(r, date); const list = (v && v.steps ? v.steps : []).filter((s) => steps[s.id]);
  Object.keys(ticksFor(date)).forEach((id) => { if (steps[id] && !list.some((s) => s.id === id)) list.push(steps[id]); });
  const draw = () => { const tk = ticksFor(date); return list.length ? list.map((s) => { const k = tk[s.id]; return `<div class="rn-row"><span><b>${esc(s.text)}</b><small>${k ? (k.skip ? 'Skipped' : `Done ${esc(fmtTime(hmFromMs(k.at)))}`) : 'Not ticked'}</small></span><button type="button" class="chip" data-rn="${s.id}">${k && !k.skip ? 'Change time' : 'Done at…'}</button></div>`; }).join('') : '<p class="hint">No steps for this night.</p>'; };
  openSheet(`Routine · ${fmtDayLong(date)}`, `<div id="rn-list">${draw()}</div>`, { onMount: (b) => {
    b.onclick = (ev) => { const x = ev.target.closest('[data-rn]'); if (!x || !steps[x.dataset.rn]) return; openTickTime(date, steps[x.dataset.rn], 'done', () => { if (S.tab === 'history') renderHistory(); }); };
  } });
}
// History shows each unwell day as one line: what was going on, temperatures and as-needed doses, even when
// nothing else was logged that day. Tapping it opens that sick day.
function sickAsEntries() {
  if (isHelper()) return [];
  const E = allE(); const ud = unwellDays(E); const plans = medPlans(); const out = [];
  ud.forEach((rset, date) => { const rs = Array.from(rset || []).map(reasonLabel); out.push({ id: `sk:${date}`, cat: 'health', date, time: '', tod: 'Morning', title: `Unwell${rs.length ? `: ${rs.join(', ')}` : ''}`, notes: '', sev: 0, src: 'parent', srcName: '', by: '', createdAt: atMs(date, '00:01'), updatedAt: 0, _sk: 1 }); });
  E.forEach((e) => {
    if (!e || e.deleted) return;
    if (e.cat === 'temp' && e.date) out.push({ id: `tp:${e.id}`, cat: 'health', date: e.date, time: e.time, tod: todOf(e.time || '12:00'), title: `Temperature ${e.value}°`, notes: e.notes || '', sev: 0, src: e.src || 'parent', srcName: e.srcName || '', by: e.by || '', createdAt: atMs(e.date, e.time || '12:00'), updatedAt: e.updatedAt || 0, _sk: 1 });
    if (e.cat === 'meddose' && e.status !== 'missed' && plans[e.planId] && isPrn(plans[e.planId])) { const t = e.takenAt || e.slot; out.push({ id: `ds:${e.id}`, cat: 'health', date: e.date, time: t, tod: todOf(t || '12:00'), title: `${plans[e.planId].name} given${e.amount ? ` · ${e.amount}` : ''}`, notes: (e.reasons || []).map(reasonLabel).join(', '), sev: 0, src: e.src || 'parent', srcName: e.srcName || '', by: e.by || '', createdAt: atMs(e.date, t || '12:00'), updatedAt: e.updatedAt || 0, _sk: 1 }); }
  });
  return out;
}
// History shows the usual night wake-up on each night it was counted for, so it's visible and can be changed.
function usualWakeAsEntries() {
  if (isHelper()) return []; const u = usualWake(); if (!u.periods.length) return [];
  const h = +u.time.slice(0, 2);
  return sleepNights(live()).filter((n) => n.assumed).map((n) => { const date = h < 12 ? addDays(n.date, 1) : n.date;
    return { id: `uw:${n.date}`, cat: 'sleep', sleep: 'waking', awake: String(u.awake), date, time: u.time, tod: todOf(u.time), title: 'Night wake-up (usual)', notes: `Counted as the usual wake-up, about ${u.awake} min awake. Tap to change this night.`, sev: 0, src: 'parent', srcName: '', by: '', createdAt: 0, updatedAt: 0, _uw: 1 }; });
}
function openUsualWakeNight(night) {
  const u = usualWake();
  openSheet('Usual night wake-up', `<p>Counted for the night of ${esc(fmtDayShort(night))}: a wake-up around ${esc(fmtTime(u.time))}, about ${u.awake} min awake. It's counted every night it's switched on, unless you log a wake-up near that time.</p>
    <div class="actions"><button type="button" class="btn primary" data-uwn="log">Log the actual time</button><button type="button" class="btn ghost" data-uwn="skip">Didn't happen this night</button></div>
    <p class="hint">Change the usual time or switch it off in Settings, What I track.</p>`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-uwn]'); if (!x) return;
      if (x.dataset.uwn === 'skip') { await saveUsualWake({ skip: [...u.skip, night] }); closeSheet(); renderHistory(); renderDependent(); toast(`No usual wake-up counted for ${fmtDayShort(night)}`, { label: 'Undo', fn: async () => { await saveUsualWake({ skip: usualWake().skip.filter((d) => d !== night) }); renderHistory(); renderDependent(); } }); return; }
      closeSheet(); const d = +u.time.slice(0, 2) < 12 ? addDays(night, 1) : night;
      openLogFor('sleep'); setTimeout(() => { const f = $('#log-form'); const di = $('[data-f="date"]', f); if (di) { di.value = d; di.dispatchEvent(new Event('change', { bubbles: true })); } const kb = $('[data-kind="waking"]', f); if (kb && kb.getAttribute('aria-pressed') !== 'true') kb.click(); const ti = $('[data-x="time"]', f); if (ti) { ti.value = u.time; ti.dispatchEvent(new Event('input', { bubbles: true })); } }, 60);
    };
  } });
}
async function saveUsualWake(c) { S.profile = { ...S.profile, usualWake: cleanUsualWake({ ...usualWake(), ...c, updatedAt: Date.now() }), updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(300); }
function usualWakeFieldHTML() {
  const u = usualWake(); const on = usualWakeOn(); const first = u.periods[0];
  const counted = sleepNights(live()).filter((n) => n.assumed).length;
  return `<h3>Usual night wake-up</h3><p class="hint">For a wake-up that happens most nights. It's counted on every night without you logging it, in sleep summaries, Insights and reports. Log a wake-up near that time to use the real one instead.</p>
    <label class="toggle"><span>Count it every night<small>${on ? `Since ${esc(fmtDayShort(first.from))}${counted ? `, counted on ${counted} night${counted === 1 ? '' : 's'} so far` : ''}` : u.periods.length ? `Off. Nights up to ${esc(fmtDayShort(u.periods[u.periods.length - 1].to))} keep it` : 'Off'}</small></span><span class="switch"><input type="checkbox" data-uw="on" ${on ? 'checked' : ''}><span></span></span></label>
    <div class="row2"><div class="field"><label class="label" for="uw-time">Usual time</label><input class="input" id="uw-time" type="time" data-uw="time" value="${u.time}"></div>
    <div class="field"><label class="label" for="uw-awake">Awake for (minutes)</label><input class="input" id="uw-awake" type="number" inputmode="numeric" min="0" max="240" data-uw="awake" value="${u.awake}"></div></div>
    <p class="hint">Turned on, it counts from the first day you used Little One. Turned off, the nights before stay counted. To leave out one night, tap its usual wake-up in History.</p>`;
}
async function usualWakeChange(ev, sec) {
  const t = ev.target.closest('[data-uw]'); if (!t) return false; const u = usualWake(); const k = t.dataset.uw;
  if (k === 'on') {
    const ps = u.periods.slice();
    if (t.checked) { const first = live().reduce((m, e) => (e.date && DAY_RE.test(e.date) && e.date < m ? e.date : m), today()); ps.push({ from: ps.length ? today() : first, to: '' }); }
    else if (ps.length && !ps[ps.length - 1].to) ps[ps.length - 1] = { ...ps[ps.length - 1], to: addDays(today(), -1) };
    await saveUsualWake({ periods: ps }); toast(t.checked ? 'Usual night wake-up counted every night' : 'Usual night wake-up off from tonight');
  } else if (k === 'time' && /^\d{2}:\d{2}$/.test(t.value)) await saveUsualWake({ time: t.value });
  else if (k === 'awake' && t.value !== '') await saveUsualWake({ awake: +t.value });
  else return true;
  if (k === 'on') sec.innerHTML = usualWakeFieldHTML();
  renderDependent(); return true;
}
// History shows each night's routine as one line: each step with the time it was done, or skipped.
function routineAsEntries() {
  const r = isHelper() ? (planData() && planData().routine) : home().routine; if (!r) return [];
  const steps = {}; Object.values(r.variants || {}).forEach((v) => (v.steps || []).forEach((s) => { steps[s.id] = s; }));
  const by = new Map();
  S.entries.forEach((e) => { if (e && e.cat === 'tick' && !e.deleted && e.date && steps[e.stepId]) { if (!by.has(e.date)) by.set(e.date, []); by.get(e.date).push(e); } });
  return Array.from(by.entries()).map(([date, ts]) => {
    ts.sort((p, q) => p.at - q.at); const done = ts.filter((x) => !x.skip);
    const first = hmFromMs((done[0] || ts[0]).at);
    return { id: `rt:${date}`, cat: 'sleep', date, time: first, tod: todOf(first), title: `Bedtime routine: ${done.length} done${ts.length > done.length ? `, ${ts.length - done.length} skipped` : ''}`,
      notes: ts.map((x) => `${steps[x.stepId].text} ${x.skip ? 'skipped' : fmtTime(hmFromMs(x.at))}`).join(' · '), sev: 0, src: ts[0].src, srcName: ts[0].srcName, by: ts[0].by, createdAt: ts[0].at, updatedAt: ts[ts.length - 1].updatedAt || ts[0].at, _rt: 1 };
  });
}
// Questions and notes from carers (entries of kind 'ask'), and the parents' answers (profile.home.qa).
const askEntries = () => Array.from(S.entries.values()).filter((e) => e && e.cat === 'ask' && !e.deleted && e.text);
function qaOf(id) { return isHelper() ? ((S.plan && S.plan.qa) || {})[id] : home().qa[id]; }
function openAskSheet(ref) {
  openSheet(ref.kind === 'note' ? 'Note for the parents' : 'Ask a question', `<p class="hint intro">${esc(ref.label || '')}</p>
    <div class="field"><label class="label" for="ask-text">${ref.kind === 'note' ? 'Your note' : 'Your question'}</label><textarea class="input" id="ask-text" rows="3" maxlength="300" placeholder="${ref.kind === 'note' ? 'e.g. We ran out of milk' : 'e.g. Where is the dinner?'}"></textarea></div>
    <button type="button" class="btn dark block" data-act="ask-send">Send</button>
    <p class="hint">The parents see it next time they open the app and reply here. For anything urgent, call them.</p>`, { onMount: (b) => {
    b.onclick = async (ev) => {
      if (!ev.target.closest('[data-act="ask-send"]')) return; const text = $('#ask-text', b).value.trim(); if (!text) { toast('Write a line first'); return; }
      const now = Date.now();
      await saveActivity({ id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'ask', kind: ref.kind || 'q', text: text.slice(0, 300), refKey: ref.key || '', refLabel: String(ref.label || '').slice(0, 80), title: '', notes: '', sev: 0, src: 'parent', srcName: S.myName || 'Me', date: today(), time: nowHHMM(), tod: todOf(nowHHMM()) });
      closeSheet(); toast('Sent'); renderHomeCards();
    };
  } });
}
function qaBlock(refKey) {
  if (!isHelper()) return '';
  const list = askEntries().filter((e) => e.refKey === refKey).slice(-3);
  return list.map((e) => { const a = qaOf(e.id); return `<span class="rt-qa"><small>${e.kind === 'note' ? 'Note' : 'You asked'}: ${esc(e.text)}</small>${a && a.a ? `<small class="rt-ans"><b>Answer:</b> ${esc(a.a)}</small>` : ''}</span>`; }).join('');
}

// ---- tonight's routine
export function renderRoutineCard() {
  const box = $('#routine-card'); if (!box) return;
  const routine = isHelper() ? (planData() && planData().routine) : home().routine;
  setAttn('routine', false); S.rtWindow = false;
  if (!routine || cardHidden('routine')) { box.innerHTML = ''; return; }
  const t = today(); const v = variantFor(routine, t);
  if (!v || !v.steps.length) { box.innerHTML = ''; return; }
  const now = nowHHMM(); const st = stepStatus(v.steps, ticksFor(t), now, true);
  const first = hmMin(v.steps[0].time); const last = hmMin((v.steps[v.steps.length - 1].end || v.steps[v.steps.length - 1].time));
  const inWindow = hmMin(now) >= first - 60 && hmMin(now) <= last + 90; S.rtWindow = inWindow;
  const nextOpen = st.items.find((i) => i.state === 'open');
  const sum = !nextOpen ? `All done (${st.done} of ${st.items.length})` : nextOpen.missed ? `Still to do: ${nextOpen.step.text}` : `Next: ${nextOpen.step.text} ${fmtTime(nextOpen.step.time)}`;
  const rows = st.items.map((i, ix) => {
    const s = i.step; const here = ix === st.here ? `<li class="rt-here" aria-label="Now"><span>Now ${esc(fmtTime(now))}</span></li>` : '';
    const doneTxt = i.state === 'done' && i.tick ? `Done ${fmtTime(hmFromMs(i.tick.at))}${i.tick.by && i.tick.by !== S.myName ? ` by ${esc(i.tick.by)}` : ''}` : i.state === 'skipped' ? 'Skipped' : '';
    return `${here}<li class="rt-step ${i.state}${i.missed ? ' missed' : ''}"><span class="rt-time">${esc(fmtTime(s.time))}${s.end ? `<small>to ${esc(fmtTime(s.end))}</small>` : ''}</span>
      <span class="rt-text"><b>${esc(s.text)}</b>${s.note ? `<small>${esc(s.note)}</small>` : ''}${doneTxt ? `<button type="button" class="rt-done linkish" data-rt="time|${s.id}">${doneTxt} · change</button>` : ''}${i.missed ? '<small class="rt-tag">Still to do</small>' : ''}${qaBlock(s.id)}</span>
      <span class="rt-btns">${i.state === 'open' ? `<button type="button" class="chip" data-rt="done|${s.id}">Done</button><button type="button" class="chip" data-rt="skip|${s.id}">Skip</button>` : `<button type="button" class="chip" data-rt="clear|${s.id}">Undo</button>`}${isHelper() ? `<button type="button" class="chip" data-rt="ask|${s.id}">Ask</button>` : ''}</span></li>`;
  }).join('') + (st.here >= st.items.length ? `<li class="rt-here" aria-label="Now"><span>Now ${esc(fmtTime(now))}</span></li>` : '');
  box.innerHTML = foldCard('routine', `Tonight's routine${v.name && v.name !== 'Routine' ? ` · ${v.name}` : ''}`, sum, `<ol class="rt-list">${rows}</ol>
    <div class="rt-foot">${isHelper() ? '' : '<button type="button" class="chip" data-rt="tonight|">Different routine tonight</button> <button type="button" class="chip" data-rt="edit|">Edit routines</button>'}</div>`, inWindow, 'rt-card', nextOpen && !isHelper() ? { label: 'Done', attr: `data-rt="done|${nextOpen.step.id}" aria-label="Mark ${esc(nextOpen.step.text)} done"` } : nextOpen ? { label: 'Done', attr: `data-rt="done|${nextOpen.step.id}"` } : null);
  setAttn('routine', inWindow && st.items.some((i) => i.missed));
  box.onclick = (ev) => {
    const b = ev.target.closest('[data-rt]'); if (!b) return; const [act, id] = b.dataset.rt.split('|'); const step = v.steps.find((x) => x.id === id);
    if (act === 'tonight') openTonightSheet(); else if (act === 'edit') openRoutineEditor();
    else if (act === 'time' && step) openTickTime(t, step);
    else if (act === 'ask' && step) openAskSheet({ kind: 'q', key: step.id, label: `About: ${step.text} (${fmtTime(step.time)})` });
    else if (step) tickStep(t, step, act);
  };
}
function openTonightSheet() {
  const h = home(); const t = today(); const cur = h.routine.overrides[t]; const vs = Object.values(h.routine.variants).filter((v) => !v.removed);
  openSheet('Routine tonight', `<div class="chips" data-tn>${vs.map((v) => `<button type="button" class="chip" data-tn="${v.id}" aria-pressed="${!!cur && cur.v === v.id}">${esc(v.name)}</button>`).join('')}<button type="button" class="chip" data-tn="none" aria-pressed="${!!cur && cur.v === 'none'}">No routine tonight</button><button type="button" class="chip" data-tn="" aria-pressed="${!cur}">Back to the usual</button></div>`, { onMount: (b) => {
    b.onclick = async (ev) => { const c = ev.target.closest('[data-tn]'); if (!c) return; const hh = home();
      hh.routine.overrides[t] = { v: c.dataset.tn, updatedAt: Date.now() }; closeSheet(); await saveHome(hh); };
  } });
}

// ---- editing the routines
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const daysLabel = (d) => (!d.length ? 'Usual routine' : d.length === 7 ? 'Every day' : d.map((x) => DOW[x]).join(', '));
function openRoutineEditor() {
  const h = home(); const vs = Object.values(h.routine.variants).filter((v) => !v.removed).sort((a, b) => (a.days.length ? 1 : 0) - (b.days.length ? 1 : 0));
  const t = today(); const ovs = Object.entries(h.routine.overrides).filter(([d, o]) => d >= t && o.v !== '').sort();
  const nameOf = (v) => (v === 'none' ? 'No routine' : (h.routine.variants[v] || {}).name || '?');
  openSheet('Bedtime routines', `<p class="hint intro">One usual routine, plus different ones for particular days (weekends, swimming nights). Each step has a time and an optional note, such as where things are.</p>
    ${vs.length ? `<div class="card kv-card">${vs.map((v) => `<div class="kv helper-row"><span><b>${esc(v.name)}</b><small>${esc(daysLabel(v.days))} · ${v.steps.length} step${v.steps.length === 1 ? '' : 's'}${v.carers ? ' · shared with carers' : ''}</small></span><span class="mini-links"><button type="button" data-rv="edit|${v.id}">Edit</button><button type="button" data-rv="del|${v.id}">Remove</button></span></div>`).join('')}</div>` : '<p class="hint">No routine yet.</p>'}
    <button type="button" class="btn dark block" data-rv="new|">Add a routine</button>
    <h4 class="feel-sub">A different routine on one night</h4>
    <div class="row2"><input class="input" type="date" id="ov-date" min="${t}" value="${t}" aria-label="Night"><select class="input" id="ov-v" aria-label="Routine">${vs.map((v) => `<option value="${v.id}">${esc(v.name)}</option>`).join('')}<option value="none">No routine</option></select></div>
    <button type="button" class="btn ghost block" data-rv="ov|">Set for that night</button>
    ${ovs.length ? `<div class="card kv-card">${ovs.map(([d, o]) => `<div class="kv helper-row"><span><b>${esc(fmtDayShort(d))}</b><small>${esc(nameOf(o.v))}</small></span><span class="mini-links"><button type="button" data-rv="clr|${d}">Clear</button></span></div>`).join('')}</div>` : ''}
    <div class="field"><label class="label" for="cv-days">Days ahead carers can see</label><select class="input" id="cv-days">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option value="${n}"${h.cfg.carerDays === n ? ' selected' : ''}>${n} day${n === 1 ? '' : 's'}</option>`).join('')}</select></div>`, { onMount: (b) => {
    $('#cv-days', b).onchange = async (ev) => { const hh = home(); hh.cfg = { carerDays: +ev.target.value, updatedAt: Date.now() }; await saveHome(hh); toast('Saved'); };
    b.onclick = async (ev) => {
      const c = ev.target.closest('[data-rv]'); if (!c) return; const [act, id] = c.dataset.rv.split('|'); const hh = home();
      if (act === 'new' || act === 'edit') openVariantSheet(id || '');
      else if (act === 'del') { hh.routine.variants[id] = { ...hh.routine.variants[id], removed: true, updatedAt: Date.now() }; await saveHome(hh); openRoutineEditor(); }
      else if (act === 'ov') { const d = $('#ov-date', b).value; if (!d) return; hh.routine.overrides[d] = { v: $('#ov-v', b).value, updatedAt: Date.now() }; await saveHome(hh); openRoutineEditor(); }
      else if (act === 'clr') { hh.routine.overrides[id] = { v: '', updatedAt: Date.now() }; await saveHome(hh); openRoutineEditor(); }
    };
  } });
}
function stepRowHTML(s) {
  return `<div class="rt-edit" data-srow="${esc(s.id || '')}"><div class="row2"><input class="input" type="time" data-s="time" value="${esc(s.time || '')}" aria-label="Time"><input class="input" type="time" data-s="end" value="${esc(s.end || '')}" aria-label="Ends (optional)"></div>
    <input class="input" data-s="text" maxlength="80" placeholder="e.g. Bath" value="${esc(s.text || '')}" aria-label="Step">
    <input class="input" data-s="note" maxlength="200" placeholder="Note, e.g. towels are in the blue basket" value="${esc(s.note || '')}" aria-label="Note">
    <label class="check"><input type="checkbox" data-s="parentsOnly"${s.parentsOnly ? ' checked' : ''}> Parents only</label> <button type="button" class="link-btn" data-s-del="1">Remove step</button></div>`;
}
function openVariantSheet(id) {
  const h = home(); const cur = id ? h.routine.variants[id] : null;
  const v = cur || { name: '', days: [], steps: [], carers: false };
  openSheet(cur ? 'Edit routine' : 'New routine', `
    <div class="field"><label class="label" for="rv-name">Name</label><input class="input" id="rv-name" maxlength="40" placeholder="e.g. Usual, Weekend, Swimming night" value="${esc(v.name)}"></div>
    <div class="field"><span class="label">Which days</span><div class="chips" data-rdays>${DOW.map((n, i) => `<button type="button" class="chip" data-rd="${i}" aria-pressed="${v.days.includes(i)}">${n}</button>`).join('')}</div><p class="hint">Leave all off for the usual routine on every other day.</p></div>
    <label class="check"><input type="checkbox" id="rv-carers"${v.carers ? ' checked' : ''}> Share with carers</label>
    <div class="field"><span class="label">Steps</span><div id="rv-steps">${v.steps.map(stepRowHTML).join('')}</div><button type="button" class="btn ghost block" data-rv2="add">Add a step</button></div>
    <button type="button" class="btn dark block" data-rv2="save">Save</button>`, { full: true, onMount: (b) => {
    const days = new Set(v.days);
    b.onclick = async (ev) => {
      const d = ev.target.closest('[data-rd]'); if (d) { const n = +d.dataset.rd; if (days.has(n)) days.delete(n); else days.add(n); d.setAttribute('aria-pressed', String(days.has(n))); return; }
      const del = ev.target.closest('[data-s-del]'); if (del) { del.closest('.rt-edit').remove(); return; }
      const c = ev.target.closest('[data-rv2]'); if (!c) return;
      if (c.dataset.rv2 === 'add') { const last = $$('[data-s="time"]', b).pop(); const wrap = document.createElement('div'); wrap.innerHTML = stepRowHTML({ time: '' }); $('#rv-steps', b).appendChild(wrap.firstElementChild); if (last) { /* keep order by time on save */ } return; }
      const steps = $$('.rt-edit', b).map((r) => ({ id: r.dataset.srow || '', time: $('[data-s="time"]', r).value, end: $('[data-s="end"]', r).value, text: $('[data-s="text"]', r).value, note: $('[data-s="note"]', r).value, parentsOnly: $('[data-s="parentsOnly"]', r).checked }));
      const name = $('#rv-name', b).value.trim() || 'Routine'; const hh = home(); const vid = cur ? cur.id : Sync.randomId(8);
      if (!steps.some((s) => s.time && s.text.trim())) { toast('Add at least one step with a time'); return; }
      hh.routine.variants[vid] = { id: vid, name, days: Array.from(days).sort(), steps, carers: $('#rv-carers', b).checked, removed: false, updatedAt: Date.now() };
      await saveHome(hh); toast('Saved'); openRoutineEditor();
    };
  } });
}

// ---- days ahead
const dayName = (d) => (d === today() ? 'Today' : d === addDays(today(), 1) ? 'Tomorrow' : fmtDayShort(d));
function medsOnDay(d) {
  const list = isHelper() ? ((planData() && planData().meds) || []) : Object.values(cleanPlans(S.profile.meds));
  return list.filter((p) => p && !isPrn(p) && slotsFor(p, d).length).map((p) => `${p.name}${p.dose ? ` ${p.dose}` : ''} at ${slotsFor(p, d).map(fmtTime).join(', ')}`);
}
// The lunch box lists for a day, for Days ahead: [{ name, items: [{ name, where }], note }].
function lunchPlanFor(d) {
  if (isHelper()) { const pd = planData(); const l = pd && pd.lunch && Array.isArray(pd.lunch[d]) ? pd.lunch[d] : []; return l.filter((x) => x && Array.isArray(x.items)).map((x) => ({ name: String(x.name || 'Lunch box'), items: x.items.filter((i) => i && i.name).map((i) => ({ name: String(i.name), where: String(i.where || '') })), note: String(x.note || '') })); }
  const sc = schoolCfg(); if (!sc.on) return [];
  return breaksOn(sc, d).map((b) => { const e = lunchEntry(d, b.id); const items = e ? cleanLunchItems(e.items).map((i) => ({ name: i.name, where: i.where })) : []; return items.length ? { name: b.name, items, note: e && e.note ? String(e.note).slice(0, 120) : '' } : null; }).filter(Boolean);
}
export function renderPlanCard() {
  const box = $('#plan-card'); if (!box) return;
  if (cardHidden('plan')) { box.innerHTML = ''; return; }
  const t = today(); const now = nowHHMM(); const h = home(); const pd = planData();
  if (isHelper() && !pd) { box.innerHTML = ''; return; }
  const n = isHelper() ? Math.max(1, Math.min(7, pd.span || 7)) : 7;
  const appts = isHelper() ? pd.appts.map((o) => ({ date: o.date, time: o.time, who: o.who, what: o.what, place: o.place })) : upcoming(h.appts, t, now, n - 1).map((o) => ({ date: o.date, time: o.time, who: o.appt.who, what: o.appt.what, place: o.appt.place, shared: o.appt.carers }));
  const days = isHelper() ? pd.days : h.days;
  const rows = []; let any = false;
  for (let i = 0; i < n; i++) {
    const d = addDays(t, i); const x = days[d] && !days[d].removed ? days[d] : null; const ap = appts.filter((a) => a.date === d); const md = medsOnDay(d);
    const lines = [...ap.map((a) => `<div class="pl-line">📅 <b>${esc([a.who, a.what].filter(Boolean).join(': '))}</b>${a.time ? ` ${esc(fmtTime(a.time))}` : ''}${a.place ? ` · ${esc(a.place)}` : ''}</div>`),
      ...md.map((m) => `<div class="pl-line">💊 ${esc(m)}</div>`),
      ...lunchPlanFor(d).map((l) => `<div class="pl-line">🎒 <b>${esc(l.name)}:</b> ${esc(l.items.map((i) => (i.where ? `${i.name} (${i.where})` : i.name)).join(', '))}${l.note ? ` · ${esc(l.note)}` : ''}</div>`),
      x && x.food ? `<div class="pl-line">🍽️ ${esc(x.food)}</div>` : '', x && x.where ? `<div class="pl-line">📍 ${esc(x.where)}</div>` : '', x && x.note ? `<div class="pl-line">📝 ${esc(x.note)}</div>` : ''].filter(Boolean);
    if (lines.length) any = true;
    rows.push(`<div class="pl-day"><div class="pl-head"><b>${esc(dayName(d))}</b>${isHelper() ? `<button type="button" class="link-btn" data-pl="ask|${d}">Ask</button>` : `<button type="button" class="link-btn" data-pl="edit|${d}">${x ? 'Edit' : 'Add'}${x && x.carers ? ' · carers see' : ''}</button>`}</div>${lines.join('') || '<div class="pl-line pl-none">Nothing planned</div>'}${isHelper() ? qaBlock(`day:${d}`) : ''}</div>`);
  }
  const firstAp = appts[0];
  const sum = firstAp ? `Next: ${[firstAp.who, dayName(firstAp.date)].join(', ')}` : any ? 'Food and plans noted' : (isHelper() ? 'Nothing planned' : 'Add food, places and notes');
  if (isHelper() && !any && !(pd.routine && Object.keys(pd.routine.variants || {}).length)) { box.innerHTML = ''; return; }
  box.innerHTML = foldCard('plan', isHelper() ? 'Days ahead' : 'Days ahead', sum, `${rows.join('')}<div class="rt-foot">${isHelper() ? '<button type="button" class="chip" data-pl="note|">Leave a note for the parents</button>' : '<button type="button" class="chip" data-pl="appts|">Appointments</button> <button type="button" class="chip" data-pl="routines|">Routines</button>'}</div>`, false, 'rt-card');
  box.onclick = (ev) => {
    const b = ev.target.closest('[data-pl]'); if (!b) return; const [act, d] = b.dataset.pl.split('|');
    if (act === 'edit') openDaySheet(d); else if (act === 'appts') openApptList(); else if (act === 'routines') openRoutineEditor();
    else if (act === 'ask') openAskSheet({ kind: 'q', key: `day:${d}`, label: `About ${dayName(d)}` });
    else if (act === 'note') openAskSheet({ kind: 'note', key: 'note', label: 'A general note' });
  };
}
function openDaySheet(d) {
  const h = home(); const x = h.days[d] && !h.days[d].removed ? h.days[d] : { food: '', where: '', note: '', carers: false };
  openSheet(dayName(d), `
    <div class="field"><label class="label" for="dy-food">Food</label><input class="input" id="dy-food" maxlength="300" placeholder="e.g. Pasta bake" value="${esc(x.food)}"></div>
    <div class="field"><label class="label" for="dy-where">Where to find things</label><input class="input" id="dy-where" maxlength="300" placeholder="e.g. Dinner is in the fridge, second shelf" value="${esc(x.where)}"></div>
    <div class="field"><label class="label" for="dy-note">Other notes</label><textarea class="input" id="dy-note" rows="2" maxlength="600">${esc(x.note)}</textarea></div>
    <label class="check"><input type="checkbox" id="dy-carers"${x.carers ? ' checked' : ''}> Show carers this day (and its appointments marked for carers)</label>
    <button type="button" class="btn dark block" data-act="dy-save">Save</button>${h.days[d] ? '<button type="button" class="btn ghost block" data-act="dy-clear">Clear this day</button>' : ''}`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const a = ev.target.closest('[data-act]'); if (!a) return; const hh = home();
      if (a.dataset.act === 'dy-save') hh.days[d] = { food: $('#dy-food', b).value, where: $('#dy-where', b).value, note: $('#dy-note', b).value, carers: $('#dy-carers', b).checked, removed: false, updatedAt: Date.now() };
      else if (a.dataset.act === 'dy-clear') hh.days[d] = { ...hh.days[d], food: '', where: '', note: '', carers: false, removed: true, updatedAt: Date.now() };
      else return; closeSheet(); await saveHome(hh); toast('Saved');
    };
  } });
}

// ---- appointments
const apptWho = () => Array.from(new Set(Object.values(home().appts).filter((a) => !a.removed).map((a) => a.who))).sort();
function apptLine(o) {
  const a = o.appt; return `<button type="button" class="time-row appt-row" data-ap="open|${a.id}|${o.date}"><span><b>${esc(a.who)}${a.what ? `: ${esc(a.what)}` : ''}</b><small>${esc(dayName(o.date))}${o.time ? ` · ${esc(fmtTime(o.time))}` : ''}${a.place ? ` · ${esc(a.place)}` : ''}${a.repeat !== 'none' ? ` · ${esc(REPEATS[a.repeat].toLowerCase())}` : ''}${a.carers ? ' · carers see' : ''}</small></span></button>`;
}
export function renderApptCard() {
  const box = $('#appt-card'); if (!box) return;
  setAttn('appt', false);
  if (isHelper() || cardHidden('appt')) { box.innerHTML = ''; return; }
  const h = home(); const t = today(); const now = nowHHMM();
  const ups = upcoming(h.appts, t, now, 60); const fu = followUps(h.appts, t, now); const rem = reminders(h.appts, t).filter((o) => !fu.some((f) => f.key === o.key));
  const sum = fu.length ? `How did it go? ${fu[0].appt.who}` : rem.length ? `${dayName(rem[0].date)}: ${rem[0].appt.who}${rem[0].time ? ` ${fmtTime(rem[0].time)}` : ''}` : ups.length ? `Next: ${ups[0].appt.who}, ${dayName(ups[0].date)}` : 'None coming up';
  const body = `${fu.map((o) => `<div class="appt-follow"><b>How did ${esc(o.appt.who)}${o.appt.what ? ` (${esc(o.appt.what)})` : ''} go?</b><small>${esc(dayName(o.date))}</small><div class="chips"><button type="button" class="chip" data-ap="follow|${o.appt.id}|${o.date}">Add outcome</button><button type="button" class="chip" data-ap="skipf|${o.appt.id}|${o.date}">Didn't happen</button></div></div>`).join('')}
    ${rem.map((o) => `<p class="outlook-tip"><b>${esc(dayName(o.date))}:</b> ${esc(o.appt.who)}${o.time ? ` at ${esc(fmtTime(o.time))}` : ''}${o.appt.place ? `, ${esc(o.appt.place)}` : ''}</p>`).join('')}
    ${ups.length ? `<div class="act-list">${ups.slice(0, 6).map(apptLine).join('')}</div>` : '<p class="hint">Nothing coming up.</p>'}
    ${ups.filter((o) => o.date <= addDays(t, 3)).slice(0, 2).map((o) => `<button type="button" class="btn ghost block since-btn" data-ap="since|${o.appt.id}|${o.date}">Summary for ${esc(o.appt.who)}: since the last visit</button>`).join('')}
    <div class="rt-foot"><button type="button" class="chip" data-ap="add||">Add an appointment</button> <button type="button" class="chip" data-ap="all||">All and past</button></div>`;
  box.innerHTML = foldCard('appt', 'Appointments', sum, body, fu.length > 0 || rem.length > 0, 'rt-card', fu.length ? { label: 'Add outcome', attr: `data-ap="follow|${fu[0].appt.id}|${fu[0].date}"` } : null);
  setAttn('appt', fu.length > 0 || rem.some((o) => o.date === t));
  box.onclick = (ev) => {
    const b = ev.target.closest('[data-ap]'); if (!b) return; const [act, id, d] = b.dataset.ap.split('|'); const a = home().appts[id];
    if (act === 'add') openApptSheet('', {}); else if (act === 'all') openApptList(); else if (act === 'open' && a) openApptSheet(id, { date: d });
    else if (act === 'follow' && a) openFollowUp(a, d); else if (act === 'skipf' && a) markApptDone(a, d, true);
    else if (act === 'since' && a) openSinceVisit(a, d);
  };
}
// "Since the last visit": the report, with the period set from the last visit to the same person or clinic.
function lastVisit(a, before) {
  const who = String(a.who || '').trim().toLowerCase(); const t = today(); let best = '';
  Object.values(home().appts).filter((x) => !x.removed && String(x.who || '').trim().toLowerCase() === who)
    .forEach((x) => occurrences(x, x.date, t).forEach((o) => { if (o.date < before && o.date > best && !(x.done && x.done[o.date] && x.done[o.date].skip)) best = o.date; }));
  return best;
}
function openSinceVisit(a, date) {
  const last = lastVisit(a, date); const t = today();
  const first = live().map((e) => e.date).sort()[0] || t;
  let from = last ? addDays(last, 1) : addDays(t, -89); if (from < first) from = first; if (from > t) from = t;
  S.exp = { ...defaultExport(), range: 'custom', from, to: t,
    note: last ? `For ${a.who} on ${fmtDayShort(date)}: everything since the last visit on ${fmtDayShort(last)}.` : `For ${a.who} on ${fmtDayShort(date)}. No earlier visit is recorded, so this covers ${from === first ? 'everything since you started logging' : 'the last 90 days'}.` };
  closeSheet(); switchTab('export');
}
async function markApptDone(a, d, skip) { const h = home(); const x = h.appts[a.id]; x.done = { ...x.done, [d]: { at: Date.now(), skip: !!skip } }; x.updatedAt = Date.now(); await saveHome(h); }
function openApptList() {
  const h = home(); const t = today(); const all = Object.values(h.appts).filter((a) => !a.removed);
  const past = []; all.forEach((a) => occurrences(a, a.date, t).forEach((o) => { if (o.date < t) past.push({ ...o, appt: a }); }));
  past.sort((x, y) => (x.date < y.date ? 1 : -1));
  const ups = upcoming(h.appts, t, nowHHMM(), 365);
  openSheet('Appointments', `<button type="button" class="btn dark block" data-ap="add||">Add an appointment</button>
    <h4 class="feel-sub">Coming up</h4>${ups.length ? `<div class="act-list">${ups.slice(0, 40).map(apptLine).join('')}</div>` : '<p class="hint">Nothing coming up.</p>'}
    <h4 class="feel-sub">Past</h4>${past.length ? `<div class="act-list">${past.slice(0, 60).map((o) => `<button type="button" class="time-row appt-row" data-ap="open|${o.appt.id}|${o.date}"><span><b>${esc(o.appt.who)}${o.appt.what ? `: ${esc(o.appt.what)}` : ''}</b><small>${esc(fmtDayShort(o.date))}${(o.appt.done || {})[o.date] ? ((o.appt.done[o.date].skip) ? ' · didn\'t happen' : ' · outcome noted') : ''}</small></span></button>`).join('')}</div>` : '<p class="hint">Past appointments stay here so you can look back.</p>'}`, { onMount: (b) => {
    b.onclick = (ev) => { const c = ev.target.closest('[data-ap]'); if (!c) return; const [act, id, d] = c.dataset.ap.split('|'); if (act === 'add') openApptSheet('', {}); else if (act === 'open') openApptSheet(id, { date: d }); };
  } });
}
function openApptSheet(id, preset) {
  const h = home(); const cur = id ? h.appts[id] : null;
  const a = cur || { who: preset.who || '', what: preset.what || '', place: preset.place || '', date: preset.date || today(), time: preset.time || '', len: preset.len || 30, repeat: 'none', until: '', carers: false, remind: 'on', notes: '', skip: [], done: {} };
  const opt = (v, l, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${l}</option>`;
  openSheet(cur ? 'Appointment' : 'New appointment', `
    <div class="field"><label class="label" for="ap-who">Doctor or service</label><input class="input" id="ap-who" list="ap-whos" maxlength="60" placeholder="e.g. Dr Lee, Speech therapy" value="${esc(a.who)}"><datalist id="ap-whos">${apptWho().map((w) => `<option value="${esc(w)}">`).join('')}</datalist></div>
    <div class="field"><label class="label" for="ap-what">What for (optional)</label><input class="input" id="ap-what" maxlength="80" placeholder="e.g. Iron retest" value="${esc(a.what)}"></div>
    <div class="row2"><div class="field"><label class="label" for="ap-date">Date</label><input class="input" type="date" id="ap-date" value="${esc(a.date)}"></div><div class="field"><label class="label" for="ap-time">Time</label><input class="input" type="time" id="ap-time" value="${esc(a.time)}"></div></div>
    <div class="field"><label class="label" for="ap-place">Where (optional)</label><input class="input" id="ap-place" maxlength="120" value="${esc(a.place)}"></div>
    <div class="row2"><div class="field"><label class="label" for="ap-len">Length</label><select class="input" id="ap-len">${[15, 30, 45, 60, 90, 120].map((n) => opt(n, `${n} min`, +a.len === n)).join('')}</select></div>
    <div class="field"><label class="label" for="ap-rep">Repeats</label><select class="input" id="ap-rep">${Object.entries(REPEATS).map(([k, l]) => opt(k, l, a.repeat === k)).join('')}</select></div></div>
    <div class="field"><label class="label" for="ap-until">Repeat until (optional)</label><input class="input" type="date" id="ap-until" value="${esc(a.until)}"></div>
    <div class="field"><label class="label" for="ap-rem">Reminder in the app</label><select class="input" id="ap-rem">${opt('on', 'Remind me the day before and on the day', a.remind === 'on')}${opt('off', 'No reminder', a.remind === 'off')}${opt('cal', 'It is in my calendar, no reminder needed', a.remind === 'cal')}</select></div>
    <label class="check"><input type="checkbox" id="ap-carers"${a.carers ? ' checked' : ''}> Include in the carer plan</label>
    <div class="field"><label class="label" for="ap-notes">Notes (optional)</label><textarea class="input" id="ap-notes" rows="2" maxlength="600">${esc(a.notes)}</textarea></div>
    <button type="button" class="btn dark block" data-act="ap-save">Save</button>
    ${cur ? `<button type="button" class="btn ghost block" data-act="ap-ics">Add to my calendar</button>${cur.repeat !== 'none' ? `<button type="button" class="btn ghost block" data-act="ap-skip">Skip ${esc(fmtDayShort(preset.date || cur.date))} only</button>` : ''}<button type="button" class="btn ghost block" data-act="ap-del">Delete</button>` : ''}`, { full: true, onMount: (b) => {
    b.onclick = async (ev) => {
      const c = ev.target.closest('[data-act]'); if (!c) return; const hh = home(); const aid = cur ? cur.id : Sync.randomId(8); const act = c.dataset.act;
      if (act === 'ap-save') {
        const who = $('#ap-who', b).value.trim(); const date = $('#ap-date', b).value; if (!who || !date) { toast('Add who it is with and a date'); return; }
        hh.appts[aid] = { ...(cur || {}), id: aid, who, what: $('#ap-what', b).value, place: $('#ap-place', b).value, date, time: $('#ap-time', b).value, len: +$('#ap-len', b).value, repeat: $('#ap-rep', b).value, until: $('#ap-until', b).value, carers: $('#ap-carers', b).checked, remind: $('#ap-rem', b).value, notes: $('#ap-notes', b).value, skip: (cur && cur.skip) || [], done: (cur && cur.done) || {}, removed: false, updatedAt: Date.now() };
        closeSheet(); await saveHome(hh); toast('Saved');
      } else if (act === 'ap-del') { hh.appts[aid] = { ...cur, removed: true, updatedAt: Date.now() }; closeSheet(); await saveHome(hh); toast('Deleted'); }
      else if (act === 'ap-skip') { const d = preset.date || cur.date; hh.appts[aid] = { ...cur, skip: [...(cur.skip || []), d], updatedAt: Date.now() }; closeSheet(); await saveHome(hh); toast('Skipped that one'); }
      else if (act === 'ap-ics') { const ics = apptIcs(cur, Sync.randomId(12), today()); if (!ics) return; const ok = await shareFile(new Blob([ics], { type: 'text/calendar' }), `${cur.who.replace(/[^\w]+/g, '-').slice(0, 30)}.ics`, 'text/calendar'); if (ok) toast('Open the file to add it to your calendar.'); }
    };
  } });
}
function openFollowUp(a, d) {
  openSheet(`How did ${a.who} go?`, `<p class="hint intro">${esc(fmtDayLong(d))}</p>
    <div class="field"><label class="label" for="fu-out">How it went</label><textarea class="input" id="fu-out" rows="3" maxlength="600" placeholder="e.g. All fine, results next week"></textarea></div>
    <div class="field"><label class="label" for="fu-next">Next steps (optional)</label><textarea class="input" id="fu-next" rows="2" maxlength="400" placeholder="e.g. Repeat test in 3 months"></textarea></div>
    <button type="button" class="btn dark block" data-act="fu-save">Save to the log</button><button type="button" class="btn ghost block" data-act="fu-next">Save and add the next appointment</button>`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const c = ev.target.closest('[data-act]'); if (!c) return; const out = $('#fu-out', b).value.trim(); const nx = $('#fu-next', b).value.trim();
      if (!out && !nx) { toast('Add a line first'); return; }
      const now = Date.now(); const time = a.time || nowHHMM();
      await saveActivity({ id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'health', title: `${a.who}${a.what ? `: ${a.what}` : ''}`.slice(0, 80), notes: [out && `How it went: ${out}`, nx && `Next steps: ${nx}`].filter(Boolean).join('\n'), sev: 0, src: 'parent', srcName: S.myName || 'Me', date: d, time, tod: todOf(time) });
      await markApptDone(a, d, false); closeSheet(); toast('Saved to the log');
      if (c.dataset.act === 'fu-next') openApptSheet('', { who: a.who, what: a.what, place: a.place, len: a.len, time: a.time });
    };
  } });
}

// ---- carer questions, for the parents
export function renderAskCard() {
  const box = $('#ask-card'); if (!box) return;
  setAttn('ask', false);
  if (isHelper() || cardHidden('ask')) { box.innerHTML = ''; return; }
  const h = home(); const list = askEntries().filter((e) => !(h.qa[e.id] && h.qa[e.id].resolved)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (!list.length) { box.innerHTML = ''; return; }
  const open = list.filter((e) => !(h.qa[e.id] && h.qa[e.id].a)).length;
  box.innerHTML = foldCard('ask', 'Carer questions and notes', open ? `${open} to answer` : `${list.length} noted`, `<div class="act-list">${list.slice(0, 20).map((e) => { const q = h.qa[e.id]; return `<button type="button" class="time-row" data-ask="${e.id}"><span><b>${esc(e.text)}</b><small>${esc(e.by || 'Carer')} · ${esc(e.refLabel || (e.kind === 'note' ? 'Note' : 'Question'))}${q && q.a ? ` · answered` : ''}</small></span></button>`; }).join('')}</div>`, open > 0, 'rt-card');
  setAttn('ask', open > 0);
  box.onclick = (ev) => { const b = ev.target.closest('[data-ask]'); if (b) openAnswerSheet(b.dataset.ask); };
}
function openAnswerSheet(id) {
  const e = S.entries.get(id); if (!e) return; const q = home().qa[id] || { a: '' };
  openSheet(e.kind === 'note' ? 'Note from a carer' : 'Question from a carer', `<p class="hint intro">${esc(e.by || 'Carer')} · ${esc(e.refLabel || '')}</p><p><b>${esc(e.text)}</b></p>
    <div class="field"><label class="label" for="an-text">${e.kind === 'note' ? 'Reply (optional)' : 'Your answer'}</label><textarea class="input" id="an-text" rows="3" maxlength="600">${esc(q.a)}</textarea></div>
    <button type="button" class="btn dark block" data-act="an-save">Send reply</button><button type="button" class="btn ghost block" data-act="an-done">Mark as sorted and tidy away</button>`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const c = ev.target.closest('[data-act]'); if (!c) return; const hh = home(); const text = $('#an-text', b).value.trim();
      hh.qa[id] = { a: text, by: S.myName || '', at: Date.now(), resolved: c.dataset.act === 'an-done', updatedAt: Date.now() };
      closeSheet(); await saveHome(hh); toast(c.dataset.act === 'an-done' ? 'Tidied away' : 'Reply sent');
    };
  } });
}
function renderHomeCards() { renderRoutineCard(); renderPlanCard(); renderApptCard(); renderAskCard(); renderSetupCard(); }

// What a given carer receives: only what is opted in, plus answers to their own questions and the parents' ticks.
function buildCarerPayload(helperId) {
  const t = today(); const h = home();
  const meds = Object.entries(cleanPlans(S.profile.meds)).filter(([, p]) => p.carers && !p.removed && activeOn(p, t)).map(([id, p]) => ({ ...p, id }));
  const view = carerView(h, t, nowHHMM(), meds);
  const qa = {}; S.entries.forEach((e) => { if (e && e.cat === 'ask' && !e.deleted && e.member === helperId && h.qa[e.id]) qa[e.id] = { a: h.qa[e.id].a, resolved: h.qa[e.id].resolved }; });
  const y = addDays(t, -1); const ticks = [];
  S.entries.forEach((e) => { if (e && e.cat === 'tick' && !e.deleted && !e.member && (e.date === t || e.date === y)) ticks.push({ date: e.date, stepId: e.stepId, at: e.at, skip: !!e.skip, by: e.by || '' }); });
  ticks.sort((a, b) => (a.date + a.stepId < b.date + b.stepId ? -1 : 1));
  const sc = schoolCfg(); const lunch = {};
  if (sc.on && sc.carersLunch) for (let i = 0; i < Math.min(7, view.span || 7); i++) { const d = addDays(t, i); const l = lunchPlanFor(d); if (l.length) lunch[d] = l; }
  return { ...view, qa, ticks, lunch, child: S.profile.childName || '' };
}
// How the routine is going: evenings with every step done, and bedtimes against the routine's last step.
function routineInsightHTML() {
  if (isHelper()) return ''; const h = home(); if (!Object.values(h.routine.variants).some((v) => !v.removed)) return '';
  const t = today(); const byDate = {}; for (let i = 1; i <= 7; i++) byDate[addDays(t, -i)] = ticksFor(addDays(t, -i));
  const w = routineWeek(h.routine, byDate, t);
  const nights = sleepNights(live()).filter((n) => n.date >= addDays(t, -7) && n.date < t); let onTime = 0; let counted = 0;
  nights.forEach((n) => { const v = variantFor(h.routine, n.date); if (!v || !v.steps.length) return; const target = hmMin(v.steps[v.steps.length - 1].time); const bed = hmMin(n.bed); counted++; if (bed >= 720 && bed <= target + 15) onTime++; });
  if (!w.nights && !counted) return '';
  return `<div class="card"><h3 class="card-title">Bedtime routine this week</h3>
    ${w.nights ? `<div class="kv"><span>Checklist used</span><span>${w.nights} evening${w.nights === 1 ? '' : 's'}, every step on ${w.full}</span></div>` : ''}
    ${counted ? `<div class="kv"><span>Asleep by the routine's last step</span><span>${onTime} of ${counted} night${counted === 1 ? '' : 's'}</span></div>` : ''}
    <p class="hint">Just a picture of the week. Plans change, and a late night now and then is normal.</p></div>`;
}

// ---------------------------------------------------------------- one timer card
// Active play, outdoors and screen time (synced entries) and your own care time (private to this phone) share one card.
const runElapsed = (r) => r.acc + (r.paused ? 0 : Math.max(0, Date.now() - r.resumedAt));
const hmOf = (ms) => `${pad(new Date(ms).getHours())}:${pad(new Date(ms).getMinutes())}`;
let tmTick = null;
function refreshMoves() { renderTimerCard(); renderActivityCard(); renderScreenCard(); renderOutlook(); if (S.tab === 'insights') renderInsights(); if (S.tab === 'time') renderTime(); }
async function startActTimer(kind) { const n = Date.now(); S.actRun = { kind, start: n, acc: 0, resumedAt: n, paused: false }; await kvSet('actRun', S.actRun); renderTimerCard(); }
async function startScrTimer(kind) { const n = Date.now(); S.scrRun = { kind, start: n, acc: 0, resumedAt: n, paused: false }; await kvSet('scrRun', S.scrRun); renderTimerCard(); }
async function startCareTimer(kind) { S.careRun = { start: Date.now(), kind, who: S.careWho || '' }; await kvSet('careRun', S.careRun); renderTimerCard(); if (S.tab === 'time') renderTime(); }
async function pauseRun(which) {
  const key = which === 'act' ? 'actRun' : 'scrRun'; const r = S[key]; if (!r) return;
  const n = { ...r }; if (n.paused) { n.paused = false; n.resumedAt = Date.now(); } else { n.acc = runElapsed(r); n.paused = true; }
  S[key] = n; await kvSet(key, n); renderTimerCard();
}
async function discardRun(which) {
  const key = which === 'act' ? 'actRun' : which === 'scr' ? 'scrRun' : 'careRun'; S[key] = null; await kvDel(key); toast('Discarded'); refreshMoves();
}
async function stopRun(which) {
  if (which === 'care') {
    const r = S.careRun; if (!r) return; const end = Date.now();
    const item = { id: Sync.randomId(9), start: r.start, end: Math.max(end, r.start + 1000), who: r.who || '', kind: r.kind, note: '', createdAt: end, updatedAt: end };
    S.care.push(item); S.careRun = null; await saveCare(); await kvDel('careRun'); refreshMoves();
    toast(`Saved ${careDur(careMins(item))}`, { label: 'Undo', fn: async () => { S.care = S.care.filter((x) => x.id !== item.id); await saveCare(); refreshMoves(); } });
    return;
  }
  const key = which === 'act' ? 'actRun' : 'scrRun'; const r = S[key]; if (!r) return;
  const end = Date.now(); const mins = Math.max(1, Math.round(runElapsed(r) / 60000));
  const f = { kind: r.kind, mins, date: ymd(new Date(r.start)), time: hmOf(r.start), end: hmOf(end) };
  await saveActivity(which === 'act' ? newActivity(f) : newScreen(f));
  S[key] = null; await kvDel(key); refreshMoves(); toast(`Saved ${mins} min`);
}
export function renderTimerCard() {
  const box = $('#timer-card'); if (!box) return;
  clearInterval(tmTick);
  if (isHelper() || cardHidden('timer')) { box.innerHTML = ''; return; }
  const a = S.actRun; const sc = S.scrRun; const c = S.careRun;
  const clockBtns = (p, r, paused) => `<span class="act-btns"><button type="button" class="chip" data-act="${p}-discard">Discard</button>${paused ? `<button type="button" class="chip" data-act="${p}-pause">${r.paused ? 'Resume' : 'Pause'}</button>` : ''}<button type="button" class="chip" aria-pressed="true" data-act="${p}-stop">Stop and save</button></span>`;
  let rows = '';
  if (a) rows += `<div class="act-timer"><span><b>${ACT_KINDS[a.kind].em} ${ACT_KINDS[a.kind].label}</b> <span data-act-elapsed>${clock(runElapsed(a))}</span>${a.paused ? ' <small>(paused)</small>' : ''}</span>${clockBtns('act', a, true)}</div>`;
  if (sc) { const tg = actTargets(); const note = screenNote(tg, screenCounted(screenEntries(), today()) + (sc.kind !== 'call' ? runElapsed(sc) / 60000 : 0));
    rows += `<div class="act-timer"><span><b>${SCR_KINDS[sc.kind].em} ${SCR_KINDS[sc.kind].label}</b> <span data-scr-elapsed>${clock(runElapsed(sc))}</span>${sc.paused ? ' <small>(paused)</small>' : ''}</span>${clockBtns('scr', sc, true)}</div>
      <p class="outlook-tip scr-note" data-scr-note${note ? '' : ' hidden'}>${esc(note)}</p>`; }
  if (c) rows += `<div class="act-timer"><span><b>${CARE_KIND[c.kind].em} ${CARE_KIND[c.kind].label}</b> <span data-tcare-elapsed>${clock(Date.now() - c.start)}</span> <small>(private)</small></span>${clockBtns('tcare', c, false)}</div>`;
  const all3 = a && sc && c;
  box.innerHTML = `<div class="card timer-one${rows ? '' : ' bare'}">${rows}${all3 ? '' : `<button type="button" class="btn ${rows ? 'ghost' : 'dark'} block" data-act="timer-pick">${rows ? '+ Another timer' : 'Start a timer'}</button>`}</div>`;
  if (a || sc || c) tmTick = setInterval(() => {
    const ea = $('[data-act-elapsed]'); if (ea && S.actRun) ea.textContent = clock(runElapsed(S.actRun));
    const es = $('[data-scr-elapsed]'); if (es && S.scrRun) { es.textContent = clock(runElapsed(S.scrRun)); const n = $('[data-scr-note]'); if (n) { const msg = screenNote(actTargets(), screenCounted(screenEntries(), today()) + (S.scrRun.kind !== 'call' ? runElapsed(S.scrRun) / 60000 : 0)); n.textContent = msg; n.hidden = !msg; } }
    const ec = $('[data-tcare-elapsed]'); if (ec && S.careRun) ec.textContent = clock(Date.now() - S.careRun.start);
  }, 1000);
  box.onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset.act || '';
    if (d === 'timer-pick') openTimerPicker();
    else if (d === 'act-pause') pauseRun('act'); else if (d === 'scr-pause') pauseRun('scr');
    else if (d === 'act-stop') stopRun('act'); else if (d === 'scr-stop') stopRun('scr'); else if (d === 'tcare-stop') stopRun('care');
    else if (d === 'act-discard') discardRun('act'); else if (d === 'scr-discard') discardRun('scr'); else if (d === 'tcare-discard') discardRun('care');
  };
}
function openTimerPicker() {
  const who = whoOptions();
  const g1 = S.actRun ? '' : `<h4 class="feel-sub">Your child's day</h4><div class="chips">${Object.entries(ACT_KINDS).map(([k, v]) => `<button type="button" class="chip" data-acttimer="${k}">▶ ${v.em} ${v.label}</button>`).join('')}</div>`;
  const g2 = S.scrRun ? '' : `<h4 class="feel-sub">Screen time</h4><div class="chips">${Object.entries(SCR_KINDS).map(([k, v]) => `<button type="button" class="chip" data-scrtimer="${k}">▶ ${v.em} ${v.label}</button>`).join('')}</div><p class="hint">Pause when there's a break you expect them to come back from.</p>`;
  const g3 = S.careRun ? '' : `<h4 class="feel-sub">Your care time</h4><p class="hint">Private to this phone. Your partner and family can't see it.</p>${who.length > 1 ? `<div class="chips" data-pwhos>${whoChips(S.careWho, 'data-pwho')}</div>` : ''}<div class="chips mt10">${CARE_KINDS.map(([k, em, l]) => `<button type="button" class="chip" data-caretimer="${k}">▶ ${em} ${l}</button>`).join('')}</div>`;
  openSheet('Start a timer', `${g1}${g2}${g3}`, { onMount: (b) => {
    b.onclick = async (ev) => {
      const t = ev.target.closest('button'); if (!t) return;
      if (t.dataset.pwho !== undefined) { S.careWho = t.dataset.pwho; $$('[data-pwho]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === t))); return; }
      if (t.dataset.acttimer) { closeSheet(); await startActTimer(t.dataset.acttimer); }
      else if (t.dataset.scrtimer) { closeSheet(); await startScrTimer(t.dataset.scrtimer); }
      else if (t.dataset.caretimer) { closeSheet(); await startCareTimer(t.dataset.caretimer); }
    };
  } });
}
function openActivitySheet(item, kind0, pickDay, pram0) {
  const pramWas = item ? pramMins(item) : 0;
  let kind = item ? item.kind : kind0 || 'outdoors'; const who = whoChoices();
  let wi = Math.max(0, item ? who.findIndex((x) => x.name === item.srcName) : 0);
  openSheet(item ? 'Edit activity' : 'Add activity', `
    <div class="field"><span class="label">What</span><div class="chips" data-akinds>${Object.entries(ACT_KINDS).map(([k, v]) => `<button type="button" class="chip" data-ak="${k}" aria-pressed="${kind === k}"><span aria-hidden="true">${v.em}</span>${v.label}</button>`).join('')}</div></div>
    <div class="row2 field"><div><label class="label" for="ac-date">Date</label><input class="input" type="date" id="ac-date" max="${today()}" value="${esc(item ? item.date : today())}"></div>
      <div><label class="label" for="ac-mins">Minutes</label><input class="input" type="number" inputmode="numeric" min="1" max="720" id="ac-mins" value="${item && item.mins ? item.mins : ''}" placeholder="e.g. 45"></div></div>
    <p class="hint">Or enter a start and end time, and the minutes are worked out.</p>
    <div class="row2 field"><div><label class="label" for="ac-start">From</label><input class="input" type="time" id="ac-start" value="${esc(item ? item.time || '' : '')}"></div>
      <div><label class="label" for="ac-end">To</label><input class="input" type="time" id="ac-end" value="${esc(item ? item.end || '' : '')}"></div></div>
    ${who.length > 1 ? `<div class="field"><span class="label">Who</span><div class="chips" data-awho>${who.map((x, i) => `<button type="button" class="chip" data-aw="${i}" aria-pressed="${wi === i}">${esc(x.name)}</button>`).join('')}</div></div>` : ''}
    <div class="field" id="ac-pramf"><label class="check"><input type="checkbox" id="ac-pram"${pramWas || pram0 ? ' checked' : ''}> <span>In the pram</span></label>
      <div id="ac-pramm"><label class="label" for="ac-pmins">Minutes in the pram</label><input class="input" type="number" inputmode="numeric" min="1" max="720" id="ac-pmins" value="${pramWas && pramWas < item.mins ? pramWas : ''}" placeholder="All of it"></div>
      <p class="hint">Time in the pram counts as outdoors, but not as moving.</p></div>
    <div id="ac-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="ac-save">${item ? 'Save changes' : 'Add'}</button>
    ${item ? '<button type="button" class="btn danger block mt10" data-act="ac-del">Delete</button>' : ''}`, {
    onMount: (b) => {
      const pramShow = () => { $('#ac-pramf', b).hidden = kind !== 'outdoors'; $('#ac-pramm', b).hidden = !$('#ac-pram', b).checked; };
      $('#ac-pram', b).onchange = pramShow; pramShow();
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.ak) { kind = btn.dataset.ak; $$('[data-ak]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); pramShow(); return; }
        if (btn.dataset.aw !== undefined) { wi = +btn.dataset.aw; $$('[data-aw]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); return; }
        const done = () => { closeSheet(); renderActivityCard(); renderOutlook(); if (S.tab === 'insights') renderInsights(); };
        if (btn.dataset.act === 'ac-del' && item) { await deleteActivity(item); done(); toast('Deleted'); return; }
        if (btn.dataset.act !== 'ac-save') return;
        const msg = $('#ac-msg', b); const date = $('#ac-date', b).value; const from = $('#ac-start', b).value; const to = $('#ac-end', b).value;
        let mins = Math.round(+$('#ac-mins', b).value);
        if (!date) return showMsg(msg, 'warn', 'Choose a date.');
        if (date > today()) return showMsg(msg, 'warn', "The date can't be in the future.");
        if (from && to) { const a = toMs(date, from); let z = toMs(date, to); if (z <= a) z += 86400000; mins = Math.round((z - a) / 60000); }
        if (!(mins >= 1 && mins <= 720)) return showMsg(msg, 'warn', 'Add the minutes, or a start and end time.');
        const pv = $('#ac-pmins', b).value.trim(); const pm = Math.round(+pv); let pram;
        if (kind === 'outdoors' && $('#ac-pram', b).checked) {
          if (pv && !(pm >= 1)) return showMsg(msg, 'warn', 'Add the minutes in the pram, or leave it blank for all of it.');
          if (pv && pm > mins) return showMsg(msg, 'warn', `That's more than the ${mins} min outdoors.`);
          pram = pv ? pm : mins;
        }
        const w = who[wi] || who[0];
        if (item) await saveActivity({ ...item, kind, mins, pram, date, time: from, end: from && to ? to : '', tod: todOf(from), src: w.src, srcName: w.name, updatedAt: Date.now() });
        else await saveActivity(newActivity({ kind, mins, pram, date, time: from, end: from && to ? to : '', src: w.src, srcName: w.name }));
        done(); toast(item ? 'Saved' : `Added ${mins} min`);
      };
    },
  });
}
// Insights: minutes by day, and who did them.
function activityInsightHTML() {
  if (isHelper()) return '';
  const list = activityEntries(); if (!list.length) return '';
  const days = []; for (let i = 13; i >= 0; i--) days.push(addDays(today(), -i));
  const totals = days.map((d) => ({ d, ...moveTotals(list, d) }));
  const max = Math.max(60, ...totals.map((x) => x.moving));
  const min = (m) => (m >= 60 ? fmtDur(m) : `${Math.round(m)} min`);
  const rows = totals.slice().reverse().map((x) => `<div class="bar"><span>${esc(x.d === today() ? 'Today' : fmtDayShort ? fmtDayShort(x.d) : x.d)}</span><div class="track"><div class="fill" data-w="${x.moving ? Math.max(3, Math.round((x.moving / max) * 100)) : 0}"></div></div><span class="n time-n">${x.moving ? min(x.moving) : '–'}</span></div>`).join('');
  const recent = list.filter((e) => e.date >= days[0]); const by = new Map();
  recent.forEach((e) => { const k = srcLabel(e); by.set(k, (by.get(k) || 0) + (+e.mins || 0)); });
  const who = Array.from(by.entries()).filter(([, m]) => m > 0).sort((a, b) => b[1] - a[1]);
  const avg = totals.reduce((t, x) => t + x.moving, 0) / 14;
  return `<div class="card"><h3 class="card-title">Outdoors and active play</h3>
    <p class="hint">Last 14 days: an average of ${min(avg)} a day (outdoors and active play together, not time in the pram).</p>
    <div class="bars time-bars">${rows}</div>
    ${who.length > 1 ? `<h4 class="feel-sub">Who spent that time</h4><p class="hint">${who.map(([n, m]) => `${esc(n)} ${esc(min(m))}`).join(' · ')}</p>` : ''}</div>`;
}

// ---------------------------------------------------------------- screen time (shared)
// Minutes of screen time as small synced entries (cat 'screen'), kept out of History and the PDF. Video calls are logged but don't count toward the limit.
const SCR_KINDS = { show: { em: '📺', label: 'Shows' }, game: { em: '🎮', label: 'Games and apps' }, learn: { em: '📚', label: 'Learning' }, call: { em: '📞', label: 'Video calls' } };
const screenEntries = () => Array.from(S.entries.values()).filter((e) => e && !e.deleted && e.cat === 'screen' && e.date && SCR_KINDS[e.kind]);
function newScreen(f) {
  const now = Date.now();
  return { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'screen', title: '', notes: '', sev: 0, src: 'parent', srcName: S.myName || 'Me', kind: f.kind, mins: f.mins, date: f.date, time: f.time || '', end: f.end || '', tod: todOf(f.time) };
}
const cleanScrRun = (r) => (r && SCR_KINDS[r.kind] && +r.start > 0 && +r.start <= Date.now() + 60000 ? { kind: r.kind, start: +r.start, acc: Math.max(0, +r.acc || 0), resumedAt: +r.resumedAt || +r.start, paused: !!r.paused } : null);
const scrElapsed = (r) => r.acc + (r.paused ? 0 : Math.max(0, Date.now() - r.resumedAt));
export function renderScreenCard() {
  const box = $('#screen-card'); if (!box) return;
  if (isHelper() || cardHidden('screen')) { box.innerHTML = ''; return; }
  const t = today(); const all = screenEntries(); const tg = actTargets();
  const todays = all.filter((e) => e.date === t).sort((a, b) => (b.time || '').localeCompare(a.time || '') || b.createdAt - a.createdAt);
  const counted = screenCounted(all, t); const min = (m) => (m >= 60 ? fmtDur(m) : `${Math.round(m)} min`);
  const limit = tg && tg.screenMax > 0 ? tg.screenMax : 0;
  const prog = limit ? `<div class="act-prog"><div class="act-head"><span>Screen time</span><span class="act-num">${min(counted)} of ${min(limit)}</span></div><div class="bar"><div class="track"><div class="fill${counted > limit ? ' over' : ''}" data-w="${Math.max(counted ? 3 : 0, Math.min(100, Math.round((counted / limit) * 100)))}"></div></div></div></div>`
    : `<p class="hint">${counted ? `${min(counted)} so far today.` : ''}${tg && tg.screenMax === 0 ? ' Guidelines suggest no screen time before age 2.' : !tg && !S.profile.childBirth ? ' Set your child\'s birth month in Settings for the daily guideline.' : ''}</p>`;
  const quick = `<div class="act-row"><span class="act-name">Add time</span><span class="act-btns">${[10, 20, 30].map((m) => `<button type="button" class="chip" data-scrq="${m}">+${m}</button>`).join('')}<button type="button" class="chip" data-scrother="1">Other</button></span></div>`;
  const rows = todays.map((e) => `<button type="button" class="time-row" data-scredit="${esc(e.id)}"><span><b>${SCR_KINDS[e.kind].em} ${SCR_KINDS[e.kind].label}</b><small>${e.kind === 'call' ? 'Not counted toward the limit' : 'Counts toward the limit'}${e.time ? ` · ${esc(fmtTime(e.time))}${e.end ? ` to ${esc(fmtTime(e.end))}` : ''}` : ''}</small></span><span class="dur">${min(e.mins)}</span></button>`).join('');
  const note = screenNote(tg, counted);
  const sum = counted ? (limit ? `${min(counted)} of ${min(limit)}` : `${min(counted)} so far`) : 'None logged today';
  box.innerHTML = foldCard('screen', 'Screen time', sum, `${prog}
    <p class="outlook-tip scr-note"${note ? '' : ' hidden'}>${esc(note)}</p>
    ${quick}${rows ? `<div class="act-list">${rows}</div>` : ''}
    <p class="hint">${tg && tg.screenMax ? `Based on the Australian 24-hour movement guidelines for ${esc(tg.label)}. ` : ''}Shared with everyone using this log. <button type="button" class="chip" data-scrother="1" data-scrday="1">Add for another day</button></p>`, false, 'act-card');
  applySizes(box);
  const refresh = () => { renderScreenCard(); if (S.tab === 'insights') renderInsights(); };
  box.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.scrq) { const m = +b.dataset.scrq; await saveActivity(newScreen({ kind: 'show', mins: m, date: today() })); refresh(); toast(`Added ${m} min`, { label: 'Undo', fn: async () => { const last = screenEntries().filter((e) => e.byDev === S.deviceId && e.kind === 'show' && e.mins === m).sort((a, c) => c.createdAt - a.createdAt)[0]; if (last) { await deleteActivity(last); refresh(); } } }); }
    else if (b.dataset.scrother) openScreenSheet(null);
    else if (b.dataset.scredit) { const e = S.entries.get(b.dataset.scredit); if (e) openScreenSheet(e); }
  };
}
function openScreenSheet(item) {
  let kind = item ? item.kind : 'show';
  openSheet(item ? 'Edit screen time' : 'Add screen time', `
    <div class="field"><span class="label">What</span><div class="chips">${Object.entries(SCR_KINDS).map(([k, v]) => `<button type="button" class="chip" data-sk="${k}" aria-pressed="${kind === k}"><span aria-hidden="true">${v.em}</span>${v.label}</button>`).join('')}</div></div>
    <div class="row2 field"><div><label class="label" for="sc-date">Date</label><input class="input" type="date" id="sc-date" max="${today()}" value="${esc(item ? item.date : today())}"></div>
      <div><label class="label" for="sc-mins">Minutes</label><input class="input" type="number" inputmode="numeric" min="1" max="720" id="sc-mins" value="${item && item.mins ? item.mins : ''}" placeholder="e.g. 30"></div></div>
    <p class="hint">Or enter a start and end time, and the minutes are worked out. Video calls are saved but not counted toward the limit.</p>
    <div class="row2 field"><div><label class="label" for="sc-start">From</label><input class="input" type="time" id="sc-start" value="${esc(item ? item.time || '' : '')}"></div>
      <div><label class="label" for="sc-end">To</label><input class="input" type="time" id="sc-end" value="${esc(item ? item.end || '' : '')}"></div></div>
    <div id="sc-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="sc-save">${item ? 'Save changes' : 'Add'}</button>
    ${item ? '<button type="button" class="btn danger block mt10" data-act="sc-del">Delete</button>' : ''}`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.sk) { kind = btn.dataset.sk; $$('[data-sk]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); return; }
        const done = () => { closeSheet(); renderScreenCard(); if (S.tab === 'insights') renderInsights(); };
        if (btn.dataset.act === 'sc-del' && item) { await deleteActivity(item); done(); toast('Deleted'); return; }
        if (btn.dataset.act !== 'sc-save') return;
        const msg = $('#sc-msg', b); const date = $('#sc-date', b).value; const from = $('#sc-start', b).value; const to = $('#sc-end', b).value;
        let mins = Math.round(+$('#sc-mins', b).value);
        if (!date) return showMsg(msg, 'warn', 'Choose a date.');
        if (date > today()) return showMsg(msg, 'warn', "The date can't be in the future.");
        if (from && to) { const a = toMs(date, from); let z = toMs(date, to); if (z <= a) z += 86400000; mins = Math.round((z - a) / 60000); }
        if (!(mins >= 1 && mins <= 720)) return showMsg(msg, 'warn', 'Add the minutes, or a start and end time.');
        if (item) await saveActivity({ ...item, kind, mins, date, time: from, end: from && to ? to : '', tod: todOf(from), updatedAt: Date.now() });
        else await saveActivity(newScreen({ kind, mins, date, time: from, end: from && to ? to : '' }));
        done(); toast(item ? 'Saved' : `Added ${mins} min`);
      };
    },
  });
}
function screenInsightHTML() {
  if (isHelper()) return '';
  const list = screenEntries(); if (!list.length) return '';
  const tg = actTargets(); const limit = tg && tg.screenMax ? tg.screenMax : 0;
  const days = []; for (let i = 13; i >= 0; i--) days.push(addDays(today(), -i));
  const per = days.map((d) => ({ d, m: screenCounted(list, d) }));
  const max = Math.max(limit || 60, ...per.map((x) => x.m)); const min = (m) => (m >= 60 ? fmtDur(m) : `${Math.round(m)} min`);
  const rows = per.slice().reverse().map((x) => `<div class="bar"><span>${esc(x.d === today() ? 'Today' : fmtDayShort(x.d))}</span><div class="track"><div class="fill${limit && x.m > limit ? ' over' : ''}" data-w="${x.m ? Math.max(3, Math.round((x.m / max) * 100)) : 0}"></div></div><span class="n time-n">${x.m ? min(x.m) : '–'}</span></div>`).join('');
  const recent = list.filter((e) => e.date >= days[0]); const byKind = {};
  recent.forEach((e) => { byKind[e.kind] = (byKind[e.kind] || 0) + e.mins; });
  const kinds = Object.entries(byKind).sort((a, b) => b[1] - a[1]);
  const over = limit ? per.filter((x) => x.m > limit).length : 0;
  const logged = per.filter((x) => x.m > 0).length;
  const avg = per.reduce((t, x) => t + x.m, 0) / 14;
  return `<div class="card"><h3 class="card-title">Screen time</h3>
    <p class="hint">Last 14 days: an average of ${min(avg)} a day${limit && logged ? `, over the guideline on ${over} of ${logged} logged day${logged === 1 ? '' : 's'}` : ''}.</p>
    <div class="bars time-bars">${rows}</div>
    ${kinds.length ? `<h4 class="feel-sub">What kind</h4><p class="hint">${kinds.map(([k, m]) => `${SCR_KINDS[k].label} ${esc(min(m))}`).join(' · ')}</p>` : ''}</div>`;
}

// Pure: for each tag, how the days with it were rated compared with the days without it (rated days only).
export function tagStats(ratings, tagMap) {
  const out = [];
  for (const t of DAYTAGS) {
    const w = []; const wo = [];
    for (const [d, r] of ratings) (tagMap.get(d) && tagMap.get(d).has(t.k) ? w : wo).push(r);
    if (w.length < 4 || wo.length < 4) continue;
    const mw = w.reduce((a, b) => a + b, 0) / w.length; const mo = wo.reduce((a, b) => a + b, 0) / wo.length;
    if (Math.abs(mw - mo) >= 0.4) out.push({ tag: t, withN: w.length, withoutN: wo.length, withAvg: mw, withoutAvg: mo, diff: mw - mo });
  }
  return out.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 4);
}

// ---------------------------------------------------------------- today's outlook
// A plain-rules heads-up at the top of the Log tab. It only uses what has been logged, compares with this
// child's own recent sleep, and always lists its reasons. It never predicts; it says "may".
export function outlook(all, nights, ratings, todayStr, nowHour, tagMap = new Map(), meds = {}, extra = {}) {
  const reasons = []; const tips = new Set();
  const byWake = new Map(nights.map((n) => [n.wakeDate, n]));
  const base = nights.filter((n) => n.wakeDate < todayStr && n.wakeDate >= addDays(todayStr, -15));
  const baseAvg = base.length >= 5 ? base.reduce((a, n) => a + n.mins, 0) / base.length : null;
  const last = byWake.get(todayStr);
  let strong = false;
  // The wording changes with the day, and notices what is carrying on from yesterday, so it reads as following their week.
  const pick = (arr) => arr[Array.from(todayStr).reduce((a, ch) => a + ch.charCodeAt(0), 0) % arr.length];
  const yNight = byWake.get(addDays(todayStr, -1));
  const yShort = !!(yNight && baseAvg != null && baseAvg - yNight.mins >= 45); const yBroken = !!(yNight && yNight.wakings >= 2);
  const todayShort = !!(last && baseAvg != null && baseAvg - last.mins >= 45);
  if (todayShort) {
    const lessBy = fmtDur(Math.round((baseAvg - last.mins) / 5) * 5);
    reasons.push(yShort
      ? pick([`A second shorter night in a row: ${fmtDur(last.mins)}, about ${lessBy} under their usual ${fmtDur(baseAvg)}.`, `Sleep was short again last night (${fmtDur(last.mins)}), after a short one the night before.`])
      : pick([`Last night was ${fmtDur(last.mins)}, about ${lessBy} less than their usual ${fmtDur(baseAvg)}.`, `A shorter night: ${fmtDur(last.mins)} against their usual ${fmtDur(baseAvg)}.`, `Sleep came in at ${fmtDur(last.mins)} last night, a little under their usual ${fmtDur(baseAvg)}.`]));
    tips.add(yShort ? 'Two short nights can add up. A slower morning, extra warning before switches and an earlier wind-down tonight may help, for you as well as them.' : 'A calmer start, a warning before each switch and a snack a bit earlier can help on short-sleep days. An earlier bedtime tonight may help too.'); strong = true;
  } else if (last && (yShort || yBroken) && !(last.wakings >= 2)) {
    reasons.push(pick(['Sleep is closer to their usual today after a rougher night. Yesterday\'s effects may be easing.', 'A steadier night than yesterday. If today feels a little easier, that may be why.']));
    tips.add('Keeping the evening routine steady can help this settle.');
  }
  if (last && last.wakings >= 2) {
    reasons.push(`${last.wakings === 2 ? 'Two' : last.wakings} night wake-ups last night${last.awake ? ` (about ${Math.round(last.awake)} min awake)` : ''}.`); strong = true;
    tips.add('Broken sleep can make transitions harder. Keep the morning simple where you can.');
  }
  if (baseAvg != null) {
    const recent = [1, 2, 3].map((i) => byWake.get(addDays(todayStr, -i))).filter(Boolean);
    const lowRun = recent.filter((n) => baseAvg - n.mins >= 30).length;
    if (recent.length >= 2 && lowRun >= 2 && !(last && baseAvg - last.mins >= 45)) { reasons.push(`Sleep has been below their usual on ${lowRun} of the last ${recent.length} nights.`); strong = true; tips.add('An earlier wind-down for a few nights is the simplest thing to try.'); }
  }
  const yd = ratings.get(addDays(todayStr, -1));
  const yd2 = ratings.get(addDays(todayStr, -2));
  if (yd != null && yd >= 2.5 && yd2 != null && yd2 >= 2.5) { reasons.push(pick(['A couple of bumpier days in a row, so today might want a little extra slack.', `Yesterday and the day before were both rated ${dayFeelWord(Math.max(yd, yd2))}.`])); tips.add('A bit of space in the plan, or a short break for you, can be worth it on a run like this. Ten minutes of one-on-one time before the first request can also help.'); }
  else if (yd != null && yd >= 2.5) { reasons.push(`Yesterday was rated ${dayFeelWord(yd)}.`); tips.add('Starting with 10 minutes of one-on-one time before the first request can help the day get going.'); }
  // Food is never assumed: only what has actually been logged shows, so no logging doesn't read as no eating.
  if (extra.eatLevel === 'low') { reasons.push('Eating has been on the low side today.'); tips.add('Small, easy snacks offered now and then can help, and low energy can make requests harder.'); }
  (extra.notes || []).forEach((n) => tips.add(n));
  if (meds.missed) { reasons.push(meds.missed === 1 ? 'A dose was missed today.' : 'Doses were missed today.'); tips.add('Noting how the day goes helps show whether it made a difference.'); }
  else if (meds.late) reasons.push('A dose was given late today.');
  const tt = tagMap.get(todayStr) || new Set();
  if (tt.has('unwell')) { reasons.push('Marked unwell today.'); tips.add('Unwell days are usually harder. Keeping requests few and simple can help.'); strong = true; }
  if (tt.has('changed')) { reasons.push('Routine changed today.'); tips.add('Extra warning before each switch can help when the routine is different.'); }
  const tagDays = Array.from(tagMap.keys()).filter((d) => d >= addDays(todayStr, -14) && d < todayStr).length;
  if (tagDays >= 4 && nowHour >= 16 && !tt.has('connect')) { reasons.push('No one-on-one time logged yet today.'); tips.add('Even 10 minutes of one-on-one time before the evening routine can help.'); }
  if (!reasons.length) return null;
  return { level: strong || reasons.length >= 2 ? 'harder' : 'note', reasons, tips: Array.from(tips).slice(0, 2) };
}
function renderOutlook() { renderOutlookInner(); const k = $('#know-sec'); const oc = $('#outlook-card'); if (k && oc) k.hidden = !oc.innerHTML.trim(); }
function renderOutlookInner() {
  const box = $('#outlook-card'); if (!box) return;
  const off = !!(S.outlook && S.outlook.off) || (S.outlook && S.outlook.hideDay === today());
  if (isHelper() || off) { box.innerHTML = ''; return; }
  const all = live();
  const o = outlook(all, sleepNights(all), dayRatings(dayfeelEntries()), today(), new Date().getHours(), dayTagMap(tagSource()), { missed: medDoses().filter((d) => d.date === today() && d.status === 'missed').length, late: medDoses().filter((d) => d.date === today() && d.status === 'late').length }, { eatLevel: eatLevel(Array.from(S.entries.values()), today()) || autoEatLevel(mealsOf(Array.from(S.entries.values()), today())), notes: withNotes(Array.from(S.entries.values()), today(), (d, n) => addDays(d, -n), (dayRatings(dayfeelEntries()).get(addDays(today(), -1)) || 0) >= 2.5) });
  if (!o) { box.innerHTML = ''; return; }
  box.innerHTML = foldCard('outlook', o.level === 'harder' ? 'Today may be a bit harder' : 'Worth knowing today', o.reasons[0] || '', `    <ul class="outlook-list">${o.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    ${o.tips.length ? `<p class="outlook-tip"><b>Might help:</b> ${esc(o.tips[0])}</p>${o.tips.length > 1 ? `<details class="outlook-more"><summary>More ideas</summary><p class="outlook-tip">${o.tips.slice(1).map(esc).join(' ')}</p></details>` : ''}` : ''}
    <p class="hint outlook-foot">Based only on what's been logged, so it can miss things. It isn't a prediction. <button type="button" class="link-btn" data-act="outlook-hide">Hide for today</button> · <button type="button" class="link-btn" data-act="outlook-off">Turn off</button></p>`, false, `outlook ${o.level}`);
  box.onclick = async (ev) => {
    const a = ev.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'outlook-hide') S.outlook = { ...(S.outlook || {}), hideDay: today() };
    else if (a.dataset.act === 'outlook-off') { S.outlook = { ...(S.outlook || {}), off: true }; toast("Turned off. You can turn it back on in Settings."); }
    else return;
    await kvSet('outlook', S.outlook); renderOutlook();
  };
}

// Pure: compares nights of sleep with how the following days felt.
export function dayFeelStats(ratings, nights, todayStr) {
  const byWake = new Map(nights.map((n) => [n.wakeDate, n]));
  const rows = [];
  for (const [d, r] of ratings) { const n = byWake.get(d); if (n) rows.push({ d, r, n }); }
  const avg = (a, f) => (a.length ? a.reduce((x, y) => x + f(y), 0) / a.length : null);
  const mk = (a) => (a.length ? { n: a.length, sleep: avg(a, (x) => x.n.mins), bed: clockAvg(a.map((x) => x.n.bed), true), rating: avg(a, (x) => x.r) } : null);
  const easy = rows.filter((x) => x.r <= 2); const hard = rows.filter((x) => x.r >= 3);
  const out = { rated: ratings.size, paired: rows.length, easy: mk(easy), hard: mk(hard), enough: easy.length >= 4 && hard.length >= 4 };
  // Easiest stretch: the 14-day window with the lowest average rating (at least 7 rated days), compared with the last 14 days.
  const days = Array.from(ratings.keys()).sort();
  let best = null;
  for (const start of days) {
    const end = addDays(start, 13); if (end > todayStr) continue;
    const inWin = days.filter((d) => d >= start && d <= end);
    if (inWin.length < 7) continue;
    const mean = inWin.reduce((a, d) => a + ratings.get(d), 0) / inWin.length;
    if (!best || mean < best.mean - 1e-9) best = { start, end, mean, n: inWin.length };
  }
  const winStats = (a, b) => {
    const rs = days.filter((d) => d >= a && d <= b); const ns = nights.filter((n) => n.wakeDate >= a && n.wakeDate <= b);
    return { rated: rs.length, rating: rs.length ? rs.reduce((x, d) => x + ratings.get(d), 0) / rs.length : null, nights: ns.length, sleep: avg(ns, (n) => n.mins), bed: ns.length ? clockAvg(ns.map((n) => n.bed), true) : null };
  };
  const recentStart = addDays(todayStr, -13);
  if (best && best.end < recentStart) {
    out.best = { ...best, ...winStats(best.start, best.end) };
    out.recent = winStats(recentStart, todayStr);
    if (out.best.nights < 5 || out.recent.nights < 5 || out.recent.rated < 5) { out.best = null; out.recent = null; }
  }
  return out;
}
function dayFeelWord(r) { return r < 1.5 ? 'calm and easy' : r < 2.5 ? 'mostly fine' : r < 3.5 ? 'bumpy' : 'hard'; }
const minsOfClock = (t) => { const [h, m] = t.split(':').map(Number); let v = h * 60 + m; if (v < 720) v += 1440; return v; };
const isHelper = () => S.role === 'helper';
const homeSrc = () => (isHelper() ? 'family' : 'parent');
const syncOn = () => !DEMO && !!(isHelper() ? S.fam : S.sync); // the demo never syncs
function sortEntries(list) {
  return list.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1)
    : (TOD_RANK[b.tod] ?? 0) - (TOD_RANK[a.tod] ?? 0) || String(b.time || '').localeCompare(String(a.time || '')) || (b.createdAt || 0) - (a.createdAt || 0)));
}

// ---------------------------------------------------------------- toast & sheet
let toastTimer = null;
function toast(msg, action, action2) {
  const t = $('#toast'); const btn = $('#toast-action'); const b2 = $('#toast-action2');
  $('#toast-text').textContent = msg;
  if (action) { btn.hidden = false; btn.textContent = action.label; btn.onclick = () => { t.classList.remove('show'); action.fn(); }; } else { btn.hidden = true; btn.onclick = null; }
  if (b2) { if (action2) { b2.hidden = false; b2.textContent = action2.label; b2.onclick = () => { t.classList.remove('show'); action2.fn(); }; } else { b2.hidden = true; b2.onclick = null; } }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), action ? 6000 : 2600);
}
// A row of jump links at the top of Settings, so each part is one tap away.
// Settings as a short menu: each line opens its own page with a Back button. The sections are moved, not rebuilt, so their
// handlers keep working.
const SKINS = [['day', 'Daylight'], ['slick', 'Slick'], ['calm', 'Calm'], ['warm', 'Warm'], ['sunny', 'Sunny'], ['night', 'Night']];
const TILE_STYLES = [['clean', 'Clean', 'Coloured icons'], ['mono', 'Minimal', 'One colour, small dot'], ['rows', 'Grouped', 'Labelled rows']];
function displayCfg() {
  let d = {}; try { d = JSON.parse(localStorage.getItem('lo-display') || '{}') || {}; } catch { /* ignore */ }
  return { size: ['std', 'lg', 'xl'].includes(d.size) ? d.size : 'std', icons: d.icons === 'emoji' ? 'emoji' : 'line',
    skin: SKINS.some(([k]) => k === d.skin) ? d.skin : 'day', tiles: TILE_STYLES.some(([k]) => k === d.tiles) ? d.tiles : 'clean', dark: d.dark === 'on' || d.dark === 'off' ? d.dark : 'auto', wakeNote: d.wakeNote === true };
}
function saveDisplay(d) { try { localStorage.setItem('lo-display', JSON.stringify(d)); } catch { /* ignore */ } }
const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyDisplay() {
  const d = displayCfg(); const r = document.documentElement;
  r.classList.toggle('ds-lg', d.size === 'lg'); r.classList.toggle('ds-xl', d.size === 'xl'); r.classList.toggle('ic-emoji', d.icons === 'emoji');
  r.classList.toggle('tl-mono', d.tiles === 'mono'); r.classList.toggle('tl-rows', d.tiles === 'rows');
  const dark = d.skin === 'night' || d.dark === 'on' || (d.dark === 'auto' && !!(darkMQ && darkMQ.matches));
  r.dataset.skin = d.skin; r.dataset.mode = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', r.dataset.area === 'board' ? (dark ? '#0b1117' : '#17212b') : ({ day: dark ? '#10273d' : '#1b4d78', warm: dark ? '#120d0a' : '#3d2b1f', calm: dark ? '#121a18' : '#f3f6f4', sunny: dark ? '#2a2140' : '#ffcf5c', night: '#14161c', slick: dark ? '#1b1d3a' : '#e9ecff' })[d.skin]);
}
if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', () => applyDisplay());
// Daylight arrived in 1.46 and every phone moves to it once. After that the look is whatever was last chosen in Settings.
// Someone on Night was always in the dark, so they stay in the dark.
function settleSkin() {
  try { if (localStorage.getItem('lo-look') === 'day1') return; } catch { return; }
  let d = {}; try { d = JSON.parse(localStorage.getItem('lo-display') || '{}') || {}; } catch { /* ignore */ }
  if (d.skin === 'night') d.dark = 'on';
  d.skin = 'day'; saveDisplay(d); try { localStorage.setItem('lo-look', 'day1'); } catch { /* ignore */ }
  applyDisplay();
}
function displayFieldHTML() {
  const d = displayCfg();
  return `<div class="field"><span class="label">Look</span><div class="skin-pick">${SKINS.map(([k, l]) => `<button type="button" data-dskin="${k}" aria-pressed="${d.skin === k}"><span class="sw sw-${k}"><i></i><i></i><i></i></span>${l}</button>`).join('')}</div></div>
    <div class="field"><span class="label">Dark mode</span><div class="chips">${[['auto', 'Follow the phone'], ['off', 'Always light'], ['on', 'Always dark']].map(([k, l]) => `<button type="button" class="chip" data-ddark="${k}" aria-pressed="${d.dark === k}"${d.skin === 'night' ? ' disabled' : ''}>${l}</button>`).join('')}</div>${d.skin === 'night' ? '<p class="hint">Night is always dark.</p>' : ''}</div>
    <div class="field"><span class="label">Tiles</span><div class="chips">${TILE_STYLES.map(([k, l, h]) => `<button type="button" class="chip" data-dtiles="${k}" aria-pressed="${d.tiles === k}">${l}<span class="n">${h}</span></button>`).join('')}</div></div>
    <div class="field"><span class="label">Text and tile size</span><div class="chips">${[['std', 'Standard'], ['lg', 'Large'], ['xl', 'Extra large']].map(([k, l]) => `<button type="button" class="chip" data-dsize="${k}" aria-pressed="${d.size === k}">${l}</button>`).join('')}</div></div>
    <div class="field"><span class="label">Notes just for me</span><label class="check"><input type="checkbox" data-dwake="1"${d.wakeNote ? ' checked' : ''}> In History, mark days with no wake-up logged</label><p class="hint">Only on this phone. Nobody else sees it, and it's never in a report.</p></div>
    <div class="field"><span class="label">Icons</span><div class="chips">${[['line', 'Line icons'], ['emoji', 'Colourful emoji']].map(([k, l]) => `<button type="button" class="chip" data-dicons="${k}" aria-pressed="${d.icons === k}">${l}</button>`).join('')}</div><p class="hint">Only on this phone.</p></div>`;
}
const SET_PAGES = [
  ['child', 'Your child', () => [S.profile.childName, S.profile.childBirth].filter(Boolean).join(' · ') || 'Name, age, sleep guide'],
  ['you', 'You and display', () => `${S.myName || 'Your name'} · ${(SKINS.find(([k]) => k === displayCfg().skin) || [])[1]} look · ${({ std: 'Standard', lg: 'Large', xl: 'Extra large' })[displayCfg().size]} size`],
  ['people', 'People and carers', () => `${peopleList(false).length} people`],
  ['simple', 'Simple version', () => { const n = simpleCfg().names; return n.length ? `On for ${n.join(', ')}` : 'A simpler Today for your partner'; }],
  ['meds', 'Medicines and supplements', () => `${Object.values(medPlans()).filter((p) => !p.removed).length} in the plan`],
  ['routines', 'Routines and appointments', () => 'Bedtime routine, days ahead, appointments'],
  ['food', 'Food, school and care', () => `Food: ${({ off: 'off', simple: 'simple', detailed: 'detailed' })[foodCfg().mode]} · ${schoolCfg().places.length} place${schoolCfg().places.length === 1 ? '' : 's'}`],
  ['track', 'What I track', () => 'Cards, log areas and Worth knowing'],
  ['sync', 'Sync and backup', () => (S.sync ? `Synced ${ago(S.lastSyncAt)}` : 'Sync is off')],
  ['feedback', 'Feedback', () => 'Tell us what works'],
  ['demo', 'Tour, guide and demo', () => (DEMO ? 'You are in the demo' : 'How it works, a guide, and a demo to show people')],
  ['privacy', 'Privacy, version and updates', () => `Version ${APP_VERSION}`],
];
// The Settings menu in three groups.
const SET_MENU = [['Your child and their week', ['child', 'meds', 'routines', 'food']], ['People and sharing', ['people', 'simple', 'sync']], ['This app', ['you', 'track', 'demo', 'feedback', 'privacy']]];
const SEC_PAGE = [['Your child', 'child'], ['You', 'you'], ['Sync', 'sync'], ['Backup file', 'sync'], ['People who help', 'people'], ['Family members', 'people'], ['Medicines', 'meds'], ['Food', 'food'], ['Feedback', 'feedback'], ['Privacy', 'privacy']];
function addSettingsJump(body) {
  const pages = {}; const order = [];
  const pageFor = (k) => { if (!pages[k]) { const d = document.createElement('div'); d.className = 'set-page'; d.dataset.page = k; d.hidden = true; const t = SET_PAGES.find((x) => x[0] === k); d.innerHTML = `<button type="button" class="back-btn" data-setback="1">&larr; Settings</button><h3 class="set-page-title">${esc(t ? t[1] : k)}</h3>`; pages[k] = d; order.push(k); } return pages[k]; };
  // fields tagged for another page move first
  body.querySelectorAll('[data-sgrp]').forEach((f) => pageFor(f.dataset.sgrp).appendChild(f));
  body.querySelectorAll('.set-section').forEach((sec) => { const h = sec.querySelector('h3'); const t = h ? h.textContent.trim() : ''; const m = SEC_PAGE.find(([p]) => t.startsWith(p)); const k = m ? m[1] : 'privacy'; if (h && (t === 'Your child' || t === 'You' || t === 'Privacy' || t === 'Feedback')) h.remove(); pageFor(k).appendChild(sec); });
  const you = pageFor('you'); const disp = document.createElement('div'); disp.className = 'set-section'; disp.innerHTML = displayFieldHTML(); you.appendChild(disp);
  const dm = document.createElement('div'); dm.className = 'set-section'; dm.innerHTML = demoFieldHTML(); pageFor('demo').appendChild(dm);
  if (!isHelper()) { const uw = document.createElement('div'); uw.className = 'set-section uw-sec'; uw.innerHTML = usualWakeFieldHTML(); uw.addEventListener('change', (ev) => { usualWakeChange(ev, uw); }); pageFor('track').appendChild(uw); }
  if (!isHelper()) { const ir = document.createElement('div'); ir.className = 'set-section iron-sec'; ir.innerHTML = ironFieldHTML(); pageFor('track').appendChild(ir); }
  if (!isHelper()) { const sp = document.createElement('div'); sp.className = 'set-section sim-sec'; sp.innerHTML = simpleFieldHTML(); pageFor('simple').appendChild(sp); }
  if (!pages.routines) pageFor('routines');
  const menu = document.createElement('div'); menu.className = 'set-menu';
  const row = ([k, l, h]) => { let hint = ''; try { hint = h(); } catch { /* ignore */ } return `<button type="button" class="set-row" data-setpage="${k}"><span><b>${esc(l)}</b><small>${esc(hint)}</small></span><span aria-hidden="true">›</span></button>`; };
  const grouped = new Set(SET_MENU.flatMap(([, ks]) => ks));
  menu.innerHTML = SET_MENU.map(([g, ks]) => { const rows = ks.map((k) => SET_PAGES.find((x) => x[0] === k)).filter((x) => x && pages[x[0]]); return rows.length ? `<h3 class="set-grp-h">${esc(g)}</h3><div class="set-grp">${rows.map(row).join('')}</div>` : ''; }).join('')
    + SET_PAGES.filter(([k]) => pages[k] && !grouped.has(k)).map(row).join('');
  // The page's name is already at the top of the sheet, so it isn't repeated underneath.
  SET_PAGES.forEach(([k, l]) => { if (pages[k]) pages[k].querySelectorAll('h3, h4, .label').forEach((h) => { if (h.textContent.trim() === l && !h.htmlFor) h.remove(); }); });
  body.innerHTML = ''; body.appendChild(menu); SET_PAGES.forEach(([k]) => { if (pages[k]) body.appendChild(pages[k]); });
  body.addEventListener('click', (ev) => {
    const dx = ev.target.closest('[data-demo]'); if (dx) { demoAction(dx.dataset.demo); return; }
    const isec = ev.target.closest('.iron-sec'); if (isec && ev.target.closest('[data-iron],[data-ironplan]')) { ironSettingsClick(ev, isec); if (ev.target.closest('[data-ironplan]')) return; }
    const ssec = ev.target.closest('.sim-sec'); if (ssec) { simpleSettingsClick(ev, ssec); if (ev.target.closest('[data-simname],[data-simadd],[data-simbtn],[data-simhere],[data-simprev]')) return; }
    const r = ev.target.closest('[data-setpage]'); const bk = ev.target.closest('[data-setback]');
    const ds = ev.target.closest('[data-dsize]'); const di = ev.target.closest('[data-dicons]'); const dk = ev.target.closest('[data-dskin],[data-ddark],[data-dtiles]');
    if (r) { menu.hidden = true; Object.values(pages).forEach((p) => { p.hidden = p.dataset.page !== r.dataset.setpage; }); body.scrollTop = 0; $('#sheet-title').textContent = (SET_PAGES.find((x) => x[0] === r.dataset.setpage) || [])[1] || 'Settings'; }
    else if (bk) { menu.hidden = false; Object.values(pages).forEach((p) => { p.hidden = true; }); body.scrollTop = 0; $('#sheet-title').textContent = 'Settings'; }
    else if (ev.target.closest('[data-dwake]')) { const d = displayCfg(); d.wakeNote = ev.target.closest('[data-dwake]').checked; saveDisplay(d); if (S.tab === 'history') renderHistory(); toast(d.wakeNote ? 'History will mark days with no wake-up' : 'Wake-up notes off'); }
    else if (ds || di || dk) {
      const d = displayCfg(); if (ds) d.size = ds.dataset.dsize; if (di) d.icons = di.dataset.dicons;
      if (dk) { if (dk.dataset.dskin) d.skin = dk.dataset.dskin; if (dk.dataset.ddark) d.dark = dk.dataset.ddark; if (dk.dataset.dtiles) d.tiles = dk.dataset.dtiles; }
      saveDisplay(d);
      const sec = (ds || di || dk).closest('.set-section'); if (sec) sec.innerHTML = displayFieldHTML();
      applyDisplay(); renderTiles(); if (di) { toast('Changing icons…'); setTimeout(() => location.reload(), 600); }
    }
  });
}
// Times and dates that may be left blank get a clear button. The iPhone's own picker only has Reset, which puts the old value back.
const CAN_BLANK = ['#mp-t0', '#mp-t1', '#mp-t2', '#mp-t3', '#mp-retest', '#wp-start', '#wp-end', '#pl-s', '#pl-e', '#at-a', '#at-l', '#at-of', '#at-ot', '[data-s="time"]', '[data-s="end"]', '[data-x="time"]',
  '#ap-time', '#ap-until', '#ac-start', '#ac-end', '#sc-start', '#sc-end', '#off-to', '#bf-to', '#bf-start', '#bf-end', '#bs-until'].map((q) => `input.input${q}:is([type="time"], [type="date"])`).join(',');
function watchPicks(root) {
  const mark = () => $$('.pick', root).forEach((w) => { const i = $('input', w); const x = $('.pick-x', w); if (x.hidden !== !i.value) x.hidden = !i.value; });
  const run = () => {
    $$(CAN_BLANK, root).forEach((i) => {
      if (i.parentNode.classList.contains('pick')) return;
      const w = document.createElement('span'); w.className = 'pick'; i.replaceWith(w); w.append(i);
      const x = document.createElement('button'); x.type = 'button'; x.className = 'pick-x'; x.textContent = '×'; w.append(x);
      const lab = i.getAttribute('aria-label') || (i.id && ($(`label[for="${i.id}"]`, root) || {}).textContent) || (i.type === 'date' ? 'date' : 'time'); x.setAttribute('aria-label', `Clear ${lab}`);
      x.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); mark(); });
    });
    mark();
  };
  let queued = false; const soon = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; run(); }); } };
  new MutationObserver(soon).observe(root, { childList: true, subtree: true }); ['input', 'change', 'click'].forEach((t) => root.addEventListener(t, soon)); run();
}
// A double tap is one tap. Without this, tapping Save twice could save twice, undo what was just saved, or press whatever
// appears underneath as the form closes.
const ONCE = '.btn, .q-opt, .now-btn, .pr-b, [data-dose], [data-bki], [data-sl], [data-nact], [data-dd^="set"]';
let lastTap = { el: null, at: 0, x: -99, y: -99 };
document.addEventListener('click', (ev) => {
  const now = Date.now(); const ago = now - lastTap.at; const el = ev.target.closest && !ev.target.closest('.tour') ? ev.target.closest(ONCE) : null; // the tour's Next can be tapped quickly
  const samePlace = ev.isTrusted && ev.detail > 0 && Math.abs(ev.clientX - lastTap.x) < 24 && Math.abs(ev.clientY - lastTap.y) < 24;
  if (ago >= 0 && ((el && el === lastTap.el && ago < 500) || (samePlace && ago < 350))) { ev.stopImmediatePropagation(); ev.preventDefault(); return; }
  lastTap = el ? { el, at: now, x: ev.clientX, y: ev.clientY } : { el: null, at: 0, x: -99, y: -99 };
}, true);
function openSheet(title, html, { full = false, onMount } = {}) {
  restoreSheetCard(); { const sb = $('#sheet-body'); if (sb) sb.oncount = null; }
  if ($('#toast-action').hidden) $('#toast').classList.remove('show'); // an old message has nothing to say about a new form
  $('#sheet-title').textContent = title;
  const sheet = $('#sheet'); sheet.classList.toggle('full', full);
  const body = $('#sheet-body'); body.innerHTML = html; body.scrollTop = 0;
  if (title === 'Settings') addSettingsJump(body);
  body.onclick = null; body.oninput = null; body.onchange = null; body.onsubmit = null;
  $('#sheet-wrap').classList.add('open'); body.scrollTop = 0; // only works once the sheet is showing; without it a form opened as far down as the last one was left
  document.body.style.overflow = 'hidden';
  if (onMount) onMount(body);
}
function closeSheet() {
  restoreSheetCard();
  $('#sheet-wrap').classList.remove('open');
  $('#sheet-body').innerHTML = '';
  document.body.style.overflow = '';
}
function setBusy(btn, busy, label) {
  if (!btn) return;
  if (busy) { btn.dataset.label = btn.textContent; btn.textContent = label; btn.disabled = true; } else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
}
function showMsg(el, kind, html) { if (!el) return; el.className = `notice ${kind}`; el.innerHTML = html; el.hidden = false; }

// ---------------------------------------------------------------- screens
function show(screen) { $('#app').dataset.screen = screen; }

// ---- demo and tour
function renderDemoBar() {
  if (!DEMO || $('#demo-bar')) return;
  const b = document.createElement('div'); b.id = 'demo-bar'; b.className = 'demo-bar';
  b.innerHTML = '<b>Demo with a made-up child, M</b><button type="button" class="go" data-demo="own">Start your own</button><button type="button" class="out" data-demo="leave">Leave demo</button>';
  b.onclick = (ev) => { const x = ev.target.closest('[data-demo]'); if (x) demoAction(x.dataset.demo); };
  $('#tab-today').prepend(b);
}
function openStartOwn() {
  openSheet('Start your own', `<p>Tap below and we'll get everything set up for you. You'll have your own private Little One ready within a couple of hours.</p>
    <p class="hint">Your mail app opens with a short message ready to send. Your family's log is private to you: entries stay on your phones, and backups are locked with a passphrase only you know.</p>
    <a class="btn primary block demo-own" href="${esc(startOwnLink())}">Start your own</a>`);
}
async function demoAction(k) {
  if (k === 'own') openStartOwn();
  else if (k === 'tour') { closeSheet(); if (S.tab !== 'today') switchTab('today'); setTimeout(() => startTour(), 350); }
  else if (k === 'open') location.href = demoUrl();
  else if (k === 'leave') { endTour(); location.href = realUrl(); }
  else if (k === 'reset' && DEMO) { try { localStorage.removeItem('lo-tour'); } catch { /* ignore */ } await clearDemo(); location.reload(); }
}
function demoFieldHTML() {
  return DEMO ? `<p class="hint">You're in the demo. Everything here is made up, and changes stay in the demo.</p>
    <div class="act-btns"><button type="button" class="chip" data-demo="tour">Take the tour</button><button type="button" class="chip" data-demo="own">Start your own</button><a class="chip" href="guide/Little-One-Guide.pdf" target="_blank" rel="noopener">Read the guide (PDF)</a><button type="button" class="chip" data-demo="reset">Reset the demo</button><button type="button" class="chip" data-demo="leave">Leave the demo</button></div>`
    : `<p class="hint">The tour shows what each part of Today is for. The demo is the app with a made-up child, for showing people. Your own log isn't touched.</p>
    <div class="act-btns"><button type="button" class="chip" data-demo="tour">Take the tour</button><button type="button" class="chip" data-demo="open">Open the demo</button><a class="chip" href="guide/Little-One-Guide.pdf" target="_blank" rel="noopener">Read the guide (PDF)</a></div>`;
}
function showMain(opts = {}) {
  show('main');
  renderDemoBar();
  if (DEMO) { let seen = ''; try { seen = localStorage.getItem('lo-tour'); } catch { /* ignore */ } if (!seen) setTimeout(() => { if ((S.tab === 'today' || !S.tab) && document.documentElement.dataset.area !== 'board') { try { localStorage.setItem('lo-tour', '1'); } catch { /* ignore */ } startTour(); } }, 900); }
  $('#app').dataset.role = isHelper() ? 'helper' : 'parent';
  renderHeader();
  renderDayCard();
  renderActivityCard();
  renderScreenCard();
  renderTallyCard();
  renderMedsCard();
  renderOutlook();
  renderTimerCard();
  renderHomeCards();
  renderWithCard(); renderEatCard(); renderBreakdownCard();
  renderToday();
  mountLogForm();
  switchTab(S.tab); Board.redraw();
  updateSyncPill();
  if (syncOn() && opts.sync !== false) runSync();
}

function renderHeader() {
  const n = S.profile.childName;
  const t = $('#head-title'); if (t) t.textContent = n ? `${possessive(n)} day` : 'Little One';
  const d = new Date().toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/,/g, '');
  if (isHelper()) { $('#child-line').textContent = `${d} · ${S.myName || 'Family'}`; return; }
  $('#child-line').textContent = n ? d : 'Add your child\'s name in Settings';
}

export function switchTab(tab) {
  if ((isHelper() || isSimple()) && tab !== 'today' && tab !== 'log' && tab !== 'history') tab = 'today';
  if (tab !== 'time') clearInterval(careTick);
  if (tab === 'history' && S.tab !== 'history') S.hist.days = S.track.histAll ? 100000 : 1;
  S.tab = tab; document.documentElement.dataset.view = tab;
  if (tab === 'log') refreshFormClock();
  $$('.tabbar [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
  renderTab();
  window.scrollTo({ top: 0 });
}
function renderTab() {
  if (S.tab === 'history') renderHistory();
  else if (S.tab === 'insights') renderInsights();
  else if (S.tab === 'export') renderExport();
  else if (S.tab === 'time') renderTime();
  else if (S.tab === 'today') renderToday();
}
function renderDependent() { Board.redraw(); renderHeader(); renderTab(); renderDayCard(); renderActivityCard(); renderScreenCard(); renderTallyCard(); renderMedsCard(); renderOutlook(); renderTimerCard(); renderHomeCards(); renderWithCard(); renderEatCard(); renderBreakdownCard(); renderToday(); }

// ---------------------------------------------------------------- entry form
// ---- people (shared): partner, carers, family. Stored in the shared profile so every phone sees the same list.
const PEOPLE_ROLES = [['parent', '👤', 'Parent'], ['family', '👪', 'Family'], ['carer', '🤲', 'Carer'], ['teacher', '🏫', 'Teacher or daycare'], ['other', '💬', 'Other']];
const PEOPLE_ROLE = Object.fromEntries(PEOPLE_ROLES.map(([k, em, l]) => [k, { em, label: l }]));
export function cleanPeople(m) {
  const out = {};
  Object.keys(m && typeof m === 'object' ? m : {}).sort().forEach((id) => {
    const x = m[id]; if (!/^[a-f0-9]{8,40}$/.test(id) || !x || typeof x !== 'object') return;
    const name = String(x.name || '').trim().slice(0, 40); if (!name) return;
    out[id] = { name, role: PEOPLE_ROLE[x.role] ? x.role : 'other', removed: !!x.removed, updatedAt: +x.updatedAt || 0 };
  });
  return out;
}
export function mergePeople(a, b) {
  const o = cleanPeople(a); const r = cleanPeople(b);
  for (const id of Object.keys(r)) if (!o[id] || r[id].updatedAt > o[id].updatedAt) o[id] = r[id];
  return o;
}
const peopleList = (all) => Object.entries(cleanPeople(S.profile.people)).filter(([, x]) => all || !x.removed).sort((a, b) => a[1].name.localeCompare(b[1].name));
async function savePeople(map) { S.profile = { ...S.profile, people: cleanPeople(map), updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(300); }
function parentNames(extra) {
  const names = [];
  const add = (n) => { n = String(n || '').trim(); if (n && !names.includes(n)) names.push(n); };
  add(S.myName || 'Me');
  Object.values(S.members).sort((a, b) => (b.at || 0) - (a.at || 0)).forEach((m) => add(m.name));
  if (!isHelper()) peopleList(false).filter(([, x]) => x.role === 'parent').forEach(([, x]) => add(x.name));
  if (names.length === 1) add('Partner');
  add(extra);
  return names;
}

function formHTML(st, e, mode) {
  const uid = mode === 'edit' ? 'ed' : 'lg';
  const meta = mode === 'edit' ? `<p class="hint">Added by ${esc(e.by || 'someone')}${e.createdAt ? ' on ' + esc(new Date(e.createdAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })) : ''}${e.editedBy ? `. Last changed by ${esc(e.editedBy)}.` : '.'}</p>` : '';
  return `
  <div class="row2 field">
    <div><label class="label" for="${uid}-date">Date</label><input class="input" type="date" id="${uid}-date" data-f="date" max="${today()}" value="${esc(e.date || today())}"></div>
    <div><label class="label" for="${uid}-time" data-timelabel>Time</label><input class="input" type="time" id="${uid}-time" data-x="time" value="${esc(st.extra.time || '')}"></div>
  </div>
  <div class="field" data-todwrap>
    <label class="label" for="${uid}-tod">Time of day</label><select class="select" id="${uid}-tod" data-f="tod">${TODS.map((t) => `<option value="${t.k}">${t.em} ${t.k}</option>`).join('')}</select>
    <p class="hint">No exact time? Choose roughly when it happened, or add the time above.</p>
  </div>
  <div class="field cat-field">
    <span class="label" id="${uid}-catl">Area</span>
    <div class="cat-grid" role="group" aria-labelledby="${uid}-catl">${CATS.filter((c) => mode === 'edit' || st.cat === c.k || !S.track.hideCats.includes(c.k)).map((c) => `<button type="button" class="cat-btn" data-cat="${c.k}" aria-pressed="${st.cat === c.k}"><span class="em" aria-hidden="true">${c.em}</span>${c.label}</button>`).join('')}</div>
  </div>
  <div class="extra" data-extra hidden></div>
  <div class="field">
    <span class="label" id="${uid}-srcl">Seen or reported by</span>
    <div class="chips" role="group" aria-labelledby="${uid}-srcl" data-srcs>${sourceChipsHTML(st)}</div>
  </div>
  <div class="field"><label class="label" for="${uid}-title" data-titlelabel>What happened?</label><input class="input" id="${uid}-title" data-f="title" maxlength="160" autocomplete="off" enterkeyhint="next" value="${esc(e.title || '')}"></div>
  <div class="field"><label class="label" for="${uid}-notes">Notes</label><textarea class="textarea" id="${uid}-notes" data-f="notes" placeholder="What was happening before? How long did it last? What helped?">${esc(e.notes || '')}</textarea></div>
  <div class="field" data-sevwrap>
    <span class="label" id="${uid}-sevl" data-sevlabel>Concern level</span>
    <div class="sev-row" role="group" aria-labelledby="${uid}-sevl">${[1, 2, 3].map((n) => `<button type="button" class="sev-btn" data-sev="${n}" aria-pressed="${st.sev === n}"><span class="sw" aria-hidden="true"></span>${SEV[n]}</button>`).join('')}</div>
  </div>
  <button class="btn primary block" type="button" data-act="save-entry">${mode === 'edit' ? 'Save changes' : 'Save entry'}</button>
  ${mode === 'edit' ? `<button class="btn ghost block mt10" type="button" data-act="repeat-entry">Log this again</button><button class="btn danger block mt10" type="button" data-act="delete-entry">Delete entry</button>${meta}` : ''}`;
}

function sourceChipsHTML(st) {
  const chip = (src, name, em, label, on) => `<button type="button" class="chip" data-src="${src}"${name ? ` data-name="${esc(name)}"` : ''} aria-pressed="${on}"><span aria-hidden="true">${em}</span>${esc(label)}</button>`;
  const rest = (skip) => SOURCES.filter((s) => !skip.includes(s.k)).map((s) => chip(s.k, '', s.em, s.label, st.src === s.k && !st.srcName)).join('');
  if (isHelper()) { const me = S.myName || 'Me'; return chip('family', me, SRC.family.em, me, st.src === 'family') + rest(['parent', 'family']); }
  const parentChips = parentNames(st.src === 'parent' ? st.srcName : '').map((n) => chip('parent', n, '👤', n, st.src === 'parent' && st.srcName === n)).join('');
  const people = peopleList(false).filter(([, x]) => x.role !== 'parent');
  const named = new Set(people.map(([, x]) => x.name));
  const fam = st.src === 'family' && !named.has(st.srcName) ? st.srcName : '';
  const personChips = people.map(([, x]) => chip(x.role, x.name, PEOPLE_ROLE[x.role].em, x.name, st.src === x.role && st.srcName === x.name)).join('');
  return parentChips + personChips + chip('family', fam, SRC.family.em, fam || SRC.family.label, st.src === 'family' && !named.has(st.srcName)) + rest(['parent', 'family']);
}
function refreshSourceChips(el) {
  if (!el || !el._st) return;
  const box = $('[data-srcs]', el); if (box) box.innerHTML = sourceChipsHTML(el._st);
}

function detailFormHTML(st, inp) {
  const spec = DETAILS[st.cat]; const cur = st.dt || {};
  const groups = spec.groups.map((g) => `<div class="field"><span class="label">${esc(g.l)}</span><div class="chips" role="group" aria-label="${esc(g.l)}">${g.opts.map((o, i) => `<button type="button" class="chip" data-dt="${g.f}|${i}" aria-pressed="${cur[g.f] === o}">${esc(o)}</button>`).join('')}</div></div>`).join('');
  const nums = spec.nums.length ? `<div class="row2">${spec.nums.map((n) => inp(n.f, n.l, `inputmode="decimal" placeholder="${esc(n.ph)}"`)).join('')}</div>` : '';
  return `${groups}${nums}<p class="hint">All optional. Tap a chip again to clear it. Patterns and gentle ideas appear in Insights.</p>`;
}
function renderExtra(el) {
  const st = el._st; const x = st.extra; const box = $('[data-extra]', el);
  const uid = st.mode === 'edit' ? 'ed' : 'lg';
  const inp = (f, label, attrs = '') => `<div class="field"><label class="label" for="${uid}-x-${f}">${label}</label><input class="input" id="${uid}-x-${f}" data-x="${f}" value="${esc(x[f] || '')}" autocomplete="off" ${attrs}></div>`;
  let html = '';
  if (DETAILS[st.cat]) html = detailFormHTML(st, inp);
  else if (st.cat === 'health') html = `<div class="row2">${inp('temp', 'Temperature (°C)', 'inputmode="decimal" placeholder="e.g. 38.2"')}</div>`;
  else if (st.cat === 'growth') html = `<div class="row2">${inp('height', 'Height (cm)', 'inputmode="decimal" placeholder="e.g. 104.5"')}${inp('weight', 'Weight (kg)', 'inputmode="decimal" placeholder="e.g. 17.2"')}</div><p class="hint">Either one is fine. Measuring without shoes, in light clothes, at about the same time of day keeps results comparable.</p>`;
  else if (ITEM_LABEL[st.cat] && st.mode === 'new' && st.batch.length >= 2) html = `${savedHTML(st)}${batchHTML(st, uid)}`;
  else if (st.cat === 'medication') html = `${savedHTML(st)}${inp('med', 'Medicine', 'placeholder="e.g. Paracetamol"')}${inp('dose', 'Dose', 'placeholder="e.g. 7.5 mL"')}<p class="hint dose-hint" data-dose-hint aria-live="polite"></p>${contentsHTML(st, uid)}`;
  else if (st.cat === 'supplement' && st.product && PRODUCTS[st.product]) html = productFormHTML(st, uid, inp);
  else if (st.cat === 'supplement') html = `${savedHTML(st)}${readyHTML()}${inp('med', 'Supplement', 'placeholder="e.g. Kids multivitamin gummy"')}${inp('dose', 'Amount given', 'placeholder="e.g. 2 gummies"')}<p class="hint dose-hint" data-dose-hint aria-live="polite"></p>${contentsHTML(st, uid)}`;
  else if (st.cat === 'bloodtest') html = labFormHTML(st, uid);
  else if (st.cat === 'sleep') {
    const k = st.sleepKind;
    const quick = st.mode === 'new' ? `<button type="button" class="btn dark block quick-wake" data-act="quick-wake"><span aria-hidden="true">🌙</span> Log a night wake-up now</button>
      <p class="hint quick-hint">One tap saves a ${QUICK_AWAKE} minute wake-up at the current time, or at the date and time you set on this form. Tap it in History to change the details.</p>` : '';
    const hint = { bed: "Pairs with the next wake-up to work out the night's sleep.", wake: "Pairs with last night's sleep time to work out how long they slept.", waking: "Time awake is taken off the night's total." }[k];
    html = `${quick}<span class="label">${quick ? 'Or choose what this entry is' : 'This entry is'}</span>
      <div class="chips">${SLEEP_KINDS.map(([v, em, l]) => `<button type="button" class="chip solid" data-kind="${v}" aria-pressed="${k === v}"><span aria-hidden="true">${em}</span>${l}</button>`).join('')}</div>
      ${k === 'waking' ? `<div class="row2 mt14">${inp('awake', 'Awake for (minutes)', `inputmode="numeric" maxlength="9" placeholder="${QUICK_AWAKE}"`)}</div>` : '<div class="mt10"></div>'}
      ${hint ? `<p class="hint sleep-hint">${hint}</p>` : ''}`;
  }
  if (ITEM_LABEL[st.cat]) html += '<div data-check></div>';
  box.innerHTML = html; box.hidden = !html;
  if (ITEM_LABEL[st.cat]) refreshCheck(el);
  // The exact-time field sits above this block; keep it in step with any time set here.
  const mt = $('[data-timelabel] + input', el);
  if (mt && mt.value !== (st.extra.time || '')) mt.value = st.extra.time || '';
  syncTimeBits(el);
}
// ---------------------------------------------------------------- supplement check (see nutrients.js)
const nrvAge = () => (AGE_GROUPS[S.profile.nrvAge] ? S.profile.nrvAge : '4-8');
const stdUnits = (key) => standardUnits(key, nrvAge());
const fullContents = (e) => (e.product && PRODUCTS[e.product] ? scaledNutrients(e.product, +e.units || stdUnits(e.product), false) : e.contents);
function checkEntriesFor(date, excludeId) {
  return live().filter((e) => e.date === date && ITEM_LABEL[e.cat] && e.id !== excludeId).map((e) => ({ ...e, contents: fullContents(e) }));
}
function pendingEntries(el) {
  const st = el._st; if (!ITEM_LABEL[st.cat]) return [];
  const date = $('[data-f="date"]', el).value || today();
  const time = String(st.extra.time || '').trim();
  const base = { date, time, tod: time ? todForTime(time) : $('[data-f="tod"]', el).value, cat: st.cat, _pending: true };
  const one = (med, dose, contents, product, units) => {
    if (product && PRODUCTS[product]) {
      const u = parseFloat(String(units || stdUnits(product)).replace(',', '.')) || 0;
      return { ...base, med, product, units: u, dose: productDose(product, u), contents: u > 0 ? scaledNutrients(product, u, false) : [] };
    }
    return { ...base, med, dose, contents: (contents || []).filter((c) => c && String(c.name || '').trim()) };
  };
  if (st.mode === 'new' && st.batch.length >= 2) return st.batch.map((b) => one(b.med, b.dose, b.contents, b.product, b.units));
  if (!String(st.extra.med || '').trim() && !st.product) return [];
  return [one(st.extra.med || PRODUCTS[st.product].name, st.extra.dose, st.contents, st.product, st.units)];
}
function dayWord(date) { return date === today() ? 'today' : `on ${fmtDayShort(date)}`; }
function checkHTML(res, o) {
  const age = AGE_GROUPS[nrvAge()];
  const flagged = res.totals.filter((t) => t.level !== 'ok').sort((a, b) => b.pct - a.pct);
  const pairs = o.pendingOnly ? res.pairs.filter((p) => p.pending) : res.pairs;
  const lines = [];
  for (const t of flagged) {
    lines.push(`<div class="chk ${t.level}"><b>${t.level === 'over' ? '↑ ' : ''}${esc(t.label)}: ${fmtNum(t.total)} ${t.unit}</b> ${t.level === 'over' ? 'is above' : 'is close to'} the upper level of ${fmtNum(t.ul)} ${t.unit} a day for ${age}.
      <small>${t.parts.map((p) => `${esc(p.src)} ${fmtNum(p.amount)} ${t.unit}${p.detail ? ` (${esc(p.detail)})` : ''}`).join(', ')}</small></div>`);
  }
  const seen = new Set();
  for (const p of pairs) {
    const k = `${p.type}|${p.a}|${p.b}`; if (seen.has(k)) continue; seen.add(k);
    if (p.type === 'iron-calcium') lines.push(`<div class="chk near"><b>Iron and calcium close together.</b> ${esc(p.a)} and ${esc(p.b)} are less than 2 hours apart. Calcium, including milk and PediaSure, can reduce how much iron is absorbed, so health services suggest giving iron at least 2 hours apart from them.</div>`);
    else lines.push(`<div class="chk near"><b>Iron and zinc close together.</b> ${esc(p.a)} and ${esc(p.b)} are less than 2 hours apart. Iron can reduce how much zinc is absorbed when they're given together.</div>`);
  }
  if (o.pendingOnly && res.tipIron) lines.push('<div class="chk tip">Tip: iron is absorbed better with vitamin C, such as a little orange juice, and away from milk.</div>');
  if (!res.totals.length && !lines.length && !res.unknown.length) return '';
  if (!flagged.length && !pairs.length && res.totals.length) lines.unshift(`<div class="chk ok">✓ Nothing logged ${esc(dayWord(o.date))} is near an upper level for ${age}.</div>`);
  if (res.unknown.length) lines.push(`<div class="chk muted">Not counted: ${res.unknown.map(esc).join(', ')}. Add the strength under "What's in it" to include ${res.unknown.length > 1 ? 'them' : 'it'}.</div>`);
  const all = res.totals.length ? `<details class="chk-all"><summary>All nutrients ${esc(dayWord(o.date))}</summary>${res.totals.map((t) => `<div class="nutri-row"><span>${esc(t.label)}</span><b>${fmtNum(t.total)} ${t.unit} <small>of ${fmtNum(t.ul)} (${Math.round(t.pct)}%)</small></b></div>`).join('')}</details>` : '';
  return `<div class="scheck">${o.title === false ? '' : `<span class="label">Supplement check ${esc(dayWord(o.date))}</span>`}${lines.join('')}${all}
    <p class="hint">${isHelper() ? `Counts only the supplements and medicines you've logged here, not what ${esc(S.profile.childName || 'your child')}'s parents have logged, and not food.` : 'Counts supplements and medicines logged in Little One, not food.'} Upper levels are from Australia's Nutrient Reference Values for everyday intake (${age}). A doctor may prescribe more on purpose, such as iron for low ferritin, so follow their advice, and ask your GP or pharmacist if you're unsure.</p></div>`;
}
// Shows how an amount is counted against the label strengths, so "2" for gummies is visibly 2 of them.
function doseHintText(dose, med, contents) {
  const cs = (contents || []).filter((c) => c && String(c.name || '').trim() && String(c.amount || '').trim());
  dose = String(dose || '').trim(); if (!cs.length || !dose) return '';
  const c = doseCount(dose, med);
  const list = entryNutrients({ med, dose, contents: cs }).filter((x) => !x.unknown).map((x) => { const l = LIMITS.find((y) => y.key === x.key); return `${l.label} ${fmtNum(x.amount)} ${l.unit}`; }).join(', ');
  if (c.n !== 1) return `Counted as ${fmtNum(c.n)}, so each strength is multiplied by ${fmtNum(c.n)}${list ? `: ${list} in total` : ''}.`;
  if (/^\d+(?:[.,]\d+)?$/.test(dose) && isLiquidName(med)) return `A liquid, so the strengths are for the whole amount given${list ? `: ${list}` : ''}.`;
  return list ? `Counted as one dose: ${list}.` : '';
}
function refreshDoseHint(el) {
  const h = $('[data-dose-hint]', el); const st = el._st; if (!h || !st) return;
  h.textContent = doseHintText(st.extra.dose, st.extra.med, st.contents);
}
function refreshCheck(el) {
  refreshDoseHint(el);
  const box = $('[data-check]', el); if (!box) return;
  const st = el._st; const date = $('[data-f="date"]', el).value || today();
  const res = dayCheck([...checkEntriesFor(date, st.id), ...pendingEntries(el)], nrvAge());
  box.innerHTML = checkHTML(res, { date, pendingOnly: true });
}
let checkTimer = null;
function scheduleCheck(el) { clearTimeout(checkTimer); checkTimer = setTimeout(() => refreshCheck(el), 250); }
function dayIssues(date) {
  const res = dayCheck(checkEntriesFor(date, null), nrvAge());
  return { res, issue: res.totals.some((t) => t.level !== 'ok') || res.pairs.length > 0, over: res.totals.some((t) => t.level === 'over') };
}
function suppCheckCardHTML(list) {
  const dates = Array.from(new Set(list.filter((e) => ITEM_LABEL[e.cat]).map((e) => e.date))).sort().reverse();
  if (!dates.length) return '';
  const days = dates.map((d) => ({ d, ...dayIssues(d) }));
  if (!days.some((x) => x.res.totals.length)) return '';
  const bad = days.filter((x) => x.issue);
  const age = AGE_GROUPS[nrvAge()];
  const summary = (x) => [
    ...x.res.totals.filter((t) => t.level !== 'ok').map((t) => `${t.label} ${t.level === 'over' ? 'above' : 'close to'} the upper level (${fmtNum(t.total)} ${t.unit})`),
    ...Array.from(new Set(x.res.pairs.map((p) => (p.type === 'iron-calcium' ? 'iron within 2 hours of calcium' : 'iron within 2 hours of zinc')))),
  ].join('; ');
  return `<div class="card"><h3 class="card-title">Supplement check</h3>
    ${bad.length ? `<p class="hint intro">${bad.length} of ${days.length} day${days.length > 1 ? 's' : ''} with supplements or medicines had something to look at (${age}). Tap a day for details.</p>
      ${bad.slice(0, 6).map((x) => `<button type="button" class="chk-day" data-check-day="${x.d}"><b>${esc(fmtDayShort(x.d))}</b><span>${esc(summary(x))}</span></button>`).join('')}`
      : `<div class="chk ok">✓ On the ${days.length} day${days.length > 1 ? 's' : ''} with supplements or medicines in this period, nothing went above or near an upper level for ${age}, and iron wasn't given within 2 hours of calcium or zinc.</div>`}
    <p class="hint">Counts what's logged in Little One, not food.</p></div>`;
}
function openDayCheck(date) {
  const { res } = dayIssues(date);
  openSheet(`Supplement check, ${fmtDayShort(date)}`, checkHTML(res, { date, title: false }) || '<p class="hint">Nothing to check for this day.</p>');
}

// Ready-made products (see products.js): nutrition comes from the label and scales with the amount given.
function readyHTML(cur) {
  return `<div class="ready"><span class="label">Ready-made</span><div class="chips">${Object.entries(PRODUCTS).map(([k, p]) => `<button type="button" class="chip${cur ? ' solid' : ''}" data-product="${k}"${cur ? ` aria-pressed="${k === cur}"` : ''}><span aria-hidden="true">${p.em || '🥛'}</span> ${esc(p.name)}</button>`).join('')}</div>
    ${cur ? '' : '<p class="hint">Fills in the nutrition from the label, scaled to the amount given.</p>'}</div>`;
}
const nutriRows = (rows) => rows.map((r) => `<div class="nutri-row"><span>${esc(r.name)}</span><b>${esc(r.amount)}</b></div>`).join('');
function unitsHint(p, u) {
  return `${esc(p.serveText)}.${u > 0 && p.mlPerUnit ? ` ${fmtAmount(u)} ${u === 1 ? p.unit : p.units} makes about ${fmtAmount(u * p.mlPerUnit)} mL.` : ''}`;
}
function productFormHTML(st, uid, inp) {
  const p = PRODUCTS[st.product]; const u = parseFloat(String(st.units).replace(',', '.')) || 0;
  const cap = p.units.charAt(0).toUpperCase() + p.units.slice(1);
  return `${savedHTML(st)}${Object.keys(PRODUCTS).length > 1 ? readyHTML(st.product) : ''}
    ${inp('med', ITEM_LABEL[st.cat], '')}
    <div class="row2">
      <div><label class="label" for="${uid}-units">${cap} given</label>
        <div class="stepper"><button type="button" class="step" data-act="units-minus" aria-label="One ${p.unit} less">−</button><input class="input" id="${uid}-units" data-units inputmode="decimal" maxlength="5" value="${esc(st.units)}"><button type="button" class="step" data-act="units-plus" aria-label="One ${p.unit} more">+</button></div>
      </div>
    </div>
    <p class="hint units-hint" data-units-hint>${unitsHint(p, u)}</p>
    <span class="label">Nutrition in this amount</span>
    <div class="nutri" data-nutri>${nutriRows(u > 0 ? scaledNutrients(st.product, u, true) : [])}</div>
    <details class="howto nutri-full"><summary>Full nutrition panel for this amount</summary><div class="nutri" data-nutri-full>${nutriRows(u > 0 ? scaledNutrients(st.product, u, false) : [])}</div></details>
    <p class="hint">From ${esc(p.source)}. ${esc(p.check || 'Check it against the label.')}</p>
    <button type="button" class="linkish" data-act="product-off">Enter the ingredients myself instead</button>`;
}
function refreshProduct(el) {
  const st = el._st; const p = PRODUCTS[st.product]; if (!p) return;
  const u = parseFloat(String(st.units).replace(',', '.')) || 0;
  if (u > 0) st.extra.dose = productDose(st.product, u);
  const set = (sel, html) => { const n = $(sel, el); if (n) n.innerHTML = html; };
  set('[data-nutri]', nutriRows(u > 0 ? scaledNutrients(st.product, u, true) : []));
  set('[data-nutri-full]', nutriRows(u > 0 ? scaledNutrients(st.product, u, false) : []));
  set('[data-units-hint]', unitsHint(p, u));
}
function useProduct(el, key, units) {
  const st = el._st; const p = PRODUCTS[key];
  st.product = key; st.productOff = false; st.units = String(units || stdUnits(key)); st.contents = [];
  if (!String(st.extra.med || '').trim() || productFor(st.extra.med) !== key) st.extra.med = p.name;
  st.extra.dose = productDose(key, parseFloat(st.units));
  if (!st.extra.time && st.mode === 'new') st.extra.time = nowHHMM();
}

// Ingredients in a product (e.g. a multivitamin gummy with vitamin D and iron), each with its strength from the label.
function contentsHTML(st, uid) {
  const what = ITEM_LABEL[st.cat].toLowerCase();
  const rows = st.contents.map((c, i) => `
    <div class="content-row">
      <input class="input" id="${uid}-c${i}-name" data-c="${i}" data-cf="name" value="${esc(c.name)}" placeholder="e.g. Vitamin D" aria-label="Ingredient" autocomplete="off" maxlength="40">
      <input class="input" id="${uid}-c${i}-amount" data-c="${i}" data-cf="amount" value="${esc(c.amount)}" placeholder="10 µg" aria-label="Strength" autocomplete="off" maxlength="20">
      <button type="button" class="icon-btn" data-cdel="${i}" aria-label="Remove ${esc(c.name || 'this ingredient')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>`).join('');
  return `<div class="contents">
    <span class="label">What's in it (optional)</span>
    ${rows ? `<div class="content-head" aria-hidden="true"><span>Ingredient</span><span>Strength</span><span></span></div>${rows}<p class="hint content-hint">Strength as printed on the label, per gummy, drop or tablet. For liquids, enter the strength in the amount given.</p>` : `<p class="hint content-hint">For products with more than one ingredient, like a multivitamin gummy. It's saved with the ${what}, so next time it fills in for you.</p>`}
    <button type="button" class="chip" data-act="add-content"><span aria-hidden="true">+</span> Add ${st.contents.length ? 'another' : 'an'} ingredient</button>
  </div>`;
}

// Medicines and supplements already logged, most recent first, so they can be added again in one tap.
function itemKey(cat, med, dose) { return `${cat}|${String(med || '').trim().toLowerCase()}|${String(dose || '').trim().toLowerCase()}`; }
function savedItems(cat) {
  const map = new Map();
  for (const e of live()) {
    if (e.cat !== cat || !String(e.med || '').trim()) continue;
    const key = itemKey(cat, e.med, e.dose);
    const at = Math.max(e.createdAt || 0, parseYmd(e.date).getTime());
    const cur = map.get(key);
    if (!cur || at > cur.at) map.set(key, { key, med: e.med.trim(), dose: String(e.dose || '').trim(), title: e.title, contents: Array.isArray(e.contents) ? e.contents : [], product: e.product || '', units: e.units || '', at, count: (cur ? cur.count : 0) + 1 });
    else cur.count++;
  }
  return Array.from(map.values())
    .filter((i) => !(S.hiddenItems[i.key] && S.hiddenItems[i.key] >= i.at))
    .sort((a, b) => b.at - a.at).slice(0, 12);
}
function savedHTML(st) {
  const items = savedItems(st.cat); st.savedList = items;
  const what = ITEM_LABEL[st.cat].toLowerCase();
  if (!items.length) return `<p class="hint saved-empty">Each ${what} you log is remembered here, so next time you can fill it in with one tap.</p>`;
  const cur = itemKey(st.cat, st.extra.med, st.extra.dose);
  const picked = st.mode === 'new' ? new Set(st.batch.map((b) => b.key)) : null;
  return `<div class="saved${st.editSaved ? ' editing' : ''}">
    <div class="saved-head"><span class="label">Used before</span><button type="button" class="mini" data-act="saved-edit">${st.editSaved ? 'Done' : 'Edit list'}</button></div>
    <div class="chips">${items.map((i, n) => `<span class="saved-chip"><button type="button" class="chip solid" data-use="${n}" aria-pressed="${picked ? picked.has(i.key) : cur === i.key}">${esc(i.med)}${i.dose ? ` <span class="n">${esc(i.dose)}</span>` : ''}</button><button type="button" class="forget" data-forget="${n}" aria-label="Remove ${esc(i.med)} from this list">×</button></span>`).join('')}</div>
    ${st.editSaved ? '<p class="hint">Removing an item only hides it from this list. Past entries stay as they are.</p>' : st.mode === 'new' ? `<p class="hint saved-tip">Tap one, or several to log them together.</p>` : ''}
  </div>`;
}
function batchHTML(st, uid) {
  const rows = st.batch.map((b, i) => {
    const p = b.product && PRODUCTS[b.product];
    const ct = p ? '' : contentsText(b);
    const amt = p
      ? `<div class="batch-amt"><input class="input" id="${uid}-b${i}" data-bi="${i}" data-bf="units" inputmode="decimal" maxlength="5" value="${esc(b.units || stdUnits(b.product))}" aria-label="${esc(p.units)} of ${esc(b.med)}"><span>${esc(p.units)}</span></div>`
      : `<input class="input" id="${uid}-b${i}" data-bi="${i}" data-bf="dose" maxlength="60" value="${esc(b.dose)}" placeholder="Amount" aria-label="Amount of ${esc(b.med)}">`;
    return `<div class="batch-row">
      <div class="batch-name"><b>${esc(b.med)}</b>${ct ? `<small>Contains ${esc(ct)}</small>` : p ? '<small>Nutrition from the label</small>' : ''}</div>
      ${amt}
      <button type="button" class="icon-btn" data-bdel="${i}" aria-label="Remove ${esc(b.med)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>`;
  }).join('');
  return `<div class="batch"><span class="label">Logging together</span>${rows}
    <p class="hint">Each is saved as its own entry, with the date, time and notes from this form.</p></div>`;
}
function batchItem(item) {
  return { key: item.key, med: item.med, dose: item.dose, title: item.title || '', contents: (item.contents || []).map((c) => ({ ...c })), product: item.product || '', units: item.units || '' };
}
function useSavedItem(el, item) {
  const st = el._st;
  st.extra.med = item.med; st.extra.dose = item.dose;
  st.contents = (item.contents || []).map((c) => ({ name: c.name || '', amount: c.amount || '' }));
  if (item.product && PRODUCTS[item.product]) useProduct(el, item.product, item.units); else st.product = '';
  const now = new Date();
  if (!st.extra.time && st.mode === 'new') st.extra.time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const t = $('[data-f="title"]', el);
  if (!t.value.trim() || t.value === st.autoTitle) { t.value = item.title || ''; st.autoTitle = t.value; }
  renderExtra(el); saveDraft(el);
}

function labFormHTML(st, uid) {
  const id = (i, f) => `${uid}-r${i}-${f}`;
  const field = (i, f, label, attrs) => `<div><label class="label" for="${id(i, f)}">${label}</label><input class="input" id="${id(i, f)}" data-r="${i}" data-rf="${f}" value="${esc(st.results[i][f])}" autocomplete="off" ${attrs}></div>`;
  const rows = st.results.map((r, i) => `
    <div class="lab-row">
      <div class="lab-top">
        <input class="input lab-name" id="${id(i, 'name')}" data-r="${i}" data-rf="name" value="${esc(r.name)}" placeholder="Test name" aria-label="Test name" autocomplete="off" maxlength="60">
        <button type="button" class="icon-btn lab-del" data-rdel="${i}" aria-label="Remove ${esc(r.name || 'this result')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      </div>
      <div class="lab-grid">
        ${field(i, 'value', 'Result', 'inputmode="decimal" maxlength="20" placeholder="e.g. 12"')}
        ${field(i, 'unit', 'Unit', 'maxlength="20" autocapitalize="off"')}
        ${field(i, 'low', 'Normal from', 'inputmode="decimal" maxlength="12"')}
        ${field(i, 'high', 'Normal to', 'inputmode="decimal" maxlength="12"')}
      </div>
      <div class="lab-flag" data-flag="${i}">${flagHTML(labFlag(r))}</div>
    </div>`).join('');
  const have = new Set(st.results.map((r) => labKey(r.name)));
  const names = [];
  [...labSeries(live()).map((s) => s.name), ...LAB_PRESETS.map((p) => p.name)].forEach((n) => { const k = labKey(n); if (!have.has(k) && !names.some((x) => labKey(x) === k)) names.push(n); });
  return `<span class="label">Results</span>
    ${rows || '<p class="hint lab-empty">Add each result from the report, starting with a test below.</p>'}
    <span class="label lab-add-label">Add a result</span>
    <div class="chips">${names.slice(0, 10).map((n) => `<button type="button" class="chip" data-radd="${esc(n)}"><span aria-hidden="true">+</span> ${esc(n)}</button>`).join('')}<button type="button" class="chip" data-radd=""><span aria-hidden="true">+</span> Other test</button></div>
    <p class="hint">Copy the normal range printed next to each result. Ranges differ between labs and ages, so Little One compares against the range you enter. Next time, it fills in the last range you used.</p>`;
}

function syncTimeBits(el) {
  const st = el._st; if (!st) return;
  const lab = $('[data-timelabel]', el); const wrap = $('[data-todwrap]', el);
  if (lab) {
    const sk = st.cat === 'sleep' ? { bed: 'Asleep at', wake: 'Woke up at', waking: 'Woke at' }[st.sleepKind] : '';
    lab.textContent = sk || (ITEM_LABEL[st.cat] ? 'Time given' : st.cat === 'appointment' ? 'Appointment time' : 'Time');
  }
  if (wrap) wrap.hidden = !!st.extra.time;
}
function sleepKindOn(st) { return st.cat === 'sleep' && SLEEP_KIND_KEYS.includes(st.sleepKind); }
function syncFormBits(el) {
  const st = el._st;
  const wrap = $('[data-sevwrap]', el); wrap.hidden = NO_CONCERN.has(st.cat);
  const sk = sleepKindOn(st);
  $('[data-sevlabel]', el).textContent = 'Concern level (optional)';
  $('[data-f="title"]', el).placeholder = sk ? ({ bed: 'e.g. Settled quickly after a story', wake: 'e.g. Woke up happy', waking: 'e.g. Needed a drink of water' }[st.sleepKind]) : (CAT[st.cat] || CAT.other).ph;
  $('[data-titlelabel]', el).textContent = ITEM_LABEL[st.cat] || sk ? 'Description (optional)' : 'What happened?';
  if (st.mode === 'new') {
    const n = ITEM_LABEL[st.cat] ? st.batch.length : 0;
    $('[data-act="save-entry"]', el).textContent = n >= 2 ? `Save ${n} ${ITEM_PLURAL[st.cat]}` : 'Save entry';
  }
  syncTimeBits(el);
}
function nowHHMM() { const n = new Date(); return `${pad(n.getHours())}:${pad(n.getMinutes())}`; }
function autoSleepKind(el) {
  const st = el._st;
  if (st.cat !== 'sleep' || st.kindTouched) return;
  st.sleepKind = kindForTod($('[data-f="tod"]', el).value);
  if (st.sleepKind && !st.extra.time && st.mode === 'new') st.extra.time = nowHHMM();
  if (st.sleepKind === 'waking' && !st.extra.awake) st.extra.awake = QUICK_AWAKE;
}

function mountForm(el, entry, mode) {
  const e = entry || {};
  const src = e.src && SRC[e.src] && !(isHelper() && e.src === 'parent') ? e.src : homeSrc();
  const st = {
    mode, id: mode === 'edit' ? e.id : null,
    cat: e.cat || '', src,
    srcName: src === 'parent' ? (e.srcName || (mode === 'edit' ? e.by : '') || S.myName || 'Me') : src === 'family' ? (e.srcName || (isHelper() ? S.myName || 'Me' : '')) : (e.srcName || ''),
    sev: e.sev || 0,
    extra: { temp: e.temp || '', height: e.height || '', weight: e.weight || '', med: e.med || '', dose: e.dose || '', time: e.time || (mode === 'new' && !('time' in e) ? nowHHMM() : ''), awake: e.awake || '', mins: e.mins || '', hrs: e.hrs || '', melt: e.melt || '' },
    dt: cleanDetail(e.cat, e.dt),
    timeTouched: mode === 'edit' || !!e.timeTouched, dateTouched: mode === 'edit' || !!e.dateTouched, mountDate: '', autoTime: '',
    results: Array.isArray(e.results) ? e.results.map((r) => ({ name: r.name || '', value: r.value || '', unit: r.unit || '', low: r.low || '', high: r.high || '' })) : [],
    contents: Array.isArray(e.contents) ? e.contents.map((c) => ({ name: c.name || '', amount: c.amount || '' })) : [],
    product: e.product && PRODUCTS[e.product] ? e.product : '', units: e.units != null && e.units !== '' ? String(e.units) : '', productOff: false,
    batch: mode === 'new' && Array.isArray(e.batch) ? e.batch : [],
    srcTouched: mode === 'edit', srcAuto: false,
    sleepKind: e.sleep || '', kindTouched: mode === 'edit' || !!e.kindTouched,
  };
  el._st = st;
  el.innerHTML = formHTML(st, e, mode);
  st.mountDate = $('[data-f="date"]', el).value;
  if (mode === 'new' && !st.timeTouched) st.autoTime = st.extra.time;
  $('[data-f="tod"]', el).value = st.extra.time ? todForTime(st.extra.time) : e.tod || currentTod();
  renderExtra(el); syncFormBits(el);

  el.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b || !el.contains(b)) return;
    if (b.dataset.cat) {
      if (st.cat !== b.dataset.cat) { st.batch = []; st.dt = {}; } // a selection belongs to one area
      st.cat = b.dataset.cat;
      $$('.cat-btn', el).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (st.cat === 'bloodtest' && !st.srcTouched && st.src === homeSrc()) { st.src = 'doctor'; st.srcName = ''; st.srcAuto = true; refreshSourceChips(el); }
      else if (st.cat !== 'bloodtest' && st.srcAuto) { st.src = homeSrc(); st.srcName = S.myName || 'Me'; st.srcAuto = false; refreshSourceChips(el); }
      autoSleepKind(el);
      renderExtra(el); syncFormBits(el); saveDraft(el);
    } else if (b.dataset.dt) {
      const [f, i] = b.dataset.dt.split('|'); const g = (DETAILS[st.cat] || { groups: [] }).groups.find((x) => x.f === f); const v = g && g.opts[+i];
      if (v) { if (st.dt[f] === v) delete st.dt[f]; else st.dt[f] = v; $$(`[data-dt^="${f}|"]`, el).forEach((x) => x.setAttribute('aria-pressed', String(st.dt[f] === g.opts[+x.dataset.dt.split('|')[1]]))); saveDraft(el); }
    } else if (b.hasAttribute('data-kind')) {
      st.sleepKind = b.dataset.kind; st.kindTouched = true;
      if (st.sleepKind && !st.extra.time && st.mode === 'new') st.extra.time = nowHHMM();
      if (st.sleepKind === 'waking' && !st.extra.awake) st.extra.awake = QUICK_AWAKE;
      renderExtra(el); syncFormBits(el); saveDraft(el);
    } else if (b.dataset.src) {
      st.src = b.dataset.src; st.srcName = b.dataset.name || ''; st.srcTouched = true; st.srcAuto = false;
      $$('[data-src]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      saveDraft(el);
    } else if (b.dataset.sev) {
      st.sev = st.sev === +b.dataset.sev ? 0 : +b.dataset.sev; // tap the chosen level again to clear it
      $$('.sev-btn', el).forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.sev === st.sev)));
      saveDraft(el);
    } else if (b.dataset.act === 'save-entry') {
      await saveForm(el);
    } else if (b.dataset.use) {
      const item = st.savedList && st.savedList[+b.dataset.use]; if (!item) return;
      if (st.mode !== 'new') { useSavedItem(el, item); return; }
      const at = st.batch.findIndex((x) => x.key === item.key);
      if (at >= 0) st.batch.splice(at, 1);
      else {
        if (st.batch.length === 1 && st.extra.med === st.batch[0].med) {
          // Carry over any change made to the first item before adding a second.
          const first = st.batch[0]; first.dose = st.extra.dose; first.units = st.units || first.units;
          if (!first.product) first.contents = st.contents.filter((c) => c.name).map((c) => ({ ...c }));
        }
        st.batch.push(batchItem(item));
      }
      if (st.batch.length === 1) useSavedItem(el, st.savedList.find((x) => x.key === st.batch[0].key) || st.batch[0]);
      else {
        if (!st.batch.length) { st.extra.med = ''; st.extra.dose = ''; st.contents = []; st.product = ''; st.units = ''; }
        renderExtra(el);
      }
      syncFormBits(el); saveDraft(el);
    } else if (b.dataset.forget) {
      const item = st.savedList && st.savedList[+b.dataset.forget];
      if (item) { S.hiddenItems[item.key] = Date.now(); st.batch = st.batch.filter((x) => x.key !== item.key); renderExtra(el); syncFormBits(el); toast(`${item.med} removed from the list`); kvSet('hiddenItems', S.hiddenItems).catch(() => {}); }
    } else if (b.hasAttribute('data-radd')) {
      const name = b.dataset.radd;
      const preset = LAB_PRESETS.find((p) => labKey(p.name) === labKey(name));
      const prev = name ? lastRangeFor(name) : null;
      st.results.push({ name, value: '', unit: (prev && prev.unit) || (preset && preset.unit) || '', low: prev ? prev.low : '', high: prev ? prev.high : '' });
      renderExtra(el); saveDraft(el);
      const f = $(`[data-r="${st.results.length - 1}"][data-rf="${name ? 'value' : 'name'}"]`, el); if (f) f.focus();
    } else if (b.dataset.product) {
      st.batch = []; useProduct(el, b.dataset.product); renderExtra(el); syncFormBits(el); saveDraft(el);
    } else if (b.dataset.bdel !== undefined) {
      st.batch.splice(+b.dataset.bdel, 1);
      if (st.batch.length === 1) useSavedItem(el, st.batch[0]); else renderExtra(el);
      syncFormBits(el); saveDraft(el);
    } else if (b.dataset.act === 'units-minus' || b.dataset.act === 'units-plus') {
      const u = parseFloat(String(st.units).replace(',', '.')) || stdUnits(st.product);
      const next = b.dataset.act === 'units-plus' ? Math.min(30, u + 1) : Math.max(PRODUCTS[st.product].minUnits || 0.5, u - 1);
      st.units = fmtAmount(next); const inpU = $('[data-units]', el); if (inpU) inpU.value = st.units;
      refreshProduct(el); scheduleCheck(el); saveDraft(el);
    } else if (b.dataset.act === 'product-off') {
      const u = parseFloat(String(st.units).replace(',', '.')) || 0;
      st.contents = u > 0 ? scaledNutrients(st.product, u, true) : [];
      st.product = ''; st.productOff = true; renderExtra(el); saveDraft(el);
    } else if (b.dataset.act === 'add-content') {
      st.contents.push({ name: '', amount: '' }); renderExtra(el); saveDraft(el);
      const f = $(`[data-c="${st.contents.length - 1}"][data-cf="name"]`, el); if (f) f.focus();
    } else if (b.dataset.cdel !== undefined) {
      st.contents.splice(+b.dataset.cdel, 1); renderExtra(el); saveDraft(el);
    } else if (b.dataset.rdel !== undefined) {
      st.results.splice(+b.dataset.rdel, 1); renderExtra(el); saveDraft(el);
    } else if (b.dataset.act === 'saved-edit') {
      st.editSaved = !st.editSaved; renderExtra(el);
    } else if (b.dataset.act === 'save-entry') {
      await saveForm(el);
    } else if (b.dataset.act === 'quick-wake') {
      await quickWake(el);
    } else if (b.dataset.act === 'repeat-entry') {
      repeatEntry(S.entries.get(st.id));
    } else if (b.dataset.act === 'delete-entry') {
      await deleteEntry(st.id);
    }
  };
  el.oninput = (ev) => {
    const t = ev.target;
    const f = t.dataset.x; if (f) st.extra[f] = t.value;
    if (t.dataset.bi !== undefined && t.dataset.bf) { const b = st.batch[+t.dataset.bi]; if (b) b[t.dataset.bf] = t.value; }
    if (t.dataset.f === 'date' && ev.isTrusted !== false) st.dateTouched = true;
    if (t.dataset.x === 'time') {
      if (ev.isTrusted !== false) st.timeTouched = true;
      if (t.value) { const tod = todForTime(t.value); if (tod) $('[data-f="tod"]', el).value = tod; }
      syncTimeBits(el);
    }
    if (t.dataset.cf && t.dataset.c !== undefined) { const c = st.contents[+t.dataset.c]; if (c) c[t.dataset.cf] = t.value; }
    if (t.hasAttribute('data-units')) { st.units = t.value; refreshProduct(el); }
    if (ITEM_LABEL[st.cat]) scheduleCheck(el);
    if (t.dataset.rf && t.dataset.r !== undefined) {
      const r = st.results[+t.dataset.r];
      if (r) { r[t.dataset.rf] = t.value; const fl = $(`[data-flag="${t.dataset.r}"]`, el); if (fl) fl.innerHTML = flagHTML(labFlag(r)); }
    }
    saveDraft(el);
  };
  el.onchange = (ev) => {
    el.oninput(ev);
    const t = ev.target;
    if (t.dataset.x === 'time' && t.value) {
      // Keep "time of day" in step with the exact time entered.
      const tod = todForTime(t.value); const sel = $('[data-f="tod"]', el);
      if (tod && sel.value !== tod) { sel.value = tod; if (st.cat === 'sleep' && !st.kindTouched) { autoSleepKind(el); renderExtra(el); syncFormBits(el); } }
    }
    if (t.dataset.f === 'tod' && st.cat === 'sleep' && !st.kindTouched) { autoSleepKind(el); renderExtra(el); syncFormBits(el); }
    if (t.dataset.f === 'date' && ITEM_LABEL[st.cat]) scheduleCheck(el);
    if (t.dataset.f === 'date' && st.mode === 'new' && !st.timeTouched && t.value && t.value !== today() && st.extra.time) {
      // Logging an earlier day: drop the automatic "now" time so it isn't recorded by mistake.
      st.extra.time = ''; renderExtra(el);
    }
    if (t.dataset.x === 'med' && st.cat === 'supplement' && !st.product && !st.productOff) {
      // Typing a ready-made product's name switches to its nutrition panel.
      const k = productFor(t.value); if (k) { useProduct(el, k); renderExtra(el); }
    }
    if (t.dataset.rf === 'name') {
      // A known test name fills in its usual unit and the last normal range used for it.
      const r = st.results[+t.dataset.r]; if (!r || !r.name.trim()) return;
      const prev = lastRangeFor(r.name); const preset = LAB_PRESETS.find((p) => labKey(p.name) === labKey(r.name));
      let changed = false;
      if (!r.unit && ((prev && prev.unit) || preset)) { r.unit = (prev && prev.unit) || preset.unit; changed = true; }
      if (prev && !r.low && !r.high && (prev.low || prev.high)) { r.low = prev.low; r.high = prev.high; changed = true; }
      if (changed) renderExtra(el);
    }
  };
}

let draftTimer = null;
function saveDraft(el) {
  if (!el._st || el._st.mode !== 'new') return;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    const st = el._st;
    const d = {
      date: $('[data-f="date"]', el).value, tod: $('[data-f="tod"]', el).value,
      title: $('[data-f="title"]', el).value, notes: $('[data-f="notes"]', el).value,
      cat: st.cat, src: st.src, srcName: st.srcName, sev: st.sev, ...st.extra, results: st.results, contents: st.contents, product: st.product, units: st.units, batch: st.batch, timeTouched: st.timeTouched, dateTouched: st.dateTouched, sleep: st.sleepKind, kindTouched: st.kindTouched, dt: st.dt, savedAt: Date.now(),
    };
    if (d.title || d.notes || d.cat) kvSet('draft', d).catch(() => {}); else kvDel('draft').catch(() => {});
  }, 400);
}

async function mountLogForm() {
  const el = $('#log-form');
  let draft = null;
  try { draft = await kvGet('draft'); } catch (e) { /* ignore */ }
  if (draft && Date.now() - (draft.savedAt || 0) > 3 * 86400000) draft = null;
  // A draft that still has its automatic date and time is out of date once some time has passed.
  if (draft && !draft.timeTouched && !draft.dateTouched && Date.now() - (draft.savedAt || 0) > 10 * 60000) { delete draft.time; delete draft.date; delete draft.tod; }
  mountForm(el, draft, 'new');
}

// The fields on screen are the truth when saving: take whatever time and date are showing, even if the phone
// didn't send an event for them (iOS pickers can save before they report a change). A time that was only
// filled in automatically is dropped when the entry is for an earlier day, so it can't pass as "now".
function settleClock(el) {
  const st = el._st; if (!st || st.mode !== 'new') return;
  const tf = $('[data-x="time"]', el); const df = $('[data-f="date"]', el);
  if (tf && tf.value !== (st.extra.time || '')) st.extra.time = tf.value;
  if (tf && !st.timeTouched && tf.value !== (st.autoTime || '')) st.timeTouched = true;
  if (df && df.value && df.value !== st.mountDate) st.dateTouched = true;
  if (!st.timeTouched && st.extra.time && df && df.value && df.value !== today()) { st.extra.time = ''; if (tf) tf.value = ''; }
}
// Back in the app after a while: an untouched form moves to the current date and time.
function refreshFormClock() {
  renderHeader();
  if ((S.tab === 'today' || !S.tab) && $('#app').dataset.screen === 'main') { try { renderRoutineCard(); if (S.sheetCard !== 'meds-card') renderMedsCard(); renderToday(); } catch (e) { /* ignore */ } }
  if (S.tab === 'today' || !S.tab) renderOutlook();
  const el = $('#log-form'); const st = el && el._st;
  if (!st || st.mode !== 'new' || st.timeTouched || st.dateTouched) return;
  const df = $('[data-f="date"]', el);
  if ($('[data-f="title"]', el).value || $('[data-f="notes"]', el).value) return;
  if (df.value !== today() || (st.extra.time && st.extra.time !== nowHHMM())) {
    df.value = today(); df.max = today(); st.mountDate = df.value;
    if (st.extra.time) { st.extra.time = nowHHMM(); st.autoTime = st.extra.time; const tf = $('[data-x="time"]', el); if (tf) tf.value = st.extra.time; }
    const tod = st.extra.time ? todForTime(st.extra.time) : currentTod();
    if (tod) $('[data-f="tod"]', el).value = tod;
    if (st.cat === 'sleep' && !st.kindTouched) autoSleepKind(el);
    syncTimeBits(el);
  }
}

// Say when an entry was saved for, so a wrong time or date shows straight away.
function savedWhen(date, time) {
  const day = date === today() ? '' : date === addDays(today(), -1) ? ' for yesterday' : ` for ${fmtDayShort(date)}`;
  return time ? `${day || ' for today'} at ${fmtTime(time)}` : day;
}
async function saveForm(el) {
  settleClock(el);
  const st = el._st;
  const val = (f) => $(`[data-f="${f}"]`, el).value;
  const title = val('title').trim(); const notes = val('notes').trim();
  const date = val('date'); const tod = st.extra.time ? (todForTime(st.extra.time) || val('tod')) : val('tod');
  if (!st.cat) { toast('Choose an area first'); return; }
  if (st.mode === 'new' && ITEM_LABEL[st.cat] && st.batch.length >= 2) { await saveBatch(el); return; }
  const prodOn = st.cat === 'supplement' && st.product && PRODUCTS[st.product];
  const prodUnits = prodOn ? parseFloat(String(st.units).replace(',', '.')) : 0;
  if (prodOn) {
    if (!(prodUnits > 0)) { toast(`Add how many ${PRODUCTS[st.product].units} were given`); const f = $('[data-units]', el); if (f) f.focus(); return; }
    st.extra.dose = productDose(st.product, prodUnits);
    if (!String(st.extra.med || '').trim()) st.extra.med = PRODUCTS[st.product].name;
  }
  if (ITEM_LABEL[st.cat] && !String(st.extra.med || '').trim()) { toast(`Add the ${ITEM_LABEL[st.cat].toLowerCase()} name`); const m = $('[data-x="med"]', el); if (m) m.focus(); return; }
  const keepNow = EXTRA_FIELDS[st.cat] || [];
  const hasDetail = (f) => keepNow.includes(f) && String(st.extra[f] || '').trim();
  let results = [];
  if (st.cat === 'bloodtest') {
    const rows = st.results.map((r) => ({ name: String(r.name || '').trim().slice(0, 60), value: String(r.value || '').trim().slice(0, 20), unit: String(r.unit || '').trim().slice(0, 20), low: String(r.low || '').trim().slice(0, 12), high: String(r.high || '').trim().slice(0, 12) }));
    const noValue = rows.find((r) => r.name && !r.value);
    if (noValue) { toast(`Add the result for ${noValue.name}, or remove it`); return; }
    results = rows.filter((r) => r.name && r.value);
    if (!results.length) { toast('Add at least one result, with the test name and value'); return; }
  }
  const sk = sleepKindOn(st);
  if (sk && !hasDetail('time')) { toast(st.sleepKind === 'bed' ? 'Add the time they went to sleep' : 'Add the time they woke up'); const tf = $('[data-x="time"]', el); if (tf) tf.focus(); return; }
  if (st.cat === 'growth') {
    const h = String(st.extra.height || '').trim(); const w = String(st.extra.weight || '').trim();
    if (!h && !w) { toast('Add a height or a weight'); const f = $('[data-x="height"]', el); if (f) f.focus(); return; }
    if (h && !isFinite(growthNum(h, 'height'))) { toast('Height should be in centimetres, between 30 and 200'); $('[data-x="height"]', el).focus(); return; }
    if (w && !isFinite(growthNum(w, 'weight'))) { toast('Weight should be in kilograms, between 2 and 120'); $('[data-x="weight"]', el).focus(); return; }
  }
  if (!title && !notes && !hasDetail('med') && !hasDetail('temp') && !hasDetail('height') && !hasDetail('weight') && !results.length && !sk && !hasMoment(st.cat, st.dt, st.extra)) { toast('Add a short description or a note'); $('[data-f="title"]', el).focus(); return; }
  if (!date) { toast('Choose a date'); return; }
  if (date > today()) { toast("The date can't be in the future"); return; }
  const now = Date.now();
  const prev = st.id ? S.entries.get(st.id) : null;
  const e = prev && !prev.deleted ? { ...prev } : { id: Sync.randomId(12), createdAt: now, by: S.myName || '', byDev: S.deviceId };
  Object.assign(e, {
    date, tod, cat: st.cat, src: st.src, srcName: st.srcName || '',
    title: title.slice(0, 160), notes: notes.slice(0, 8000), sev: NO_CONCERN.has(st.cat) ? 1 : st.sev || 0, updatedAt: now,
  });
  const keep = [...(EXTRA_FIELDS[st.cat] || []), 'time'];
  if (sk && st.sleepKind === 'waking') keep.push('awake');
  for (const f of ['temp', 'height', 'weight', 'med', 'dose', 'time', 'awake']) {
    const v = String(st.extra[f] || '').trim();
    if (keep.includes(f) && v) e[f] = v.slice(0, 60); else delete e[f];
  }
  const dd = cleanDetail(st.cat, st.dt); if (Object.keys(dd).length) e.dt = dd; else delete e.dt;
  for (const f of DETAIL_NUMS) { const v = DETAILS[st.cat] && DETAILS[st.cat].nums.some((n) => n.f === f) ? cleanNum(st.extra[f]) : ''; if (v) e[f] = v; else delete e[f]; }
  if (results.length) e.results = results; else delete e.results;
  const contents = ITEM_LABEL[st.cat] ? st.contents.map((c) => ({ name: String(c.name || '').trim().slice(0, 40), amount: String(c.amount || '').trim().slice(0, 20) })).filter((c) => c.name) : [];
  if (contents.length) e.contents = contents; else delete e.contents;
  if (prodOn) { e.product = st.product; e.units = prodUnits; e.contents = scaledNutrients(st.product, prodUnits, true); } else { delete e.product; delete e.units; }
  if (sk) e.sleep = st.sleepKind; else delete e.sleep;
  if (prev) e.editedBy = S.myName || '';
  S.entries.set(e.id, e);
  try { await putEntries([e]); } catch (err) { toast("Couldn't save on this phone: " + (err.message || err)); return; }
  scheduleSync();
  if (st.mode === 'edit') {
    closeSheet(); renderDependent(); toast('Changes saved');
  } else {
    clearTimeout(draftTimer); await kvDel('draft').catch(() => {});
    mountForm(el, null, 'new');
    if (S.fromTile) { S.fromTile = false; $('#log-form').classList.remove('from-tile'); switchTab('today'); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(`Entry saved${savedWhen(date, e.time)}`, { label: 'View', fn: () => switchTab('history') });
  }
}

async function saveBatch(el) {
  settleClock(el);
  const st = el._st; const val = (f) => $(`[data-f="${f}"]`, el).value;
  const date = val('date');
  if (!date) { toast('Choose a date'); return; }
  if (date > today()) { toast("The date can't be in the future"); return; }
  const time = String(st.extra.time || '').trim();
  const tod = time ? (todForTime(time) || val('tod')) : val('tod');
  const title = val('title').trim(); const notes = val('notes').trim();
  const now = Date.now(); const list = [];
  for (const b of st.batch) {
    const e = {
      id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId,
      date, tod, cat: st.cat, src: st.src, srcName: st.srcName || '',
      title: (title || b.title || '').slice(0, 160), notes: notes.slice(0, 8000), sev: NO_CONCERN.has(st.cat) ? 1 : st.sev || 0, med: b.med,
    };
    if (time) e.time = time;
    const p = b.product && PRODUCTS[b.product];
    if (p) {
      const u = parseFloat(String(b.units || stdUnits(b.product)).replace(',', '.'));
      if (!(u > 0)) { toast(`Add how many ${p.units} of ${b.med}`); return; }
      e.product = b.product; e.units = u; e.dose = productDose(b.product, u); e.contents = scaledNutrients(b.product, u, true);
    } else {
      const d = String(b.dose || '').trim(); if (d) e.dose = d.slice(0, 60);
      const c = (b.contents || []).filter((x) => x && String(x.name || '').trim()).map((x) => ({ name: String(x.name).trim().slice(0, 40), amount: String(x.amount || '').trim().slice(0, 20) }));
      if (c.length) e.contents = c;
    }
    list.push(e);
  }
  list.forEach((e) => S.entries.set(e.id, e));
  try { await putEntries(list); } catch (err) { toast("Couldn't save on this phone: " + (err.message || err)); return; }
  scheduleSync();
  clearTimeout(draftTimer); await kvDel('draft').catch(() => {});
  const word = ITEM_PLURAL[st.cat];
  mountForm(el, null, 'new');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderDependent();
  toast(`${list.length} ${word} saved${savedWhen(date, time)}`, {
    label: 'Undo',
    fn: async () => {
      const tombs = list.map((e) => ({ id: e.id, deleted: true, updatedAt: Date.now(), by: S.myName || '' }));
      tombs.forEach((t) => S.entries.set(t.id, t)); await putEntries(tombs); scheduleSync(); renderDependent(); toast(`${list.length} ${word} removed`);
    },
  });
}

async function quickWake(el) {
  // Uses the date and time on the form if they were changed (a wake-up logged from memory), otherwise right now.
  settleClock(el); const st = el._st; const df = $('[data-f="date"]', el);
  const date = st.dateTouched && df && df.value ? df.value : today();
  if (date > today()) { toast("The date can't be in the future"); return; }
  let time = st.timeTouched && st.extra.time ? st.extra.time : (date === today() ? nowHHMM() : '');
  if (!time) { toast('Add the time of the wake-up first'); const tf = $('[data-x="time"]', el); if (tf) tf.focus(); return; }
  const now = Date.now();
  const e = {
    id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId,
    date, tod: todForTime(time) || currentTod(), time, cat: 'sleep', sleep: 'waking', awake: QUICK_AWAKE,
    src: homeSrc(), srcName: S.myName || 'Me', title: '', notes: '', sev: 0,
  };
  S.entries.set(e.id, e);
  try { await putEntries([e]); } catch (err) { toast("Couldn't save on this phone: " + (err.message || err)); return; }
  scheduleSync();
  clearTimeout(draftTimer); await kvDel('draft').catch(() => {});
  mountForm(el, null, 'new');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderDependent();
  toast(`Night wake-up logged${savedWhen(e.date, e.time)}`, {
    label: 'Undo',
    fn: async () => {
      const tomb = { id: e.id, deleted: true, updatedAt: Date.now(), by: S.myName || '' };
      S.entries.set(e.id, tomb); await putEntries([tomb]); scheduleSync(); renderDependent(); toast('Wake-up removed');
    },
  });
}

function repeatEntry(e) {
  if (!e || e.deleted) return;
  const now = new Date();
  const k0 = srcKey(e); const k = k0 === 'parent' || k0 === 'family' ? homeSrc() : k0;
  const draft = {
    date: today(), tod: currentTod(), cat: e.cat, title: e.title, notes: '',
    src: k, srcName: k === homeSrc() ? (S.myName || 'Me') : '', sev: e.sev,
    med: e.med || '', dose: e.dose || '', temp: '', height: '', weight: '', time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    results: Array.isArray(e.results) ? e.results.map((r) => ({ name: r.name, unit: r.unit || '', low: r.low || '', high: r.high || '', value: '' })) : [],
    sleep: e.sleep || '', kindTouched: !!e.sleep,
    contents: Array.isArray(e.contents) ? e.contents.map((c) => ({ name: c.name, amount: c.amount || '' })) : [],
    product: e.product || '', units: e.units || '',
  };
  closeSheet(); switchTab('log');
  const el = $('#log-form'); mountForm(el, draft, 'new'); saveDraft(el);
  toast('Filled in from that entry. Check the details, then tap Save entry.');
}

async function deleteEntry(id) {
  const prev = S.entries.get(id); if (!prev) return;
  const tomb = { id, deleted: true, updatedAt: Date.now(), by: S.myName || '' };
  S.entries.set(id, tomb); await putEntries([tomb]);
  scheduleSync(); closeSheet(); renderDependent();
  toast('Entry deleted', {
    label: 'Undo',
    fn: async () => {
      const back = { ...prev, updatedAt: Date.now() };
      S.entries.set(id, back); await putEntries([back]);
      scheduleSync(); renderDependent(); toast('Entry restored');
    },
  });
}

// Ate tile entries and rated lunch boxes, shown in History as Eating.
function eatAsEntries() {
  const out = []; const brs = schoolCfg().breaks;
  for (const e of S.entries.values()) {
    if (!e || e.deleted || !e.date) continue;
    if (e.cat === 'eat' && e.kind === 'level') continue;
    if (e.cat === 'eat' && (e.kind === 'meal' || e.kind === 'snack') && PORTIONS[e.portion]) out.push({ ...e, cat: 'eating', title: `${e.kind === 'snack' ? 'Snack' : 'Meal'}${e.title ? `: ${e.title}` : ''}`, notes: [`${PORTIONS[e.portion]} eaten`, e.notes].filter(Boolean).join('. '), _eat: 1 });
    else if (e.cat === 'lunch' && e.rated) { const br = brs.find((x) => x.id === e.breakId); const it = cleanLunchItems(e.items); out.push({ ...e, cat: 'eating', time: e.time || '', title: `Lunch box${br ? ` (${br.name})` : ''}`, notes: it.map((i) => `${i.name}: ${(EATEN[i.eaten] || 'not rated').toLowerCase()}${i.part ? ` (${i.part})` : ''}`).join(', '), _eat: 1 }); }
  }
  return out;
}
function moreAsEntries() {
  const out = []; const taps = new Map(); const plans = medPlans(); const helper = isHelper();
  const mins = (m) => (m ? minText(m) : '');
  // No clock time given (a quick +30, say): place it where it was added that day, without claiming that's when it happened.
  const part = (e) => { const d = new Date(e.createdAt || 0); return e.createdAt && ymd(d) === e.date ? todOf(hmFromMs(e.createdAt)) : ''; };
  const push = (e, cat, title, notes, time = e.time || '') => out.push({ id: `mx:${e.id}`, cat, date: e.date, time, tod: time ? todOf(time) : part(e), title, notes: notes.filter(Boolean).join(' · '), sev: 0, src: e.src || 'parent', srcName: e.srcName || '', by: e.by || '', createdAt: e.createdAt || 0, updatedAt: e.updatedAt || 0, _mx: 1 });
  for (const e of S.entries.values()) {
    if (!e || e.deleted || !e.date) continue; const to = e.time && e.end ? `Until ${fmtTime(e.end)}` : '';
    if (e.cat === 'with') { const c = cleanWith(e); if (c) push(e, 'with', `${WITH_KINDS[c.kind]}: ${c.who}`, [mins(c.mins), to, c.note]); continue; }
    if (helper) continue;
    if (e.cat === 'activity' && ACT_KINDS[e.kind]) { const pr = pramMins(e); push(e, 'activity', `${ACT_KINDS[e.kind].label}${e.mins ? `, ${mins(e.mins)}` : ''}`, [pr ? (pr < e.mins ? `${mins(pr)} in the pram` : 'In the pram') : '', to]); }
    else if (e.cat === 'screen' && SCR_KINDS[e.kind]) push(e, 'screen', `${SCR_KINDS[e.kind].label}${e.mins ? `, ${mins(e.mins)}` : ''}`, [to]);
    else if (e.cat === 'meddose') {
      const p = plans[e.planId]; if (p && isPrn(p) && e.status !== 'missed') continue; // already listed with the sick-day entries
      const log = S.entries.get(`${e.id}l`); if (log && !log.deleted) continue; // already listed as a supplement
      push(e, 'medication', `${e.backupName || (p ? p.name : 'Medicine')} ${e.status === 'missed' ? 'missed' : e.status === 'late' ? 'given late' : 'given'}${e.amount ? ` · ${e.amount}` : ''}`, [], e.takenAt || e.slot || '');
    } else if (e.cat === 'sidefx' && Array.isArray(e.effects)) push(e, 'health', `Noticed: ${e.effects.map(labelOfEffect).join(', ')}`, [e.planName, e.notes]);
    else if (e.cat === 'eat' && e.kind === 'level' && EAT_LEVELS[e.level]) push(e, 'eating', `Ate overall: ${typeof EAT_LEVELS[e.level] === 'string' ? EAT_LEVELS[e.level] : EAT_LEVELS[e.level].label}`, [], '');
    else if (e.cat === 'dayfeel' && (e.rating || (e.tags || []).length)) { const f = DAYFEEL.find((x) => x[0] === e.rating); push(e, 'day', f ? `Day felt: ${f[2]}` : 'About the day', (e.tags || []).filter((t) => TAG[t]).map((t) => TAG[t].label), ''); }
    else if (e.cat === 'tally' && TALLY[e.kind]) { const k = `${e.date}|${e.kind}`; if (!taps.has(k)) taps.set(k, []); taps.get(k).push(e); }
  }
  // Quick taps: one line a day for each kind, not one for every tap.
  taps.forEach((list, k) => {
    list.sort((x, y) => String(x.time || '').localeCompare(String(y.time || ''))); const l = list[list.length - 1]; const [date, kind] = k.split('|');
    out.push({ id: `tl:${k}`, cat: 'behaviour', date, time: l.time || '', tod: todOf(l.time), title: `${TALLY[kind].label}, ${list.length === 1 ? 'once' : `${list.length} times`}`, notes: list.map((x) => (x.time ? fmtTime(x.time) : '')).filter(Boolean).join(', '), sev: 0, src: 'parent', srcName: '', by: '', createdAt: l.createdAt || 0, updatedAt: 0, _mx: 1 });
  });
  return out;
}
// Open one of them where it can be changed, or a small page to see it and delete it.
function openMore(e) {
  if (e.cat === 'activity') return openActivitySheet(e, e.kind, false);
  if (e.cat === 'screen') return openScreenSheet(e);
  if (e.cat === 'with') return openWithSheet(e);
  if (e.cat === 'meddose') return e.status === 'missed' ? openDoseDay(e.date) : openDoseEdit(e, true);
  if (e.cat === 'dayfeel') return openFeelCatchup(e.date);
  const x = moreAsEntries().find((m) => m.id === `mx:${e.id}`); if (!x) return undefined;
  return openSheet('Entry', `<h3>${esc(x.title)}</h3><p class="hint">${esc([fmtDayLong(x.date), x.time ? fmtTime(x.time) : '', x.notes].filter(Boolean).join(' · '))}</p><button type="button" class="btn ghost block" data-mxdel>Delete</button>`, { onMount: (b) => {
    b.onclick = async (ev) => { const d = ev.target.closest('[data-mxdel]'); if (!d) return; if (!d.dataset.sure) { d.dataset.sure = '1'; d.textContent = 'Tap again to delete'; return; } await deleteActivity(e); closeSheet(); renderDependent(); toast('Deleted'); };
  } });
}
function openTaps(key) {
  const [date, kind] = key.split('|'); if (!TALLY[kind]) return;
  const list = () => tallyEntries().filter((e) => e.date === date && e.kind === kind).sort((x, y) => String(x.time || '').localeCompare(String(y.time || '')));
  const draw = () => `<p class="hint">${esc(fmtDayLong(date))}</p>${list().map((e) => `<div class="kv"><span>${esc(e.time ? fmtTime(e.time) : 'No time')}</span><button type="button" class="chip" data-tapdel="${esc(e.id)}">Delete</button></div>`).join('') || '<p class="hint">None left for this day.</p>'}`;
  openSheet(TALLY[kind].label, draw(), { onMount: (b) => { b.onclick = async (ev) => { const d = ev.target.closest('[data-tapdel]'); const e = d && S.entries.get(d.dataset.tapdel); if (!e) return; await deleteActivity(e); b.innerHTML = draw(); renderTallyCard(); }; } });
}
function openEntry(id) {
  if (String(id).startsWith('mx:')) { const e = S.entries.get(String(id).slice(3)); if (e && !e.deleted) openMore(e); return; }
  if (String(id).startsWith('tl:')) { openTaps(String(id).slice(3)); return; }
  if (String(id).startsWith('rt:')) { const d = String(id).slice(3); if (d === today() && !isHelper()) openCardSheet('routine-card'); else openRoutineNight(d); return; }
  if (String(id).startsWith('sk:')) { openSickDay(String(id).slice(3)); return; }
  if (String(id).startsWith('uw:')) { openUsualWakeNight(String(id).slice(3)); return; }
  if (String(id).startsWith('tp:')) { const e = S.entries.get(String(id).slice(3)); if (e) openTempSheet(e, true); return; }
  if (String(id).startsWith('ds:')) { const e = S.entries.get(String(id).slice(3)); if (e) openDoseEdit(e, true); return; }
  const e = S.entries.get(id); if (!e || e.deleted) return;
  if (e.cat === 'eat') { if (e.kind === 'level') { S.fold.eat = true; openTile('ate'); } else openMealSheet(e); return; }
  if (e.cat === 'lunch') { openRateSheet(e.date); return; }
  openSheet('Edit entry', '<div id="edit-form"></div>', { onMount: (b) => mountForm($('#edit-form', b), e, 'edit') });
}

// ---------------------------------------------------------------- history
// Supplements or medicines one person gave together (within 15 minutes), and a night's wake-ups, show as one line
// in History, which opens to show each entry.
const GROUP_MINUTES = 15;
const hhmmMin = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
function groupKind(e) { return e._mx ? '' : ITEM_LABEL[e.cat] ? e.cat : e.cat === 'sleep' && e.sleep === 'waking' ? 'waking' : ''; }
// One day's entries (already sorted) -> [{ kind, items }], in the order they appear.
export function groupDay(list) {
  const out = []; const open = [];
  for (const e of list) {
    const k = groupKind(e); const t = hhmmMin(e.time); const who = `${srcKey(e)}|${srcLabel(e)}`;
    let g = null;
    if (k === 'waking') { const last = out[out.length - 1]; if (last && last.kind === 'waking' && last.who === who) g = last; }
    else if (k) g = open.find((x) => x.kind === k && x.who === who && (t != null && x.t != null ? Math.abs(x.t - t) <= GROUP_MINUTES : t == null && x.t == null && x.tod === e.tod));
    if (g) { g.items.push(e); continue; }
    const n = { kind: k, items: [e], t, tod: e.tod, who };
    out.push(n); if (k && k !== 'waking') open.push(n);
  }
  return out;
}
const andList = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0] || '');
function fmtRange(a, b) {
  const x = fmtTime(a); const y = fmtTime(b);
  return x.slice(-2) === y.slice(-2) ? `${x.slice(0, -2)}–${y}` : `${x}–${y}`;
}
const srcPill = (e) => { const k = srcKey(e); return `<span class="tag ${k === 'parent' ? 'src-parent' : k === 'family' ? 'src-family' : 'src-other'}"><span aria-hidden="true">${SRC[k].em}</span> ${esc(srcLabel(e))}</span>`; };
const chevron = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

// Earliest first, keeping the order they were picked in when logged together.
function chrono(list) {
  return list.map((e, i) => ({ e, i })).sort((a, b) => (hhmmMin(a.e.time) ?? 0) - (hhmmMin(b.e.time) ?? 0) || (a.e.createdAt || 0) - (b.e.createdAt || 0) || a.i - b.i).map((x) => x.e);
}
function groupHTML(g, nightByWake) {
  const items = chrono(g.items);
  const first = items.reduce((a, e) => (((e.createdAt || 0) < (a.createdAt || 0) || ((e.createdAt || 0) === (a.createdAt || 0) && e.id < a.id)) ? e : a));
  const gid = first.id; const isOpen = S.hist.open.has(gid);
  S.hist.groups.set(gid, items);
  const c = CAT[items[0].cat] || CAT.other;
  const waking = g.kind === 'waking';
  const times = items.map((e) => e.time).filter(Boolean).sort();
  const when = times.length ? (times[0] === times[times.length - 1] ? fmtTime(times[0]) : fmtRange(times[0], times[times.length - 1])) : items[0].tod || '';
  const srcs = new Set(items.map((e) => `${srcKey(e)}|${srcLabel(e)}`));
  const oneSrc = srcs.size === 1;
  let label; let title;
  if (waking) {
    label = `${items.length} night wake-ups`;
    title = times.length === items.length ? `Woke at ${andList(times.map(fmtTime))}` : `Woke ${items.length} times in the night`;
  } else {
    label = `${items.length} ${ITEM_PLURAL[g.kind]}`;
    const names = [];
    items.forEach((e) => {
      const n = String(e.med || '').trim() || headline(e, false).text;
      const at = names.find((x) => x.n.toLowerCase() === n.toLowerCase());
      if (at) at.k++; else names.push({ n, k: 1 });
    });
    title = andList(names.map((x) => (x.k > 1 ? `${x.n} ×${x.k}` : x.n)));
  }
  const sev = Math.max(...items.map((e) => (noConcern(e) ? 0 : e.sev || 0)));
  const canRepeat = !waking && items.some((e) => String(e.med || '').trim());
  return `<div class="entry-group${isOpen ? ' open' : ''}" data-cat="${esc(items[0].cat)}" data-sev="${sev}" data-kind="${esc(g.kind)}">
    <button type="button" class="grp-head" data-group="${esc(gid)}" aria-expanded="${isOpen}" aria-controls="grp-${esc(gid)}">
      <div class="entry-top"><span class="entry-cat"><span aria-hidden="true">${c.em}</span> ${esc(label)}</span>${oneSrc ? srcPill(items[0]) : ''}<span class="entry-when">${esc(when)}</span>${chevron}</div>
      <div class="entry-title">${esc(title)}</div>
    </button>
    <div class="group-body" id="grp-${esc(gid)}"${isOpen ? '' : ' hidden'}>
      ${items.map((e) => entryCardHTML(e, nightByWake, { when, oneSrc })).join('')}
      ${canRepeat ? `<div class="group-foot"><button type="button" class="mini" data-repeat-group="${esc(gid)}">Log these again</button></div>` : ''}
    </div>
  </div>`;
}

// Fill the Log form with every supplement or medicine in a group, ready to save together.
function repeatGroup(list) {
  const items = []; const seen = new Set();
  for (const e of list) {
    const med = String(e.med || '').trim(); if (!med) continue;
    const key = itemKey(e.cat, med, e.dose);
    if (seen.has(key)) continue; seen.add(key);
    items.push(batchItem({ key, med, dose: String(e.dose || '').trim(), title: e.title || '', contents: Array.isArray(e.contents) ? e.contents : [], product: e.product || '', units: e.units || '' }));
  }
  if (items.length < 2) { repeatEntry(list.find((e) => String(e.med || '').trim()) || list[0]); return; }
  const cat = list[0].cat; const k0 = srcKey(list[0]); const k = k0 === 'parent' || k0 === 'family' ? homeSrc() : k0;
  const draft = {
    date: today(), tod: currentTod(), time: nowHHMM(), cat, title: '', notes: '', sev: 0,
    src: k, srcName: k === homeSrc() ? (S.myName || 'Me') : '', med: '', dose: '', contents: [], product: '', units: '', batch: items,
  };
  switchTab('log');
  const el = $('#log-form'); mountForm(el, draft, 'new'); saveDraft(el);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  toast(`Filled in ${items.length} ${ITEM_PLURAL[cat]}. Check the amounts, then tap Save.`);
}

function entryCardHTML(e, nightByWake, grp) {
  const c = CAT[e.cat] || HCAT[e.cat] || CAT.other;
  const k = srcKey(e);
  const when = e.time ? fmtTime(e.time) : e.tod || '';
  const hl = headline(e);
  const extra = [];
  if (hl.from === 'sleep' && String(e.title || '').trim()) extra.push(esc(e.title));
  if (e.temp && hl.from !== 'temp') extra.push(`Temperature ${esc(fmtTemp(e.temp))}`);
  if (e.cat === 'growth' && hl.from !== 'growth' && growthText(e)) extra.push(esc(growthText(e)));
  if ((e.med || e.dose) && hl.from !== 'med') extra.push(`${esc(e.med || ITEM_LABEL[e.cat] || 'Medicine')}${e.dose ? ', ' + esc(e.dose) : ''}`);
  if (contentsText(e)) {
    const n = e.contents.length; const shown = n > 6 ? contentsText({ contents: e.contents.slice(0, 5) }) + ` and ${n - 5} more` : contentsText(e);
    extra.push(`Contains ${esc(shown)}`);
  }
  const flagged = Array.isArray(e.results) && e.results.some((r) => /low|high/.test(labFlag(r)));
  const night = nightByWake && e.sleep === 'wake' ? nightByWake.get(e.id) : null;
  if (night) extra.push(`Slept ${fmtDur(night.mins)} from ${fmtTime(night.bed)}${night.wakings ? `, ${wokeText(night)}` : ''}`);
  if (e.cat === 'sleep' && e.sleep === 'waking' && e.awake) extra.push(`Awake ${esc(e.awake)} min`);
  if (DETAILS[e.cat] && detailText(e) && hl.from !== 'detail') extra.push(esc(detailText(e)));
  else if (hl.from === 'detail' && detailText(e)) extra.push(esc(detailText(e)));
  const tags = [];
  if (!noConcern(e)) tags.push(`<span class="tag">${SEV[e.sev] || 'Mild'} concern</span>`);
  if (grp && !grp.oneSrc) tags.push(srcPill(e));
  if (e.by && !((k === 'parent' || k === 'family') && srcLabel(e) === e.by)) tags.push(`<span class="tag">Logged by ${esc(e.by)}</span>`);
  // Inside a group the area, time and who are on the group's line; an entry shows its own time only when it differs.
  const ownWhen = grp && when !== grp.when && !(hl.from === 'sleep' && e.time) ? `<span class="entry-when">${esc(when)}</span>` : '';
  const top = grp
    ? `<div class="sub-head"><span class="entry-title">${esc(hl.text)}</span>${ownWhen}</div>`
    : `<div class="entry-top"><span class="entry-cat"><span aria-hidden="true">${c.em}</span> ${c.label}</span>${srcPill(e)}<span class="entry-when">${esc(when)}</span></div>
    <div class="entry-title">${esc(hl.text)}</div>`;
  return `<button type="button" class="entry-card${grp ? ' sub' : ''}" data-id="${esc(e.id)}" data-sev="${e.sev || 0}" data-cat="${esc(e.cat)}"${flagged ? ' data-flagged="1"' : ''}>
    ${top}
    ${extra.length ? `<div class="entry-extra">${extra.join(' · ')}</div>` : ''}
    ${Array.isArray(e.results) && e.results.length ? `<div class="lab-results">${e.results.map((r) => `<div class="lab-res"><span class="lab-res-name">${esc(r.name)}</span><span class="lab-res-val">${esc(r.value)} ${esc(r.unit || '')}</span>${flagHTML(labFlag(r))}</div>`).join('')}</div>` : ''}
    ${e.notes && hl.from !== 'notes-all' ? `<div class="entry-notes">${esc(e.notes)}</div>` : ''}
    ${tags.length ? `<div class="tags">${tags.join('')}</div>` : ''}
  </button>`;
}

function renderHistory() {
  S.uwDays = unwellDays(allE());
  const all = sortEntries([...live(), ...eatAsEntries(), ...routineAsEntries(), ...sickAsEntries(), ...usualWakeAsEntries(), ...moreAsEntries()]);
  const wakeNoteOn = !isHelper() && displayCfg().wakeNote;
  const counts = {}; all.forEach((e) => { counts[e.cat] = (counts[e.cat] || 0) + 1; });
  const fr = $('#filter-row');
  fr.innerHTML = `<button type="button" class="chip" data-filter="all" aria-pressed="${S.hist.cat === 'all'}">All <span class="n">${all.length}</span></button>`
    + [...CATS, ...HCATS].filter((c) => counts[c.k] || S.hist.cat === c.k).map((c) => `<button type="button" class="chip" data-filter="${c.k}" aria-pressed="${S.hist.cat === c.k}"><span aria-hidden="true">${c.em}</span>${c.label} <span class="n">${counts[c.k] || 0}</span></button>`).join('');
  fr.onclick = (ev) => { const b = ev.target.closest('[data-filter]'); if (!b) return; S.hist.cat = b.dataset.filter; S.hist.limit = 60; renderHistory(); };

  const q = S.hist.q.trim().toLowerCase();
  // By default only the last 24 hours (and today) show; "Show earlier" adds a week at a time. Searching looks through everything.
  const cutoffMs = Date.now() - 86400000; const cutoffDate = addDays(today(), -(S.hist.days - 1));
  const inWindow = (e) => q || S.hist.days > 99999 || (S.hist.days <= 1 ? e.date >= addDays(today(), -2) : e.date >= cutoffDate);
  const matched = all.filter((e) => (S.hist.cat === 'all' || e.cat === S.hist.cat)
    && (!q || [e.title, e.notes, e.med, e.dose, srcLabel(e), e.by, (CAT[e.cat] || HCAT[e.cat] || {}).label, ...(Array.isArray(e.results) ? e.results.map((r) => r.name) : []), contentsText(e)].join(' ').toLowerCase().includes(q)));
  const list = matched.filter(inWindow); const hiddenOlder = matched.length - list.length;
  const earlierBtn = hiddenOlder > 0 ? `<button type="button" class="btn ghost more-btn" data-earlier>Show earlier (${hiddenOlder} more)</button>` : '';
  const box = $('#entry-list');
  if (!list.length) {
    box.innerHTML = `<div class="empty"><div class="big" aria-hidden="true">📋</div><p>${hiddenOlder ? 'Nothing in the last couple of days.' : all.length ? 'Nothing matches that search or filter.' : 'No entries yet. Add the first one from the tiles on Today.'}</p></div>${earlierBtn}`;
    box.onclick = (ev) => { if (ev.target.closest('[data-earlier]')) { S.hist.days = S.hist.days <= 1 ? 10 : S.hist.days + 7; renderHistory(); } };
    return;
  }
  const t = today(); const y = addDays(t, -1);
  const nightByWake = new Map(sleepNights(all).map((n) => [n.wakeId, n]));
  let html = ''; let last = '';
  const shown = list.slice(0, S.hist.limit);
  const flagDays = new Map();
  Array.from(new Set(shown.filter((e) => ITEM_LABEL[e.cat]).map((e) => e.date))).forEach((d) => { const r = dayIssues(d); if (r.issue) flagDays.set(d, r.over); });
  const days = [];
  shown.forEach((e) => { if (e.date !== last) { last = e.date; days.push({ date: e.date, list: [] }); } days[days.length - 1].list.push(e); });
  S.hist.groups = new Map();
  days.forEach(({ date, list: dayList }) => {
    const uw = S.uwDays && S.uwDays.get(date); const uwFlag = uw ? ` <button type="button" class="day-flag uw-flag" data-sick-day="${date}">Unwell${uw.size ? `: ${esc(Array.from(uw).slice(0, 2).map(reasonLabel).join(', '))}` : ''}</button>` : '';
    const flag = (flagDays.has(date) ? ` <button type="button" class="day-flag${flagDays.get(date) ? ' over' : ''}" data-check-day="${date}">⚠ Supplement check</button>` : '') + (dayList.some((e) => e._sk) ? '' : uwFlag);
    const noWake = wakeNoteOn && (date < t || new Date().getHours() >= 11) && !allEntries().some((e) => e && !e.deleted && e.cat === 'sleep' && e.sleep === 'wake' && e.date === date);
    html += `<h3 class="day-head">${date === t ? 'Today' : date === y ? 'Yesterday' : esc(fmtDayLong(date))}${flag}${noWake ? ` <button type="button" class="day-flag wake-miss" data-wake-day="${date}">No wake-up logged · Add</button>` : ''} <button type="button" class="day-flag bd-btn" data-bd-day="${date}">Day breakdown</button></h3>${date <= t ? attendDay(schoolCfg(), date, attEntry).map((r) => `<button type="button" class="att-line${r.absent ? ' absent' : ''}" data-att="${date}|${r.place.id}">${esc(attendText(r))}</button>`).join('') : ''}`;
    groupDay(dayList).forEach((g) => { html += g.items.length > 1 ? groupHTML(g, nightByWake) : entryCardHTML(g.items[0], nightByWake); });
  });
  if (list.length > S.hist.limit) html += `<button type="button" class="btn ghost more-btn" data-more>Show ${Math.min(60, list.length - S.hist.limit)} more</button>`;
  html += earlierBtn;
  box.innerHTML = html;
  box.onclick = (ev) => {
    const sd = ev.target.closest('[data-sick-day]'); if (sd) { openSickDay(sd.dataset.sickDay); return; }
    const at = ev.target.closest('[data-att]'); if (at) { const [d, pl] = at.dataset.att.split('|'); openAttendSheet(d, pl); return; }
    const bd = ev.target.closest('[data-bd-day]'); if (bd) { openDayBreakdown(bd.dataset.bdDay); return; }
    const wk = ev.target.closest('[data-wake-day]'); if (wk) { const d = wk.dataset.wakeDay; openLogFor('sleep'); setTimeout(() => { const f = $('#log-form'); const di = $('[data-f="date"]', f); if (di) { di.value = d; di.dispatchEvent(new Event('change', { bubbles: true })); } const kb = $('[data-kind="wake"]', f); if (kb && kb.getAttribute('aria-pressed') !== 'true') kb.click(); }, 60); return; }
    if (ev.target.closest('[data-more]')) { S.hist.limit += 60; renderHistory(); return; }
    if (ev.target.closest('[data-earlier]')) { S.hist.days = S.hist.days <= 1 ? 10 : S.hist.days + 7; renderHistory(); return; }
    const dc = ev.target.closest('[data-check-day]'); if (dc) { openDayCheck(dc.dataset.checkDay); return; }
    const gh = ev.target.closest('[data-group]');
    if (gh) {
      const id = gh.dataset.group; const open = !S.hist.open.has(id);
      if (open) S.hist.open.add(id); else S.hist.open.delete(id);
      gh.setAttribute('aria-expanded', String(open));
      gh.parentElement.classList.toggle('open', open);
      const body = document.getElementById(`grp-${id}`); if (body) body.hidden = !open;
      return;
    }
    const rg = ev.target.closest('[data-repeat-group]');
    if (rg) { const items = S.hist.groups.get(rg.dataset.repeatGroup); if (items) repeatGroup(items); return; }
    const c = ev.target.closest('.entry-card'); if (c) openEntry(c.dataset.id);
  };
}

// ---------------------------------------------------------------- insights (shared with the PDF report)
export function rangeFilter(list, from, to) { return list.filter((e) => (!from || e.date >= from) && (!to || e.date <= to)); }

export function computeStats(list) {
  const t = today();
  const st = {
    total: list.length,
    days: new Set(list.map((e) => e.date)).size,
    high: list.filter((e) => e.sev === 3 && !noConcern(e)).length,
    last7: list.filter((e) => e.date > addDays(t, -7)).length,
    byCat: {}, byTod: {}, bySrc: {}, patterns: [],
  };
  list.forEach((e) => {
    st.byCat[e.cat] = (st.byCat[e.cat] || 0) + 1;
    if (e.tod) st.byTod[e.tod] = (st.byTod[e.tod] || 0) + 1;
    const k = srcKey(e); st.bySrc[k] = (st.bySrc[k] || 0) + 1;
  });
  st.patterns = findPatterns(list, st);
  return st;
}

function top(obj) { return Object.entries(obj).sort((a, b) => b[1] - a[1])[0]; }

function findPatterns(list, st) {
  const P = [];
  labSeries(list).forEach((s) => {
    const p = s.latest;
    if (p.flag === 'low' || p.flag === 'high') P.push({ ic: '🧪', text: `**${s.name}** was **${p.flag}** at the latest test: ${p.value} ${p.unit || s.unit} on ${fmtDayShort(p.date)} (normal ${labRange(p)}).` });
  });
  const t = today();
  const hard = list.filter((e) => e.sev >= 2 && !noConcern(e));
  if (list.length >= 3) {
    const tt = top(st.byTod); if (tt) P.push({ ic: '📍', text: `Most entries happen in the **${tt[0].toLowerCase()}** (${tt[1]} of ${list.length}).` });
  }
  const highTod = {}; list.filter((e) => e.sev === 3 && !noConcern(e)).forEach((e) => { highTod[e.tod] = (highTod[e.tod] || 0) + 1; });
  const ht = top(highTod); if (ht && ht[1] >= 2) P.push({ ic: '⚡', text: `High-concern moments are most common in the **${ht[0].toLowerCase()}** (${ht[1]}).` });
  const tc = top(st.byCat); if (tc && list.length >= 3) P.push({ ic: '📊', text: `**${(CAT[tc[0]] || CAT.other).label}** is the most logged area (${tc[1]} ${tc[1] === 1 ? 'entry' : 'entries'}).` });

  if (hard.length >= 6) {
    const wd = [0, 0, 0, 0, 0, 0, 0]; hard.forEach((e) => { wd[parseYmd(e.date).getDay()]++; });
    const max = Math.max(...wd); const idx = wd.indexOf(max);
    if (max >= 3 && max >= (hard.length / 7) * 2) {
      const name = new Date(2024, 0, 7 + idx).toLocaleDateString('en-AU', { weekday: 'long' });
      P.push({ ic: '🗓', text: `Harder moments come up most on **${name}s** (${max} of ${hard.length} moderate or high entries).` });
    }
  }
  const home = list.filter((e) => srcKey(e) === 'parent' && !noConcern(e));
  const school = list.filter((e) => srcKey(e) === 'teacher' && !noConcern(e));
  if (home.length >= 3 && school.length >= 3) {
    const a = Math.round(100 * school.filter((e) => e.sev >= 2).length / school.length);
    const b = Math.round(100 * home.filter((e) => e.sev >= 2).length / home.length);
    if (Math.abs(a - b) >= 20) P.push({ ic: '🏫', text: `Teacher reports were moderate or high concern **${a}%** of the time, compared with **${b}%** at home.` });
  }
  const nights = sleepNights(list);
  if (nights.length >= 3) {
    const sm = sleepSummary(nights);
    P.push({ ic: '😴', text: `Average overnight sleep was **${fmtDur(sm.avg)}** over ${sm.n} nights (asleep around ${fmtTime(sm.bed)}, awake around ${fmtTime(sm.wake)}).` });
    const lo = (sleepGuide() || SLEEP_GUIDES['3-5']).lo;
    const short = nights.filter((n) => n.mins < lo);
    if (short.length >= 3) {
      const hardDays = new Set(list.filter((e) => (e.cat === 'behaviour' || e.cat === 'emotion') && e.sev >= 2).map((e) => e.date));
      const k = short.filter((n) => hardDays.has(n.wakeDate)).length;
      if (k / short.length >= 0.5) P.push({ ic: '🌙', text: `After **${k} of ${short.length}** nights under ${fmtDur(lo)}, a moderate or high behaviour or emotion entry followed the next day.` });
    }
  }
  const rough = list.filter((e) => e.cat === 'sleep' && e.sev >= 2);
  if (rough.length >= 3) {
    const byDate = new Set(list.filter((e) => (e.cat === 'behaviour' || e.cat === 'emotion') && e.sev >= 2).map((e) => e.date));
    const nights = Array.from(new Set(rough.map((e) => e.date)));
    const followed = nights.filter((d) => byDate.has(d) || byDate.has(addDays(d, 1))).length;
    if (nights.length >= 3 && followed / nights.length >= 0.5) P.push({ ic: '🌙', text: `After **${followed} of ${nights.length}** harder nights, a moderate or high behaviour or emotion entry followed the same or next day.` });
  }
  const recent = hard.filter((e) => e.date > addDays(t, -14)).length;
  const before = hard.filter((e) => e.date <= addDays(t, -14) && e.date > addDays(t, -28)).length;
  if ((recent >= 3 || before >= 3) && recent !== before && list.some((e) => e.date <= addDays(t, -14))) {
    P.push({ ic: recent < before ? '📉' : '📈', text: `Moderate or high entries are **${recent < before ? 'down' : 'up'}** from ${before} to ${recent} over the last two weeks.` });
  }
  for (const [cat, ic, word] of [['medication', '💊', 'Medicine'], ['supplement', '🫙', 'Supplements']]) {
    const meds = list.filter((e) => e.cat === cat);
    if (!meds.length) continue;
    const names = {}; meds.forEach((e) => { const n = (e.med || '').trim(); if (n) names[n] = (names[n] || 0) + 1; });
    const listN = Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, c]) => `${n} ×${c}`).join(', ');
    P.push({ ic, text: `${word} ${meds.length > 1 && cat === 'supplement' ? 'were' : 'was'} logged **${meds.length}** time${meds.length > 1 ? 's' : ''}${listN ? ` (${listN})` : ''}.` });
  }
  const temps = list.filter((e) => e.temp && isFinite(parseFloat(e.temp)));
  if (temps.length) {
    const m = temps.reduce((a, b) => (parseFloat(b.temp) > parseFloat(a.temp) ? b : a));
    P.push({ ic: '🌡', text: `Highest temperature logged: **${fmtTemp(m.temp)}** on ${fmtDayShort(m.date)}.` });
  }
  const wins = list.filter((e) => e.cat === 'win').length;
  if (wins) P.push({ ic: '⭐', text: `**${wins}** win${wins > 1 ? 's' : ''} recorded. Worth celebrating.` });
  const recentHigh = list.filter((e) => e.sev === 3 && !noConcern(e) && e.date > addDays(t, -7)).length;
  if (recentHigh >= 3) P.push({ ic: '🔴', text: `**${recentHigh}** high-concern entries in the last 7 days. It may be worth talking with your GP or paediatrician.` });
  if (!P.length) P.push({ ic: '📝', text: 'Keep logging. Patterns will show up over time.' });
  return P;
}

export function concernBadge(st) {
  if (st.high >= 5) return { tone: 'red', text: `${st.high} high-concern entries. Worth discussing with a professional.` };
  if (st.high >= 2) return { tone: 'yellow', text: `${st.high} high-concern entries logged.` };
  return { tone: 'green', text: st.high === 1 ? 'One high-concern entry logged.' : 'No high-concern entries in this period.' };
}

function barsHTML(rows, max, cls = '') {
  return `<div class="bars">${rows.map(([label, n]) => `<div class="bar"><span>${label}</span><div class="track"><div class="fill ${cls}" data-w="${max ? Math.max(2, Math.round((n / max) * 100)) : 0}"></div></div><span class="n">${n}</span></div>`).join('')}</div>`;
}

function weeksHTML(list) {
  const t = today(); const dow = (parseYmd(t).getDay() + 6) % 7; const monday = addDays(t, -dow);
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const start = addDays(monday, -7 * i); const end = addDays(start, 6);
    const inW = list.filter((e) => e.date >= start && e.date <= end);
    weeks.push({ start, all: inW.length, hi: inW.filter((e) => e.sev === 3 && !noConcern(e)).length });
  }
  const max = Math.max(1, ...weeks.map((w) => w.all));
  return `<div class="weeks" aria-hidden="true">${weeks.map((w) => `<div class="week" title="${w.all} entries"><div class="seg" data-h="${Math.round(((w.all - w.hi) / max) * 100)}"></div><div class="seg hi" data-h="${Math.round((w.hi / max) * 100)}"></div></div>`).join('')}</div>
  <div class="weeks-axis">${weeks.map((w, i) => { const d = parseYmd(w.start); return `<span>${i === 7 ? 'Now' : i % 2 === 1 ? `${d.getDate()}/${d.getMonth() + 1}` : ''}</span>`; }).join('')}</div>
  <div class="legend"><span><i></i>Entries</span><span><i class="hi"></i>High concern</span></div>
  <p class="sr-only">${weeks.map((w) => `Week of ${w.start}: ${w.all} entries, ${w.hi} high concern`).join('. ')}</p>`;
}

function labChartSVG(s, si) {
  const pts = s.points.filter((p) => isFinite(p.num)); if (pts.length < 2) return '';
  const W = 320; const H = 124; const L = 6; const R = 44; const T = 18; const B = 24;
  const lo = labNum(s.latest.low); const hi = labNum(s.latest.high);
  const { vmin, vmax, showLo, showHi } = labDomain(pts.map((p) => p.num), lo, hi);
  const t0 = parseYmd(pts[0].date).getTime(); const t1 = parseYmd(pts[pts.length - 1].date).getTime();
  const x = (d) => (t1 === t0 ? (L + W - R) / 2 : L + ((parseYmd(d).getTime() - t0) / (t1 - t0)) * (W - L - R));
  const y = (v) => T + (1 - (v - vmin) / (vmax - vmin)) * (H - T - B);
  const f1 = (n) => n.toFixed(1);
  const short = (d) => { const dt = parseYmd(d); return dt.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: '2-digit' }); };
  let svg = `<svg class="lab-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.name)} results over time">`;
  const bandShown = (isFinite(lo) && (showLo || lo < vmin)) || (isFinite(hi) && (showHi || hi > vmax));
  if (bandShown && !(isFinite(lo) && lo > vmax) && !(isFinite(hi) && hi < vmin)) {
    const yt = isFinite(hi) && showHi ? y(hi) : 2; const yb = isFinite(lo) && showLo ? y(lo) : H - B;
    svg += `<rect class="lab-band" x="${L}" y="${f1(yt)}" width="${W - L - R}" height="${f1(Math.max(1, yb - yt))}" rx="3"></rect>`;
  }
  if (isFinite(hi)) svg += showHi ? `<text class="lab-axis" x="${W - R + 6}" y="${f1(y(hi) + 3.5)}">${esc(s.latest.high)}</text>` : hi > vmax ? `<text class="lab-axis" x="${W - R + 6}" y="11">↑ ${esc(s.latest.high)}</text>` : '';
  if (isFinite(lo)) svg += showLo ? `<text class="lab-axis" x="${W - R + 6}" y="${f1(y(lo) + 3.5)}">${esc(s.latest.low)}</text>` : lo < vmin ? `<text class="lab-axis" x="${W - R + 6}" y="${H - B - 2}">↓ ${esc(s.latest.low)}</text>` : '';
  svg += `<line class="lab-base" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"></line>`;
  svg += `<path class="lab-line" d="${pts.map((p, i) => `${i ? 'L' : 'M'}${f1(x(p.date))},${f1(y(p.num))}`).join(' ')}"></path>`;
  pts.forEach((p, i) => {
    const label = `${p.value} ${p.unit || s.unit} on ${fmtDateFull(p.date)}${p.flag ? ` (${FLAG_LABEL[p.flag].toLowerCase()})` : ''}`;
    svg += `<circle class="lab-pt ${p.flag}" data-series="${si}" data-i="${i}" cx="${f1(x(p.date))}" cy="${f1(y(p.num))}" r="4.5"><title>${esc(label)}</title></circle>`;
    svg += `<circle class="lab-hit" data-pt="${esc(label)}" data-series="${si}" data-i="${i}" cx="${f1(x(p.date))}" cy="${f1(y(p.num))}" r="16"></circle>`;
  });
  const last = pts[pts.length - 1];
  const lx = x(last.date); const ly = y(last.num);
  svg += `<text class="lab-val" x="${f1(lx)}" y="${f1(ly - 9)}" text-anchor="end">${esc(last.value)}</text>`;
  svg += `<text class="lab-axis" x="${L}" y="${H - 7}">${esc(short(pts[0].date))}</text><text class="lab-axis" x="${W - R}" y="${H - 7}" text-anchor="end">${esc(short(last.date))}</text>`;
  return svg + '</svg>';
}

function sleepChartSVG(all) {
  const nights = sleepNights(all); const byDate = new Map(nights.map((n) => [n.date, n]));
  const slots = []; for (let i = 14; i >= 1; i--) { const d = addDays(today(), -i); slots.push({ d, n: byDate.get(d) }); }
  if (!slots.some((s) => s.n)) return '';
  const guide = sleepGuide();
  const W = 320; const H = 150; const L = 4; const R = 38; const T = 10; const B = 22;
  const maxM = Math.max(780, ...slots.filter((s) => s.n).map((s) => s.n.mins + 30));
  const y = (m) => T + (1 - m / maxM) * (H - T - B);
  const sw = (W - L - R) / slots.length; const bw = Math.min(16, sw * 0.64);
  const f1 = (n) => n.toFixed(1);
  let svg = `<svg class="sleep-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hours slept each night for the last two weeks">`;
  if (guide) {
    svg += `<rect class="sleep-band" x="${L}" y="${f1(y(guide.hi))}" width="${W - L - R}" height="${f1(y(guide.lo) - y(guide.hi))}" rx="3"></rect>`;
    svg += `<text class="lab-axis" x="${W - R + 5}" y="${f1(y(guide.hi) + 3.5)}">${guide.hi / 60} h</text><text class="lab-axis" x="${W - R + 5}" y="${f1(y(guide.lo) + 3.5)}">${guide.lo / 60} h</text>`;
  } else {
    [480, 600, 720].forEach((m) => { svg += `<text class="lab-axis" x="${W - R + 5}" y="${f1(y(m) + 3.5)}">${m / 60} h</text>`; });
  }
  svg += `<line class="lab-base" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"></line>`;
  const shown = slots.filter((s) => s.n);
  slots.forEach((s, i) => {
    const cx = L + i * sw + sw / 2;
    if (s.n) {
      const x0 = cx - bw / 2; const top = y(s.n.mins); const base = H - B; const r = Math.min(4, bw / 2, base - top);
      svg += `<path class="sleep-bar" data-i="${i}" d="M${f1(x0)},${base} V${f1(top + r)} Q${f1(x0)},${f1(top)} ${f1(x0 + r)},${f1(top)} H${f1(x0 + bw - r)} Q${f1(x0 + bw)},${f1(top)} ${f1(x0 + bw)},${f1(top + r)} V${base} Z"><title>${esc(`${fmtDayShort(s.d)}: ${fmtDur(s.n.mins)}`)}</title></path>`;
      const label = `Night of ${fmtDayShort(s.d)}: ${fmtDur(s.n.mins)} asleep, ${fmtTime(s.n.bed)} to ${fmtTime(s.n.wake)}${s.n.wakings ? `, ${wokeText(s.n)}` : ''}`;
      svg += `<rect class="lab-hit" data-night="${esc(label)}" data-i="${i}" x="${f1(L + i * sw)}" y="${T}" width="${f1(sw)}" height="${H - T - B}"></rect>`;
    }
    if (i === 0 || i === 7 || i === slots.length - 1) {
      const dt = parseYmd(s.d);
      svg += `<text class="lab-axis" x="${f1(cx)}" y="${H - 7}" text-anchor="middle">${dt.getDate()}/${dt.getMonth() + 1}</text>`;
    }
  });
  if (shown.length >= 2) {
    const avg = shown.reduce((a, b) => a + b.n.mins, 0) / shown.length;
    svg += `<line class="sleep-avg" x1="${L}" x2="${W - R}" y1="${f1(y(avg))}" y2="${f1(y(avg))}"><title>${esc(`Average ${fmtDur(avg)}`)}</title></line>`;
  }
  return svg + '</svg>';
}

function sleepCardHTML(all) {
  const nightsAll = sleepNights(all);
  if (!nightsAll.length) {
    if (!all.some((e) => e.cat === 'sleep')) return '';
    return `<div class="card"><h3 class="card-title">Overnight sleep</h3><p class="hint intro">When you log Sleep in the evening it's saved as the time they went to sleep, and in the morning as the time they woke up. Once a night has both, the hours slept appear here.</p></div>`;
  }
  const from = S.insightRange === 'all' ? '' : addDays(today(), -(+S.insightRange - 1));
  const nights = nightsAll.filter((n) => !from || n.date >= from);
  const sm = sleepSummary(nights);
  const wk = (a, b) => nightsAll.filter((n) => n.date >= addDays(today(), -a) && n.date < addDays(today(), -b));
  const last7 = sleepSummary(wk(7, 0)); const prev7 = sleepSummary(wk(14, 7));
  let trend = '';
  if (last7 && prev7) { const d = Math.round(last7.avg - prev7.avg); trend = `Last 7 nights: ${fmtDur(last7.avg)} on average, ${d === 0 ? 'the same as' : `${fmtDur(Math.abs(d))} ${d > 0 ? 'more than' : 'less than'}`} the week before.`; }
  else if (last7) trend = `Last 7 nights: ${fmtDur(last7.avg)} on average.`;
  const guide = sleepGuide();
  const chart = sleepChartSVG(all);
  return `<div class="card"><h3 class="card-title">Overnight sleep</h3>
    ${sm ? `<div class="lab-latest"><span class="lab-big">${esc(fmtDur(sm.avg))}</span> average over ${sm.n} night${sm.n > 1 ? 's' : ''}<span class="lab-when">Asleep around ${esc(fmtTime(sm.bed))}, awake around ${esc(fmtTime(sm.wake))}</span></div>` : '<p class="hint">No complete nights in this period.</p>'}
    ${trend ? `<div class="lab-change">${esc(trend)}</div>` : ''}
    ${chart ? `${chart}<p class="lab-tip" data-tip="sleep" aria-live="polite"></p><p class="hint">Bars show each of the last 14 nights; tap one for details. The orange line is their average.${guide ? ` The shaded band is the guideline of ${esc(guide.text)}.` : ''}</p>` : ''}
    ${sm && sm.woke ? `<div class="lab-note">Woke during the night on ${sm.woke} of ${sm.n} nights${sm.wakings > sm.woke ? ` (${sm.wakings} wake-ups in all)` : ''}${sm.awake ? `, about ${Math.round(sm.awake / sm.woke)} min awake on those nights` : ''}. Time awake is taken off each night's total.</div>` : ''}
  </div>`;
}

function dayFeelChartSVG(ratings, nights) {
  const byWake = new Map(nights.map((n) => [n.wakeDate, n]));
  const slots = []; for (let i = 27; i >= 0; i--) { const d = addDays(today(), -i); slots.push({ d, n: byWake.get(d), r: ratings.get(d) }); }
  if (!slots.some((x) => x.n && x.r)) return '';
  const W = 320; const H = 130; const L = 4; const R = 8; const T = 8; const B = 22;
  const maxM = Math.max(780, ...slots.filter((x) => x.n).map((x) => x.n.mins + 30));
  const y = (m) => T + (1 - m / maxM) * (H - T - B);
  const sw = (W - L - R) / slots.length; const bw = Math.max(3, sw * 0.7); const f1 = (n) => n.toFixed(1);
  let svg = `<svg class="sleep-chart feel-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hours slept before each of the last 28 days, coloured by how the day felt">`;
  svg += `<line class="lab-base" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"></line>`;
  slots.forEach((x, i) => {
    const cx = L + i * sw + sw / 2;
    if (x.n) {
      const cls = x.r ? `fe${Math.min(4, Math.max(1, Math.round(x.r)))}` : 'fe0';
      svg += `<rect class="feel-bar ${cls}" x="${f1(cx - bw / 2)}" y="${f1(y(x.n.mins))}" width="${f1(bw)}" height="${f1(H - B - y(x.n.mins))}" rx="1.5"></rect>`;
      const label = `${fmtDayShort(x.d)}: slept ${fmtDur(x.n.mins)} the night before; ${x.r ? `the day felt ${dayFeelWord(x.r)}` : 'day not rated'}`;
      svg += `<rect class="lab-hit" data-night="${esc(label)}" data-i="f${i}" x="${f1(L + i * sw)}" y="${T}" width="${f1(sw)}" height="${H - T - B}"></rect>`;
    }
    if (i === 0 || i === 14 || i === slots.length - 1) { const dt = parseYmd(x.d); svg += `<text class="lab-axis" x="${f1(cx)}" y="${H - 7}" text-anchor="middle">${dt.getDate()}/${dt.getMonth() + 1}</text>`; }
  });
  return svg + '</svg>';
}
function tagSectionHTML(ratings) {
  const tm = dayTagMap(tagSource()); const stats = tagStats(ratings, tm);
  const tagged = Array.from(tm.keys()).length;
  if (!stats.length) return tagged ? '<p class="hint">Once a few more days are tagged and rated, this will show which of the things you tap seem to go with calmer or rougher days.</p>' : '';
  const f = (n) => (Math.round(n * 10) / 10).toFixed(1);
  return `<h4 class="feel-sub">What goes with calmer days</h4><ul class="feel-tags">${stats.map((x) => `<li><b>${x.tag.em} ${esc(x.tag.label)}</b>: days with it were ${x.diff < 0 ? 'calmer' : 'rougher'} (average ${f(x.withAvg)} compared with ${f(x.withoutAvg)}, over ${x.withN} and ${x.withoutN} days).</li>`).join('')}</ul><p class="hint">Days are scored 1 (calm and easy) to 4 (hard). Shown only when there are at least 4 days with and without each tap.</p>`;
}
function dayFeelCardHTML(all) {
  const ratings = dayRatings(dayfeelEntries());
  if (isHelper() || !ratings.size) return '';
  const nights = sleepNights(all);
  const st = dayFeelStats(ratings, nights, today());
  const chart = dayFeelChartSVG(ratings, nights);
  const legend = `<p class="feel-legend" aria-hidden="true">${DAYFEEL.map(([v, em, l]) => `<span><i class="sw fe${v}"></i>${l}</span>`).join('')}</p>`;
  let body = '';
  if (st.best && st.recent) {
    const b = st.best; const r = st.recent;
    const fmtRange = (a, c) => `${fmtDayShort(a)} to ${fmtDayShort(c)}`;
    body += `<div class="feel-compare"><div><span class="label">Easiest stretch</span><b>${esc(fmtRange(b.start, b.end))}</b><span>Days were ${esc(dayFeelWord(b.rating))}. Slept ${esc(fmtDur(b.sleep))} on average, asleep around ${esc(fmtTime(b.bed))}.</span></div>
      <div><span class="label">Last 14 days</span><b>${esc(fmtRange(recentStart14(), today()))}</b><span>Days were ${r.rating == null ? 'not rated' : esc(dayFeelWord(r.rating))}. Slept ${esc(fmtDur(r.sleep))} on average, asleep around ${esc(fmtTime(r.bed))}.</span></div></div>`;
    const dS = b.sleep - r.sleep; const dB = minsOfClock(r.bed) - minsOfClock(b.bed);
    const tips = [];
    if (dS >= 30) tips.push(`Sleep is about ${fmtDur(Math.round(dS))} a night shorter than during the easiest stretch.`);
    if (dB >= 20) tips.push(`Bedtime has drifted about ${dB} minutes later.`);
    if (tips.length) body += `<div class="lab-note">${esc(tips.join(' '))} One thing to try: an earlier wind-down and bedtime for a week, then see whether the days ease.</div>`;
  } else if (st.enough) {
    const e = st.easy; const h = st.hard;
    body += `<div class="feel-compare"><div><span class="label">Calm or mostly fine days</span><b>${e.n} days</b><span>Followed nights averaging ${esc(fmtDur(e.sleep))}, asleep around ${esc(fmtTime(e.bed))}.</span></div>
      <div><span class="label">Bumpy or hard days</span><b>${h.n} days</b><span>Followed nights averaging ${esc(fmtDur(h.sleep))}, asleep around ${esc(fmtTime(h.bed))}.</span></div></div>`;
  } else {
    body += `<p class="hint intro">${st.rated} day${st.rated === 1 ? '' : 's'} rated so far, ${st.paired} with a night of sleep logged. About 4 calm-or-fine and 4 bumpy-or-hard days (each with sleep logged) are needed before a comparison is shown. "Rate recent days" on the Log tab is the quickest way to fill in the past few weeks.</p>`;
  }
  return `<div class="card"><h3 class="card-title">Sleep and how days felt</h3>
    ${chart ? `${chart}${legend}<p class="lab-tip" data-tip="sleep" aria-live="polite"></p><p class="hint">Each bar is the sleep before that day, coloured by how the day felt. Tap one for details.</p>` : ''}
    ${body}
    ${tagSectionHTML(ratings)}
    <p class="hint">This shows what goes together, not what causes what. Illness, growth spurts and changes at home can affect both sleep and mood, and a few weeks of ratings is a small sample. If sleep stays low or things get worse, it's worth raising with your GP.</p></div>`;
}
const recentStart14 = () => addDays(today(), -13);

// Percentile details for one series, when the child's sex and birth month are set.
function growthPct(kind, p) {
  const { childSex: sex, childBirth: birth } = S.profile; if (!sex || !birth) return null;
  return growthPercentile(sex, birth, p.date, kind, p.num);
}
function growthChartRefSVG(s, kind, si) {
  const { childSex: sex, childBirth: birth } = S.profile; if (!sex || !birth) return '';
  const pts = s.points; if (pts.length < 2) return '';
  const t0 = parseYmd(pts[0].date).getTime(); const t1 = parseYmd(pts[pts.length - 1].date).getTime(); if (t1 === t0) return '';
  const N = 14; const refs = [];
  for (let i = 0; i <= N; i++) {
    const t = t0 + ((t1 - t0) * i) / N; const d = ymd(new Date(t)); const age = ageMonths(birth, d);
    const v = age == null ? null : [3, 50, 97].map((q) => valueAtPercentile(sex, age, kind, q));
    if (!v || v.some((x) => x == null)) return '';
    refs.push({ t, p3: v[0], p50: v[1], p97: v[2] });
  }
  const W = 320; const H = 150; const L = 6; const R = 38; const T = 16; const B = 24;
  const lo = Math.min(...pts.map((p) => p.num), ...refs.map((r) => r.p3)); const hi = Math.max(...pts.map((p) => p.num), ...refs.map((r) => r.p97));
  const pad = (hi - lo) * 0.06; const vmin = lo - pad; const vmax = hi + pad;
  const x = (t) => L + ((t - t0) / (t1 - t0)) * (W - L - R); const y = (v) => T + (1 - (v - vmin) / (vmax - vmin)) * (H - T - B); const f1 = (n) => n.toFixed(1);
  const short = (d) => parseYmd(d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: '2-digit' });
  let svg = `<svg class="lab-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.name)} over time with the 3rd to 97th percentile range">`;
  const band = refs.map((r, i) => `${i ? 'L' : 'M'}${f1(x(r.t))},${f1(y(r.p97))}`).join(' ') + ' ' + refs.slice().reverse().map((r) => `L${f1(x(r.t))},${f1(y(r.p3))}`).join(' ') + ' Z';
  svg += `<path class="lab-band" d="${band}"></path>`;
  svg += `<path class="ref-median" d="${refs.map((r, i) => `${i ? 'L' : 'M'}${f1(x(r.t))},${f1(y(r.p50))}`).join(' ')}"></path>`;
  svg += `<line class="lab-base" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"></line>`;
  svg += `<path class="lab-line" d="${pts.map((p, i) => `${i ? 'L' : 'M'}${f1(x(parseYmd(p.date).getTime()))},${f1(y(p.num))}`).join(' ')}"></path>`;
  pts.forEach((p, i) => {
    const q = growthPct(kind, p); const label = `${p.value} ${s.unit} on ${fmtDateFull(p.date)}${q ? `, ${pctText(q.pct)}` : ''}`;
    const cx = f1(x(parseYmd(p.date).getTime())); const cy = f1(y(p.num));
    svg += `<circle class="lab-pt" data-series="${si}" data-i="${i}" cx="${cx}" cy="${cy}" r="4.5"><title>${esc(label)}</title></circle><circle class="lab-hit" data-pt="${esc(label)}" data-series="${si}" data-i="${i}" cx="${cx}" cy="${cy}" r="16"></circle>`;
  });
  svg += `<text class="lab-axis" x="${L}" y="${H - 7}">${esc(short(pts[0].date))}</text><text class="lab-axis" x="${W - R}" y="${H - 7}" text-anchor="end">${esc(short(pts[pts.length - 1].date))}</text>`;
  svg += `<text class="lab-axis" x="${W - R + 5}" y="${f1(y(refs[N].p97) + 3.5)}">97th</text><text class="lab-axis" x="${W - R + 5}" y="${f1(y(refs[N].p50) + 3.5)}">50th</text><text class="lab-axis" x="${W - R + 5}" y="${f1(y(refs[N].p3) + 3.5)}">3rd</text>`;
  return svg + '</svg>';
}
function growthPctLines(s, kind) {
  const last = s.latest; const q = growthPct(kind, last); if (!q) return '';
  const chart = q.chart === 'WHO' ? 'WHO growth standards' : 'CDC growth chart';
  let t = `${esc(s.name)} ${esc(last.value)} ${esc(s.unit)} is ${esc(pctText(q.pct))} for a ${esc(S.profile.childSex)} aged ${esc(ageText(q.age))} (${chart}).`;
  let shift = '';
  if (s.points.length >= 2) {
    const prev = s.points[s.points.length - 2]; const pq = growthPct(kind, prev);
    if (pq) {
      t += ` On ${esc(fmtDateFull(prev.date))} it was ${esc(pctText(pq.pct))}.`;
      if (Math.abs(q.z - pq.z) >= 1.3) shift = ` It has moved quite a bit compared with children of the same age (${q.z > pq.z ? 'up' : 'down'} from ${esc(pctText(pq.pct))}). Worth mentioning at the next check-up, along with anything else you've noticed.`;
    }
  }
  return `<div class="lab-note">${t}${shift}</div>`;
}
function growthCardHTML(all) {
  const series = growthSeries(all); if (!series.length) return '';
  const hasRef = !!(S.profile.childSex && S.profile.childBirth);
  const dropped = series.find((s) => s.name === 'Weight' && s.points.length >= 2 && s.latest.num < s.points[s.points.length - 2].num);
  // BMI from entries that have both a height and a weight (needs age 2 or over)
  let bmiHTML = '';
  if (hasRef) {
    const both = all.filter((e) => e.cat === 'growth' && isFinite(growthNum(e.height, 'height')) && isFinite(growthNum(e.weight, 'weight'))).sort((a, b) => (a.date < b.date ? -1 : 1));
    const e = both[both.length - 1];
    if (e) {
      const bmi = growthNum(e.weight, 'weight') / Math.pow(growthNum(e.height, 'height') / 100, 2);
      const q = growthPercentile(S.profile.childSex, S.profile.childBirth, e.date, 'bmi', bmi);
      if (q) bmiHTML = `<div class="lab-note">BMI on ${esc(fmtDateFull(e.date))}: ${esc(trimNum(bmi))}, ${esc(pctText(q.pct))} for a ${esc(S.profile.childSex)} aged ${esc(ageText(q.age))} (CDC growth chart).</div>`;
    }
  }
  const kinds = { Height: 'height', Weight: 'weight' };
  return `<div class="card"><h3 class="card-title">Height and weight</h3><p class="hint intro">Every measurement logged. Tap a dot to see its value${hasRef ? '. The shaded band is the 3rd to 97th percentile for their age and sex, and the dashed line is the 50th' : ''}.</p>
    ${series.map((s, si) => { const kind = kinds[s.name]; return `<div class="lab-trend"><div class="lab-trend-head"><b>${esc(s.name)}</b></div><div class="lab-latest"><span class="lab-big">${esc(s.latest.value)}</span> ${esc(s.unit)}<span class="lab-when">${esc(fmtDateFull(s.latest.date))}</span></div>
      ${growthChange(s) ? `<div class="lab-change">${esc(growthChange(s))}</div>` : ''}
      ${(hasRef && growthChartRefSVG(s, kind, 'g' + si)) || labChartSVG(s, 'g' + si)}${s.points.length > 1 ? `<p class="lab-tip" data-tip="g${si}" aria-live="polite"></p>` : ''}
      ${hasRef ? growthPctLines(s, kind) : ''}</div>`; }).join('')}
    ${bmiHTML}
    ${hasRef ? '' : '<p class="hint">Add your child\'s sex and birth month and year in Settings to see percentiles: where each measurement sits among children of the same age and sex. It is worked out on this phone and nothing extra is sent anywhere.</p>'}
    ${dropped ? '<div class="lab-note">The latest weight is lower than the one before. Day-to-day weight varies with clothes and time of day, so one reading is not a concern. If weight stays down or stops rising over several measurements, mention it to your GP.</div>' : ''}
    <p class="hint">${hasRef ? "Percentiles compare with a reference group of children, and healthy children vary widely. A steady pattern over time matters more than any one number, and your GP or child health nurse can read it alongside your child's health record. They use the WHO growth standards to 2 years and the CDC charts from 2 years, which is the usual approach in Australia." : "Percentile charts are best read by your GP or child health nurse alongside your child's health record."}</p></div>`;
}

function labCardHTML(all) {
  const series = labSeries(all); if (!series.length) return '';
  return `<div class="card"><h3 class="card-title">Blood tests</h3><p class="hint intro">Every result logged, newest test first. The shaded band is the normal range from the latest report. Tap a dot to see its value.</p>
    ${series.map((s, si) => {
      const p = s.latest; const prev = s.points.length > 1 ? s.points[s.points.length - 2] : null;
      let change = '';
      if (prev && isFinite(p.num) && isFinite(prev.num)) change = p.num === prev.num ? `Same as on ${fmtDateFull(prev.date)}` : `${p.num > prev.num ? 'Up' : 'Down'} from ${prev.value} on ${fmtDateFull(prev.date)}`;
      let iron = '';
      if (/ferritin|iron|haemoglobin|hemoglobin|transferrin/i.test(s.name)) {
        const c = ironCounts(all, prev && prev.date, p.date);
        const bits = [];
        if (c.between) bits.push(`${c.between} time${c.between > 1 ? 's' : ''} between the last two tests`);
        if (c.since) bits.push(`${c.since} time${c.since > 1 ? 's' : ''} since the latest`);
        if (bits.length) iron = `<div class="lab-note">Iron logged ${bits.join(', and ')}.</div>`;
      }
      return `<div class="lab-trend">
        <div class="lab-trend-head"><b>${esc(s.name)}</b>${flagHTML(p.flag)}</div>
        <div class="lab-latest"><span class="lab-big">${esc(p.value)}</span> ${esc(p.unit || s.unit)}<span class="lab-when">${esc(fmtDateFull(p.date))}${labRange(p) ? ` · normal ${esc(labRange(p))}` : ' · no normal range entered'}</span></div>
        ${change ? `<div class="lab-change">${esc(change)}</div>` : ''}
        ${labChartSVG(s, si)}${s.points.length > 1 ? `<p class="lab-tip" data-tip="${si}" aria-live="polite"></p>` : ''}
        ${iron}
      </div>`;
    }).join('')}</div>`;
}

// ---- "This week": a few headline cards at the top of Insights (and on Sunday evenings, a line in Now).
function weekSummary(end = today()) {
  const from = addDays(end, -6); const pf = addDays(end, -13); const pe = addDays(end, -7); const cards = [];
  const firstLog = allEntries().reduce((m, e) => (e && !e.deleted && e.date && e.date < m ? e.date : m), end);
  const inWk = (d) => d >= from && d <= end;
  const nights = sleepNights(live()); const wk = nights.filter((n) => inWk(n.wakeDate)); const pw = nights.filter((n) => n.wakeDate >= pf && n.wakeDate <= pe);
  const avg = (xs) => xs.reduce((s, n) => s + n.mins, 0) / xs.length;
  if (wk.length >= 3) {
    const v = avg(wk); let ctx = `${wk.length} nights logged`;
    if (pw.length >= 3) { const d = Math.round(v - avg(pw)); ctx = Math.abs(d) < 15 ? 'Steady on last week' : d > 0 ? `Up ${fmtDur(d)} on last week` : `Down ${fmtDur(-d)} on last week`; }
    cards.push({ k: 'sleep', em: '🌙', big: fmtDur(Math.round(v)), label: 'Average sleep', ctx });
  }
  const rat = dayRatings(dayfeelEntries()); const rated = []; for (let i = 0; i < 7; i++) { const d = addDays(end, -i); if (rat.has(d)) rated.push([d, rat.get(d)]); }
  if (rated.length >= 3) {
    const hard = rated.filter(([, r]) => r >= 3); const avgW = wk.length ? avg(wk) : 0; const bedAvg = wk.length ? hmMin(clockAvg(wk.map((n) => n.bed), true)) : 0;
    const rough = hard.filter(([d]) => { const n = nights.find((x) => x.wakeDate === d); if (!n || !avgW) return false; let b = hmMin(n.bed); if (b < 720) b += 1440; let ba = bedAvg; if (ba < 720) ba += 1440; return n.mins <= avgW - 30 || b >= ba + 30; });
    const ctx = !hard.length ? `${rated.length} days rated` : rough.length === hard.length && hard.length > 1 ? `${hard.length === 2 ? 'Both' : 'All'} after a short or late night` : rough.length ? `${rough.length} after a short or late night` : `${rated.length - hard.length} easy or fine days`;
    cards.push({ k: 'days', em: '😌', big: hard.length ? `${hard.length}` : 'None', label: hard.length === 1 ? 'Bumpy or hard day' : hard.length ? 'Bumpy or hard days' : 'Bumpy or hard days', ctx });
  }
  if (!isHelper()) {
    const doses = medDoses();
    Object.entries(medPlans()).filter(([, p]) => p.times && p.times.length && !p.removed).map(([id, p]) => {
      let sched = 0; let given = 0;
      for (let i = 0; i < 7; i++) { const d = addDays(end, -i); if (d < firstLog) continue; slotsFor(p, d).forEach((t) => { if (d === end && hmMin(t) > nowMin()) return; sched++; const x = doses.find((y) => y.planId === id && y.date === d && y.slot === t); if (x && ['taken', 'late', 'backup'].includes(x.status)) given++; }); }
      return { p, sched, given };
    }).filter((x) => x.sched >= 3).sort((p, q) => p.given / p.sched - q.given / q.sched).slice(0, 2)
      .forEach(({ p, sched, given }) => cards.push({ k: 'meds', em: '💊', big: `${given} of ${sched}`, label: p.name, ctx: given === sched ? 'Every dose given' : `${sched - given} not given or not ticked` }));
  }
  const sc = schoolCfg();
  if (sc.on) {
    let n = 0; let away = 0; const why = new Map();
    for (let i = 0; i < 7; i++) { const d = addDays(end, -i); if (d < firstLog) continue; attendDay(sc, d, attEntry).forEach((r) => { if (d === end && r.place.end && hmMin(r.place.end) > nowMin() && !r.absent) return; if (r.absent) { away++; why.set(r.reason, (why.get(r.reason) || 0) + 1); } else { const full = r.place.start && r.place.end ? hmMin(r.place.end) - hmMin(r.place.start) : 0; n += full && r.mins < full * 0.6 ? 0.5 : 1; } }); }
    if (n || away) cards.push({ k: 'school', em: '🏫', big: `${n % 1 ? n.toFixed(1) : n} day${n === 1 ? '' : 's'}`, label: sc.places.length === 1 ? sc.places[0].name : 'School and care', ctx: away ? `${away} away (${Array.from(why.keys()).map((k) => (ABSENCE[k] || 'other').toLowerCase()).join(', ')})` : 'No days away' });
  }
  const sick = Array.from(unwellDays(allE()).keys()).filter(inWk).length;
  if (sick) cards.push({ k: 'unwell', em: '🤒', big: `${sick}`, label: sick === 1 ? 'Unwell day' : 'Unwell days', ctx: 'See Sick days below' });
  return cards.slice(0, 6);
}
function weekCardsHTML() {
  const c = weekSummary(); if (!c.length) return '';
  return `<div class="card week-card mt14"><h3 class="card-title">This week</h3><div class="wk-grid">${c.map((x) => `<button type="button" class="wk" data-wk="${x.k}"><span class="wk-em" aria-hidden="true">${x.em}</span><b>${esc(x.big)}</b><span class="wk-l">${esc(x.label)}</span><small>${esc(x.ctx)}</small></button>`).join('')}</div><p class="hint">The last 7 days. Tap one for the detail.</p></div>`;
}
const WK_TARGET = { sleep: '.sleep-card, [data-ins="sleep"]', days: '[data-ins="days"]', meds: '[data-ins="meds"]', school: '[data-ins="school"]', unwell: '[data-ins="unwell"]' };
function renderInsights() {
  const ranges = [['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']];
  const rr = $('#insight-range');
  rr.innerHTML = ranges.map(([k, l]) => `<button type="button" class="chip solid" data-range="${k}" aria-pressed="${S.insightRange === k}">${l}</button>`).join('');
  rr.onclick = (ev) => { const b = ev.target.closest('[data-range]'); if (b) { S.insightRange = b.dataset.range; renderInsights(); } };
  const all = live();
  const list = S.insightRange === 'all' ? all : rangeFilter(all, addDays(today(), -(+S.insightRange - 1)), today());
  const box = $('#insights');
  const labs = suppCheckCardHTML(list) + `<div data-ins="sleep">${sleepCardHTML(all)}</div>` + activityInsightHTML() + screenInsightHTML() + momentsInsightHTML() + tallyInsightHTML() + routineInsightHTML() + `<div data-ins="meds">${medsInsightHTML()}</div><div data-ins="unwell">${unwellInsightHTML()}</div><div data-ins="school">${attendInsightHTML()}</div><div data-ins="days">${dayFeelCardHTML(all)}</div>` + growthCardHTML(all) + labCardHTML(all);
  box.onclick = (ev) => {
    const wkb = ev.target.closest('[data-wk]'); if (wkb) { const tgt = box.querySelector(WK_TARGET[wkb.dataset.wk] || '_'); if (tgt) tgt.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const cd = ev.target.closest('[data-check-day]'); if (cd) { openDayCheck(cd.dataset.checkDay); return; }
    const sh = ev.target.closest('[data-night]');
    if (sh) {
      const card = sh.closest('.card'); const tip = $('[data-tip]', card); if (tip) tip.textContent = sh.dataset.night;
      $$('.sleep-bar', card).forEach((c) => c.classList.toggle('sel', c.dataset.i === sh.dataset.i));
      return;
    }
    const hit = ev.target.closest('[data-pt]'); if (!hit) return;
    const tip = $(`[data-tip="${hit.dataset.series}"]`, box);
    if (tip) tip.textContent = hit.dataset.pt;
    $$(`.lab-pt[data-series="${hit.dataset.series}"]`, box).forEach((c) => c.classList.toggle('sel', c.dataset.i === hit.dataset.i));
  };
  if (!list.length) {
    box.innerHTML = `${weekCardsHTML()}<div class="card mt14"><div class="empty"><div class="big" aria-hidden="true">✨</div><p>${all.length ? 'No entries in this period.' : 'Log a few entries and patterns will appear here.'}</p></div></div>${labs}`;
    return;
  }
  const st = computeStats(list);
  const badge = concernBadge(st);
  const catRows = Object.entries(st.byCat).sort((a, b) => b[1] - a[1]).map(([k, n]) => [`${(CAT[k] || CAT.other).em} ${(CAT[k] || CAT.other).label}`, n]);
  const todRows = TODS.filter((t) => st.byTod[t.k]).map((t) => [t.k, st.byTod[t.k]]);
  const srcRows = SOURCES.filter((s) => st.bySrc[s.k]).map((s) => [s.label, st.bySrc[s.k]]);
  box.innerHTML = `${weekCardsHTML()}
    <div class="card mt14">
      <h3 class="card-title">Overview</h3>
      <div class="stat-row">
        <div class="stat"><b>${st.total}</b><span>Entries</span></div>
        <div class="stat"><b>${st.days}</b><span>Days logged</span></div>
        <div class="stat"><b>${st.high}</b><span>High concern</span></div>
      </div>
      <div class="badge ${badge.tone}">${esc(badge.text)}</div>
    </div>
    ${labs}
    <div class="card"><h3 class="card-title">Patterns noticed</h3>${st.patterns.map((p) => `<div class="pattern"><span class="ic" aria-hidden="true">${p.ic}</span><span>${strong(p.text)}</span></div>`).join('')}</div>
    <div class="card"><h3 class="card-title">Last 8 weeks</h3>${weeksHTML(all)}</div>
    <div class="card"><h3 class="card-title">By area</h3>${barsHTML(catRows, catRows[0] ? catRows[0][1] : 0)}</div>
    <div class="card"><h3 class="card-title">Time of day</h3>${barsHTML(todRows, Math.max(0, ...todRows.map((r) => r[1])), 'sky')}</div>
    <div class="card"><h3 class="card-title">Who saw it</h3>${barsHTML(srcRows, Math.max(0, ...srcRows.map((r) => r[1])), 'lav')}</div>
    <p class="small-note">These are simple counts worked out on this phone. They can help conversations with your GP, teacher or specialist, but they aren't a diagnosis.</p>`;
  applySizes(box);
}

// ---------------------------------------------------------------- export
function defaultExport() {
  return {
    range: '30', from: addDays(today(), -29), to: today(),
    cats: new Set(CATS.map((c) => c.k)), srcs: new Set(SOURCES.map((s) => s.k)), sevs: new Set([1, 2, 3]),
    summary: true, notes: true, by: true, labs: true, sleep: true, order: 'date',
    sick: true, meds: true, eat: true, school: true, appts: true, style: 'overview', iron: true,
  };
}
// ---- Report analysis shared by the PDF and the text copy.
const minOf = (t, wrap) => { const [hh, mm] = String(t).split(':').map(Number); const v = hh * 60 + mm; return wrap && v < 720 ? v + 1440 : v; };
const clockOf = (m) => { const v = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`; };
const weekStartOf = (d) => { const [y, mo, dd] = d.split('-').map(Number); const dt = new Date(y, mo - 1, dd); const off = (dt.getDay() + 6) % 7; return addDays(d, -off); };
// Sleep over the period: per-night values for charts, a week-by-week table, and how the start compares with the end.
function sleepAnalysis(nights) {
  if (!nights.length) return null;
  const sm = sleepSummary(nights);
  const pts = nights.map((n) => ({ date: n.date, mins: n.mins, bed: minOf(n.bed, true), wake: minOf(n.wake, false), wakings: n.wakings }));
  const weeks = []; const byW = new Map();
  pts.forEach((p) => { const w = weekStartOf(p.date); if (!byW.has(w)) { byW.set(w, []); weeks.push(w); } byW.get(w).push(p); });
  const avg = (xs) => xs.reduce((s, v) => s + v, 0) / xs.length;
  const weekRows = weeks.map((w) => { const ps = byW.get(w); return { week: w, n: ps.length, mins: avg(ps.map((p) => p.mins)), bed: avg(ps.map((p) => p.bed)), wake: avg(ps.map((p) => p.wake)), wakings: ps.reduce((s, p) => s + p.wakings, 0), woke: ps.filter((p) => p.wakings).length }; });
  let change = null; const k = pts.length >= 28 ? 14 : pts.length >= 10 ? Math.floor(pts.length / 2) : 0;
  if (k) {
    const A = pts.slice(0, k); const B = pts.slice(-k);
    const s = (ps) => ({ mins: avg(ps.map((p) => p.mins)), bed: avg(ps.map((p) => p.bed)), wake: avg(ps.map((p) => p.wake)), woke: ps.filter((p) => p.wakings).length, from: ps[0].date, to: ps[ps.length - 1].date });
    change = { k, a: s(A), b: s(B) };
  }
  return { sm, pts, weekRows, change };
}
function changeLines(c) {
  if (!c) return [];
  const d = (m) => Math.round(m);
  const dur = (m) => { const v = d(m); return v === 0 ? 'no change' : `${fmtDur(Math.abs(v))} ${v > 0 ? 'more' : 'less'}`; };
  const clk = (m) => { const v = d(m); return Math.abs(v) < 5 ? 'about the same' : `${fmtDur(Math.abs(v))} ${v > 0 ? 'later' : 'earlier'}`; };
  return [
    `Sleep: ${fmtDur(d(c.a.mins))} → ${fmtDur(d(c.b.mins))} a night (${dur(c.b.mins - c.a.mins)})`,
    `Asleep: ${fmtTime(clockOf(c.a.bed))} → ${fmtTime(clockOf(c.b.bed))} (${clk(c.b.bed - c.a.bed)})`,
    `Woke up: ${fmtTime(clockOf(c.a.wake))} → ${fmtTime(clockOf(c.b.wake))} (${clk(c.b.wake - c.a.wake)})`,
    `Nights with a wake-up: ${c.a.woke} of ${c.k} → ${c.b.woke} of ${c.k}`,
  ];
}
// Each chosen area (other than sleep) as counts per week, for the Overview report.
function areaAnalysis(list, from, to, skip) {
  const by = new Map(); list.forEach((e) => { if (skip.has(e.cat)) return; if (!by.has(e.cat)) by.set(e.cat, []); by.get(e.cat).push(e); });
  const weeks = []; for (let w = weekStartOf(from); w <= to; w = addDays(w, 7)) weeks.push(w);
  const TODS = ['Morning', 'Midday', 'Afternoon', 'Evening', 'Night', 'Overnight'];
  return CATS.filter((c) => by.has(c.k)).map((c) => {
    const es = by.get(c.k); const days = new Set(es.map((e) => e.date)).size;
    const tod = {}; es.forEach((e) => { tod[e.tod] = (tod[e.tod] || 0) + 1; });
    const top = TODS.filter((t) => tod[t]).sort((p, q) => tod[q] - tod[p])[0];
    const sev = { 1: 0, 2: 0, 3: 0 }; es.forEach((e) => { if (!noConcern(e) && sev[e.sev] != null) sev[e.sev]++; });
    const counts = weeks.map((w) => es.filter((e) => e.date >= w && e.date < addDays(w, 7)).length);
    const half = Math.floor(weeks.length / 2);
    const trend = weeks.length >= 4 ? [counts.slice(0, half).reduce((s, v) => s + v, 0) / half, counts.slice(-half).reduce((s, v) => s + v, 0) / half] : null;
    const conc = [3, 2, 1].filter((n) => sev[n]).map((n) => `${sev[n]} ${SEV[n].toLowerCase()}`).join(', ');
    const conc2 = conc ? ` Concern: ${conc}.` : '';
    const tr = trend ? ` ${Math.round(trend[0] * half)} in the first ${half} weeks and ${Math.round(trend[1] * half)} in the last ${half}.` : '';
    const text = `${es.length} ${es.length === 1 ? 'entry' : 'entries'} on ${days} day${days === 1 ? '' : 's'}${top ? `, most often in the ${top.toLowerCase()}` : ''}.${conc2}${tr}`;
    const notable = es.filter((e) => !noConcern(e) && e.sev === 3).map((e) => ({ date: e.date, time: e.time ? fmtTime(e.time) : '', text: String(e.title || e.notes || '').replace(/\s+/g, ' ').trim().slice(0, 110) || c.label }));
    return { k: c.k, label: c.label, text, weeks, counts, chart: es.length >= 3 && weeks.length >= 2, notable };
  });
}
// ---- Report sections beyond the log entries: sick days, medicines and supplements, eating, school and care, appointments.
// Each is { key, title, intro?, items?: [{ lead, text }], table?: { head, w, rows }, foot? }. Shared by the PDF and the text copy.
const EXTRA_SECTIONS = [['sick', 'Sick days and temperatures', 'Unwell days, what was going on, temperatures and as-needed doses'], ['meds', 'Medicines and supplements', 'Each daily item: doses given, late and missed'], ['eat', 'Eating', 'Meals logged each day and low-eating days'], ['school', 'School and care', 'Days and hours at each place, days away and part days'], ['appts', 'Appointments', 'Visits in this period and the next one booked']];
function reportSections(from, to, only) {
  const x = S.exp || {}; const on = (k) => (only ? only === k : x[k] !== false);
  const E = allE(); const inR = (d) => d >= from && d <= to; const out = []; const plans = medPlans(); const doses = medDoses();
  const t = today(); const firstLog = allEntries().reduce((m, e) => (e && !e.deleted && e.date && e.date < m ? e.date : m), t);
  const days = []; for (let d = from; d <= to && days.length < 4000; d = addDays(d, 1)) days.push(d);
  if (on('sick')) {
    const ud = unwellDays(E); const ts = tempReadings(E).filter((r) => inR(r.date));
    const prn = doses.filter((d) => plans[d.planId] && isPrn(plans[d.planId]) && d.status !== 'missed' && inR(d.date));
    const ds = Array.from(new Set([...Array.from(ud.keys()).filter(inR), ...ts.map((r) => r.date), ...prn.map((d) => d.date)])).sort();
    if (ds.length) {
      const uwN = ds.filter((d) => ud.has(d)).length; const sp = spells(ds.filter((d) => ud.has(d))); const hi = ts.length ? Math.max(...ts.map((r) => r.value)) : null;
      out.push({ key: 'sick', title: 'Sick days', intro: `${uwN ? `${uwN} unwell day${uwN === 1 ? '' : 's'}${sp.length > 1 ? ` in ${sp.length} separate spells` : ''}` : 'No days marked unwell'}${hi != null ? `. Highest temperature ${hi.toFixed(1)}°` : ''}${prn.length ? `. ${prn.length} as-needed dose${prn.length === 1 ? '' : 's'} given` : ''}.`,
        items: ds.map((d) => {
          const rs = Array.from(ud.get(d) || []).map(reasonLabel);
          const tq = ts.filter((r) => r.date === d).map((r) => `${r.value.toFixed(1)}° at ${fmtTime(r.time)}`);
          const dz = prn.filter((z) => z.date === d).sort((p, q) => String(p.takenAt || p.slot).localeCompare(String(q.takenAt || q.slot))).map((z) => `${plans[z.planId].name}${z.amount ? ` ${z.amount}` : ''} at ${fmtTime(z.takenAt || z.slot)}`);
          return { lead: fmtDayShort(d), text: [ud.has(d) ? (rs.length ? rs.join(', ') : 'Unwell') : '', tq.length ? `Temperatures: ${tq.join(', ')}` : '', dz.length ? `Given: ${dz.join(', ')}` : ''].filter(Boolean).join('. ') + '.' };
        }) });
    }
  }
  if (on('meds')) {
    const sm = new Map(doses.map((d) => [`${d.planId}|${d.date}|${d.slot}`, d])); const rows = []; const foot = [];
    Object.entries(plans).forEach(([id, p]) => {
      if (isPrn(p)) { const n = doses.filter((d) => d.planId === id && d.status !== 'missed' && inR(d.date)).length; if (n) rows.push([p.name, p.dose || '', 'As needed', `${n} dose${n === 1 ? '' : 's'} given`]); return; }
      let due = 0; let given = 0; let late = 0; let backup = 0; let missed = 0; let unl = 0;
      days.forEach((d) => { if (d < firstLog) return; slotsFor(p, d).forEach((s) => { if (d === t && hmMin(s) > nowMin()) return; due++; const z = sm.get(`${id}|${d}|${s}`); if (!z) unl++; else if (z.status === 'missed') missed++; else { given++; if (z.status === 'late') late++; if (z.status === 'backup') backup++; } }); });
      if (!due) return;
      rows.push([p.name, p.dose || '', `${p.times.map(fmtTime).join(', ')}${p.days.length ? ` (${p.days.map((n) => DAY_NAMES[n]).join(' ')})` : ''}`, `${given} of ${due} given (${Math.round((given / due) * 100)}%)${late ? `, ${late} late` : ''}${backup ? `, ${backup} with the backup` : ''}${missed ? `, ${missed} missed` : ''}${unl ? `, ${unl} not ticked` : ''}`]);
      if (p.retest && p.retest >= from) foot.push(`${p.retestLabel || 'Review'} for ${p.name}: ${fmtDayShort(p.retest)}.`);
      if (p.start && inR(p.start)) foot.push(`${p.name} started ${fmtDayShort(p.start)}.`);
    });
    if (rows.length) out.push({ key: 'meds', title: 'Medicines and supplements', table: { head: ['Item', 'Dose', 'When', 'In this period'], w: [0.27, 0.2, 0.2, 0.33], rows }, foot: foot.join(' ') });
  }
  if (on('eat')) {
    const items = []; let low = 0; let logged = 0;
    days.forEach((d) => {
      const ms = mealsOf(E, d); const set = eatLevel(E, d); const auto = ms.length ? autoEatLevel(ms) : ''; const lvl = set || auto; if (!ms.length && !set) return;
      logged++; if (lvl === 'low') low++;
      items.push({ lead: fmtDayShort(d), text: `${lvl ? `${EAT_LEVELS[lvl]}${!set ? ' (from meals)' : ''}` : 'No level'}${ms.length ? `: ${ms.map((m) => `${m.title || (m.kind === 'snack' ? 'Snack' : 'Meal')} (${PORTIONS[m.portion].toLowerCase()})`).join(', ')}` : ''}.` });
    });
    const lunches = E.filter((e) => e && !e.deleted && e.cat === 'lunch' && inR(e.date));
    const back = itemStats(lunches).filter((s) => s.n >= 2 && s.avg <= 50).sort((p, q) => p.avg - q.avg).slice(0, 4);
    if (items.length) out.push({ key: 'eat', long: true, title: 'Eating', intro: `Meals or an eating level logged on ${logged} day${logged === 1 ? '' : 's'}. ${low ? `Low-eating days: ${low}.` : 'No low-eating days.'} Portions are rough: a little, about half, most or all.`, items, foot: back.length ? `Lunch boxes: often comes back ${back.map((s) => `${s.name} (about ${s.avg}% eaten)`).join(', ')}.` : '' });
  }
  if (on('school')) {
    const sc = schoolCfg();
    if (sc.on && sc.places.length) {
      const per = new Map(); const away = []; const part = [];
      days.forEach((d) => { if (d < firstLog || d > t) return; attendDay(sc, d, attEntry).forEach((r) => { if (d === t && r.place.end && hmMin(r.place.end) > nowMin() && !r.absent) return; const v = per.get(r.place.name) || { days: 0, mins: 0, away: 0 }; if (r.absent) { v.away++; away.push(`${fmtDayShort(d)}: ${r.place.name}, ${ABSENCE[r.reason].toLowerCase()}${r.note ? ` (${r.note})` : ''}`); } else { v.days++; v.mins += r.mins; if (r.late || r.early || r.out) part.push(`${fmtDayShort(d)}: ${attendText(r)}`); } per.set(r.place.name, v); }); });
      if (per.size) out.push({ key: 'school', title: 'School and care', items: Array.from(per.entries()).map(([n, v]) => ({ lead: n, text: `${v.days} day${v.days === 1 ? '' : 's'}${v.mins ? `, ${fmtDur(v.mins)} in total` : ''}${v.away ? `. Away ${v.away} day${v.away === 1 ? '' : 's'}` : ''}.` })).concat(away.length ? [{ lead: 'Days away', text: away.join('; ') + '.' }] : []).concat(part.length ? [{ lead: 'Part days', text: part.join('; ') + '.' }] : []) });
    }
  }
  if (on('appts') && !isHelper()) {
    const h = home(); const vis = [];
    Object.values(h.appts).filter((ap) => !ap.removed).forEach((ap) => occurrences(ap, ap.date, to).forEach((o) => { if (inR(o.date) && o.date <= t) vis.push({ ...o, ap }); }));
    vis.sort((p, q) => (p.date < q.date ? -1 : 1));
    const outcome = (o) => { const e = live().find((x) => x.cat === 'health' && x.date === o.date && String(x.title || '').startsWith(o.ap.who)); return e && e.notes ? e.notes.replace(/\n+/g, ' ') : ''; };
    const items = vis.map((o) => ({ lead: fmtDayShort(o.date), text: `${[o.ap.who, o.ap.what].filter(Boolean).join(': ')}${o.ap.place ? `, ${o.ap.place}` : ''}${o.ap.done && o.ap.done[o.date] && o.ap.done[o.date].skip ? ' (didn’t go ahead)' : ''}${outcome(o) ? `. ${outcome(o)}` : ''}` }));
    const next = upcoming(h.appts, t, nowHHMM(), 365)[0];
    if (next) items.push({ lead: 'Next booked', text: `${fmtDayShort(next.date)}${next.time ? ` ${fmtTime(next.time)}` : ''}: ${[next.appt.who, next.appt.what].filter(Boolean).join(', ')}${next.appt.place ? `, ${next.appt.place}` : ''}` });
    if (items.length) out.push({ key: 'appts', title: 'Appointments', items });
  }
  return out;
}
// Quick reports: just iron, just sleep, or everything, keeping the chosen period.
function quickPreset(kind) {
  const base = { ...defaultExport(), range: S.exp ? S.exp.range : '30', from: S.exp ? S.exp.from : addDays(today(), -29), to: S.exp ? S.exp.to : today() };
  const none = { cats: new Set(), summary: false, labs: false, sleep: false, iron: false, sick: false, meds: false, eat: false, school: false, appts: false };
  if (kind === 'iron') return { ...base, ...none, iron: true, quick: 'iron' };
  if (kind === 'sleep') return { ...base, ...none, cats: new Set(['sleep']), sleep: true, quick: 'sleep' };
  return { ...base, quick: 'all' };
}
const ironPreset = () => quickPreset('iron');
const ironAvailable = () => ironOn() || Object.values(medPlans()).some((p) => !p.removed && isIronPlan(p, fullContents));
// Iron for a report period: from the first day with anything iron-related, so empty early days don't pull the average down.
function ironReport(from, to) {
  if (!ironAvailable()) return null;
  let days = ironDays(from, to); const first = days.findIndex((d) => d.items.length || d.due);
  if (first < 0) return null; days = days.slice(first);
  const labs = labSeries(live()).filter((s) => /ferritin|haemoglobin|hemoglobin|^iron\b|transferrin/i.test(s.name)).map((s) => ({ ...s, points: s.points.filter((pt) => pt.date <= to && pt.date >= addDays(from, -365)) })).filter((s) => s.points.length);
  return { days: days.map((d) => ({ date: d.date, medMg: d.medMg, foodMg: d.foodMg, total: d.total, prescribed: d.prescribed, due: d.due, given: d.given })), sum: ironSummary(days), ref: ironRef(), refText: ironRefText(), food: ironCfg().food,
    plans: ironPlans('').filter(([, p]) => !p.end || p.end >= days[0].date).map(([, p]) => ({ name: p.name, dose: p.dose, mg: planIron(p, fullContents) })), labs };
}
function exportPeriod() {
  const x = S.exp; const t = today();
  if (x.range === 'all') { const ds = live().map((e) => e.date).sort(); return { from: ds[0] || t, to: t, all: true }; }
  if (x.range === 'custom') { let from = x.from || t; let to = x.to || t; if (from > to) [from, to] = [to, from]; return { from, to }; }
  return { from: addDays(t, -(+x.range - 1)), to: t };
}
function exportList() {
  const x = S.exp; const p = exportPeriod();
  return rangeFilter(live(), p.from, p.to).filter((e) => x.cats.has(e.cat) && x.srcs.has(srcKey(e)) && (noConcern(e) || x.sevs.has(e.sev || 1)));
}

function renderExport() {
  if (!S.exp) S.exp = defaultExport();
  const x = S.exp; const p = exportPeriod();
  const inPeriod = rangeFilter(live(), p.from, p.to);
  const cc = {}; const sc = {}; const vc = {};
  inPeriod.forEach((e) => { cc[e.cat] = (cc[e.cat] || 0) + 1; sc[srcKey(e)] = (sc[srcKey(e)] || 0) + 1; if (!noConcern(e)) vc[e.sev || 1] = (vc[e.sev || 1] || 0) + 1; });
  const count = exportList().length;
  EXTRA_SECTIONS.forEach(([k]) => { if (x[k] === undefined) x[k] = true; }); if (!x.style) x.style = 'overview';
  const secAll = reportSections(p.from, p.to, null); const secOn = secAll.filter((s) => x[s.key] !== false);
  const hasSec = (k) => reportSections(p.from, p.to, k).length > 0;
  const ranges = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time'], ['custom', 'Choose dates']];
  const check = (group, k, label, em, n, on) => `<label class="check"><input type="checkbox" data-group="${group}" value="${k}" ${on ? 'checked' : ''}>${em ? `<span class="em" aria-hidden="true">${em}</span>` : ''}<span>${label}</span><span class="n">${n || 0}</span></label>`;
  const toggle = (k, label, sub) => `<label class="toggle"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><span class="switch"><input type="checkbox" data-opt="${k}" ${x[k] ? 'checked' : ''}><span></span></span></label>`;
  const el = $('#export-form');
  el.innerHTML = `${x.note ? `<div class="since-note"><b>Since the last visit</b><span>${esc(x.note)}</span><small>Change anything below, then make the PDF or summary.</small></div>` : ''}
    <div class="group">
      <div class="group-head"><span class="label">Period</span></div>
      <div class="chips">${ranges.map(([k, l]) => `<button type="button" class="chip solid" data-range="${k}" aria-pressed="${x.range === k}">${l}</button>`).join('')}</div>
      ${x.range === 'custom' ? `<div class="row2 mt10"><div><label class="label" for="ex-from">From</label><input class="input" type="date" id="ex-from" data-date="from" max="${today()}" value="${esc(x.from)}"></div><div><label class="label" for="ex-to">To</label><input class="input" type="date" id="ex-to" data-date="to" max="${today()}" value="${esc(x.to)}"></div></div>` : `<p class="hint">${esc(fmtDateFull(p.from))} to ${esc(fmtDateFull(p.to))}</p>`}
    </div>
    <div class="group">
      <div class="group-head"><span class="label">Quick reports</span></div>
      <div class="chips">${ironAvailable() ? `<button type="button" class="chip solid" data-quick="iron" aria-pressed="${x.quick === 'iron'}">Iron</button>` : ''}<button type="button" class="chip solid" data-quick="sleep" aria-pressed="${x.quick === 'sleep'}">Sleep</button><button type="button" class="chip solid" data-quick="all" aria-pressed="${x.quick === 'all'}">Everything</button></div>
      <p class="hint">Sets the choices below for you. Change any of them after.</p>
    </div>
    <div class="group">
      <div class="group-head"><span class="label">Report</span></div>
      <div class="chips"><button type="button" class="chip solid" data-style="overview" aria-pressed="${x.style !== 'full'}">Overview: charts and summaries</button><button type="button" class="chip solid" data-style="full" aria-pressed="${x.style === 'full'}">Full: also every entry</button></div>
      <p class="hint">${x.style === 'full' ? 'Lists every entry under the charts. Long periods make long reports.' : 'Charts, averages and how things changed, without listing every entry.'}</p>
    </div>
    <div class="group">
      <div class="group-head"><span class="label">Log areas</span><span class="mini-links"><button type="button" data-all="cats">All</button><button type="button" data-none="cats">None</button></span></div>
      <div class="check-list">${CATS.filter((c) => S.expAllAreas || cc[c.k]).map((c) => check('cats', c.k, c.label, c.em, cc[c.k], x.cats.has(c.k))).join('') || '<p class="hint">Nothing logged in this period.</p>'}</div>
      ${CATS.some((c) => !cc[c.k]) ? `<button type="button" class="linkish" data-act="all-areas">${S.expAllAreas ? 'Show only areas with entries' : `Show all areas (${CATS.filter((c) => !cc[c.k]).length} with nothing logged)`}</button>` : ''}
    </div>
    <details class="group more-choices"${S.expMore ? ' open' : ''}><summary>More choices: who saw it, concern level, order</summary>
    <div class="group">
      <div class="group-head"><span class="label">Seen or reported by</span><span class="mini-links"><button type="button" data-all="srcs">All</button><button type="button" data-none="srcs">None</button></span></div>
      <div class="check-list">${SOURCES.map((s) => check('srcs', s.k, s.label, s.em, sc[s.k], x.srcs.has(s.k))).join('')}</div>
    </div>
    <div class="group">
      <div class="group-head"><span class="label">Concern level</span></div>
      <div class="check-list">${[1, 2, 3].map((n) => check('sevs', String(n), SEV[n], '', vc[n], x.sevs.has(n))).join('')}</div>
      <p class="hint">Entries without a concern level, like wins, are included whenever their area is ticked.</p>
    </div>
    <div class="group"${x.style === 'full' ? '' : ' hidden'}>
      <div class="group-head"><span class="label">Order entries</span></div>
      <div class="chips"><button type="button" class="chip solid" data-order="date" aria-pressed="${x.order === 'date'}">By date</button><button type="button" class="chip solid" data-order="area" aria-pressed="${x.order === 'area'}">Grouped by area</button></div>
    </div>
    </details>
    <div class="group">
      <div class="group-head"><span class="label">Include</span></div>
      <div class="card pad-card">
        ${toggle('summary', 'Summary and patterns', 'Counts by area and time of day, when more than one area is chosen')}
        ${x.style === 'full' ? `${toggle('notes', 'Notes', 'The full notes written for each entry')}${toggle('by', 'Who logged each entry')}` : ''}
        ${toggle('sleep', 'Sleep charts', 'Hours asleep, bedtime and wake time over the period, week by week, and how it changed')}
        ${toggle('labs', 'Blood test table and charts', 'Each test over time, with its normal range')}
        ${ironAvailable() ? toggle('iron', 'Iron charts', 'Iron from medicines, supplements and food each day, doses given and iron blood tests') : ''}
      </div>
      <h4 class="eat-sub">Also include</h4>
      <div class="card pad-card">
        ${EXTRA_SECTIONS.map(([k, l, sub]) => toggle(k, l, hasSec(k) ? sub : 'Nothing logged in this period')).join('')}
      </div>
    </div>
    <div class="export-bar">
      <p class="export-count">${count ? (x.style === 'full' ? `${count} ${count === 1 ? 'entry' : 'entries'} listed` : `Charts from ${count} ${count === 1 ? 'entry' : 'entries'}`) : 'No log entries'}${secOn.length ? `${count ? ', plus' : ', but'} ${secOn.map((s) => s.title.toLowerCase()).join(', ')}` : ''}</p>
      <button type="button" class="btn primary block" data-act="make-pdf" ${count || secOn.length || (x.iron && ironAvailable()) ? '' : 'disabled'}>Create PDF</button>
      <div id="pdf-ready"></div>
      <div class="center"><button type="button" class="linkish" data-act="copy-text" ${count || secOn.length || (x.iron && ironAvailable()) ? '' : 'disabled'}>Copy as text instead</button></div>
    </div>`;
  renderPdfReady();
  const det = el.querySelector('details.more-choices'); if (det) det.addEventListener('toggle', () => { S.expMore = det.open; });

  el.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'all-areas') { S.expAllAreas = !S.expAllAreas; renderExport(); return; }
    if (b.dataset.range) { x.range = b.dataset.range; x.note = ''; S.lastPdf = null; renderExport(); }
    else if (b.dataset.order) { x.order = b.dataset.order; S.lastPdf = null; renderExport(); }
    else if (b.dataset.style) { x.style = b.dataset.style; S.lastPdf = null; renderExport(); }
    else if (b.dataset.quick) { S.exp = quickPreset(b.dataset.quick); S.lastPdf = null; renderExport(); }
    else if (b.dataset.all) { x.quick = ''; const g = b.dataset.all; x[g] = new Set(g === 'cats' ? CATS.map((c) => c.k) : SOURCES.map((s) => s.k)); S.lastPdf = null; renderExport(); }
    else if (b.dataset.none) { x.quick = ''; x[b.dataset.none] = new Set(); S.lastPdf = null; renderExport(); }
    else if (b.dataset.act === 'make-pdf') await makePdf(b);
    else if (b.dataset.act === 'share-pdf') await shareFile(S.lastPdf.blob, S.lastPdf.name, 'application/pdf');
    else if (b.dataset.act === 'copy-text') await copyText();
  };
  el.onchange = (ev) => {
    const i = ev.target;
    if (i.dataset.group) {
      const set = x[i.dataset.group]; const v = i.dataset.group === 'sevs' ? +i.value : i.value;
      if (i.checked) set.add(v); else set.delete(v);
    } else if (i.dataset.opt) x[i.dataset.opt] = i.checked;
    else if (i.dataset.date) x[i.dataset.date] = i.value;
    if (i.dataset.group || i.dataset.opt) x.quick = '';
    S.lastPdf = null; renderExport();
  };
}

function renderPdfReady() {
  const box = $('#pdf-ready'); if (!box) return;
  if (!S.lastPdf) { box.innerHTML = ''; return; }
  if (S.pdfUrl) URL.revokeObjectURL(S.pdfUrl);
  S.pdfUrl = URL.createObjectURL(S.lastPdf.blob);
  box.innerHTML = `<div class="notice ok mt12 mb0"><b>Your PDF is ready</b> (${S.lastPdf.pages} page${S.lastPdf.pages > 1 ? 's' : ''}).</div>
    <div class="btn-row mt10"><button type="button" class="btn dark" data-act="share-pdf">Share or save</button>${iosApp() ? '' : `<a class="btn ghost" href="${S.pdfUrl}" download="${esc(S.lastPdf.name)}" target="_blank" rel="noopener">Open</a>`}</div>${iosApp() ? `<p class="hint">${PDF_HOW}</p>` : ''}`;
}

function describeSet(set, all, labelOf, allText) {
  if (all.every((k) => set.has(k))) return allText;
  if (!set.size) return 'None';
  const out = all.filter((k) => !set.has(k));
  if (out.length <= 3 && out.length < all.length / 2) return `${allText} except ${out.map(labelOf).join(', ')}`;
  return all.filter((k) => set.has(k)).map(labelOf).join(', ');
}
function reportData() {
  const x = S.exp; const p = exportPeriod();
  const list = sortEntries(exportList()).reverse();
  const rangeLabel = { 7: 'Last 7 days', 30: 'Last 30 days', 90: 'Last 90 days', all: 'All entries', custom: 'Chosen dates' }[x.range];
  const sleepA = x.sleep !== false ? sleepAnalysis(sleepNights(list)) : null;
  const sections = reportSections(p.from, p.to);
  const kinds = new Set(list.map((e) => e.cat));
  const ironA = x.iron !== false ? ironReport(p.from, p.to) : null;
  const uwN = sleepA ? sleepNights(list).filter((n) => n.assumed).length : 0; const uwC = usualWake();
  const uwNote = uwN ? `Includes the usual night wake-up around ${fmtTime(uwC.time)} (about ${uwC.awake} min awake), counted on ${uwN} night${uwN === 1 ? '' : 's'} where no wake-up was logged near that time, as set in the app.` : '';
  return {
    child: S.profile.childName || '', author: S.myName || '', created: today(),
    period: `${rangeLabel}: ${fmtDateFull(p.from)} to ${fmtDateFull(p.to)}`,
    areas: describeSet(x.cats, CATS.map((c) => c.k), (k) => CAT[k].label, 'All areas'),
    sources: describeSet(x.srcs, SOURCES.map((s) => s.k), (k) => SRC[k].label, 'Everyone'),
    levels: describeSet(x.sevs, [1, 2, 3], (k) => SEV[k], 'All levels'),
    opts: { summary: x.summary, notes: x.notes, by: x.by, labs: x.labs, sleep: x.sleep !== false, order: x.order, style: x.style === 'full' ? 'full' : 'overview' },
    // One log area chosen: no general summary page. Titled after it when nothing else is added.
    from: p.from, to: p.to, single: kinds.size <= 1, singleLabel: kinds.size === 1 && !sections.length && !ironA ? CAT[[...kinds][0]].label : !kinds.size && !sections.length && ironA ? 'Iron' : '',
    ironA, labSrc: list, uwNote,
    guide: sleepGuide(),
    // With the overnight sleep table on, plain bedtimes, wake-ups and night wakings appear once, in that table,
    // instead of again as one entry each. Sleep entries with a note are still listed.
    entries: x.style !== 'full' ? [] : x.sleep !== false ? list.filter((e) => !(e.cat === 'sleep' && SLEEP_KIND_KEYS.includes(e.sleep) && !String(e.notes || '').trim() && !String(e.title || '').trim())) : list,
    sleepSrc: list, stats: computeStats(list), badge: null,
    sleepA, sleepChange: sleepA ? changeLines(sleepA.change) : [],
    areaCharts: x.style !== 'full' ? areaAnalysis(list, p.from, p.to, new Set([...(x.sleep !== false ? ['sleep'] : []), ...(x.labs ? ['bloodtest'] : [])])) : [],
    sections, purpose: x.note || '',
  };
}

async function makePdf(btn) {
  setBusy(btn, true, 'Creating PDF…');
  try {
    const { buildPdf } = await import('./pdf.js');
    const data = reportData(); data.badge = concernBadge(data.stats);
    const { blob, pages } = await buildPdf(data, { CAT, SEV, SRC, srcKey, srcLabel, fmtDayLong, fmtDayShort, fmtTime, fmtTemp, noConcern, ITEM_LABEL, headline, labSeries, labFlag, labRange, labNum, labDomain, FLAG_LABEL, sleepNights, sleepSummary, fmtDur, wokeText, contentsText, growthText, detailText });
    S.lastPdf = { blob, pages, name: `little-one-report-${today()}.pdf` };
    renderPdfReady();
    $('#pdf-ready').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (e) {
    console.error(e);
    toast(e && e.message ? e.message : "Couldn't create the PDF");
  } finally { setBusy(btn, false); }
}

function reportText() {
  const d = reportData();
  const L = [];
  L.push(`Little One: ${d.singleLabel ? `${d.singleLabel.toLowerCase()} report` : 'health and wellbeing report'}`);
  if (d.child) L.push(`For ${d.child}`);
  if (d.purpose) L.push(d.purpose);
  L.push(d.period, ...(d.areas === 'None' ? [] : [`Areas: ${d.areas}`]), ...(d.sources !== 'Everyone' ? [`Seen or reported by: ${d.sources}`] : []), ...(d.levels !== 'All levels' ? [`Concern level: ${d.levels}`] : []), '');
  if (d.opts.summary && !d.single) {
    L.push(`Summary: ${d.stats.total} entries over ${d.stats.days} days, ${d.stats.high} high concern.`);
    d.stats.patterns.forEach((p) => L.push(`- ${p.text.replace(/\*\*/g, '')}`));
    L.push('');
  }
  const sa = d.sleepA;
  if (sa) {
    const sm = sa.sm;
    L.push('SLEEP', `${fmtDur(sm.avg)} a night on average over ${sm.n} nights. Usually asleep around ${fmtTime(sm.bed)} and awake around ${fmtTime(sm.wake)}. Woke in the night on ${sm.woke} of ${sm.n} nights.`);
    if (d.uwNote) L.push(d.uwNote);
    if (sa.change) { L.push(`How it changed (first ${sa.change.k} nights compared with the last ${sa.change.k}):`); changeLines(sa.change).forEach((l) => L.push(`- ${l}`)); }
    L.push('Week by week:'); sa.weekRows.forEach((w) => L.push(`- Week of ${fmtDayShort(w.week)}: ${w.n} night${w.n === 1 ? '' : 's'}, ${fmtDur(Math.round(w.mins))} asleep, ${fmtTime(clockOf(w.bed))} to ${fmtTime(clockOf(w.wake))}${w.woke ? `, woke on ${w.woke}` : ''}`));
    if (d.opts.style === 'full') sleepNights(d.sleepSrc).forEach((n) => L.push(`- Night of ${fmtDayShort(n.date)}: ${fmtTime(n.bed)} to ${fmtTime(n.wake)}, ${fmtDur(n.mins)} asleep${n.wakings ? `, ${wokeText(n)}` : ''}`));
    L.push('');
  }
  if (d.ironA) {
    const s = d.ironA.sum; const mg = (v) => `${fmtNum(Math.round(v * 10) / 10)} mg`;
    L.push('IRON', `${mg(s.avg)} a day on average over ${s.n} days: ${mg(s.medAvg)} from medicines and supplements${d.ironA.food ? `, about ${mg(s.foodAvg)} from food` : ''}.`);
    if (s.due) L.push(`Iron doses given: ${s.given} of ${s.due}.${s.missedDays.length ? ` Not given or not ticked off: ${s.missedDays.slice(0, 8).map(fmtDayShort).join(', ')}${s.missedDays.length > 8 ? ` and ${s.missedDays.length - 8} more` : ''}.` : ''}`);
    d.ironA.plans.forEach((p) => L.push(`- ${p.name}${p.dose ? ` ${p.dose}` : ''}: ${p.mg == null ? 'iron per dose not set' : `${mg(p.mg)} iron a dose`}`));
    L.push(`Reference: ${d.ironA.refText}. Prescribed doses for low iron are usually higher, on purpose.`);
    if (s.sources.length) L.push(`Where it came from: ${s.sources.slice(0, 6).map((x) => `${x.src} ${x.pct}%`).join(', ')}.`);
    if (s.doses) L.push(`With vitamin C (a vitamin C supplement or fruit within an hour): ${s.withC} of ${s.doses} doses. Milk or dairy within 2 hours of a dose: ${s.milkDays.length} day${s.milkDays.length === 1 ? '' : 's'}.`);
    d.ironA.labs.forEach((ls) => L.push(`${ls.name}: ${ls.points.map((pt) => `${fmtDayShort(pt.date)} ${pt.value}${pt.unit ? ` ${pt.unit}` : ''}${pt.flag === 'low' || pt.flag === 'high' ? ` (${pt.flag})` : ''}`).join(', ')}`));
    if (d.ironA.food) L.push('Food iron is an estimate from typical small child serves.');
    L.push('');
  }
  (d.areaCharts || []).forEach((ar) => { L.push(ar.label.toUpperCase(), ar.text); (ar.notable || []).forEach((nb) => L.push(`- High concern, ${fmtDayShort(nb.date)}${nb.time ? ` ${nb.time}` : ''}: ${nb.text}`)); L.push(''); });
  (d.sections || []).forEach((s) => {
    L.push(s.title.toUpperCase());
    if (s.intro) L.push(s.intro);
    if (s.table) s.table.rows.forEach((r) => L.push(`- ${r.filter(Boolean).join(' · ')}`));
    if (!(s.long && d.opts.style !== 'full')) (s.items || []).forEach((it) => L.push(`- ${it.lead ? `${it.lead}: ` : ''}${it.text}`));
    if (s.foot) L.push(s.foot);
    L.push('');
  });
  if (d.entries.length) L.push('LOG ENTRIES');
  d.entries.forEach((e) => {
    const c = CAT[e.cat] || CAT.other;
    const meta = [fmtDayShort(e.date), e.time ? fmtTime(e.time) : e.tod, c.label, noConcern(e) ? '' : `${SEV[e.sev] || 'Mild'} concern`, `seen by ${srcLabel(e)}`, d.opts.by && e.by && e.by !== srcLabel(e) ? `logged by ${e.by}` : ''].filter(Boolean).join(', ');
    const hl = headline(e, d.opts.notes);
    L.push(hl.text, `  ${meta}`);
    if (hl.from === 'sleep' && String(e.title || '').trim()) L.push(`  ${e.title}`);
    if (e.temp && hl.from !== 'temp') L.push(`  Temperature: ${fmtTemp(e.temp)}`);
    if (e.cat === 'growth' && hl.from !== 'growth' && growthText(e)) L.push(`  ${growthText(e)}`);
    if ((e.med || e.dose) && hl.from !== 'med') L.push(`  ${ITEM_LABEL[e.cat] || 'Medicine'}: ${[e.med, e.dose].filter(Boolean).join(', ')}`);
    if (contentsText(e)) L.push(`  Contains: ${contentsText(e)}`);
    if (DETAILS[e.cat] && detailText(e)) L.push(`  ${detailText(e)}`);
    (Array.isArray(e.results) ? e.results : []).forEach((r) => { const f = labFlag(r); L.push(`  ${r.name}: ${r.value} ${r.unit || ''}${labRange(r) ? ` (normal ${labRange(r)})` : ''}${f === 'low' || f === 'high' ? ` ${FLAG_LABEL[f].toUpperCase()}` : ''}`); });
    if (d.opts.notes && e.notes && hl.from !== 'notes-all') L.push(`  Notes: ${e.notes.replace(/\n/g, '\n  ')}`);
    L.push('');
  });
  return L.join('\n');
}
async function copyText() {
  const text = reportText();
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it wherever you need it.'); return; } catch (e) { /* fall through */ }
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  toast("Couldn't copy on this device");
}

// In the iPhone Home Screen app a PDF opened or downloaded from the page can take over the whole screen with no Done or Back
// button (webkit.org bugs 236943 and 290847), so there PDFs only ever go through the share menu, which can always be closed.
const iosApp = () => navigator.standalone === true;
const PDF_HOW = 'To read it on this iPhone, choose Books, or Save to Files and open it there.';
async function shareFile(blob, name, type) {
  const file = new File([blob], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  if (type === 'application/pdf' && iosApp()) { toast("The share menu didn't open. Tap it again."); return false; }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

// ---------------------------------------------------------------- sync
let syncTimer = null; let syncing = false; let syncAgain = false;
function scheduleSync(delay = 1200) {
  if (!syncOn()) return;
  clearTimeout(syncTimer);
  if (!syncing) setSyncStatus('pending');
  syncTimer = setTimeout(runSync, delay);
}
export async function runSync() {
  if (DEMO) return false;
  if (!syncOn()) { setSyncStatus('off'); return null; }
  if (syncing) { syncAgain = true; return null; }
  clearTimeout(syncTimer);
  syncing = true; setSyncStatus('busy');
  let result = null;
  try {
    if (isHelper()) {
      result = await Sync.syncHelper({ repo: S.fam.repo, token: S.fam.token, keyRaw: S.fam.keyRaw, helperId: S.fam.id, deviceId: S.deviceId }, {
        getState: () => kvGet('syncState'),
        setState: (s) => kvSet('syncState', s),
        merge: mergeOwn,
        plan: async (d) => { S.plan = d; await kvSet('plan', d); if ($('#app').dataset.screen === 'main') renderHomeCards(); },
        snapshot: () => ({ name: S.myName || '', entries: Array.from(S.entries.values()) }),
      });
    } else {
      await pullFamily(); // family members' entries first, so they go out to the partner's phone in this sync
      result = await Sync.syncOnce({ ...S.sync, deviceId: S.deviceId }, {
        getState: () => kvGet('syncState'),
        setState: (s) => kvSet('syncState', s),
        merge: mergeRemote,
        snapshot: () => ({ name: S.myName || '', profile: S.profile, entries: Array.from(S.entries.values()) }),
      });
      await Board.sync({ ...S.sync, deviceId: S.deviceId }); // the family board, in its own files, after the log is safely synced
    }
    S.lastSyncAt = Date.now(); S.syncError = null; setSyncStatus('ok');
  } catch (e) {
    console.warn('sync', e);
    S.syncError = e; setSyncStatus(e && e.code === 'offline' ? 'offline' : 'error'); Board.redraw();
  } finally {
    syncing = false;
    if (syncAgain) { syncAgain = false; scheduleSync(300); }
  }
  return result;
}

const newerEntry = (a, b) => ((a.updatedAt || 0) !== (b.updatedAt || 0) ? (a.updatedAt || 0) > (b.updatedAt || 0) : JSON.stringify(a) > JSON.stringify(b));

// ---- family members (see sync.js "family helpers")
const ID_RE = /^[a-f0-9]{8,40}$/;
function cleanFamily(f) {
  if (!f || typeof f !== 'object') return null;
  const members = {};
  Object.keys(f.members && typeof f.members === 'object' ? f.members : {}).sort().forEach((id) => {
    const m = f.members[id];
    if (!ID_RE.test(id) || !m || typeof m !== 'object') return;
    members[id] = { name: String(m.name || '').slice(0, 40), plan: !!m.plan, key: m.removed ? '' : String(m.key || ''), createdAt: +m.createdAt || 0, updatedAt: +m.updatedAt || 0, removed: !!m.removed };
  });
  return { repo: Sync.normaliseRepo(f.repo) || '', token: String(f.token || ''), updatedAt: +f.updatedAt || 0, members };
}
function mergeFamilyConfig(a, b) {
  a = cleanFamily(a); b = cleanFamily(b);
  if (!a || !b) return a || b;
  const base = b.updatedAt > a.updatedAt ? b : a;
  const all = { ...a.members };
  Object.entries(b.members).forEach(([id, m]) => { if (!all[id] || m.updatedAt > all[id].updatedAt) all[id] = m; });
  return cleanFamily({ repo: base.repo, token: base.token, updatedAt: base.updatedAt, members: all });
}
const familyMembers = (all) => Object.entries((S.profile.family && S.profile.family.members) || {}).filter(([, m]) => all || !m.removed);
async function saveFamily(f) { S.profile = { ...S.profile, family: cleanFamily(f) }; await kvSet('profile', S.profile); scheduleSync(300); }

// Parents' phones: copy in what each current family member has logged. A member can only ever add, change or
// delete their own entries, and their name on each entry comes from the parents' list, not from their phone.
async function mergeHelper(id, p) {
  const m = (S.profile.family && S.profile.family.members || {})[id];
  if (!m || m.removed) return 0;
  const name = m.name || 'Family';
  let changed = 0; let n = 0; const put = [];
  for (const r of Array.isArray(p.entries) ? p.entries : []) {
    if (!r || typeof r.id !== 'string' || !ID_RE.test(r.id)) continue;
    if (!r.deleted && !((CAT[r.cat] || r.cat === 'tick' || r.cat === 'ask' || r.cat === 'with') && /^\d{4}-\d{2}-\d{2}$/.test(String(r.date || '')))) continue;
    if (!r.deleted) n++;
    const l = S.entries.get(r.id);
    if (l && l.member !== id) continue;
    const x = r.deleted ? { id: r.id, deleted: true, updatedAt: +r.updatedAt || 0, by: name, member: id } : { ...r, member: id, by: name };
    if (!r.deleted) {
      if (!SRC[x.src] || x.src === 'parent') x.src = 'family';
      x.srcName = x.src === 'family' ? name : '';
      if (x.editedBy) x.editedBy = name;
    }
    if (!l || newerEntry(x, l)) { S.entries.set(x.id, x); put.push(x); changed++; }
  }
  await putEntries(put);
  S.famSeen[id] = { at: +p.at || 0, n };
  return changed;
}
export async function pullFamily() {
  const f = S.profile.family;
  const helpers = f && f.repo && f.token ? familyMembers(false).filter(([, m]) => m.key).map(([id, m]) => ({ id, key: m.key, plan: !!m.plan })) : [];
  if (!helpers.length) { S.famErr = null; return; }
  try {
    const r = await Sync.pullHelpers({ repo: f.repo, token: f.token, helpers }, {
      getState: () => kvGet('famState'), setState: (s) => kvSet('famState', s), merge: mergeHelper,
    });
    S.famErr = r.problems.length ? { code: 'unreadable', ids: r.problems } : null;
    await kvSet('famSeen', S.famSeen);
    try { await Sync.pushPlans({ repo: f.repo, token: f.token, helpers }, { getState: () => kvGet('planState'), setState: (x) => kvSet('planState', x), build: buildCarerPayload }); } catch (e) { console.warn('plan share', e); }
    if (r.pulled && $('#app').dataset.screen === 'main') renderDependent();
  } catch (e) { console.warn('family', e); S.famErr = e; }
}
// A family member's own phones: merge their entries between their devices.
async function mergeOwn(payloads) {
  let changed = 0; const put = [];
  for (const p of payloads) {
    for (const r of Array.isArray(p.entries) ? p.entries : []) {
      if (!r || typeof r.id !== 'string' || !r.id) continue;
      const l = S.entries.get(r.id);
      if (!l || newerEntry(r, l)) { S.entries.set(r.id, r); put.push(r); changed++; }
    }
  }
  await putEntries(put);
  if (changed && $('#app').dataset.screen === 'main') renderDependent();
  return changed;
}

async function mergeRemote(payloads) {
  let changed = 0; const put = []; const before = new Map(); // what was here, in case the phone can't save
  const newer = newerEntry;
  for (const p of payloads) {
    if (!p || p.app !== 'littleone') continue;
    for (const r of Array.isArray(p.entries) ? p.entries : []) {
      if (!r || typeof r.id !== 'string' || !r.id) continue;
      const l = S.entries.get(r.id);
      if (!l || newer(r, l)) { if (!before.has(r.id)) before.set(r.id, l); S.entries.set(r.id, r); put.push(r); changed++; }
    }
    if (p.profile && (p.profile.updatedAt || 0) > (S.profile.updatedAt || 0)) {
      const fam = S.profile.family; const ppl = S.profile.people; const mds = S.profile.meds; const hm = S.profile.home; const keep = { food: S.profile.food, school: S.profile.school, simple: S.profile.simple, iron: S.profile.iron, usualWake: S.profile.usualWake };
      S.profile = { childName: String(p.profile.childName || ''), updatedAt: p.profile.updatedAt };
      if (fam) S.profile.family = fam;
      if (ppl) S.profile.people = ppl;
      if (mds) S.profile.meds = mds;
      if (hm) S.profile.home = hm;
      Object.entries(keep).forEach(([k, v]) => { if (v) S.profile[k] = v; });
      if (['3-5', '5-13', 'off'].includes(p.profile.sleepGuide)) S.profile.sleepGuide = p.profile.sleepGuide;
      if (AGE_GROUPS[p.profile.nrvAge]) S.profile.nrvAge = p.profile.nrvAge;
      if (p.profile.childSex === 'girl' || p.profile.childSex === 'boy') S.profile.childSex = p.profile.childSex;
      if (/^\d{4}-(0[1-9]|1[0-2])$/.test(p.profile.childBirth || '')) S.profile.childBirth = p.profile.childBirth;
      await kvSet('profile', S.profile); changed++;
    }
    if (p.profile && p.profile.meds && !isHelper()) {
      const mm = mergePlans(S.profile.meds, p.profile.meds);
      if (JSON.stringify(mm) !== JSON.stringify(cleanPlans(S.profile.meds))) { S.profile = { ...S.profile, meds: mm }; await kvSet('profile', S.profile); changed++; }
    }
    for (const [k, cl] of [['food', cleanFoodCfg], ['school', cleanSchool], ['simple', cleanSimple], ['iron', cleanIron], ['usualWake', cleanUsualWake]]) {
      if (p.profile && p.profile[k] && !isHelper() && (+p.profile[k].updatedAt || 0) > (+((S.profile[k] || {}).updatedAt) || 0)) { S.profile = { ...S.profile, [k]: cl(p.profile[k]) }; await kvSet('profile', S.profile); changed++; }
    }
    if (p.profile && p.profile.home && !isHelper()) {
      const mh = mergeHome(S.profile.home, p.profile.home);
      if (JSON.stringify(mh) !== JSON.stringify(cleanHome(S.profile.home))) { S.profile = { ...S.profile, home: mh }; await kvSet('profile', S.profile); changed++; }
    }
    if (p.profile && p.profile.people && !isHelper()) {
      const mp = mergePeople(S.profile.people, p.profile.people);
      if (JSON.stringify(mp) !== JSON.stringify(cleanPeople(S.profile.people))) { S.profile = { ...S.profile, people: mp }; await kvSet('profile', S.profile); changed++; }
    }
    if (p.profile && p.profile.family) {
      const merged = mergeFamilyConfig(S.profile.family, p.profile.family);
      if (JSON.stringify(merged) !== JSON.stringify(cleanFamily(S.profile.family))) { S.profile = { ...S.profile, family: merged }; await kvSet('profile', S.profile); changed++; }
    }
    if (p.dev && p.dev !== S.deviceId) S.members[p.dev] = { name: String(p.name || '').slice(0, 40), at: p.at || 0 };
  }
  try { await putEntries(put); } catch (e) { before.forEach((l, id) => { if (l) S.entries.set(id, l); else S.entries.delete(id); }); throw e; } // so the next sync tries them again
  await kvSet('members', S.members);
  if (changed && $('#app').dataset.screen === 'main') {
    renderDependent();
    refreshSourceChips($('#log-form'));
  }
  return changed;
}

function setSyncStatus(status) { S.syncStatus = status; updateSyncPill(); }
function updateSyncPill() {
  const pill = $('#sync-pill'); if (!pill) return;
  const map = { off: ['off', 'Not synced'], pending: ['pending', 'Syncing…'], busy: ['busy', 'Syncing…'], ok: ['ok', 'Synced'], offline: ['pending', 'Offline'], error: ['error', 'Sync problem'] };
  const [state, text] = syncOn() ? (map[S.syncStatus] || map.ok) : map.off;
  pill.dataset.state = state; $('#sync-text').textContent = text;
  pill.setAttribute('aria-label', `Sync status: ${text}. Tap to refresh.`); pill.title = text;
}

// ---------------------------------------------------------------- setup flows
function suggestedRepo() {
  const h = location.hostname;
  return h.endsWith('.github.io') ? `${h.split('.')[0]}/littleone-data` : '';
}
const keyHowTo = `
  <details class="howto">
    <summary>How to make the GitHub key</summary>
    <ol>
      <li>Open <b>github.com/settings/personal-access-tokens/new</b> in Safari, signed in to GitHub.</li>
      <li>Name it <b>Little One app</b> and set <b>Expiration</b> to <b>No expiration</b>.</li>
      <li>Under <b>Repository access</b>, choose <b>Only select repositories</b> and pick your private storage (for example <b>littleone-data</b>).</li>
      <li>Under <b>Permissions</b>, add <b>Contents</b> and set it to <b>Read and write</b>.</li>
      <li>Tap <b>Generate token</b>, copy it (it starts with github_pat_) and paste it below. You won't need to keep it anywhere else: the invite code carries it to your partner's phone.</li>
    </ol>
  </details>`;

function newLogHTML(withProfile) {
  return `
  ${withProfile ? `
  <div class="set-section">
    <h3>About you</h3>
    <div class="field"><label class="label" for="su-name">Your name</label><input class="input" id="su-name" autocomplete="given-name" maxlength="40" placeholder="Shown as who logged each entry" value="${esc(S.myName)}"></div>
    <div class="field"><label class="label" for="su-child">Your child's name or initials</label><input class="input" id="su-child" maxlength="40" autocomplete="off" placeholder="e.g. E.J." value="${esc(S.profile.childName)}"></div>
  </div>` : ''}
  <div class="set-section">
    <h3>Private sync</h3>
    <p class="hint intro">Entries are locked on this phone with your family passphrase, then stored in your private GitHub repository so your partner's phone can pick them up. GitHub only ever holds locked data.</p>
    <div class="field"><label class="label" for="su-repo">Private storage (owner/name)</label><input class="input" id="su-repo" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="yourname/littleone-data" value="${esc(suggestedRepo())}"></div>
    ${keyHowTo}
    <div class="field"><label class="label" for="su-token">GitHub key</label><input class="input" id="su-token" type="password" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="github_pat_…"></div>
    <div class="field"><label class="label" for="su-pass">Family passphrase</label><input class="input" id="su-pass" type="password" autocomplete="new-password" placeholder="At least 10 characters"><p class="hint">Choose something you and your partner will both remember, ideally four or more unrelated words. It can't be recovered if it's forgotten.</p></div>
    <div class="field"><label class="label" for="su-pass2">Type it again</label><input class="input" id="su-pass2" type="password" autocomplete="new-password"></div>
  </div>
  <div id="su-msg" hidden></div>
  <button type="button" class="btn primary block" data-act="su-create">${withProfile ? 'Create log and turn on sync' : 'Turn on sync'}</button>
  ${withProfile ? `<div class="center mt10"><button type="button" class="linkish" data-act="su-local">Skip sync for now (entries stay on this phone)</button></div>` : ''}`;
}

function joinHTML(withProfile, prefill = '') {
  return `
  ${withProfile ? `<div class="field"><label class="label" for="jn-name">Your name</label><input class="input" id="jn-name" autocomplete="given-name" maxlength="40" placeholder="Shown as who logged each entry" value="${esc(S.myName)}"></div>` : ''}
  <div class="field"><label class="label" for="jn-code">Invite code</label><textarea class="textarea" id="jn-code" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Paste the code from your partner's phone (Settings, then Invite your partner)">${esc(prefill)}</textarea></div>
  <div class="field"><label class="label" for="jn-pass">Family passphrase</label><input class="input" id="jn-pass" type="password" autocomplete="current-password"></div>
  <div id="jn-msg" hidden></div>
  <button type="button" class="btn primary block" data-act="jn-join">Join log</button>`;
}

function openNewLog(withProfile) {
  openSheet(withProfile ? 'Start a new log' : 'Turn on sync', newLogHTML(withProfile), {
    full: true,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.act === 'su-local') {
          const name = $('#su-name', b).value.trim();
          if (!name) { showMsg($('#su-msg', b), 'warn', 'Add your name first.'); return; }
          await saveProfileBits(name, $('#su-child', b).value.trim());
          await kvSet('setupDone', true); closeSheet(); showMain();
          toast('Entries will stay on this phone. Turn on sync any time in Settings.');
        } else if (btn.dataset.act === 'su-create') {
          await submitNewLog(b, btn, withProfile);
        } else if (btn.dataset.act === 'su-join-instead') {
          const repo = Sync.normaliseRepo($('#su-repo', b).value); const token = $('#su-token', b).value.trim();
          openJoin(withProfile, repo && token ? Sync.makeInvite(repo, token) : '');
        }
      };
    },
  });
}

async function saveProfileBits(name, child) {
  if (name !== undefined) { S.myName = name.slice(0, 40); await kvSet('myName', S.myName); }
  if (child !== undefined && child !== S.profile.childName) {
    S.profile = { ...S.profile, childName: child.slice(0, 40), updatedAt: Date.now() }; await kvSet('profile', S.profile);
  }
}

async function submitNewLog(b, btn, withProfile) {
  const msg = $('#su-msg', b);
  const name = withProfile ? $('#su-name', b).value.trim() : S.myName;
  const repo = Sync.normaliseRepo($('#su-repo', b).value);
  const token = $('#su-token', b).value.trim();
  const pass = $('#su-pass', b).value; const pass2 = $('#su-pass2', b).value;
  if (withProfile && !name) return showMsg(msg, 'warn', 'Add your name first.');
  if (!repo) return showMsg(msg, 'warn', 'Enter the private storage as owner/name, for example yourname/littleone-data.');
  if (!token) return showMsg(msg, 'warn', 'Paste the GitHub key. Open "How to make the GitHub key" for the steps.');
  if (pass.length < 10) return showMsg(msg, 'warn', 'Use a family passphrase of at least 10 characters.');
  if (pass !== pass2) return showMsg(msg, 'warn', "The two passphrases don't match.");
  setBusy(btn, true, 'Setting up…');
  showMsg(msg, '', 'Checking your storage and locking it with your passphrase. This takes a few seconds.');
  try {
    const keyRaw = await Sync.createFamily(repo, token, pass);
    if (withProfile) await saveProfileBits(name, $('#su-child', b).value.trim());
    if (DEMO) { toast('Sync is turned off in the demo.'); return; } S.sync = { repo, token, keyRaw }; await kvSet('sync', S.sync); await kvDel('syncState'); await Board.resetSync();
    await kvSet('setupDone', true);
    closeSheet(); showMain();
    openInvite(true);
  } catch (e) {
    console.warn(e);
    showMsg(msg, 'err', esc(e.message || String(e)) + (e.code === 'exists' ? '<div class="mt10"><button type="button" class="btn dark" data-act="su-join-instead">Join instead</button></div>' : ''));
  } finally { setBusy(btn, false); }
}

function openJoin(withProfile, prefill = '') {
  openSheet(withProfile ? "Join your partner's log" : 'Join a shared log', joinHTML(withProfile, prefill), {
    full: true,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('[data-act="jn-join"]'); if (!btn) return;
        const msg = $('#jn-msg', b);
        const name = withProfile ? $('#jn-name', b).value.trim() : S.myName;
        if (Sync.inviteKind($('#jn-code', b).value) === 'helper') {
          if (!withProfile) return showMsg(msg, 'warn', "That's a family member's code. Family codes are used on a family member's own phone.");
          const code = $('#jn-code', b).value; closeSheet(); openHelperJoin(code); return;
        }
        const inv = Sync.readInvite($('#jn-code', b).value);
        const pass = $('#jn-pass', b).value;
        if (withProfile && !name) return showMsg(msg, 'warn', 'Add your name first.');
        if (!inv) return showMsg(msg, 'warn', "That invite code doesn't look right. Copy the whole code from your partner's phone: Settings, then Invite your partner.");
        if (!pass) return showMsg(msg, 'warn', 'Enter the family passphrase.');
        setBusy(btn, true, 'Joining…');
        showMsg(msg, '', 'Unlocking the shared log. This takes a few seconds.');
        try {
          const keyRaw = await Sync.joinFamily(inv.repo, inv.token, pass);
          if (withProfile) await saveProfileBits(name);
          if (DEMO) { toast('Sync is turned off in the demo.'); return; } S.sync = { repo: inv.repo, token: inv.token, keyRaw }; await kvSet('sync', S.sync); await kvDel('syncState'); await Board.resetSync();
          await kvSet('setupDone', true);
          closeSheet(); showMain({ sync: false });
          const r = await runSync();
          if (r) toast(r.pulled ? `Joined. ${live().length} entries are on this phone now.` : 'Joined. New entries will appear on both phones.');
        } catch (e) {
          console.warn(e); showMsg(msg, 'err', esc(e.message || String(e)));
        } finally { setBusy(btn, false); }
      };
    },
  });
}

function openInvite(justCreated) {
  const code = Sync.makeInvite(S.sync.repo, S.sync.token);
  openSheet('Invite your partner', `
    ${justCreated ? '<div class="notice ok"><b>Sync is on.</b> Your log is set up and locked with your family passphrase.</div>' : ''}
    <ol class="steps">
      <li>On your partner's phone, open <b>${esc(siteUrl())}</b> in Safari and add Little One to the Home Screen.</li>
      <li>Open it from the Home Screen and tap <b>Join my partner's log</b>.</li>
      <li>Send them the invite code below, and tell them the family passphrase in person.</li>
    </ol>
    <div class="code-box" id="inv-code">${esc(code)}</div>
    <div class="btn-row"><button type="button" class="btn dark" data-act="inv-copy">Copy code</button><button type="button" class="btn ghost" data-act="inv-share">Share code</button></div>
    <p class="hint mt14">The code lets a phone reach your private storage, but everything in it stays locked without the passphrase. Don't send the passphrase in the same message.</p>`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.act === 'inv-copy') {
          try { await navigator.clipboard.writeText(code); toast('Invite code copied'); } catch (e) { toast('Select the code and copy it'); }
        } else if (btn.dataset.act === 'inv-share') {
          if (navigator.share) { try { await navigator.share({ text: code }); } catch (e) { /* cancelled */ } } else { try { await navigator.clipboard.writeText(code); toast('Invite code copied'); } catch (e) { /* ignore */ } }
        }
      };
    },
  });
}

// ---------------------------------------------------------------- settings
function membersList() {
  const byName = {};
  Object.values(S.members).forEach((m) => { if (!byName[m.name] || byName[m.name] < m.at) byName[m.name] = m.at; });
  return Object.entries(byName).sort((a, b) => b[1] - a[1]);
}

async function openSettings() {
  if (isHelper()) { openHelperSettings(); return; }
  let persisted = null;
  try { persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (e) { /* ignore */ }
  const lastBackup = await kvGet('lastBackupAt');
  const err = S.sync && S.syncError && S.syncStatus !== 'ok' ? S.syncError : null;
  const others = membersList();
  openSheet('Settings', `
    <div class="set-section">
      <h3>Your child</h3>
      <div class="field"><label class="label" for="st-child">Name or initials</label><input class="input" id="st-child" maxlength="40" autocomplete="off" value="${esc(S.profile.childName)}"><p class="hint">Shared with your partner's phone.</p></div>
      <div class="field"><label class="label" for="st-sex">Sex, for growth percentiles</label><select class="select" id="st-sex">
        <option value=""${S.profile.childSex ? '' : ' selected'}>Not set</option>
        <option value="girl"${S.profile.childSex === 'girl' ? ' selected' : ''}>Girl</option>
        <option value="boy"${S.profile.childSex === 'boy' ? ' selected' : ''}>Boy</option>
      </select></div>
      <div class="field"><label class="label" for="st-birth">Birth month and year</label><input class="input" id="st-birth" type="month" max="${today().slice(0, 7)}" value="${esc(S.profile.childBirth || '')}"><p class="hint">Only used on this phone to work out growth percentiles (the day of birth isn't needed). Both are shared, locked, with your partner's phone.</p></div>
      <div class="field"><label class="label" for="st-guide">Sleep guideline</label><select class="select" id="st-guide">
        <option value="3-5"${(S.profile.sleepGuide || autoGuideKey()) === '3-5' ? ' selected' : ''}>Ages 3–5: 10–13 hours a day</option>
        <option value="5-13"${(S.profile.sleepGuide || autoGuideKey()) === '5-13' ? ' selected' : ''}>Ages 5–13: 9–11 hours a night</option>
        <option value="off"${S.profile.sleepGuide === 'off' ? ' selected' : ''}>Don't show a guideline</option>
      </select><p class="hint">From Australia's 24-Hour Movement Guidelines. Shown as a band on the sleep chart. The 3–5 guideline includes naps.</p></div>
      <div class="field" data-sgrp="track"><span class="label">What I track</span>
        <p class="hint">Only changes what this phone shows. Nothing is deleted and your partner's phone is unaffected.</p>
        <div class="track-list">${TRACK_CARDS.map(([k, l]) => `<label class="check"><input type="checkbox" data-trackcard="${k}"${cardHidden(k) ? '' : ' checked'}> ${esc(l)}</label>`).join('')}
        <label class="check"><input type="checkbox" data-trackopen="1"${S.track.openCards ? ' checked' : ''}> Keep the cards open when shown</label></div>
        <span class="label mt10">Log form areas</span><div class="track-list">${CATS.map((c) => `<label class="check"><input type="checkbox" data-trackcat="${c.k}"${S.track.hideCats.includes(c.k) ? '' : ' checked'}> ${c.em} ${esc(c.label)}</label>`).join('')}</div></div>
      <div class="field" data-sgrp="routines"><span class="label">Routine, plan and appointments</span><div class="btn-stack"><button type="button" class="btn ghost" data-act="open-routines">Bedtime routines</button><button type="button" class="btn ghost" data-act="open-appts">Appointments</button></div></div>
      <div class="field" data-sgrp="track"><label class="label" for="st-outlook">Today's outlook (Worth knowing)</label><select class="select" id="st-outlook">
        <option value="on"${S.outlook && S.outlook.off ? '' : ' selected'}>Show it when something stands out</option>
        <option value="off"${S.outlook && S.outlook.off ? ' selected' : ''}>Don't show it</option>
      </select><p class="hint">A short heads-up (like a short night's sleep) with its reasons. Only on this phone.</p></div>
      <div class="field"><label class="label" for="st-nrv">Age group for the supplement check</label><select class="select" id="st-nrv">
        ${Object.entries(AGE_GROUPS).map(([k, l]) => `<option value="${k}"${nrvAge() === k ? ' selected' : ''}>${l.charAt(0).toUpperCase() + l.slice(1)}</option>`).join('')}
      </select><p class="hint">Sets which of Australia's upper levels of intake the supplement check uses.</p></div>
    </div>
    <div class="set-section">
      <h3>You</h3>
      <div class="field"><label class="label" for="st-name">Your name on this phone</label><input class="input" id="st-name" maxlength="40" autocomplete="given-name" value="${esc(S.myName)}"><p class="hint">Shown as who logged each entry.</p></div>
    </div>
    <div class="set-section">
      <h3>Sync</h3>
      ${S.sync ? `
        ${err ? `<div class="notice ${err.code === 'offline' ? 'warn' : 'err'}">${esc(err.message)}</div>` : ''}
        <div class="card kv-card">
          <div class="kv"><span>Last synced</span><span>${esc(ago(S.lastSyncAt))}</span></div>
          <div class="kv"><span>Private storage</span><span>${esc(S.sync.repo)}</span></div>
          <div class="kv"><span>This phone</span><span>${esc(S.myName || 'Unnamed')}</span></div>
          ${others.map(([n, at]) => `<div class="kv"><span>${esc(n || 'Another phone')}</span><span>last synced ${esc(ago(at))}</span></div>`).join('')}
        </div>
        <div class="btn-stack"><button type="button" class="btn dark" data-act="st-sync">Sync now</button><button type="button" class="btn ghost" data-act="st-invite">Invite your partner</button><button type="button" class="btn ghost" data-act="st-key">Update GitHub key</button><button type="button" class="btn danger" data-act="st-off">Turn off sync on this phone</button></div>
      ` : `
        <div class="notice warn">Sync is off, so entries are only on this phone.</div>
        <div class="btn-stack"><button type="button" class="btn dark" data-act="st-new">Set up sync</button><button type="button" class="btn ghost" data-act="st-join">Join a shared log</button></div>
      `}
    </div>
    ${peopleSectionHTML()}
    <div class="set-section"><h3>Medicines and supplements</h3><p class="hint intro">A daily plan with one-tap Taken, Late and Missed, shared with everyone using this log.</p><div class="btn-stack"><button type="button" class="btn dark" data-act="med-manage">${Object.keys(medPlans()).length ? 'Manage medicines' : 'Add a medicine'}</button></div></div>
    <div class="set-section"><h3>Food, school and care</h3><div class="btn-stack"><button type="button" class="btn ghost" data-act="food-set">Food logging: ${esc({ off: 'Off', simple: 'Simple', detailed: 'Detailed' }[foodCfg().mode])}</button><button type="button" class="btn ghost" data-act="school-set">School, care and lunch box${schoolCfg().on ? '' : ' (off)'}</button></div></div>
    <div class="set-section"><h3>Feedback</h3><p class="hint intro">Tell us what works and what doesn't. ${S.sync ? 'Feedback from your phones is kept together here.' : ''}</p><div class="btn-stack"><button type="button" class="btn dark" data-act="fb-open">Send feedback</button>${S.sync ? `<button type="button" class="btn ghost" data-act="fb-list">See feedback (${feedbackEntries().length})</button>` : ''}</div></div>
    ${S.sync ? familySectionHTML() : ''}
    <div class="set-section">
      <h3>Backup file</h3>
      <p class="hint intro">${S.sync ? 'Your synced storage already keeps a locked copy. A backup file is an extra copy you keep yourself.' : 'Without sync, a backup file is the only copy outside this phone.'} Last backup: ${lastBackup ? esc(ago(lastBackup)) : 'never'}.</p>
      <div class="btn-row"><button type="button" class="btn ghost" data-act="st-backup">Save a backup</button><button type="button" class="btn ghost" data-act="st-restore">Restore</button></div>
    </div>
    <div class="set-section">
      <h3>Privacy</h3>
      <ul class="steps">
        <li>Entries live on this phone${S.sync ? ', and a copy locked with your family passphrase is kept in your private GitHub storage' : ''}.</li>
        <li>The app can only talk to GitHub${Board.hasRelay() ? ', and to your own notification relay, which can\'t read the messages' : ''}. No analytics, ads or tracking.</li>
        <li>Claude built the app but has no access to your storage or entries.</li>
        <li>PDFs and backup files are made on this phone and only go where you send them.</li>
      </ul>
      <div class="kv"><span>Storage on this phone</span><span>${persisted === true ? 'Kept permanently' : persisted === false ? 'May be cleared if space runs low' : 'Unknown'}</span></div>
      <div class="kv"><span>Entries</span><span>${live().length}</span></div>
      <button type="button" class="kv kv-btn" data-act="updates"><span>Version ${APP_VERSION}</span><span>Updates ›</span></button>
    </div>`, {
    full: true,
    onMount: (b) => {
      b.onchange = async (ev) => {
        if (ev.target.id === 'st-nrv') { S.profile = { ...S.profile, nrvAge: ev.target.value, updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(); toast('Saved'); }
        const tgt = ev.target;
        if (tgt.dataset && tgt.dataset.famPlan) {
          const f0 = cleanFamily(S.profile.family); const m0 = f0 && f0.members[tgt.dataset.famPlan]; if (m0) { m0.plan = tgt.checked; m0.updatedAt = Date.now(); f0.updatedAt = Date.now(); await saveFamily(f0); toast(tgt.checked ? 'Sharing the routine and plan' : 'Stopped sharing'); }
          return;
        }
        if (tgt.dataset && (tgt.dataset.trackcard || tgt.dataset.trackcat || tgt.dataset.trackopen)) {
          const set = (arr, k, on) => (on ? arr.filter((x) => x !== k) : arr.includes(k) ? arr : [...arr, k]);
          if (tgt.dataset.trackcard) S.track.hide = set(S.track.hide, tgt.dataset.trackcard, tgt.checked);
          else if (tgt.dataset.trackcat) S.track.hideCats = set(S.track.hideCats, tgt.dataset.trackcat, tgt.checked);
          else S.track.openCards = tgt.checked;
          S.fold = {}; saveTrack(); renderDependent(); mountLogForm(); toast('Saved'); return;
        }
        if (ev.target.id === 'st-outlook') { S.outlook = { ...(S.outlook || {}), off: ev.target.value === 'off' }; await kvSet('outlook', S.outlook); renderOutlook(); toast('Saved'); }
        if (ev.target.id === 'st-sex' || ev.target.id === 'st-birth') {
          const next = { ...S.profile, updatedAt: Date.now() };
          if (ev.target.id === 'st-sex') { if (ev.target.value) next.childSex = ev.target.value; else delete next.childSex; }
          else if (/^\d{4}-(0[1-9]|1[0-2])$/.test(ev.target.value)) next.childBirth = ev.target.value; else delete next.childBirth;
          S.profile = next; await kvSet('profile', S.profile); scheduleSync(); toast('Saved');
        }
        if (ev.target.id === 'st-guide') { S.profile = { ...S.profile, sleepGuide: ev.target.value, updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(); toast('Saved'); }
        if (ev.target.id === 'st-child') { await saveProfileBits(undefined, ev.target.value.trim()); renderHeader(); scheduleSync(); toast('Saved'); }
        if (ev.target.id === 'st-name') {
          const lf = $('#log-form'); const old = S.myName;
          await saveProfileBits(ev.target.value.trim());
          if (lf && lf._st && lf._st.src === 'parent' && lf._st.srcName === (old || 'Me')) lf._st.srcName = S.myName || 'Me';
          refreshSourceChips(lf); scheduleSync(); toast('Saved');
        }
      };
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        const a = btn.dataset.act;
        if (a === 'st-sync') { setBusy(btn, true, 'Syncing…'); const r = await runSync(); setBusy(btn, false); if (r) toast('Synced'); openSettings(); }
        else if (a === 'st-invite') openInvite(false);
        else if (a === 'st-key') openUpdateKey();
        else if (a === 'st-off') openTurnOff();
        else if (a === 'st-new') openNewLog(false);
        else if (a === 'st-join') openJoin(false);
        else if (a === 'st-backup') openBackup();
        else if (a === 'st-restore') openRestore();
        else if (a === 'med-manage') openMedManage();
        else if (a === 'open-routines') openRoutineEditor();
        else if (a === 'open-appts') openApptList();
        else if (a === 'fb-open') openFeedback();
        else if (a === 'fb-list') openFeedbackList();
        else if (a === 'ppl-add') openPersonSheet(null, btn.dataset.name || '');
        else if (btn.dataset.pplEdit) openPersonSheet(btn.dataset.pplEdit, '');
        else if (a === 'fam-setup') openFamilySetup(false);
        else if (a === 'fam-key') openFamilySetup(true);
        else if (a === 'fam-add') openAddHelper();
        else if (btn.dataset.famCode) openHelperCode(btn.dataset.famCode, false);
        else if (btn.dataset.famRemove) openRemoveHelper(btn.dataset.famRemove);
      };
    },
  });
}

function openUpdateKey() {
  openSheet('Update GitHub key', `
    <p class="hint intro">Use this if sync stopped because the key expired or was replaced. Paste either a new key, or a new invite code from your partner's phone.</p>
    ${keyHowTo}
    <div class="field"><label class="label" for="uk-val">New key or invite code</label><textarea class="textarea" id="uk-val" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></div>
    <div id="uk-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="uk-save">Save and sync</button>
    <p class="hint">After changing the key on this phone, share the new invite code with your partner so their phone can sync too.</p>`, {
    full: true,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('[data-act="uk-save"]'); if (!btn) return;
        const v = $('#uk-val', b).value.trim(); const msg = $('#uk-msg', b);
        if (!v) return showMsg(msg, 'warn', 'Paste the new key or invite code.');
        const inv = Sync.readInvite(v);
        const repo = inv ? inv.repo : S.sync.repo; const token = inv ? inv.token : v;
        setBusy(btn, true, 'Checking…');
        try {
          const info = await new Sync.GitHubStore(repo, token).repoInfo();
          if (!info) throw new Error(`Can't find "${repo}" with this key. Check the key was given access to that repository.`);
          if (DEMO) { toast('Sync is turned off in the demo.'); return; } S.sync = { ...S.sync, repo, token }; await kvSet('sync', S.sync);
          const r = await runSync();
          if (r) { closeSheet(); toast('Key updated and synced'); } else showMsg(msg, 'err', esc(S.syncError ? S.syncError.message : 'Sync failed'));
        } catch (e) { showMsg(msg, 'err', esc(e.message || String(e))); } finally { setBusy(btn, false); }
      };
    },
  });
}

function openTurnOff() {
  openSheet('Turn off sync on this phone?', `
    <p>Entries already on this phone stay here, and nothing is deleted from your private storage or your partner's phone. New entries on this phone won't reach your partner until you join again.</p>
    <div class="btn-row mt18"><button type="button" class="btn ghost" data-act="close-sheet">Keep sync on</button><button type="button" class="btn danger" data-act="off-confirm">Turn off</button></div>`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        if (!ev.target.closest('[data-act="off-confirm"]')) return;
        S.sync = null; S.syncError = null; await kvDel('sync'); await kvDel('syncState'); await Board.resetSync();
        setSyncStatus('off'); closeSheet(); toast('Sync is off on this phone');
      };
    },
  });
}

function openBackup() {
  openSheet('Save a backup', `
    <p class="hint intro">The backup file is locked with a password. You can use your family passphrase. Without the password the file can't be opened.</p>
    <div class="field"><label class="label" for="bk-pass">Password</label><input class="input" id="bk-pass" type="password" autocomplete="new-password"></div>
    <div class="field"><label class="label" for="bk-pass2">Type it again</label><input class="input" id="bk-pass2" type="password" autocomplete="new-password"></div>
    <div id="bk-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="bk-make">Create backup file</button>
    <div id="bk-ready"></div>`, {
    full: true,
    onMount: (b) => {
      let file = null;
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.act === 'bk-make') {
          const p1 = $('#bk-pass', b).value; const p2 = $('#bk-pass2', b).value; const msg = $('#bk-msg', b);
          if (p1.length < 8) return showMsg(msg, 'warn', 'Use a password of at least 8 characters.');
          if (p1 !== p2) return showMsg(msg, 'warn', "The two passwords don't match.");
          setBusy(btn, true, 'Locking…');
          try {
            const docs = await Board.packFiles();
            const data = await Sync.makeBackup(p1, { app: 'littleone', v: 1, at: Date.now(), profile: S.profile, entries: Array.from(S.entries.values()), care: S.care, me: S.me, board: Board.forBackup(), boardFiles: docs.files });
            file = new Blob([JSON.stringify(data)], { type: 'application/json' });
            $('#bk-msg', b).hidden = true;
            $('#bk-ready', b).innerHTML = `<div class="notice ok mt14"><b>Backup ready</b> (${live().length} entries${docs.files.length ? ` and ${docs.files.length} ${docs.files.length === 1 ? 'document' : 'documents'}` : ''}). Save it somewhere safe, such as Files on your phone.</div>${docs.missed ? `<div class="notice warn mt10">${docs.missed} ${docs.missed === 1 ? "document isn't" : "documents aren't"} in this backup, because ${docs.missed === 1 ? "it isn't" : "they aren't"} on this phone or ${docs.missed === 1 ? "it's" : "they're"} too big. ${docs.missed === 1 ? 'It stays' : 'They stay'} in your private storage.</div>` : ''}<button type="button" class="btn dark block" data-act="bk-share">Share or save backup</button>`;
          } catch (e) { showMsg(msg, 'err', esc(e.message || String(e))); } finally { setBusy(btn, false); }
        } else if (btn.dataset.act === 'bk-share' && file) {
          const ok = await shareFile(file, `little-one-backup-${today()}.json`, 'application/json');
          if (ok) { await kvSet('lastBackupAt', Date.now()); toast('Backup saved'); }
        }
      };
    },
  });
}

function openRestore() {
  openSheet('Restore from a backup', `
    <p class="hint intro">Entries in the backup are merged with this phone's. Nothing here is deleted, and the most recently changed version of each entry is kept.</p>
    <div class="field"><label class="label" for="rs-file">Backup file</label><input class="input" id="rs-file" type="file" accept=".json,application/json"></div>
    <div class="field"><label class="label" for="rs-pass">Password</label><input class="input" id="rs-pass" type="password" autocomplete="current-password"></div>
    <div id="rs-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="rs-go">Restore</button>`, {
    full: true,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('[data-act="rs-go"]'); if (!btn) return;
        const msg = $('#rs-msg', b); const f = $('#rs-file', b).files[0];
        if (!f) return showMsg(msg, 'warn', 'Choose the backup file first.');
        setBusy(btn, true, 'Unlocking…');
        try {
          let json; try { json = JSON.parse(await f.text()); } catch (e) { throw new Error("This file isn't a Little One backup."); }
          const data = await Sync.openBackup($('#rs-pass', b).value, json);
          let n = await mergeRemote([{ app: 'littleone', dev: '', entries: data.entries, profile: data.profile }]);
          n += await mergeCare(data.care);
          n += await mergeMe(data.me);
          n += await Board.mergeBoard(data.board);
          n += await Board.unpackFiles(data.boardFiles);
          scheduleSync(); closeSheet(); renderDependent();
          toast(n ? `Restored ${n} change${n > 1 ? 's' : ''}` : 'Everything in the backup was already here');
        } catch (e) { showMsg(msg, 'err', esc(e.message || String(e))); } finally { setBusy(btn, false); }
      };
    },
  });
}

// ---------------------------------------------------------------- Me/Time: parent check-in (private to this phone)
// Tough moments and a daily "my cup" tap, with tips and patterns. Stored only on this phone, never synced, and included in backup files you make.
function cleanMe(list) {
  const out = []; const seen = new Set(); const KEYS = (arr) => new Set(arr.map((x) => x[0]));
  const W = KEYS(WHAT); const Y = KEYS(WHY); const T = new Set(CUP_TAGS.map((x) => x[0]));
  for (const r of Array.isArray(list) ? list : []) {
    if (!r || typeof r.id !== 'string' || seen.has(r.id) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date || '')) continue;
    seen.add(r.id);
    if (r.kind === 'cup') out.push({ id: r.id, kind: 'cup', date: r.date, level: [1, 2, 3].includes(+r.level) ? +r.level : 1, tags: (Array.isArray(r.tags) ? r.tags : []).filter((k) => T.has(k)), createdAt: +r.createdAt || 0, updatedAt: +r.updatedAt || 0 });
    else if (r.kind === 'moment' && +r.at > 0) out.push({ id: r.id, kind: 'moment', date: r.date, at: +r.at, what: (Array.isArray(r.what) ? r.what : []).filter((k) => W.has(k)), why: (Array.isArray(r.why) ? r.why : []).filter((k) => Y.has(k)), repair: ['yes', 'soon', 'unsure'].includes(r.repair) ? r.repair : '', copied: r.copied === 'yes' ? 'yes' : '', note: String(r.note || '').slice(0, 300), createdAt: +r.createdAt || 0, updatedAt: +r.updatedAt || 0 });
  }
  return out;
}
const saveMe = () => kvSet('me', S.me);
async function mergeMe(list) {
  let n = 0;
  for (const r of cleanMe(list)) {
    const cur = S.me.find((x) => x.id === r.id);
    if (!cur) { S.me.push(r); n++; } else if (r.updatedAt > cur.updatedAt) { Object.assign(cur, r); n++; }
  }
  if (n) await saveMe();
  return n;
}
const myMoments = () => S.me.filter((r) => r.kind === 'moment');
const myCups = () => S.me.filter((r) => r.kind === 'cup');
const labelOf = (arr, k) => { const x = arr.find((y) => y[0] === k); return x ? x[1] : k; };

function renderMeSwitch(box) {
  box.innerHTML = [['checkin', 'Check-in'], ['care', 'Care time']].map(([k, l]) => `<button type="button" class="chip solid" data-meview="${k}" aria-pressed="${S.meView === k}">${l}</button>`).join('');
  box.onclick = (ev) => { const b = ev.target.closest('[data-meview]'); if (b) { S.meView = b.dataset.meview; S.meChosen = true; renderTime(); } };
}
function tipsHTML(r) {
  return `${r.support ? `<div class="notice err"><b>If you're worried you might hurt them,</b> please reach out now. ${SUPPORT.map(esc).join(' ')} If anyone is in immediate danger, call 000.</div>` : ''}
    <ul class="me-tips">${r.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
}
function renderCheckin(box) {
  const t = today(); const cup = myCups().find((c) => c.date === t);
  const moments = myMoments().sort((a, b) => b.at - a.at); const recent = moments.filter((m) => m.date >= addDays(t, -13));
  const sum = momentSummary(moments, t, 28); const ratings = dayRatings(dayfeelEntries());
  const link = childLink(moments.filter((m) => m.date >= addDays(t, -60)), ratings, t); const cl = cupLink(moments, myCups());
  const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const patterns = !sum ? '' : `<div class="card mt10"><h3 class="card-title">Patterns, last 4 weeks</h3><ul class="me-tips">
      <li>${sum.n} tough moment${sum.n === 1 ? '' : 's'} on ${sum.days} day${sum.days === 1 ? '' : 's'}. ${sum.when.length ? `Most often in the ${esc(sum.when[0][0].toLowerCase())}.` : ''}</li>
      ${sum.why.length ? `<li>Most common backdrop: ${sum.why.slice(0, 2).map(([k, c]) => `${esc(labelOf(WHY, k).toLowerCase())} (${c})`).join(', ')}.</li>` : ''}
      <li>You repaired after ${sum.repaired} of ${sum.n}. ${sum.repaired < sum.n ? 'Repairing, even later in the day, is the part that matters most.' : 'That is the part that matters most.'}</li>
      ${sum.copied ? `<li>You noticed them copying it ${sum.copied} time${sum.copied === 1 ? '' : 's'}.</li>` : ''}
      ${cl ? `<li>On days your cup was stretched or empty, there were ${f1(cl.low)} tough moments a day, against ${f1(cl.ok)} on steady days.</li>` : ''}
      ${link.map((x) => `<li>${x.kind === 'same' ? `Your child's day was rated ${f1(x.withAvg)} on days with a tough moment, against ${f1(x.withoutAvg)} on other days` : x.kind === 'next' ? `The day after a tough moment, their day was rated ${f1(x.withAvg)}, against ${f1(x.withoutAvg)} after other days` : `After a moment you repaired, the next day was rated ${f1(x.withAvg)}, against ${f1(x.withoutAvg)} when you hadn't repaired`} (1 is calm, 4 is hard).</li>`).join('')}
    </ul><p class="hint">These show what goes together, not what causes what. A harder day for them often means a harder day for you too, so it can run both ways.</p></div>`;
  box.innerHTML = `
    <div class="time-private"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><span>Only on this phone. Your partner and family can't see this, and it never syncs. It's included in backup files you make.</span></div>
    <div class="card"><h3 class="card-title">How's your cup today?</h3>
      <div class="chips" role="group" aria-label="How is your cup today">${CUP.map(([v, l, em]) => `<button type="button" class="chip" data-cup="${v}" aria-pressed="${!!cup && cup.level === v}"><span aria-hidden="true">${em}</span>${l}</button>`).join('')}</div>
      ${cup && cup.level >= 2 ? `<div class="chips mt10" role="group" aria-label="What is making it harder">${CUP_TAGS.map(([k, l]) => `<button type="button" class="chip" data-cuptag="${k}" aria-pressed="${cup.tags.includes(k)}">${l}</button>`).join('')}</div>` : ''}
      ${cup && cup.level >= 2 ? `<ul class="me-tips">${cupTips(cup.level, cup.tags).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="hint">A quick tap. Over time it shows how you being low and tough moments go together.</p>'}</div>
    <div class="card mt10"><h3 class="card-title">A tough moment?</h3>
      <p class="hint">Everyone has them. Noting one takes a few taps, and the repair is what counts.</p>
      <button type="button" class="btn dark block" data-act="me-moment">Note a tough moment</button>
      ${recent.length ? `<div class="act-list">${recent.slice(0, 8).map((m) => `<button type="button" class="time-row" data-memoment="${esc(m.id)}"><span><b>${esc(m.what.map((k) => labelOf(WHAT, k)).join(', ') || 'Tough moment')}</b><small>${esc(fmtDayShort(m.date))} · ${esc(fmtTime(msHHMM(m.at)))} · ${m.repair === 'yes' ? 'repaired' : m.repair === 'soon' ? 'repair planned' : 'not repaired yet'}</small></span><span class="dur">${m.copied === 'yes' ? 'copied' : ''}</span></button>`).join('')}</div>` : ''}</div>
    ${patterns}
    <details class="card mt10 me-more"><summary>Tips to come back to</summary>
      <p class="hint">Repair: get down to their level, name what happened, say sorry, say it wasn't their fault, and offer a hug. Any time of day works.</p>
      <p class="hint">Reset: feet on the floor, breathe out longer than in, step away for a minute if they're safe.</p>
      <p class="hint">When they copy it: name it kindly, show the other way, and praise calm words.</p>
      <p class="hint">For you: food, sleep, five minutes alone, a handover with your partner, a friend.</p></details>
    <p class="hint mt14">If things feel like too much: ${SUPPORT.map(esc).join(' ')}</p>`;
  box.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.cup) {
      const lvl = +b.dataset.cup; const now = Date.now(); const cur = myCups().find((c) => c.date === t);
      if (cur && cur.level === lvl) S.me = S.me.filter((x) => x.id !== cur.id);
      else if (cur) Object.assign(cur, { level: lvl, tags: lvl >= 2 ? cur.tags : [], updatedAt: now });
      else S.me.push({ id: Sync.randomId(9), kind: 'cup', date: t, level: lvl, tags: [], createdAt: now, updatedAt: now });
      await saveMe(); renderTime();
    } else if (b.dataset.cuptag) {
      const cur = myCups().find((c) => c.date === t); if (!cur) return;
      cur.tags = cur.tags.includes(b.dataset.cuptag) ? cur.tags.filter((k) => k !== b.dataset.cuptag) : [...cur.tags, b.dataset.cuptag]; cur.updatedAt = Date.now(); await saveMe(); renderTime();
    } else if (b.dataset.act === 'me-moment') openMomentSheet(null);
    else if (b.dataset.memoment) openMomentSheet(S.me.find((x) => x.id === b.dataset.memoment));
  };
}
function openMomentSheet(item) {
  let what = item ? item.what.slice() : []; let why = item ? item.why.slice() : []; let repair = item ? item.repair : ''; let copied = item ? item.copied : '';
  const chips = (arr, sel, attr) => arr.map(([k, l, em]) => `<button type="button" class="chip" ${attr}="${k}" aria-pressed="${sel.includes(k)}"><span aria-hidden="true">${em || ''}</span>${esc(l)}</button>`).join('');
  openSheet(item ? 'Edit tough moment' : 'A tough moment', `
    <div class="field"><span class="label">What happened (tap any)</span><div class="chips" data-w>${chips(WHAT, what, 'data-mw')}</div></div>
    <div class="field"><span class="label">What was going on</span><div class="chips" data-y>${chips(WHY, why, 'data-my')}</div></div>
    <div class="field"><span class="label">Repair</span><div class="chips" data-r>${REPAIR.map(([k, l]) => `<button type="button" class="chip" data-mr="${k}" aria-pressed="${repair === k}">${l}</button>`).join('')}</div></div>
    <div class="field"><button type="button" class="chip" data-mc="1" aria-pressed="${copied === 'yes'}">👀 I saw them copy it</button></div>
    <div class="row2 field"><div><label class="label" for="mm-date">Date</label><input class="input" type="date" id="mm-date" max="${today()}" value="${esc(item ? item.date : today())}"></div>
      <div><label class="label" for="mm-time">Time</label><input class="input" type="time" id="mm-time" value="${esc(item ? msHHMM(item.at) : nowHHMM())}"></div></div>
    <div class="field"><label class="label" for="mm-note">Note (optional)</label><input class="input" id="mm-note" maxlength="300" autocomplete="off" value="${esc(item ? item.note : '')}"></div>
    <div id="mm-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="mm-save">${item ? 'Save changes' : 'Save'}</button>
    ${item ? '<button type="button" class="btn danger block mt10" data-act="mm-del">Delete</button>' : ''}`, {
    onMount: (b) => {
      const flip = (arr, k) => (arr.includes(k) ? arr.filter((x) => x !== k) : [...arr, k]);
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        const press = (attr, on) => btn.setAttribute('aria-pressed', String(on));
        if (btn.dataset.mw) { what = flip(what, btn.dataset.mw); press('', what.includes(btn.dataset.mw)); return; }
        if (btn.dataset.my) { why = flip(why, btn.dataset.my); press('', why.includes(btn.dataset.my)); return; }
        if (btn.dataset.mr) { repair = repair === btn.dataset.mr ? '' : btn.dataset.mr; $$('[data-mr]', b).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.mr === repair))); return; }
        if (btn.dataset.mc) { copied = copied === 'yes' ? '' : 'yes'; press('', copied === 'yes'); return; }
        if (btn.dataset.act === 'mm-del' && item) { S.me = S.me.filter((x) => x.id !== item.id); await saveMe(); closeSheet(); renderTime(); toast('Deleted'); return; }
        if (btn.dataset.act !== 'mm-save') return;
        const msg = $('#mm-msg', b); const date = $('#mm-date', b).value; const at = toMs(date, $('#mm-time', b).value);
        if (!date || !isFinite(at)) return showMsg(msg, 'warn', 'Add the date and time.');
        if (at > Date.now() + 60000) return showMsg(msg, 'warn', "That's in the future.");
        if (!what.length) return showMsg(msg, 'warn', 'Tap at least one thing that happened.');
        const now = Date.now(); const note = $('#mm-note', b).value.trim().slice(0, 300);
        const rec = item ? Object.assign(item, { date, at, what, why, repair, copied, note, updatedAt: now }) : { id: Sync.randomId(9), kind: 'moment', date, at, what, why, repair, copied, note, createdAt: now, updatedAt: now };
        if (!item) S.me.push(rec);
        await saveMe(); closeSheet(); renderTime();
        openSheet('Thanks for noting it', `${tipsHTML(tipsFor(rec))}
          ${rec.repair !== 'yes' ? '<button type="button" class="btn dark block mt10" data-act="mm-repaired">I\'ve repaired</button>' : ''}
          <button type="button" class="btn ghost block mt10" data-act="close-sheet">Close</button>`, {
          onMount: (c) => { c.onclick = async (e2) => { const x = e2.target.closest('button'); if (!x) return; if (x.dataset.act === 'mm-repaired') { rec.repair = 'yes'; rec.updatedAt = Date.now(); await saveMe(); closeSheet(); renderTime(); toast('Repair noted. Well done.'); } else if (x.dataset.act === 'close-sheet') closeSheet(); }; },
        });
      };
    },
  });
}

// ---------------------------------------------------------------- care time (private to this phone)
// A private record of the time you spend looking after your child. It is stored only on this phone and is never
// part of the synced log, so your partner and family members can't see it. It is included in backup files you make.
const CARE_KINDS = [['hands', '🤲', 'Hands-on care'], ['settle', '🌙', 'Settling and night'], ['appt', '🩺', 'Appointments and travel'], ['admin', '📋', 'Admin and research'], ['bedtime', '🛁', 'Bath and bedtime routine'], ['meals', '🍽️', 'Meals and prep'], ['play', '🎲', 'Playing together'], ['travel', '🚗', 'Pick-ups and drop-offs'], ['meltdown', '🌋', 'Meltdown support'], ['other', '📝', 'Other']];
const CARE_KIND = Object.fromEntries(CARE_KINDS.map(([k, em, l]) => [k, { em, label: l }]));
let careTick = null;
function cleanCare(list) {
  const out = []; const seen = new Set();
  for (const r of Array.isArray(list) ? list : []) {
    if (!r || typeof r.id !== 'string' || seen.has(r.id)) continue;
    const start = +r.start; const end = +r.end;
    if (!(start > 0) || !(end > start) || end - start > 7 * 86400000) continue;
    seen.add(r.id);
    out.push({ id: r.id, start, end, who: /^[a-f0-9]{8,40}$/.test(r.who || '') ? r.who : '', kind: CARE_KIND[r.kind] ? r.kind : 'other', note: String(r.note || '').slice(0, 200), createdAt: +r.createdAt || start, updatedAt: +r.updatedAt || end });
  }
  return out;
}
function cleanRun(r) { return r && +r.start > 0 && +r.start <= Date.now() + 60000 ? { start: +r.start, kind: CARE_KIND[r.kind] ? r.kind : 'hands', who: /^[a-f0-9]{8,40}$/.test(r.who || '') ? r.who : '' } : null; }
// People who share this log (your partner, from the connected phones) are offered automatically, with an id worked out from their name
// so both phones agree on it. Anyone else comes from the People list in Settings.
const nameId = (n) => { const h = (str) => { let v = 2166136261; for (let i = 0; i < str.length; i++) { v ^= str.charCodeAt(i); v = Math.imul(v, 16777619) >>> 0; } return v.toString(16).padStart(8, '0'); }; const k = String(n).trim().toLowerCase(); return h(k) + h([...k].reverse().join('')); };
const memberPeople = () => {
  const out = {}; const mine = String(S.myName || '').trim().toLowerCase(); const listed = new Set(peopleList(false).map(([, x]) => x.name.toLowerCase()));
  Object.values(S.members || {}).forEach((m) => { const n = String((m && m.name) || '').trim(); const k = n.toLowerCase(); if (n && k !== mine && !listed.has(k)) out[nameId(n)] = n; });
  return out;
};
const whoName = (id) => { if (!id) return S.myName || 'Me'; const x = cleanPeople(S.profile.people)[id]; if (x) return x.name; return memberPeople()[id] || 'Someone'; };
const whoOptions = () => [['', S.myName || 'Me'], ...Object.entries(memberPeople()), ...peopleList(false).filter(([, x]) => x.name.toLowerCase() !== String(S.myName || '').trim().toLowerCase()).map(([id, x]) => [id, x.name])];
const whoChips = (cur, attr) => whoOptions().map(([id, n]) => `<button type="button" class="chip" ${attr}="${esc(id)}" aria-pressed="${(cur || '') === id}">${esc(n)}</button>`).join('');
export function careByPerson(list) {
  const m = new Map();
  for (const r of list) { const w = r.who || ''; const x = m.get(w) || { total: 0, kinds: {}, n: 0 }; const mins = (r.end - r.start) / 60000; x.total += mins; x.n++; x.kinds[r.kind] = (x.kinds[r.kind] || 0) + mins; m.set(w, x); }
  return m;
}
const saveCare = () => kvSet('care', S.care);
async function mergeCare(list) {
  let n = 0;
  for (const r of cleanCare(list)) {
    const cur = S.care.find((x) => x.id === r.id);
    if (!cur) { S.care.push(r); n++; } else if (r.updatedAt > cur.updatedAt) { Object.assign(cur, r); n++; }
  }
  if (n) await saveCare();
  return n;
}
const careMins = (r) => (r.end - r.start) / 60000;
const careDur = (m) => (m < 1 ? '<1 min' : m < 60 ? `${Math.round(m)} min` : fmtDur(m));
const msDate = (ms) => ymd(new Date(ms));
const msHHMM = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const toMs = (date, hhmm) => { const [y, m, d] = date.split('-').map(Number); const t = /^(\d{1,2}):(\d{2})/.exec(hhmm || ''); return t ? new Date(y, m - 1, d, +t[1], +t[2]).getTime() : NaN; };
const clock = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 3600)}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`; };

function personStatsHTML(list) {
  const m = careByPerson(list); if (m.size < 2 && whoOptions().length < 2) return '';
  if (!list.length) return '';
  const rows = Array.from(m.entries()).sort((a, b) => b[1].total - a[1].total);
  const all = rows.reduce((t, [, x]) => t + x.total, 0) || 1;
  const short = { hands: 'hands-on', settle: 'settling', appt: 'visits', admin: 'admin', bedtime: 'bedtime', meals: 'meals', play: 'play', travel: 'travel', meltdown: 'meltdowns', other: 'other' };
  return `<h4 class="feel-sub">Who looked after ${esc(S.profile.childName || 'your child')}</h4><div class="bars time-bars">${rows.map(([w, x]) => `<div class="bar"><span>${esc(whoName(w))}</span><div class="track"><div class="fill" data-w="${Math.max(2, Math.round((x.total / rows[0][1].total) * 100))}"></div></div><span class="n time-n">${careDur(x.total)}</span></div>
    <p class="hint person-kinds">${Math.round((x.total / all) * 100)}% of the time · ${x.n} session${x.n === 1 ? '' : 's'}${Object.entries(x.kinds).sort((a, b) => b[1] - a[1]).map(([k, mm]) => ` · ${short[k]} ${careDur(mm)}`).join('')}</p>`).join('')}</div>`;
}
function renderTime() {
  renderTimerCard();
  const root = $('#time-body'); if (!root) return;
  if (!$('#me-switch', root)) root.innerHTML = '<div class="chips" id="me-switch"></div><div id="me-main" class="mt10"></div>';
  if (!S.meChosen && S.careRun) S.meView = 'care';
  renderMeSwitch($('#me-switch', root));
  clearInterval(careTick);
  if (S.meView === 'care') renderCareTime($('#me-main', root)); else renderCheckin($('#me-main', root));
}
function renderCareTime(box) {
  const run = S.careRun;
  const n = +S.timeRange; const from = addDays(today(), -(n - 1));
  const list = S.care.filter((r) => msDate(r.start) >= from).sort((a, b) => b.start - a.start);
  const total = list.reduce((s, r) => s + careMins(r), 0);
  const byDay = new Map(); list.forEach((r) => { const d = msDate(r.start); byDay.set(d, [...(byDay.get(d) || []), r]); });
  const byKind = CARE_KINDS.map(([k]) => [k, list.filter((r) => r.kind === k).reduce((s, r) => s + careMins(r), 0)]).filter(([, m]) => m > 0);
  const maxK = Math.max(1, ...byKind.map(([, m]) => m));
  const kindChips = (cur) => CARE_KINDS.map(([k, em, l]) => `<button type="button" class="chip solid" data-ckind="${k}" aria-pressed="${cur === k}"><span aria-hidden="true">${em}</span>${l}</button>`).join('');
  const timer = run
    ? `<div class="card timer-card"><span class="label">Timing now</span><div class="timer-clock" data-elapsed>${clock(Date.now() - run.start)}</div>
        <div class="timer-kind">${CARE_KIND[run.kind].em} ${CARE_KIND[run.kind].label}${whoOptions().length > 1 ? ` · ${esc(whoName(run.who))}` : ''} · started ${esc(fmtTime(msHHMM(run.start)))}</div>
        <div class="field"><label class="label" for="cr-note">Note (optional)</label><input class="input" id="cr-note" maxlength="200" autocomplete="off" placeholder="e.g. Settled after a story"></div>
        <div class="btn-row"><button type="button" class="btn ghost" data-act="care-cancel">Discard</button><button type="button" class="btn primary" data-act="care-stop">Stop and save</button></div></div>`
    : `<div class="card timer-card"><span class="label">What are you doing?</span><div class="chips" role="group">${kindChips(S.careKind || 'hands')}</div>
        <span class="label mt10">Who is doing it?</span><div class="chips" role="group" data-whos>${whoChips(S.careWho, 'data-cwho')}<button type="button" class="chip" data-cwho-add="1">+ Add someone</button></div>
        <button type="button" class="btn primary block" data-act="care-start">Start timing</button></div>`;
  const days = Array.from(byDay.entries()).map(([d, rs]) => `<div class="time-day"><h3>${d === today() ? 'Today' : d === addDays(today(), -1) ? 'Yesterday' : esc(fmtDayLong(d))}</h3><span>${careDur(rs.reduce((s, r) => s + careMins(r), 0))}</span></div>`
    + rs.map((r) => `<button type="button" class="time-row" data-care="${esc(r.id)}"><span><b>${CARE_KIND[r.kind].em} ${CARE_KIND[r.kind].label}${whoOptions().length > 1 || r.who ? ` · ${esc(whoName(r.who))}` : ''}</b><small>${esc(fmtTime(msHHMM(r.start)))} to ${esc(fmtTime(msHHMM(r.end)))}${msDate(r.end) !== d ? ' (next day)' : ''}${r.note ? ` · ${esc(r.note)}` : ''}</small></span><span class="dur">${careDur(careMins(r))}</span></button>`).join('')).join('');
  box.innerHTML = `
    <div class="time-private"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><span>Only on this phone. Your partner and family can't see this, and it never syncs. It's included in backup files you make.</span></div>
    ${timer}
    <div class="chips mt10" id="time-range">${[['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']].map(([k, l]) => `<button type="button" class="chip solid" data-trange="${k}" aria-pressed="${S.timeRange === k}">${l}</button>`).join('')}</div>
    <div class="card mt10">
      <div class="time-total"><div class="stat"><b>${total ? careDur(total) : '0'}</b><span>Total</span></div><div class="stat"><b>${total ? careDur(total / n) : '0'}</b><span>A day on average</span></div><div class="stat"><b>${byDay.size}</b><span>Days with time</span></div></div>
      ${byKind.length ? `<div class="bars time-bars">${byKind.map(([k, m]) => `<div class="bar"><span>${CARE_KIND[k].em} ${({ hands: 'Hands-on', settle: 'Settling', appt: 'Visits', admin: 'Admin', bedtime: 'Bedtime', meals: 'Meals', play: 'Play', travel: 'Travel', meltdown: 'Meltdowns', other: 'Other' })[k]}</span><div class="track"><div class="fill" data-w="${Math.max(2, Math.round((m / maxK) * 100))}"></div></div><span class="n time-n">${careDur(m)}</span></div>`).join('')}</div>` : '<p class="hint">Start the timer, or add time you forgot to log. Totals appear here.</p>'}
      ${personStatsHTML(list)}
    </div>
    <button type="button" class="btn dark block" data-act="care-add">Add time I forgot to log</button>
    ${days}
    <div class="time-actions">${S.care.length ? '<button type="button" class="btn ghost" data-act="care-csv">Save a spreadsheet (CSV) of everything</button>' : ''}</div>
    <p class="hint mt14">Time that runs past midnight counts towards the day it started. Time is yours to define: add whatever counts as looking after your child.</p>`;
  applySizes(box);
  clearInterval(careTick);
  if (run) careTick = setInterval(() => { const el = $('[data-elapsed]'); if (el && S.careRun) el.textContent = clock(Date.now() - S.careRun.start); }, 1000);
  box.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.ckind) { S.careKind = b.dataset.ckind; renderTime(); }
    else if (b.dataset.trange) { S.timeRange = b.dataset.trange; renderTime(); }
    else if (b.dataset.cwho !== undefined) { S.careWho = b.dataset.cwho; renderTime(); }
    else if (b.dataset.cwhoAdd) openPersonSheet(null, '', () => renderTime());
    else if (b.dataset.act === 'care-start') { S.careRun = { start: Date.now(), kind: S.careKind || 'hands', who: S.careWho || '' }; await kvSet('careRun', S.careRun); renderTime(); }
    else if (b.dataset.act === 'care-cancel') { S.careRun = null; await kvDel('careRun'); renderTime(); toast('Discarded'); }
    else if (b.dataset.act === 'care-stop') {
      const r = S.careRun; if (!r) return; const end = Date.now();
      const item = { id: Sync.randomId(9), start: r.start, end: Math.max(end, r.start + 1000), who: r.who || '', kind: r.kind, note: ($('#cr-note', box).value || '').trim().slice(0, 200), createdAt: end, updatedAt: end };
      S.care.push(item); S.careRun = null; await saveCare(); await kvDel('careRun'); renderTime();
      toast(`Saved ${careDur(careMins(item))}`, { label: 'Undo', fn: async () => { S.care = S.care.filter((x) => x.id !== item.id); await saveCare(); renderTime(); } });
    }
    else if (b.dataset.act === 'care-add') openCareSheet(null);
    else if (b.dataset.care) openCareSheet(S.care.find((x) => x.id === b.dataset.care));
    else if (b.dataset.act === 'care-csv') {
      const cell = (v) => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
      const rows = [['Date', 'Start', 'End', 'Minutes', 'Who', 'Type', 'Note'], ...S.care.slice().sort((a, c) => a.start - c.start).map((r) => [msDate(r.start), msHHMM(r.start), msHHMM(r.end), Math.round(careMins(r)), whoName(r.who), CARE_KIND[r.kind].label, r.note])];
      const ok = await shareFile(new Blob([rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }), `care-time-${today()}.csv`, 'text/csv');
      if (ok) toast('Saved. This file isn\'t locked, so keep it somewhere private.');
    }
  };
}

function openCareSheet(item) {
  const d0 = item ? msDate(item.start) : today();
  let kind = item ? item.kind : 'hands'; let who = item ? item.who || '' : S.careWho || '';
  openSheet(item ? 'Edit time' : 'Add time', `
    <div class="row2 field">
      <div><label class="label" for="ct-date">Date</label><input class="input" type="date" id="ct-date" max="${today()}" value="${esc(d0)}"></div>
      <div></div>
    </div>
    <div class="row2 field">
      <div><label class="label" for="ct-start">From</label><input class="input" type="time" id="ct-start" value="${item ? esc(msHHMM(item.start)) : ''}"></div>
      <div><label class="label" for="ct-end">To</label><input class="input" type="time" id="ct-end" value="${item ? esc(msHHMM(item.end)) : ''}"></div>
    </div>
    <p class="hint">If it ends after midnight, just enter the later time. It will be counted as ending the next day.</p>
    <div class="field"><span class="label">Type</span><div class="chips" data-kinds>${CARE_KINDS.map(([k, em, l]) => `<button type="button" class="chip solid" data-ckind="${k}" aria-pressed="${kind === k}"><span aria-hidden="true">${em}</span>${l}</button>`).join('')}</div></div>
    <div class="field"><span class="label">Who</span><div class="chips" data-whos>${whoChips(who, 'data-cwho')}</div><p class="hint">Not here? Add people under Settings, People who help.</p></div>
    <div class="field"><label class="label" for="ct-note">Note (optional)</label><input class="input" id="ct-note" maxlength="200" autocomplete="off" value="${esc(item ? item.note : '')}"></div>
    <div id="ct-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="ct-save">${item ? 'Save changes' : 'Add'}</button>
    ${item ? '<button type="button" class="btn danger block mt10" data-act="ct-del">Delete</button>' : ''}`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.cwho !== undefined) { who = btn.dataset.cwho; $$('[data-cwho]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); return; }
        if (btn.dataset.ckind) { kind = btn.dataset.ckind; $$('[data-ckind]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); return; }
        const msg = $('#ct-msg', b);
        if (btn.dataset.act === 'ct-del' && item) {
          S.care = S.care.filter((x) => x.id !== item.id); await saveCare(); closeSheet(); renderTime();
          toast('Deleted', { label: 'Undo', fn: async () => { S.care.push(item); await saveCare(); renderTime(); } });
        } else if (btn.dataset.act === 'ct-save') {
          const date = $('#ct-date', b).value; const s = toMs(date, $('#ct-start', b).value); let e = toMs(date, $('#ct-end', b).value);
          if (!date) return showMsg(msg, 'warn', 'Choose a date.');
          if (date > today()) return showMsg(msg, 'warn', "The date can't be in the future.");
          if (!isFinite(s) || !isFinite(e)) return showMsg(msg, 'warn', 'Add the start and end times.');
          if (e <= s) e += 86400000;
          if (e - s > 16 * 3600000) return showMsg(msg, 'warn', "That's over 16 hours. Check the times, or add it as separate blocks.");
          if (e > Date.now() + 60000) return showMsg(msg, 'warn', "That ends in the future. Use the timer for time that's still going.");
          const now = Date.now(); const note = $('#ct-note', b).value.trim().slice(0, 200);
          if (item) Object.assign(item, { start: s, end: e, who, kind, note, updatedAt: now });
          else S.care.push({ id: Sync.randomId(9), start: s, end: e, who, kind, note, createdAt: now, updatedAt: now });
          await saveCare(); closeSheet(); renderTime(); toast(item ? 'Saved' : `Added ${careDur((e - s) / 60000)}`);
        }
      };
    },
  });
}

// ---------------------------------------------------------------- feedback
// A button on every screen. Parents with sync on save feedback into the shared log, where every parent can read it (Settings, Feedback).
// Family helpers, and phones without sync, share it as a message instead.
const FB_KINDS = [['bug', '🐞', 'Something broke'], ['confusing', '❓', 'Confusing'], ['idea', '💡', 'Idea'], ['love', '💛', 'Love this']];
const FB_FACES = [[1, '😞'], [2, '😐'], [3, '🙂']];
const feedbackEntries = () => Array.from(S.entries.values()).filter((e) => e && !e.deleted && e.cat === 'feedback' && e.text).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
const SCREEN_NAME = { log: 'Log', history: 'History', insights: 'Insights', time: 'Me/Time', export: 'Export' };
function feedbackText(e) { return `[${(FB_KINDS.find((k) => k[0] === e.fkind) || ['', '', 'Note'])[2]}${e.face ? ` · ${['', 'unhappy', 'okay', 'happy'][e.face]}` : ''}] ${e.text}\n(${e.screen || 'unknown screen'}, version ${e.version || '?'}${e.by ? `, from ${e.by}` : ''}, ${e.date || ''})`; }
function openFeedback() {
  let kind = 'idea'; let face = 0; const screen = SCREEN_NAME[S.tab] || 'Log'; const canSave = syncOn() && !isHelper();
  openSheet('Feedback', `
    <p class="hint intro">Anything is welcome: a bug, something confusing, an idea, or something you like.</p>
    <div class="field"><div class="chips" data-fk>${FB_KINDS.map(([k, em, l]) => `<button type="button" class="chip" data-fkind="${k}" aria-pressed="${kind === k}"><span aria-hidden="true">${em}</span>${l}</button>`).join('')}</div></div>
    <div class="field"><span class="label">How is it feeling?</span><div class="chips" data-ff>${FB_FACES.map(([v, em]) => `<button type="button" class="chip" data-fface="${v}" aria-pressed="false" aria-label="${['', 'Unhappy', 'Okay', 'Happy'][v]}"><span aria-hidden="true">${em}</span></button>`).join('')}</div></div>
    <div class="field"><label class="label" for="fb-text">What would you like to say?</label><textarea class="textarea" id="fb-text" maxlength="1000" placeholder="Tell us what happened or what you'd change"></textarea></div>
    <p class="hint">It includes the screen you were on (${esc(screen)}) and the app version. It never includes anything you've logged.${canSave ? ' It is saved in your shared log so your partner can read it too.' : ''}</p>
    <div id="fb-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="fb-send">${canSave ? 'Save feedback' : 'Share feedback'}</button>
    ${canSave ? '<button type="button" class="btn ghost block mt10" data-act="fb-share">Share it as a message instead</button>' : ''}`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.fkind) { kind = btn.dataset.fkind; $$('[data-fkind]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); return; }
        if (btn.dataset.fface) { face = face === +btn.dataset.fface ? 0 : +btn.dataset.fface; $$('[data-fface]', b).forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.fface === face))); return; }
        const act = btn.dataset.act; if (act !== 'fb-send' && act !== 'fb-share') return;
        const text = $('#fb-text', b).value.trim().slice(0, 1000);
        if (!text && !face) return showMsg($('#fb-msg', b), 'warn', 'Add a few words, or tap a face.');
        const now = Date.now();
        const e = { id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'feedback', date: today(), tod: 'Midday', title: '', notes: '', sev: 0, src: 'parent', srcName: S.myName || '', fkind: kind, face, text: text || '(no message)', screen, version: APP_VERSION };
        if (act === 'fb-send' && canSave) { S.entries.set(e.id, e); await putEntries([e]); scheduleSync(); closeSheet(); toast('Thank you. Saved in your shared log.'); return; }
        const msg = feedbackText(e);
        try { if (navigator.share) { await navigator.share({ text: `Little One feedback\n${msg}` }); closeSheet(); toast('Thank you'); return; } } catch (err) { if (err && err.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(`Little One feedback\n${msg}`); closeSheet(); toast('Copied. Paste it into a message to send.'); } catch (err) { showMsg($('#fb-msg', b), 'warn', 'Couldn\'t share from here. Select and copy this: ' + esc(msg)); }
      };
    },
  });
}
function openFeedbackList() {
  const list = feedbackEntries();
  openSheet('Feedback', list.length ? `<div class="card kv-card">${list.map((e) => `<div class="kv helper-row"><span><b>${esc((FB_KINDS.find((k) => k[0] === e.fkind) || ['', '', 'Note'])[2])}${e.face ? ` ${FB_FACES.find((f) => f[0] === e.face)[1]}` : ''}</b><small>${esc(e.by || 'Someone')} · ${esc(fmtDayShort(e.date))} · ${esc(e.screen || '')}</small><small class="fb-text">${esc(e.text)}</small></span><span class="mini-links"><button type="button" data-fbdel="${esc(e.id)}">Delete</button></span></div>`).join('')}</div>
      <button type="button" class="btn dark block mt10" data-act="fb-copy">Copy all</button>` : '<p class="hint">No feedback yet.</p>', {
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.fbdel) { await deleteActivity({ id: btn.dataset.fbdel }); openFeedbackList(); }
        else if (btn.dataset.act === 'fb-copy') { try { await navigator.clipboard.writeText(`Little One feedback (${list.length})\n\n${list.map(feedbackText).join('\n\n')}`); toast('Copied'); } catch (e) { toast("Couldn't copy from here"); } }
      };
    },
  });
}

// ---------------------------------------------------------------- medicines (shared)
// The plan (names, doses, times) lives in the shared profile so every parent sees the same list. Each dose is a small synced entry
// (cat 'meddose') with a fixed id, so two phones marking the same dose end up with one record. Side-effect notes are 'sidefx' entries.
// These stay out of History and the PDF. The app records and shows patterns; it never advises on changing a medicine.
const medPlans = () => cleanPlans(S.profile.meds);
const medDoses = () => Array.from(S.entries.values()).filter((e) => e && !e.deleted && e.cat === 'meddose' && e.planId && e.date && e.slot);
const sidefxEntries = () => Array.from(S.entries.values()).filter((e) => e && !e.deleted && e.cat === 'sidefx' && e.date && Array.isArray(e.effects));
async function savePlans(map) { S.profile = { ...S.profile, meds: cleanPlans(map), updatedAt: Date.now() }; await kvSet('profile', S.profile); scheduleSync(300); }
// The bottle count follows doses actually given: down when one is marked given, back up if that's undone.
async function countSupply(planId, before, after) {
  const used = (st) => (st === 'taken' || st === 'late' ? 1 : 0); const d = used(before) - used(after); const all = medPlans(); const p = all[planId];
  if (!d || !p || p.supply == null) return; all[planId] = { ...p, supply: Math.max(0, p.supply + d), updatedAt: Date.now() }; await savePlans(all);
}
async function removeDose(id) {
  const cur = S.entries.get(id); if (!cur || cur.deleted) return;
  await saveActivity({ id, deleted: true, updatedAt: Date.now(), by: S.myName || '' }); await linkDoseLog(id, null); await countSupply(cur.planId, cur.status, '');
}
// extra.keep: marking it the same way again keeps it. Without it, tapping the same button again clears it (the Taken, Late, Missed buttons).
async function setDose(planId, date, slot, status, extra = {}) {
  const id = doseId(planId, date, slot); const was = S.entries.get(id); const cur = was && !was.deleted ? was : null; const now = Date.now();
  const p = medPlans()[planId];
  if (!extra.keep && cur && cur.status === status && (status !== 'backup' || cur.backupIdx === extra.backupIdx)) { await removeDose(id); return; }
  const takenAt = status === 'missed' ? '' : (extra.at || (cur && cur.takenAt) || (date === today() ? nowHHMM() : slot));
  const bk = status === 'backup' && p ? p.backups[extra.backupIdx] : null;
  const amount = extra.amount != null ? String(extra.amount).slice(0, 40) : cur && cur.status !== 'backup' && (status === 'taken' || status === 'late') ? cur.amount : '';
  const reasons = Array.isArray(extra.reasons) && extra.reasons.length ? extra.reasons : extra.keep && cur ? cur.reasons : undefined;
  const e = { id, createdAt: was && was.createdAt ? was.createdAt : now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'meddose', planId, date, slot, status, backupIdx: bk ? extra.backupIdx : undefined, backupName: bk ? bk.med : undefined, sameNut: bk ? sameNutrient(p.item, bk) : undefined, reasons, amount: amount || undefined, takenAt, tod: todForTime(slot) || 'Morning', title: '', notes: '', sev: 0, src: 'parent', srcName: S.myName || 'Me' };
  await saveActivity(e); await countSupply(planId, cur ? cur.status : '', status); await relinkDose(e);
}
// A supplement given from the plan also goes in the log as a supplement, so nutrient totals and checks include it, for the
// amount actually given.
function doseItem(d) {
  const p = medPlans()[d.planId]; if (!p || p.kind !== 'supplement' || d.status === 'missed') return null;
  const bk = d.status === 'backup' && p.backups ? p.backups[d.backupIdx] : null; const it = bk || p.item || { med: p.name, dose: p.dose, contents: [], product: '', units: '' };
  const share = d.amount ? doseShare(d.amount, (bk ? bk.dose : p.dose) || it.dose) : 1; if (share === 1) return it;
  if (it.product) return { ...it, dose: d.amount, units: String(Math.round((+it.units || stdUnits(it.product)) * share * 100) / 100) };
  const k = (doseCount(it.dose, it.med).n * share) / doseCount(d.amount, it.med).n;
  return { ...it, dose: d.amount, contents: Math.abs(k - 1) < 0.001 ? it.contents : (it.contents || []).map((c) => ({ ...c, amount: scaleAmount(c.amount, k) })) };
}
const relinkDose = (d) => { const item = doseItem(d); return linkDoseLog(d.id, item ? { item, date: d.date, time: d.takenAt || d.slot, planId: d.planId } : null); };
async function linkDoseLog(doseIdStr, info) {
  const lid = `${doseIdStr}l`; const cur = S.entries.get(lid); const now = Date.now();
  if (!info) { if (cur && !cur.deleted) await saveActivity({ id: lid, deleted: true, updatedAt: now, by: S.myName || '' }); return; }
  const it = info.item;
  await saveActivity({ id: lid, createdAt: cur && cur.createdAt ? cur.createdAt : now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'supplement', med: it.med, dose: it.dose, contents: it.contents || [], product: it.product || '', units: it.units || '', title: '', notes: 'From the daily plan', sev: 0, src: 'parent', srcName: S.myName || 'Me', date: info.date, time: info.time, tod: todForTime(info.time) || 'Morning', fromPlan: info.planId });
}
const SOON_MIN = 30; // doses show in Now this many minutes before they're due
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
export function renderMedsCard() {
  renderIronCard();
  const box = $('#meds-card'); if (!box) return;
  setAttn('meds', false); S.medsSoon = false;
  if (isHelper() || cardHidden('meds')) { box.innerHTML = ''; return; }
  const t = today(); const plans = medPlans(); const active = Object.fromEntries(Object.entries(plans).filter(([, p]) => activeOn(p, t) && (!S.medView || p.kind === S.medView)));
  if (!Object.keys(active).length && !S.medView) { box.innerHTML = ''; return; }
  const doses = medDoses(); const rows = todayRows(active, doses.filter((d) => d.date === t), t, nowMin());
  const prn = Object.entries(active).filter(([, p]) => isPrn(p));
  const stat = [['taken', 'Taken'], ['late', 'Late'], ['missed', 'Missed']]; const openY = S.medView ? 0 : unticked(addDays(t, -1)).filter((r) => doses.some((d) => d.planId === r.id && d.date < t)).length; // only for ones already being ticked off
  const rowHTML = rows.map((r) => `<div class="med-row"><div class="med-name"><b>💊 ${esc(r.plan.name)}</b><small>${esc([r.plan.dose, fmtTime(r.slot)].filter(Boolean).join(' · '))}${r.overdue ? ` · due ${r.overdue >= 60 ? fmtDur(r.overdue) : `${r.overdue} min`} ago` : !r.status && hmMin(r.slot) - nowMin() > 0 && hmMin(r.slot) - nowMin() <= SOON_MIN ? ` · in ${hmMin(r.slot) - nowMin()} min` : ''}</small>${r.dose ? `<small>${r.status === 'missed' ? 'Missed' : r.status === 'late' ? 'Given late' : r.status === 'backup' ? `Gave backup${r.dose.backupName ? `: ${esc(r.dose.backupName)}` : ''}` : 'Taken'}${r.dose.takenAt ? ` at ${esc(fmtTime(r.dose.takenAt))}` : ''} · ${esc(r.dose.srcName || r.dose.by || '')}${r.status === 'missed' ? '' : `${r.dose.amount && r.dose.amount !== r.plan.dose ? ` · ${esc(r.dose.amount)}` : ''} <button type="button" class="linkish" data-dedit="${esc(r.dose.id)}">Change</button>`}</small>` : ''}</div>
    <div class="act-btns">${stat.map(([k, l]) => `<button type="button" class="chip" data-dose="${esc(r.id)}|${r.slot}|${k}" aria-pressed="${r.status === k}">${l}</button>`).join('')}${r.plan.backups.length ? `<button type="button" class="chip${r.plan.oos ? ' chip-hi' : ''}" data-bkp="${esc(r.id)}|${r.slot}" aria-pressed="${r.status === 'backup'}">Gave backup</button>` : ''}</div>${r.plan.oos ? `<small class="med-oos">Out of stock${r.plan.backups.length ? `, so the backup (${esc(r.plan.backups[0].med)}) is the one to give` : ''}.</small>` : ''}</div>`).join('');
  const prnHTML = prn.map(([id, p]) => {
    const st = prnStatus(p, doses.filter((d) => d.planId === id), Date.now());
    const line = st ? `last ${whenMs(st.last)} · ${prnNext(st)}${st.max24 ? ` · ${st.count} of ${st.max24} in 24 h` : ` · ${st.count} in 24 h`}` : 'as needed';
    return `<div class="med-row"><div class="med-name"><b>💊 ${esc(p.name)}</b><small>${esc([p.dose, line].filter(Boolean).join(' · '))}</small>${p.weightNote ? `<small>${esc(p.weightNote)}</small>` : ''}${p.supply != null && p.supply <= (p.lowAt || 0) ? `<small class="med-oos">Running low: ${p.supply} left${p.repeats != null ? `, ${p.repeats} repeat${p.repeats === 1 ? '' : 's'} on the script` : ''}</small>` : ''}</div><div class="act-btns"><button type="button" class="chip" data-prn="${esc(id)}">Give a dose</button></div></div>`;
  }).join('');
  const off = rows.filter((r) => r.status === 'missed').length; const late = rows.filter((r) => r.status === 'late').length;
  const goalHTML = Object.entries(active).map(([id, p]) => { const r = retestInfo(p, id, doses, t); return r ? `<p class="med-goal"><b>${esc(r.head)}</b> ${esc(r.line)}${r.tally ? ` <small>${esc(r.tally)}</small>` : ''}</p>` : ''; }).join('');
  const nextGoal = Object.entries(active).map(([id, p]) => retestInfo(p, id, doses, t)).filter((r) => r && r.days >= 0).sort((a, b) => a.days - b.days)[0];
  const given = rows.filter((r) => r.status === 'taken' || r.status === 'late').length;
  const msum = (rows.length ? `${given} of ${rows.length} given${off ? ` · ${off} missed` : ''}` : 'As needed only') + (nextGoal ? ` · ${nextGoal.short}` : '');
  box.innerHTML = foldCard('meds', S.medView === 'supplement' ? 'Supplements' : S.medView === 'medicine' ? 'Medicines' : 'Medicines and supplements', msum, `${openY ? `<p class="med-goal">${esc(openY === 1 ? 'A dose' : `${openY} doses`)} yesterday ${openY === 1 ? "wasn't" : "weren't"} ticked. <button type="button" class="linkish" data-act="med-yday">Fill in yesterday</button></p>` : ''}${!rowHTML && !prn.length ? `<p class="hint">No ${S.medView === 'supplement' ? 'supplements' : 'medicines'} in the plan yet. Add one with Manage the list.</p>` : ''}${rowHTML}${prnHTML}${goalHTML}
    ${off ? '<p class="hint">A dose was missed. Noting how the day goes helps show whether it made a difference.</p>' : late ? '<p class="hint">A dose was given late today.</p>' : ''}
    <div class="act-btns mt10"><button type="button" class="chip" data-act="med-effect">Note an effect</button>${S.medView ? `<button type="button" class="chip" data-act="one-off">Log a one-off ${S.medView === 'supplement' ? 'supplement' : 'dose'}</button>` : ''}<button type="button" class="chip" data-act="med-past">Past days</button><button type="button" class="chip" data-act="med-manage">Manage the list</button></div>`, rows.some((r) => (r.overdue && r.status !== 'taken' && r.status !== 'late') || (!r.status && hmMin(r.slot) - nowMin() >= 0 && hmMin(r.slot) - nowMin() <= SOON_MIN)), 'act-card');
  setAttn('meds', rows.some((r) => r.overdue && !['taken', 'late', 'missed'].includes(r.status)));
  S.medsSoon = rows.some((r) => !r.status && !r.overdue && hmMin(r.slot) - nowMin() >= 0 && hmMin(r.slot) - nowMin() <= SOON_MIN);
  box.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    const refresh = () => { renderMedsCard(); renderOutlook(); if (S.tab === 'insights') renderInsights(); };
    if (b.dataset.dose) { const [id, slot, st] = b.dataset.dose.split('|'); await setDose(id, today(), slot, st); refresh(); }
    else if (b.dataset.bkp) {
      const [id, slot] = b.dataset.bkp.split('|'); const p = medPlans()[id]; if (!p) return;
      if (p.backups.length === 1) { await setDose(id, today(), slot, 'backup', { backupIdx: 0 }); refresh(); toast(`Logged ${p.backups[0].med}`); return; }
      openSheet('Which backup?', `<div class="chips">${p.backups.map((x, i) => `<button type="button" class="chip" data-bki="${i}">${esc([x.med, x.dose].filter(Boolean).join(', '))}</button>`).join('')}</div>`, { onMount: (sb) => { sb.onclick = async (e2) => { const c = e2.target.closest('[data-bki]'); if (!c) return; closeSheet(); await setDose(id, today(), slot, 'backup', { backupIdx: +c.dataset.bki }); refresh(); toast(`Logged ${p.backups[+c.dataset.bki].med}`); }; } });
    }
    else if (b.dataset.prn) openPrnSheet(b.dataset.prn);
    else if (b.dataset.dedit) { const d = S.entries.get(b.dataset.dedit); if (d) openDoseEdit(d, true); }
    else if (b.dataset.act === 'med-yday' || b.dataset.act === 'med-past') openDoseDay(addDays(today(), -1));
    else if (b.dataset.act === 'one-off') openLogFor(S.medView === 'supplement' ? 'supplement' : 'medication');
    else if (b.dataset.act === 'med-effect') openEffectSheet();
    else if (b.dataset.act === 'med-manage') openMedManage();
  };
}
// One past day's planned doses, to tick off ones that were given but not logged, or correct them.
function unticked(date) { const all = medPlans(); return todayRows(all, medDoses().filter((d) => d.date === date), date, 0).filter((r) => !r.status); }
function openDoseDay(date) {
  const t = today(); if (date > t) return;
  const draw = () => {
    const rows = todayRows(medPlans(), medDoses().filter((d) => d.date === date), date, 0);
    return `<div class="dd-nav"><button type="button" class="chip" data-dd="prev">‹ Day before</button><b>${date === t ? 'Today' : date === addDays(t, -1) ? 'Yesterday' : esc(fmtDayShort(date))}</b><button type="button" class="chip" data-dd="next"${date >= t ? ' disabled' : ''}>Day after ›</button></div>
      ${rows.map((r) => `<div class="med-row"><div class="med-name"><b>${esc(r.plan.name)}</b><small>${esc([(r.dose && r.dose.amount) || r.plan.dose, fmtTime(r.slot)].filter(Boolean).join(' · '))}</small>${r.status && r.status !== 'missed' ? `<small>Given at ${esc(fmtTime(r.dose.takenAt || r.slot))} <button type="button" class="linkish" data-dd="edit|${esc(r.dose.id)}">Change</button></small>` : ''}</div><div class="act-btns">${[['taken', 'Given'], ['late', 'Late'], ['missed', 'Missed']].map(([k, l]) => `<button type="button" class="chip" data-dd="set|${esc(r.id)}|${r.slot}|${k}" aria-pressed="${r.status === k}">${l}</button>`).join('')}</div></div>`).join('') || '<p class="hint">No planned doses on this day.</p>'}
      <p class="hint">Given saves the planned time. Use Change if the time or amount was different. Tap the same button again to clear it.</p>`;
  };
  const refresh = () => { renderMedsCard(); renderOutlook(); renderToday(); if (S.tab === 'insights') renderInsights(); };
  openSheet('Planned doses', draw(), { onMount: (b) => {
    b.onclick = async (ev) => {
      const x = ev.target.closest('[data-dd]'); if (!x) return; const [k, id, slot, st] = x.dataset.dd.split('|');
      if (k === 'prev' || k === 'next') { const to = addDays(date, k === 'prev' ? -1 : 1); if (to > t) return; date = to; b.innerHTML = draw(); }
      else if (k === 'edit') { const d = S.entries.get(id); const day = date; if (d) openDoseEdit(d, true, () => openDoseDay(day)); }
      else if (k === 'set') { await setDose(id, date, slot, st); b.innerHTML = draw(); refresh(); }
    };
  } });
}
function openMedManage() {
  const plans = Object.entries(medPlans()).filter(([, p]) => !p.removed && (!S.medView || p.kind === S.medView)).sort((a, b) => a[1].name.localeCompare(b[1].name)); const t = today();
  openSheet('Medicines and supplements', `${plans.length ? `<div class="card kv-card">${plans.map(([id, p]) => `<div class="kv helper-row"><span><b>${esc(p.name)}</b><small>${esc([p.kind === 'supplement' ? 'Supplement' : '', p.oos ? 'Out of stock' : '', p.dose, p.times.length ? p.times.map(fmtTime).join(', ') : 'as needed', p.end && p.end < t ? `stopped ${fmtDayShort(p.end)}` : ''].filter(Boolean).join(' · '))}</small>${listedHTML(p.name)}</span><span class="mini-links"><button type="button" data-medit="${esc(id)}">Edit</button></span></div>`).join('')}</div>` : '<p class="hint">No medicines yet.</p>'}
    <button type="button" class="btn dark block mt10" data-act="med-add">Add a medicine or supplement</button>
    <p class="hint">Shared with everyone using this log. Little One records and shows patterns. It doesn't give advice about starting, stopping or changing a medicine. Talk to the prescriber about that.</p>`, {
    onMount: (b) => { b.onclick = (ev) => { const x = ev.target.closest('button'); if (!x) return; if (x.dataset.medit) openMedSheet(x.dataset.medit); else if (x.dataset.act === 'med-add') openMedSheet(null); }; },
  });
}
function listedHTML(name) {
  const m = listedFor(name); if (!m) return '';
  return `<details class="med-listed"><summary>Listed possible effects</summary><small>${esc(m.effects.join(', '))}. From ${m.url ? `<a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.source)}</a>` : esc(m.source)}. This is what the source lists, not a sign it is happening.${m.timing ? ` ${esc(m.timing)}` : ''}</small></details>`;
}
function openMedSheet(id) {
  const plans = medPlans(); const cur = id ? plans[id] : null; let days = cur ? cur.days.slice() : [];
  const timeInputs = [0, 1, 2, 3].map((i) => `<input class="input" type="time" id="mp-t${i}" aria-label="Time ${i + 1}" value="${esc(cur && cur.times[i] ? cur.times[i] : '')}">`).join('');
  let kind = cur ? cur.kind : (S.medView || 'medicine');
  let item = cur ? cur.item : null; let backups = cur ? cur.backups.slice() : [];
  const saved = [...savedItems('supplement'), ...savedItems('medication')].map((x) => cleanItem(x)).filter(Boolean);
  const itemLabel = (x) => [x.med, x.dose].filter(Boolean).join(', ') + (x.contents.length ? ` (${x.contents.map((c) => c.name).join(', ')})` : '');
  const drawBk = (b) => { const w = $('#mp-bklist', b); if (w) w.innerHTML = backups.length ? backups.map((x, i) => `<div class="kv"><span>${esc(itemLabel(x))}</span><button type="button" class="chip" data-bkdel="${i}">Remove</button></div>`).join('') : '<p class="hint">None yet.</p>'; };
  openSheet(cur ? `Edit ${cur.kind === 'supplement' ? 'supplement' : 'medicine'}` : 'Add a medicine or supplement', `
    <div class="field"><span class="label">Type</span><div class="chips">${[['medicine', 'Medicine'], ['supplement', 'Supplement']].map(([k, l]) => `<button type="button" class="chip" data-mkindp="${k}" aria-pressed="${kind === k}">${l}</button>`).join('')}</div></div>
    ${saved.length ? `<div class="field"><span class="label">Fill in from a saved item</span><div class="chips">${saved.map((x, i) => `<button type="button" class="chip" data-mpick="${i}" aria-pressed="${!!(item && item.med === x.med && item.dose === x.dose)}">${esc([x.med, x.dose].filter(Boolean).join(', '))}</button>`).join('')}</div><p class="hint">Uses the name, amount and what's in it from your log.</p></div>` : ''}
    <div class="field"><label class="label" for="mp-name">Name</label><input class="input" id="mp-name" maxlength="60" autocomplete="off" placeholder="e.g. Melatonin" value="${esc(cur ? cur.name : '')}"></div>
    <div class="field"><label class="label" for="mp-dose">Dose</label><input class="input" id="mp-dose" maxlength="60" autocomplete="off" placeholder="e.g. 2 mg" value="${esc(cur ? cur.dose : '')}"><p class="hint dose-hint" id="mp-dose-hint" aria-live="polite"></p></div>
    ${cur ? `<div class="field" id="mp-changewrap"><label class="label" for="mp-changed">If the dose changed, from</label><input class="input" type="date" id="mp-changed" max="${today()}" value="${today()}"><p class="hint">Used only when you change the dose above. The change is marked on your charts.</p></div>` : ''}
    ${ironOn() || (cur && (cur.ironMg > 0 || IRON_RE.test(cur.name))) ? `<div class="field"><label class="label" for="mp-iron">Iron in each dose (mg, optional)</label><input class="input" id="mp-iron" type="number" inputmode="decimal" min="0" max="500" step="0.1" value="${cur && cur.ironMg ? cur.ironMg : ''}" placeholder="e.g. 12"><p class="hint">Use the elemental iron on the label (for example 6 mg in each ml) times the ml in each dose. Your pharmacist can help. Used for the iron totals.</p></div>` : ''}
    <div class="field"><span class="label">Times each day</span><div class="row2 time-grid">${timeInputs}</div><p class="hint">Tap × to clear a time. Leave all blank for "as needed".</p></div>
    <div class="field"><span class="label">Days</span><div class="chips" data-mdays>${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="chip" data-mday="${d}" aria-pressed="${days.includes(d)}">${DAY_NAMES[d]}</button>`).join('')}</div><p class="hint">Leave all unselected for every day.</p></div>
    <div class="field"><span class="label">For as-needed medicines (optional)</span><div class="row2"><div><label class="label" for="mp-gap">Hours apart</label><input class="input" id="mp-gap" type="number" inputmode="decimal" min="0" max="48" step="0.5" value="${cur && cur.gapH ? cur.gapH : ''}" aria-label="Minimum hours between doses"></div><div><label class="label" for="mp-max">Most in 24 hours</label><input class="input" id="mp-max" type="number" inputmode="numeric" min="0" max="12" value="${cur && cur.max24 ? cur.max24 : ''}" aria-label="Most doses in 24 hours"></div></div><p class="hint">Copy these from the label or your doctor. The app only counts the time; it doesn't suggest a dose. Leave blank to just show the time since the last dose.</p></div>
    <div class="field"><label class="label" for="mp-wnote">Dose note from the doctor (optional)</label><input class="input" id="mp-wnote" maxlength="200" autocomplete="off" placeholder="e.g. 7.5 ml for 15 kg, checked by GP 1 Nov" value="${esc(cur ? cur.weightNote : '')}"></div>
    <div class="field"><span class="label">Supply (optional)</span><div class="row2 three"><div><label class="label" for="mp-supply">Doses left</label><input class="input" id="mp-supply" type="number" inputmode="numeric" min="0" value="${cur && cur.supply != null ? cur.supply : ''}" aria-label="Doses left"></div><div><label class="label" for="mp-low">Warn at</label><input class="input" id="mp-low" type="number" inputmode="numeric" min="0" value="${cur && cur.lowAt ? cur.lowAt : ''}" aria-label="Warn when this many are left"></div><div><label class="label" for="mp-rep">Repeats</label><input class="input" id="mp-rep" type="number" inputmode="numeric" min="0" value="${cur && cur.repeats != null ? cur.repeats : ''}" aria-label="Repeats left on the prescription"></div></div><p class="hint">Doses left goes down by one each time you mark it given.</p></div>
    <div class="field"><label class="label" for="mp-start">Started on</label><input class="input" type="date" id="mp-start" max="${today()}" value="${esc(cur ? cur.start : today())}"></div>
    <div class="field"><span class="label">Backup (optional)</span><p class="hint">Something to give instead if this one is too hard on the day or you've run out.</p><div id="mp-bklist"></div>
      ${saved.length ? `<div class="chips mt10">${saved.map((x, i) => `<button type="button" class="chip" data-bkadd="${i}">+ ${esc([x.med, x.dose].filter(Boolean).join(', '))}</button>`).join('')}</div>` : '<p class="hint">Log a supplement once and it can be picked here.</p>'}</div>
    <label class="check"><input type="checkbox" id="mp-oos"${cur && cur.oos ? ' checked' : ''}> Out of stock for now (the backup is suggested until you untick this)</label>
    <label class="check"><input type="checkbox" id="mp-carers"${cur && cur.carers ? ' checked' : ''}> Show carers this medicine and its times (family members you share the plan with)</label>
    <div class="field"><label class="label" for="mp-retest">Check or retest on (optional)</label><div class="row2"><input class="input" type="date" id="mp-retest" min="${today()}" value="${esc(cur ? cur.retest : '')}" aria-label="Retest date"><input class="input" id="mp-retestl" maxlength="40" autocomplete="off" placeholder="e.g. Iron retest" value="${esc(cur ? cur.retestLabel : '')}" aria-label="What it is for"></div><p class="hint">Shows a gentle countdown and a daily encouragement on the Medicines card.</p>${cur && cur.retest && cur.times.length ? '<button type="button" class="btn ghost block" data-act="mp-ics">Add a daily reminder to my calendar</button>' : ''}</div>
    <div class="field"><label class="label" for="mp-notes">Notes (optional)</label><input class="input" id="mp-notes" maxlength="200" autocomplete="off" placeholder="e.g. with food" value="${esc(cur ? cur.notes : '')}"></div>
    <div id="mp-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="mp-save">${cur ? 'Save changes' : 'Add'}</button>
    ${cur ? `${!cur.end ? '<button type="button" class="btn ghost block mt10" data-act="mp-stop">Stopped taking it</button>' : '<button type="button" class="btn ghost block mt10" data-act="mp-resume">Started again</button>'}<button type="button" class="btn danger block mt10" data-act="mp-del">Remove from the list</button>` : ''}`, {
    onMount: (b) => {
      const doseHint = () => { const h = $('#mp-dose-hint', b); if (h) h.textContent = item ? doseHintText($('#mp-dose', b).value, $('#mp-name', b).value || item.med, item.contents) : ''; };
      doseHint(); $('#mp-dose', b).addEventListener('input', doseHint); $('#mp-name', b).addEventListener('input', doseHint);
      drawBk(b);
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.mpick) { item = saved[+btn.dataset.mpick]; $('#mp-name', b).value = item.med; $('#mp-dose', b).value = item.dose; doseHint(); $$('[data-mpick]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); return; }
        if (btn.dataset.bkadd) { const x = saved[+btn.dataset.bkadd]; if (backups.length < 4 && !backups.some((y) => y.med === x.med && y.dose === x.dose)) backups.push(x); drawBk(b); return; }
        if (btn.dataset.bkdel) { backups.splice(+btn.dataset.bkdel, 1); drawBk(b); return; }
        if (btn.dataset.mkindp) { kind = btn.dataset.mkindp; $$('[data-mkindp]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); return; }
        if (btn.dataset.mday) { const d = +btn.dataset.mday; days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d]; btn.setAttribute('aria-pressed', String(days.includes(d))); return; }
        const all = medPlans(); const done = () => { closeSheet(); renderMedsCard(); renderOutlook(); openMedManage(); if (S.tab === 'insights') renderInsights(); };
        if (btn.dataset.act === 'mp-stop' && id) { all[id] = { ...all[id], end: today(), updatedAt: Date.now() }; await savePlans(all); done(); return; }
        if (btn.dataset.act === 'mp-resume' && id) { all[id] = { ...all[id], end: '', updatedAt: Date.now() }; await savePlans(all); done(); return; }
        if (btn.dataset.act === 'mp-del' && id) { all[id] = { ...all[id], removed: true, updatedAt: Date.now() }; await savePlans(all); done(); toast('Removed'); return; }
        if (btn.dataset.act === 'mp-ics' && cur) {
          const ics = reminderIcs(cur, today(), Sync.randomId(12));
          if (!ics) { toast('Add a retest date and a time first, then save.'); return; }
          const ok = await shareFile(new Blob([ics], { type: 'text/calendar' }), `${cur.name.replace(/[^\w]+/g, '-').slice(0, 30)}-reminder.ics`, 'text/calendar');
          if (ok) toast('Open the file to add it to your calendar.'); return;
        }
        if (btn.dataset.act !== 'mp-save') return;
        const name = $('#mp-name', b).value.trim(); const dose = $('#mp-dose', b).value.trim();
        if (!name) return showMsg($('#mp-msg', b), 'warn', 'Add the name.');
        const times = [0, 1, 2, 3].map((i) => $(`#mp-t${i}`, b).value).filter(Boolean);
        const start = $('#mp-start', b).value || today();
        if (item && item.med !== name) item = null;
        const next = { ...(cur || {}), kind, ironMg: $('#mp-iron', b) ? cleanIronMg($('#mp-iron', b).value) : (cur ? cur.ironMg || 0 : 0), item: item ? { ...item, dose: dose || item.dose } : null, backups, oos: $('#mp-oos', b).checked, gapH: +$('#mp-gap', b).value || 0, max24: +$('#mp-max', b).value || 0, weightNote: $('#mp-wnote', b).value.trim(), supply: $('#mp-supply', b).value === '' ? null : +$('#mp-supply', b).value, lowAt: +$('#mp-low', b).value || 0, repeats: $('#mp-rep', b).value === '' ? null : +$('#mp-rep', b).value, name, dose, times, days, notes: $('#mp-notes', b).value.trim(), start, carers: $('#mp-carers', b).checked, retest: $('#mp-retest', b).value || '', retestLabel: $('#mp-retestl', b).value.trim().slice(0, 40), end: cur ? cur.end : '', history: cur ? cur.history.slice() : [], removed: false, updatedAt: Date.now() };
        if (cur && dose && dose !== cur.dose) { const cd = $('#mp-changed', b).value || today(); next.history.push({ date: cd > today() ? today() : cd, dose }); }
        all[id || Sync.randomId(9)] = next; await savePlans(all); done(); toast(cur && dose !== cur.dose ? 'Saved. Dose change marked.' : 'Saved');
      };
    },
  });
}
function openEffectSheet() {
  const plans = Object.entries(medPlans()).filter(([, p]) => activeOn(p, today())); let pick = plans.length === 1 ? plans[0][0] : ''; let picked = [];
  openSheet('Note an effect', `
    <p class="hint intro">Anything you notice, so patterns can show up over time. It doesn't mean the medicine caused it.</p>
    <div class="field"><span class="label">What did you notice?</span><div class="chips" data-ef>${EFFECTS.map(([k, l]) => `<button type="button" class="chip" data-ef="${k}" aria-pressed="false">${l}</button>`).join('')}</div></div>
    ${plans.length > 1 ? `<div class="field"><span class="label">Which medicine, if you know</span><div class="chips">${plans.map(([id, p]) => `<button type="button" class="chip" data-ep="${esc(id)}" aria-pressed="false">${esc(p.name)}</button>`).join('')}</div></div>` : ''}
    <div class="field"><label class="label" for="ef-note">Note (optional)</label><input class="input" id="ef-note" maxlength="200" autocomplete="off"></div>
    <div id="ef-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="ef-save">Save</button>`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.ef) { picked = picked.includes(btn.dataset.ef) ? picked.filter((x) => x !== btn.dataset.ef) : [...picked, btn.dataset.ef]; btn.setAttribute('aria-pressed', String(picked.includes(btn.dataset.ef))); return; }
        if (btn.dataset.ep) { pick = pick === btn.dataset.ep ? '' : btn.dataset.ep; $$('[data-ep]', b).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ep === pick))); return; }
        if (btn.dataset.act !== 'ef-save') return;
        if (!picked.length) return showMsg($('#ef-msg', b), 'warn', 'Tap at least one.');
        const now = Date.now(); const plan = pick ? medPlans()[pick] : null;
        await saveActivity({ id: Sync.randomId(12), createdAt: now, updatedAt: now, by: S.myName || '', byDev: S.deviceId, cat: 'sidefx', date: today(), time: nowHHMM(), tod: currentTod(), effects: picked, planId: pick, planName: plan ? plan.name : '', title: '', notes: $('#ef-note', b).value.trim().slice(0, 200), sev: 0, src: 'parent', srcName: S.myName || 'Me' });
        const m = plan ? listedFor(plan.name) : null; const hit = m ? picked.filter((k) => m.keys.includes(k)) : [];
        closeSheet(); renderMedsCard(); if (S.tab === 'insights') renderInsights();
        toast(hit.length ? `Saved. ${labelOfEffect(hit[0])} is listed as a possible effect of ${plan.name} in its consumer information. Worth mentioning to the prescriber.` : 'Saved');
      };
    },
  });
}
const labelOfEffect = (k) => (EFFECTS.find((e) => e[0] === k) || [k, k])[1];
function medsInsightHTML() {
  if (isHelper()) return '';
  const plans = medPlans(); const live = Object.fromEntries(Object.entries(plans).filter(([, p]) => !p.removed)); if (!Object.keys(live).length) return '';
  const doses = medDoses(); const t = today(); const ratings = dayRatings(dayfeelEntries()); const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const ad = Object.values(adherence(live, doses, t, 14));
  const adHTML = ad.length ? `<ul class="me-tips">${ad.map((a) => `<li>${esc(a.name)}: ${a.taken} of ${a.due} doses logged as taken over the last 14 days${a.late ? ` (${a.late} late)` : ''}${a.missed ? `, ${a.missed} missed` : ''}${a.unlogged ? `, ${a.unlogged} not logged` : ''}.</li>`).join('')}</ul>` : '';
  const nights = sleepNights(live_all());
  const ba = beforeAfter(changePoints(live), ratings, nights, t).slice(-3);
  const baHTML = ba.map((r) => `<li>After you ${esc(r.label)} (${esc(fmtDayShort(r.date))}): their days were rated ${f1(r.afterRating)}, against ${f1(r.beforeRating)} in the weeks before (${r.afterN} and ${r.beforeN} rated days)${r.beforeSleep != null && Math.abs(r.afterSleep - r.beforeSleep) >= 30 ? `; sleep averaged ${fmtDur(Math.round(r.afterSleep))} compared with ${fmtDur(Math.round(r.beforeSleep))}` : ''}.</li>`).join('');
  const ml = missedLink(live, doses, ratings, t);
  const mlHTML = ml ? `<li>Days with every dose taken were rated ${f1(ml.allTaken)} on average, against ${f1(ml.offDays)} on days a dose was missed or late (${ml.allTakenN} and ${ml.offN} days).</li>` : '';
  const ec = effectCounts(sidefxEntries(), t, 30).slice(0, 4);
  const ecHTML = ec.length ? `<li>Noticed in the last 30 days: ${ec.map(([k, c]) => `${esc(labelOfEffect(k).toLowerCase())} (${c})`).join(', ')}.</li>` : '';
  return `<div class="card"><h3 class="card-title">Medicines</h3>${adHTML}${baHTML || mlHTML || ecHTML ? `<ul class="me-tips">${baHTML}${mlHTML}${ecHTML}</ul>` : ''}
    <p class="hint">These show what goes together, not what causes what. Many things change a child's days. If a pattern worries you, show it to the prescriber, and don't change a medicine on your own.</p></div>`;
}
const live_all = () => live();

// ---------------------------------------------------------------- people
function peopleSectionHTML() {
  if (isHelper()) return '';
  const list = peopleList(false);
  const known = new Set(list.map(([, x]) => x.name.toLowerCase())); known.add((S.myName || '').toLowerCase());
  const suggest = Object.values(S.members).map((m) => String(m.name || '').trim()).filter((n) => n && !known.has(n.toLowerCase()));
  return `<div class="set-section"><h3>People who help</h3>
    <p class="hint intro">Add your partner, carers and family here. Everyone sharing this log sees the same list, and can pick them under "who" when logging.</p>
    ${list.length ? `<div class="card kv-card">${list.map(([id, x]) => `<div class="kv helper-row"><span><b>${esc(x.name)}</b><small>${esc(PEOPLE_ROLE[x.role].label)}</small></span><span class="mini-links"><button type="button" data-ppl-edit="${esc(id)}">Edit</button></span></div>`).join('')}</div>` : '<p class="hint">No one added yet.</p>'}
    <div class="btn-stack">${suggest.slice(0, 2).map((n) => `<button type="button" class="btn ghost" data-act="ppl-add" data-name="${esc(n)}">Add ${esc(n)}</button>`).join('')}<button type="button" class="btn dark" data-act="ppl-add">Add a person</button></div></div>`;
}
function openPersonSheet(id, presetName, onDone) {
  const cur = id ? cleanPeople(S.profile.people)[id] : null; let role = cur ? cur.role : (presetName ? 'parent' : 'carer');
  openSheet(cur ? 'Edit person' : 'Add a person', `
    <div class="field"><label class="label" for="pp-name">Name</label><input class="input" id="pp-name" maxlength="40" autocomplete="off" value="${esc(cur ? cur.name : presetName)}"></div>
    <div class="field"><span class="label">Who are they?</span><div class="chips" data-roles>${PEOPLE_ROLES.map(([k, em, l]) => `<button type="button" class="chip" data-prole="${k}" aria-pressed="${role === k}"><span aria-hidden="true">${em}</span>${l}</button>`).join('')}</div></div>
    <div id="pp-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="pp-save">${cur ? 'Save changes' : 'Add'}</button>
    ${cur ? '<button type="button" class="btn danger block mt10" data-act="pp-remove">Remove from lists</button><p class="hint">Their past entries and time keep their name.</p>' : ''}`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.prole) { role = btn.dataset.prole; $$('[data-prole]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); return; }
        const all = cleanPeople(S.profile.people);
        if (btn.dataset.act === 'pp-remove' && id) { all[id] = { ...all[id], removed: true, updatedAt: Date.now() }; await savePeople(all); closeSheet(); if (onDone) onDone(); else openSettings(); toast('Removed'); }
        else if (btn.dataset.act === 'pp-save') {
          const name = $('#pp-name', b).value.trim().slice(0, 40);
          if (!name) return showMsg($('#pp-msg', b), 'warn', 'Add a name.');
          if (Object.entries(all).some(([k, x]) => k !== id && !x.removed && x.name.toLowerCase() === name.toLowerCase())) return showMsg($('#pp-msg', b), 'warn', 'Someone with that name is already on the list.');
          const pid = id || Sync.randomId(9); all[pid] = { name, role, removed: false, updatedAt: Date.now() };
          await savePeople(all); closeSheet(); if (onDone) onDone(); else openSettings(); refreshSourceChips($('#log-form')); toast('Saved');
        }
      };
    },
  });
}

// ---------------------------------------------------------------- family members
// Parents add family members (grandparents and so on) here. Each gets their own code for their own phone.
const childOr = (fallback) => S.profile.childName || fallback;
function familySectionHTML() {
  const f = S.profile.family;
  if (!f || !f.repo || !f.token) {
    return `<div class="set-section">
      <h3>Family members</h3>
      <p class="hint intro">Let grandparents and other family add entries from their own phones. They only ever see what they add. You and your partner see everything.</p>
      <div class="btn-stack"><button type="button" class="btn dark" data-act="fam-setup">Set up family members</button></div>
    </div>`;
  }
  const list = familyMembers(false).sort((a, b) => a[1].createdAt - b[1].createdAt);
  const err = S.famErr;
  const errText = !err ? '' : err.code === 'unreadable'
    ? `Some entries from ${familyMembers(true).filter(([id]) => err.ids.includes(id)).map(([, m]) => esc(m.name)).join(', ') || 'a family member'} couldn't be unlocked, so they were skipped. If this keeps happening, remove that person and add them again for a new code.`
    : esc(err.message || String(err));
  return `<div class="set-section">
    <h3>Family members</h3>
    ${err ? `<div class="notice ${err.code === 'offline' ? 'warn' : 'err'}">${errText}</div>` : ''}
    ${list.length ? `<div class="card kv-card">${list.map(([id, m]) => {
      const seen = S.famSeen[id];
      return `<div class="kv helper-row"><span><b>${esc(m.name)}</b><small>${seen && seen.at ? `Last synced ${esc(ago(seen.at))} · ${seen.n} entr${seen.n === 1 ? 'y' : 'ies'}` : 'Not joined yet'}</small><label class="check mini"><input type="checkbox" data-fam-plan="${esc(id)}"${m.plan ? ' checked' : ''}> Share the routine and plan with them</label></span>
        <span class="mini-links"><button type="button" data-fam-code="${esc(id)}">Code</button><button type="button" data-fam-remove="${esc(id)}">Remove</button></span></div>`;
    }).join('')}</div>` : '<p class="hint">No family members yet.</p>'}
    <div class="btn-stack"><button type="button" class="btn dark" data-act="fam-add">Add a family member</button><button type="button" class="btn ghost" data-act="fam-key">Update family storage key</button></div>
    <p class="hint">Their entries appear in your log with their name. Tick "Share the routine and plan" for someone you want to follow the routine, and they will see only the routines, days, appointments and medicines you have marked for carers. Family storage: ${esc(f.repo)}.</p>
  </div>`;
}

function suggestedFamilyRepo() {
  const owner = (S.sync && S.sync.repo ? S.sync.repo.split('/')[0] : '') || (location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '');
  return owner ? `${owner}/littleone-family` : '';
}

function openFamilySetup(update) {
  const f = S.profile.family;
  openSheet(update ? 'Update family storage key' : 'Set up family members', `
    <p class="hint intro">${update
      ? "Use this if the family storage key expired, or you made a new one to stop someone reaching the family storage. Afterwards, send each family member a new code: their old code carries the old key."
      : 'Family entries are kept in a second private storage, separate from your log. Family members get a key that can only reach that storage, so they can never reach your entries.'}</p>
    <ol class="steps">
      ${update ? '' : '<li>On GitHub, open <b>github.com/new</b>. Name it <b>littleone-family</b>, choose <b>Private</b>, and tap <b>Create repository</b>.</li>'}
      <li>Open <b>github.com/settings/personal-access-tokens/new</b>. Name it <b>Little One family</b> and set <b>Expiration</b> to <b>No expiration</b>.</li>
      <li>Under <b>Repository access</b>, choose <b>Only select repositories</b> and pick <b>littleone-family</b> only. Leave your main storage out.</li>
      <li>Under <b>Permissions</b>, add <b>Contents</b> and set it to <b>Read and write</b>. Tap <b>Generate token</b> and copy it.</li>
    </ol>
    <div class="field"><label class="label" for="fs-repo">Family storage (owner/name)</label><input class="input" id="fs-repo" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="yourname/littleone-family" value="${esc((f && f.repo) || suggestedFamilyRepo())}"></div>
    <div class="field"><label class="label" for="fs-token">Family storage key</label><input class="input" id="fs-token" type="password" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="github_pat_…"><p class="hint">Kept inside your locked log, so your partner's phone gets it too.</p></div>
    <div id="fs-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="fs-save">Check and save</button>`, {
    full: true,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('[data-act="fs-save"]'); if (!btn) return;
        const msg = $('#fs-msg', b);
        const repo = Sync.normaliseRepo($('#fs-repo', b).value); const token = $('#fs-token', b).value.trim();
        if (!repo) return showMsg(msg, 'warn', 'Enter the family storage as owner/name, for example yourname/littleone-family.');
        if (!token) return showMsg(msg, 'warn', 'Paste the family storage key.');
        if (token === S.sync.token) return showMsg(msg, 'warn', "That's the key for your main storage. Make a separate key that can only reach the family storage.");
        setBusy(btn, true, 'Checking…');
        try {
          await Sync.setupFamilyStorage(repo, token, S.sync.repo);
          const cur = cleanFamily(S.profile.family) || { members: {} };
          await saveFamily({ ...cur, repo, token, updatedAt: Date.now() });
          await kvDel('famState');
          closeSheet();
          if (update) { toast('Saved. Send each family member a new code from Settings.'); openSettings(); } else openAddHelper();
        } catch (e) { showMsg(msg, 'err', esc(e.message || String(e))); } finally { setBusy(btn, false); }
      };
    },
  });
}

function openAddHelper() {
  openSheet('Add a family member', `
    <p class="hint intro">Each family member gets their own code for their own phone. With it they can add entries and see only the ones they've added.</p>
    <div class="field"><label class="label" for="ah-name">Their name</label><input class="input" id="ah-name" maxlength="40" autocomplete="off" placeholder="e.g. Grandma, Nan or Uncle Tom"><p class="hint">Shown on everything they log.</p></div>
    <div id="ah-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="ah-make">Make their code</button>`, {
    full: true,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('[data-act="ah-make"]'); if (!btn) return;
        const name = $('#ah-name', b).value.trim();
        if (!name) return showMsg($('#ah-msg', b), 'warn', 'Add their name first.');
        const id = Sync.randomId(9); const now = Date.now();
        const cur = cleanFamily(S.profile.family);
        cur.members[id] = { name: name.slice(0, 40), key: Sync.newHelperKey(), createdAt: now, updatedAt: now, removed: false };
        await saveFamily(cur);
        openHelperCode(id, true);
      };
    },
  });
}

function openHelperCode(id, justMade) {
  const f = S.profile.family; const m = f && f.members[id]; if (!m || m.removed) return;
  const code = Sync.makeHelperInvite({ repo: f.repo, token: f.token, id, key: m.key, name: m.name, child: S.profile.childName, age: S.profile.nrvAge });
  const who = esc(m.name);
  openSheet(`${m.name}'s code`, `
    ${justMade ? `<div class="notice ok"><b>${who} is added.</b> Send them this code to finish.</div>` : ''}
    <ol class="steps">
      <li>On ${who}'s phone, open <b>${esc(siteUrl())}</b> in Safari and add Little One to the Home Screen.</li>
      <li>Open it from the Home Screen and tap <b>Join as family</b>.</li>
      <li>Paste the code below.</li>
    </ol>
    <div class="code-box" id="hc-code">${esc(code)}</div>
    <div class="btn-row"><button type="button" class="btn dark" data-act="hc-copy">Copy code</button><button type="button" class="btn ghost" data-act="hc-share">Share code</button></div>
    <p class="hint mt14">Send it privately. Anyone with this code can add entries as ${who} and see what ${who} has added, but nothing else. If it's shared by mistake, remove ${who} and add them again for a new code.</p>`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.act === 'hc-copy') {
          try { await navigator.clipboard.writeText(code); toast('Code copied'); } catch (e) { toast('Select the code and copy it'); }
        } else if (btn.dataset.act === 'hc-share') {
          if (navigator.share) { try { await navigator.share({ text: code }); } catch (e) { /* cancelled */ } } else { try { await navigator.clipboard.writeText(code); toast('Code copied'); } catch (e) { /* ignore */ } }
        }
      };
    },
  });
}

function openRemoveHelper(id) {
  const m = S.profile.family && S.profile.family.members[id]; if (!m) return;
  const who = esc(m.name);
  openSheet(`Remove ${m.name}?`, `
    <p>Entries ${who} has already added stay in your log. Anything new from ${who}'s phone won't be added.</p>
    <p class="hint">${who}'s phone can still reach the family storage until you make a new family storage key on GitHub, delete the old one, and update it here. You'd then send new codes to everyone you're keeping.</p>
    <div class="btn-row mt18"><button type="button" class="btn ghost" data-act="close-sheet">Keep ${who}</button><button type="button" class="btn danger" data-act="rm-confirm">Remove</button></div>`, {
    onMount: (b) => {
      b.onclick = async (ev) => {
        if (!ev.target.closest('[data-act="rm-confirm"]')) return;
        const cur = cleanFamily(S.profile.family);
        cur.members[id] = { ...cur.members[id], key: '', removed: true, updatedAt: Date.now() };
        await saveFamily(cur);
        toast(`${m.name} removed`); openSettings();
      };
    },
  });
}

// Family member phones.
function openHelperJoin(prefill = '') {
  openSheet('Join as family', `
    <p class="hint intro">Paste the code you were sent. You'll be able to add entries and look back at the ones you've added. What the parents log stays private to them.</p>
    <div class="field"><label class="label" for="hj-code">Family code</label><textarea class="textarea" id="hj-code" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Starts with LOF1-">${esc(prefill)}</textarea></div>
    <div id="hj-msg" hidden></div>
    <button type="button" class="btn primary block" data-act="hj-join">Join</button>`, {
    full: true,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('[data-act="hj-join"]'); if (!btn) return;
        const msg = $('#hj-msg', b); const code = $('#hj-code', b).value;
        if (Sync.inviteKind(code) === 'partner') return showMsg(msg, 'warn', "That's a partner invite, which also needs the family passphrase. If you're a parent, go back and choose Join my partner's log.");
        const inv = Sync.readHelperInvite(code);
        if (!inv) return showMsg(msg, 'warn', "That code doesn't look right. Copy the whole code, starting with LOF1-.");
        setBusy(btn, true, 'Joining…');
        try {
          await Sync.checkFamilyStorage(inv.repo, inv.token);
          await becomeHelper(inv);
          closeSheet(); showMain({ sync: false });
          const r = await runSync();
          toast(r && r.pulled ? `Welcome back, ${S.myName}. Your earlier entries are here.` : `You're set up as ${S.myName}. What you add is shared with ${childOr('the')}${S.profile.childName ? "'s" : ''} parents.`);
        } catch (e) { console.warn(e); showMsg(msg, 'err', esc(e.message || String(e))); } finally { setBusy(btn, false); }
      };
    },
  });
}
async function becomeHelper(inv) {
  const same = S.fam && S.fam.id === inv.id;
  S.role = 'helper'; await kvSet('role', 'helper');
  S.fam = { repo: inv.repo, token: inv.token, id: inv.id, keyRaw: inv.keyRaw }; await kvSet('fam', S.fam);
  if (!same) await kvDel('syncState'); await Board.resetSync();
  S.myName = inv.name || 'Family'; await kvSet('myName', S.myName);
  S.profile = { childName: inv.child, updatedAt: 0 };
  if (AGE_GROUPS[inv.age]) S.profile.nrvAge = inv.age;
  await kvSet('profile', S.profile);
  await kvSet('setupDone', true);
}

async function openHelperSettings() {
  let persisted = null;
  try { persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (e) { /* ignore */ }
  const err = S.syncError && S.syncStatus !== 'ok' ? S.syncError : null;
  const child = esc(childOr('the child'));
  openSheet('Settings', `
    <div class="set-section">
      <h3>You</h3>
      ${err ? `<div class="notice ${err.code === 'offline' ? 'warn' : 'err'}">${esc(err.message)}</div>` : ''}
      <div class="card kv-card">
        <div class="kv"><span>Logging as</span><span>${esc(S.myName || 'Family')}</span></div>
        <div class="kv"><span>For</span><span>${child}</span></div>
        <div class="kv"><span>Last synced</span><span>${esc(ago(S.lastSyncAt))}</span></div>
      </div>
      <div class="btn-stack"><button type="button" class="btn dark" data-act="hs-sync">Sync now</button><button type="button" class="btn ghost" data-act="hs-code">Use a new code</button></div>
    </div>
    <div class="set-section">
      <h3>Privacy</h3>
      <ul class="steps">
        <li>You can see the entries you add. ${child === 'the child' ? 'The parents' : `${child}'s parents`} can see them too.</li>
        <li>What the parents or other family log stays private to them. This phone can't unlock it.</li>
        <li>Your entries are locked on this phone before they're stored, with a key only your code carries.</li>
        <li>The app can only talk to GitHub. No analytics, ads or tracking.</li>
      </ul>
      <div class="kv"><span>Storage on this phone</span><span>${persisted === true ? 'Kept permanently' : persisted === false ? 'May be cleared if space runs low' : 'Unknown'}</span></div>
      <div class="kv"><span>Your entries</span><span>${live().length}</span></div>
      <button type="button" class="kv kv-btn" data-act="updates"><span>Version ${APP_VERSION}</span><span>Updates ›</span></button>
    </div>`, {
    full: true,
    onMount: (b) => {
      b.onclick = async (ev) => {
        const btn = ev.target.closest('button'); if (!btn) return;
        if (btn.dataset.act === 'hs-sync') { setBusy(btn, true, 'Syncing…'); const r = await runSync(); setBusy(btn, false); if (r) toast('Synced'); openHelperSettings(); }
        else if (btn.dataset.act === 'hs-code') openHelperJoin();
      };
    },
  });
}

// ---------------------------------------------------------------- new versions (service worker)
// A new version downloads in the background and then loads by itself, but only when nothing is open, half typed or being
// picked: as the app opens, or when you come back to it. Otherwise a bar offers it, on both Today and the Family board.
let swReg = null; let updateReady = false; let touched = false;
const canQuietlyReload = () => !$('#sheet-wrap').classList.contains('open') && !$('.tour') && S.tab !== 'log' && S.tab !== 'export' && !Board.busy()
  && !$$('main input, main textarea, #board input, #board textarea').some((e) => e.offsetParent && !/^(checkbox|radio|button)$/.test(e.type) && e.value !== e.defaultValue);
function loadNewVersion() { try { sessionStorage.setItem('lo-up', String(Date.now())); } catch { /* ignore */ } location.reload(); }
function justReloaded() { try { return Date.now() - (+sessionStorage.getItem('lo-up') || 0) < 20000; } catch { return true; } } // never reload in a loop
function settleUpdate() {
  if (!updateReady) return;
  if (!touched && !justReloaded() && canQuietlyReload()) { if (syncing) setTimeout(settleUpdate, 1500); else loadNewVersion(); return; }
  $$('.update-slot').forEach((slot) => {
    slot.innerHTML = '<div class="banner"><span>A new version of Little One is ready.</span><button type="button">Update</button></div>';
    $('button', slot).onclick = loadNewVersion;
  });
}
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker; let had = !!sw.controller;
  const ready = () => { if (had && !updateReady) { updateReady = true; settleUpdate(); } had = true; };
  ['pointerdown', 'keydown', 'input'].forEach((t) => document.addEventListener(t, () => { touched = true; }, { capture: true, passive: true }));
  sw.addEventListener('controllerchange', ready);
  sw.register('sw.js').then((reg) => {
    swReg = reg;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      touched = false; if (updateReady) settleUpdate(); else reg.update().catch(() => {});
    });
  }).catch((e) => console.warn('sw', e));
}
// Look for a new version now. Resolves to 'new' (it will load by itself), 'same' or 'offline'.
async function checkForUpdate() {
  if (updateReady) return 'new'; if (!swReg) return 'offline';
  try { await swReg.update(); } catch { return 'offline'; }
  return swReg.installing || swReg.waiting || updateReady ? 'new' : 'same';
}

// ---------------------------------------------------------------- refresh
// Check for a new version, sync with your partner, and bring the screen up to date (time, banner, cards).
let refreshing = false;
async function refreshApp() {
  if (refreshing) return; refreshing = true;
  const btn = $('#refresh-btn'); if (btn) btn.classList.add('spin');
  try {
    const update = (await checkForUpdate()) === 'new';
    let synced = false;
    if (syncOn()) synced = !!(await runSync());
    refreshFormClock(); renderDependent();
    if (update) { toast('Getting the new version…'); touched = false; settleUpdate(); }
    else toast(syncOn() ? (synced ? 'Refreshed and synced' : 'Refreshed. Sync didn\'t finish, check your connection.') : 'Refreshed');
  } finally { refreshing = false; if (btn) btn.classList.remove('spin'); }
}
// Pull down from the top of the screen to refresh.
function setupPullToRefresh() {
  let y0 = null; let pulled = 0; const ptr = $('#ptr');
  const reset = () => { y0 = null; pulled = 0; if (ptr) { ptr.classList.remove('show', 'ready'); } };
  document.addEventListener('touchstart', (ev) => { y0 = window.scrollY <= 0 && ev.touches.length === 1 && !$('#sheet-wrap').classList.contains('open') ? ev.touches[0].clientY : null; pulled = 0; }, { passive: true });
  document.addEventListener('touchmove', (ev) => {
    if (y0 == null) return; pulled = ev.touches[0].clientY - y0;
    if (window.scrollY > 0 || pulled < 12) { if (ptr) ptr.classList.remove('show', 'ready'); return; }
    if (ptr) { ptr.classList.add('show'); ptr.classList.toggle('ready', pulled > 90); ptr.textContent = pulled > 90 ? 'Release to refresh' : 'Pull to refresh'; }
  }, { passive: true });
  document.addEventListener('touchend', () => { const go = y0 != null && pulled > 90; reset(); if (go) refreshApp(); }, { passive: true });
  document.addEventListener('touchcancel', reset, { passive: true });
}

// ---------------------------------------------------------------- boot
async function init() {
  if (DEMO) {
    // The demo refills itself each day so its dates stay current. It has its own database; a real log is never touched.
    const seeded = await kvGet('demoSeeded'); const t = today();
    if (seeded !== t) { if (seeded) await clearDemo(); await seedDemo({ kvSet, putEntries, version: APP_VERSION }); }
    document.documentElement.classList.add('is-demo');
  } else { try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* ignore */ } }
  S.deviceId = await kvGet('deviceId');
  if (!S.deviceId) { S.deviceId = Sync.randomId(9); await kvSet('deviceId', S.deviceId); }
  S.myName = (await kvGet('myName')) || '';
  S.profile = (await kvGet('profile')) || { childName: '', updatedAt: 0 };
  S.sync = (await kvGet('sync')) || null;
  S.members = (await kvGet('members')) || {};
  S.hiddenItems = (await kvGet('hiddenItems')) || {};
  S.outlook = (await kvGet('outlook')) || {};
  S.role = (await kvGet('role')) === 'helper' ? 'helper' : 'parent';
  S.fam = (await kvGet('fam')) || null;
  S.plan = (await kvGet('plan')) || null;
  S.famSeen = (await kvGet('famSeen')) || {};
  S.care = cleanCare(await kvGet('care'));
  S.me = cleanMe(await kvGet('me'));
  S.careRun = cleanRun(await kvGet('careRun'));
  S.actRun = cleanActRun(await kvGet('actRun'));
  S.scrRun = cleanScrRun(await kvGet('scrRun'));
  const ss = await kvGet('syncState'); S.lastSyncAt = (ss && ss.lastSyncAt) || 0;
  (await getAllEntries()).forEach((e) => S.entries.set(e.id, e));

  registerSW();
  setupFolds();
  applyDisplay();
  watchPicks(document.body);
  if (displayCfg().icons !== 'emoji') watchIcons(document.body);
  document.addEventListener('click', (ev) => { if (ev.target.closest('[data-act="updates"]')) openUpdates(); else if (ev.target.closest('[data-act="food-set"]')) openFoodSettings(); else if (ev.target.closest('[data-act="school-set"]')) openSchoolSettings(); });
  pruneLunchPhotos();
  setTimeout(() => { whatsNewNote(); }, 1500);
  const lb = $('#log-back'); if (lb) lb.onclick = () => { S.fromTile = false; $('#log-form').classList.remove('from-tile'); switchTab('today'); };
  setInterval(() => { try { if (document.visibilityState === 'visible' && $('#app').dataset.screen === 'main' && S.tab === 'today') { renderRoutineCard(); renderApptCard(); if (S.sheetCard !== 'meds-card') renderMedsCard(); renderToday(); } } catch (e) { /* ignore */ } }, 60000);

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act;
    if (a === 'close-sheet') closeSheet();
    else if (a === 'start-new') openNewLog(true);
    else if (a === 'start-join') openJoin(true);
    else if (a === 'start-helper') openHelperJoin();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && $('#sheet-wrap').classList.contains('open')) closeSheet(); });
  $$('.tabbar [data-tab]').forEach((b) => { b.onclick = () => switchTab(b.dataset.tab); });
  watchTyping();
  const tb = $('.topbar'); if (tb && window.ResizeObserver) new ResizeObserver(() => { if (tb.offsetHeight) document.documentElement.style.setProperty('--top-h', `${tb.offsetHeight}px`); }).observe(tb);
  const ex = $('#open-export'); if (ex) ex.onclick = () => switchTab('export');
  $('#open-settings').onclick = openSettings;
  $('#fb-fab').onclick = openFeedback;
  setupPullToRefresh();
  $('#sync-pill').onclick = async () => {
    if (!syncOn()) { toast('Not synced. Set up sync in Settings, Sync and backup.'); return; }
    if (S.syncStatus === 'error') { openSettings(); return; }
    refreshApp();
  };
  let searchTimer = null;
  $('#search').oninput = (ev) => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { S.hist.q = ev.target.value; S.hist.limit = 60; renderHistory(); }, 150); };
  $('#install-skip').onclick = () => show('welcome');

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshFormClock(); });
  window.addEventListener('pageshow', refreshFormClock);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && syncOn() && Date.now() - S.lastSyncAt > 20000) runSync();
  });
  window.addEventListener('online', () => { if (syncOn()) runSync(); });
  setInterval(() => { if (document.visibilityState === 'visible' && syncOn() && !syncing && Date.now() - S.lastSyncAt > 60000) runSync(); }, 30000);

  await Board.init({ profile: () => S.profile, myName: () => S.myName, allowed: () => !isHelper(), device: () => S.deviceId, syncOn, syncError: () => S.syncError, cfg: () => S.sync, schedule: scheduleSync, toast, openSheet, closeSheet, shareFile, pdfHow: () => (iosApp() ? PDF_HOW : ''), openAppt: (id) => openApptSheet(id), look: applyDisplay });
  const setupWasDone = !!(await kvGet('setupDone')); settleSkin();
  if (setupWasDone) { showMain(); return; }
  show(isIOS() && !isStandalone() ? 'install' : 'welcome');
}

init().catch((e) => {
  console.error(e);
  document.body.innerHTML = `<div class="hero"><h1>Little One couldn't open</h1><p>${esc(e && e.message ? e.message : e)}</p><p>Close the app completely and open it again. Your entries are still stored on this phone.</p></div>`;
});
