// Made-up family for the demo: a child called M (about six), three weeks of entries ending today.
// Everything is generated relative to today, so the demo always looks current. Names are kept neutral.
import { doseId } from './meds.js';
import { lunchId, attendId } from './food.js';

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const tod = (t) => { const h = +t.slice(0, 2); return h < 5 ? 'Overnight' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'; };

export async function seedDemo({ kvSet, putEntries, version }) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const now = new Date(); const T = ymd(now); const nowM = now.getHours() * 60 + now.getMinutes();
  const day = (n) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n); return d; };
  const D = (n) => ymd(day(n));
  const by = { by: 'Alex', byDev: 'demo0dev1', src: 'parent', srcName: 'Alex', notes: '', title: '', sev: 0 };
  let n = 0; const id = () => `demo${(n++).toString(36).padStart(6, '0')}`;
  const ms = (date, t) => { const [y, mo, d] = date.split('-').map(Number); return new Date(y, mo - 1, d, +t.slice(0, 2), +t.slice(3)).getTime(); };
  const out = []; const add = (e) => { const c = ms(e.date, e.time || '12:00'); out.push({ createdAt: c, updatedAt: c, ...by, ...e, tod: e.tod || tod(e.time || '12:00') }); };

  const VITD = 'ab12cd34ef'; const IRON = 'bc23de45f0'; const PARA = 'cd34ef5601';
  const school = { id: 'bay', name: 'Bayside Primary', type: 'school', days: [1, 2, 3, 4, 5], start: '08:50', end: '15:20', hols: 'open', pack: true,
    breaks: [{ id: 'mt', name: 'Recess' }, { id: 'lu', name: 'Lunch' }], contact: 'Room 4 teacher', email: '', phone: '' };
  const oshc = { id: 'osh', name: 'After school care', type: 'other', days: [2, 4], start: '15:20', end: '17:45', hols: 'open', pack: false, breaks: [] };
  const sickAgo = 10; // a short illness ten days ago

  const profile = {
    childName: 'M', childBirth: `${now.getFullYear() - 6}-${pad(((now.getMonth() + 2) % 12) + 1)}`, updatedAt: 1,
    food: { mode: 'simple', updatedAt: 1 },
    school: { on: true, places: [school, oshc], off: [], updatedAt: 1 },
    meds: {
      [VITD]: { name: 'Vitamin D drops', kind: 'supplement', dose: '1 drop', times: ['08:00'], days: [], start: D(-60), updatedAt: 1 },
      [IRON]: { name: 'Iron liquid', kind: 'supplement', dose: '5 ml', ironMg: 6, times: ['17:30'], days: [], start: D(-20), retest: D(18), retestLabel: 'Iron blood test', updatedAt: 1 },
      [PARA]: { name: 'Paracetamol (children’s)', kind: 'medicine', dose: 'As on the label for their weight', times: [], days: [], gapH: 4, max24: 4, start: D(-90), weightNote: 'Check the dose against their weight on the label.', updatedAt: 1 },
    },
    home: {
      routine: { variants: { a1b2c3d4: { name: 'School nights', days: [0, 1, 2, 3, 4], carers: true, updatedAt: 1, steps: [
        { id: 'aa11bb22', time: '18:30', text: 'Bath', note: 'Towels in the hall cupboard' }, { id: 'aa11bb23', time: '18:50', text: 'Pyjamas and teeth' },
        { id: 'aa11bb24', time: '19:00', text: 'Two stories', note: 'They choose one, you choose one' }, { id: 'aa11bb25', time: '19:20', text: 'Lights out, night light on' }] } }, overrides: {} },
      appts: {
        e1f2a3b4: { who: 'GP', what: 'Check-up and iron follow-up', place: 'Local medical centre', date: D(3), time: '10:30', len: 20, carers: false, remind: 'on', updatedAt: 1 },
        e1f2a3b5: { who: 'Dentist', what: 'Six-monthly check', place: 'Family dental', date: D(11), time: '15:45', len: 30, carers: true, remind: 'on', updatedAt: 1 },
      },
      days: {}, qa: {}, cfg: { carerDays: 7, updatedAt: 1 },
    },
  };

  add({ id: id(), cat: 'bloodtest', title: 'Iron studies', src: 'doctor', date: D(-41), time: '09:00', results: [{ name: 'Ferritin', value: '11', unit: 'µg/L', low: '15', high: '120' }, { name: 'Haemoglobin', value: '112', unit: 'g/L', low: '115', high: '145' }] });
  for (let i = 20; i >= 0; i--) {
    const d = D(-i); const dow = day(-i).getDay(); const isToday = i === 0; const schoolDay = dow >= 1 && dow <= 5 && i !== sickAgo && i !== sickAgo - 1;
    const sick = i === sickAgo || i === sickAgo - 1 || i === sickAgo + 1;
    // night before: bed the evening before, wake this morning
    const bed = 19 * 60 + 25 + Math.floor(rnd() * 40) + (dow === 6 || dow === 0 ? 25 : 0) + (sick ? 20 : 0);
    add({ id: id(), cat: 'sleep', sleep: 'bed', date: D(-i - 1), time: hm(bed) });
    if (sick || rnd() < 0.15) add({ id: id(), cat: 'sleep', sleep: 'waking', date: d, time: hm(60 + Math.floor(rnd() * 180)), awake: sick ? '30' : '10', tod: 'Overnight', notes: sick ? 'Hot and unsettled' : 'Bad dream, settled quickly' });
    const wake = 6 * 60 + 30 + Math.floor(rnd() * 40) + (dow === 6 || dow === 0 ? 30 : 0);
    if (!isToday) add({ id: id(), cat: 'sleep', sleep: 'wake', date: d, time: hm(wake) }); // today's wake is left for the morning 'Last night' card
    if (isToday) {
      if (nowM > 7 * 60 + 15) add({ id: id(), cat: 'eat', kind: 'meal', portion: 'most', foods: ['cereal', 'milk', 'fruit'], title: 'Porridge with banana', date: d, time: '07:15' });
      if (nowM > 8 * 60 + 5) add({ id: doseId(VITD, d, '08:00'), cat: 'meddose', planId: VITD, date: d, slot: '08:00', status: 'taken', takenAt: '08:05', time: '08:05' });
      continue;
    }
    // supplements: mostly given, the odd one missed
    add({ id: doseId(VITD, d, '08:00'), cat: 'meddose', planId: VITD, date: d, slot: '08:00', status: rnd() < 0.9 ? 'taken' : 'missed', takenAt: '08:05', time: '08:05' });
    const ir = rnd(); add({ id: doseId(IRON, d, '17:30'), cat: 'meddose', planId: IRON, date: d, slot: '17:30', status: ir < 0.75 ? 'taken' : ir < 0.88 ? 'late' : 'missed', takenAt: ir < 0.75 ? '17:35' : '18:40', time: '17:35' });
    // how the day went
    add({ id: id(), cat: 'dayfeel', rating: sick ? 1 : rnd() < 0.2 ? 1 : rnd() < 0.55 ? 2 : 3, date: d, time: '19:45', tod: 'Evening' });
    // meals
    add({ id: id(), cat: 'eat', kind: 'meal', portion: sick ? 'little' : pick(['most', 'all', 'most', 'half']), foods: pick([['cereal', 'milk'], ['bread', 'eggs'], ['yoghurt', 'fruit'], ['bread', 'fruit']]), title: pick(['Porridge', 'Toast and eggs', 'Yoghurt and berries', 'Toast with banana']), date: d, time: '07:15' });
    add({ id: id(), cat: 'eat', kind: 'meal', portion: sick ? 'little' : pick(['half', 'most', 'all', 'little']), foods: pick([['pasta', 'veg', 'cheese'], ['chicken', 'veg'], ['fish', 'veg'], ['redmeat', 'pasta', 'veg'], ['legumes', 'veg']]), title: pick(['Spaghetti bolognese', 'Chicken and veg', 'Fish and potato', 'Lentil soup', 'Mac and cheese']), date: d, time: '17:45' });
    if (!sick && rnd() < 0.6) add({ id: id(), cat: 'eat', kind: 'snack', portion: 'all', foods: ['fruit'], title: 'Apple slices', date: d, time: '15:40' });
    // school lunch boxes, rated when they came home
    if (schoolDay && i <= 12) {
      const mt = [{ name: 'Apple slices', where: 'Fruit bowl', eaten: pick(['100', '75', '100']) }, { name: 'Cheese and crackers', where: 'Fridge, top shelf', eaten: pick(['100', '50', '75']) }];
      const lu = [{ name: 'Ham and cheese sandwich', where: 'Make in the morning', eaten: pick(['50', '75', '100', '25']) }, { name: 'Carrot sticks', where: 'Fridge drawer', eaten: pick(['0', '25', '0', '50']) }, { name: 'Yoghurt pouch', where: 'Fridge door', eaten: '100' }];
      add({ id: lunchId(d, 'mt'), cat: 'lunch', breakId: 'mt', items: mt, rated: true, level: 'most', date: d, time: '' });
      add({ id: lunchId(d, 'lu'), cat: 'lunch', breakId: 'lu', items: lu, rated: true, level: 'some', date: d, time: '' });
    }
    // play, screens and people
    if (rnd() < 0.7) add({ id: id(), cat: 'activity', kind: pick(['outdoors', 'play', 'outdoors']), mins: pick([30, 45, 60, 90]), date: d, time: dow === 0 || dow === 6 ? '10:00' : '16:00', end: '' });
    if (rnd() < 0.75) add({ id: id(), cat: 'screen', kind: pick(['show', 'show', 'game', 'learn']), mins: pick([20, 30, 45, 60, 90]), date: d, time: '17:00', end: '' });
    if (dow === 3) add({ id: id(), cat: 'with', kind: 'pickup', who: 'Nan', date: d, time: '15:20', end: '17:30', mins: 0, notes: 'Park on the way home' });
    if (dow === 6 && rnd() < 0.8) add({ id: id(), cat: 'with', kind: 'one', who: 'Alex', date: d, time: '09:30', end: '10:30', mins: 0, notes: 'Bike riding' });
    if (dow === 0) add({ id: id(), cat: 'with', kind: 'stay', who: 'Grandad', date: d, time: '11:00', end: '15:00', mins: 0 });
    // moments
    if (rnd() < 0.22) add({ id: id(), cat: 'tantrum', date: d, time: pick(['07:45', '17:20', '18:40']), sev: pick([1, 2, 2, 3]), title: pick(['Getting ready for school', 'Screen time ending', 'Before dinner']), notes: pick(['Calmed down after a cuddle', 'Needed ten minutes on their own', 'Hungry, settled after a snack']) });
    if (rnd() < 0.35) add({ id: id(), cat: 'win', date: d, time: '18:00', title: pick(['Read a whole page out loud', 'Shared with their friend', 'Tried a new vegetable', 'Got dressed without reminders', 'Used words when upset']) });
    if (rnd() < 0.12) add({ id: id(), cat: 'behaviour', date: d, time: '16:30', sev: 2, title: 'Hard to leave the park', notes: 'Countdown warnings helped' });
    if (rnd() < 0.1) add({ id: id(), cat: 'emotion', date: d, time: '08:30', sev: 1, title: 'Worried about the swimming carnival' });
  }
  // lunch boxes: today's packed, and the list for the next school day ready for whoever packs it
  const isSch = (k) => { const w = day(k).getDay(); return w >= 1 && w <= 5; };
  const listMT = [{ name: 'Apple slices', where: 'Fruit bowl' }, { name: 'Cheese and crackers', where: 'Fridge, top shelf' }];
  const listLU = [{ name: 'Ham and cheese sandwich', where: 'Make in the morning' }, { name: 'Cucumber sticks', where: 'Fridge drawer' }, { name: 'Yoghurt pouch', where: 'Fridge door' }];
  if (isSch(0)) { add({ id: lunchId(T, 'mt'), cat: 'lunch', breakId: 'mt', items: listMT.map((x) => ({ ...x, done: true })), date: T, time: '' }); add({ id: lunchId(T, 'lu'), cat: 'lunch', breakId: 'lu', items: listLU.map((x) => ({ ...x, done: true })), date: T, time: '' }); }
  let nx = 1; while (!isSch(nx)) nx++;
  add({ id: lunchId(D(nx), 'mt'), cat: 'lunch', breakId: 'mt', items: [{ name: 'Mandarin', where: 'Fruit bowl' }, { name: 'Popcorn', where: 'Pantry, top shelf' }], listBy: 'Alex', date: D(nx), time: '' });
  add({ id: lunchId(D(nx), 'lu'), cat: 'lunch', breakId: 'lu', items: [{ name: 'Wrap with chicken and lettuce', where: 'Chicken in the fridge' }, { name: 'Cucumber sticks', where: 'Fridge drawer' }, { name: 'Banana bread', where: 'Freezer, defrost overnight' }], note: 'Water bottle is in the car', listBy: 'Alex', date: D(nx), time: '' });
  // the illness: a fever, temperatures, paracetamol, and a day off school
  const s0 = D(-sickAgo); const s1 = D(-sickAgo + 1);
  add({ id: `sick${s0.replace(/-/g, '')}`, cat: 'sickday', reasons: ['fever', 'cold'], date: s0, time: '' });
  add({ id: `sick${s1.replace(/-/g, '')}`, cat: 'sickday', reasons: ['cold'], date: s1, time: '' });
  [['07:10', '38.6'], ['11:20', '37.9'], ['15:30', '38.4'], ['19:10', '37.6']].forEach(([t, v]) => add({ id: id(), cat: 'temp', value: v, date: s0, time: t }));
  [['08:20', '37.4'], ['16:00', '37.0']].forEach(([t, v]) => add({ id: id(), cat: 'temp', value: v, date: s1, time: t }));
  ['07:15', '13:30', '19:15'].forEach((t) => add({ id: doseId(PARA, s0, t), cat: 'meddose', planId: PARA, date: s0, slot: t, status: 'taken', takenAt: t, reasons: ['fever'], time: t }));
  [[s0, -sickAgo], [s1, -sickAgo + 1]].forEach(([d, k]) => { if (day(k).getDay() % 6) add({ id: attendId(d, 'bay'), cat: 'attend', placeId: 'bay', status: 'absent', reason: 'unwell', note: 'Fever', date: d, time: '' }); });
  add({ id: id(), cat: 'health', date: s0, time: '07:15', sev: 2, title: 'Fever and runny nose', notes: 'Kept home, lots of fluids and rest' });

  await putEntries(out);
  await kvSet('profile', profile);
  await kvSet('myName', 'Alex'); await kvSet('role', 'parent'); await kvSet('setupDone', true);
  await kvSet('seenVersion', version); await kvSet('demoSeeded', T);
}
