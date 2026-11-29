// A short guided tour: each step lights up one part of the screen with a note on what it's for.
// Runs by itself the first time the demo opens, and from Settings whenever someone wants it again.
const STEPS = [
  ['#head-title', 'Their day at a glance', 'The top shows whose day it is and the date. The dot beside it shows sync: green when your phones are in step. Tap it to refresh.'],
  ['#care-line', 'Where they are today', 'School, daycare or care for today, with times. Tap Not going or part day for sick days, holidays, appointments or a late start, and email or text the school from there.'],
  ['#prompt-card .prompt', 'Quick check-ins', 'In the morning this confirms last night’s sleep in one tap. From 6pm it wraps up the day: how it went, anything not ticked, the lunch box.'],
  ['#now-sec', 'Now', 'Only what needs you soon, one line each with its own button: a medicine due in the next half hour, tonight’s routine, a lunch box to pack or rate. It disappears when there’s nothing to do.'],
  ['#tiles', 'Log with one tap', 'Tap a tile, then tap what happened: it saves straight away, with Undo and Add detail. More has the rest, and you choose which tiles show in Settings.'],
  ['[data-tile="sleep"]', 'Sleep', 'Log when they went to sleep and woke up. The app works out how long they slept and later shows how sleep and good or hard days go together.'],
  ['[data-tile="ate"]', 'Eating', 'Add a meal or snack and roughly how much was eaten. It gives a rough picture of the day, never calories. Not logging never counts as not eating.'],
  ['[data-tile="unwell"]', 'Sick days', 'Mark an unwell day with what’s going on, track temperatures through the day, and see when the next dose of paracetamol can be given.'],
  ['[data-tile="meds"]', 'Medicines and supplements', 'Daily supplements and medicines with a tick for each dose, a backup if you run out, and reminders before a blood test or review.'],
  ['#breakdown-card', 'Day breakdown', 'Everything logged today in order, building as you go. Handy for handing over to a partner or carer.'],
  ['[data-tab="history"]', 'History', 'Everything logged, newest first, with search. Sick days, school days and lunch boxes show here too.'],
  ['[data-tab="insights"]', 'Insights', 'Patterns over weeks: sleep against how the day went, eating, screen time, supplements, school and care days. They get more useful the more you log.'],
  ['[data-tab="time"]', 'Me/Time', 'Just for you, never shared: a quick check-in on how you’re going, and your own care time.'],
  ['#open-export', 'Share a report', 'Make a summary or PDF for a GP, paediatrician or school, choosing what goes in it.'],
  ['#open-settings', 'Settings', 'Your child’s details, the look of the app, tiles, people and carers, school and care, backups. You can take this tour again from here.'],
];

let el = null; let cleanup = null;
function visible(t) { if (!t) return false; const r = t.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !t.closest('[hidden]'); }
export function startTour({ onEnd } = {}) {
  endTour();
  const steps = STEPS.filter(([sel]) => visible(document.querySelector(sel)));
  if (!steps.length) return;
  el = document.createElement('div'); el.className = 'tour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="tour-ring"></div><div class="tour-tip" aria-live="polite"><div class="tour-n"></div><h3 class="tour-h"></h3><p class="tour-p"></p><div class="tour-btns"><button type="button" class="chip" data-tour="skip">Skip</button><span></span><button type="button" class="chip" data-tour="back">Back</button><button type="button" class="btn primary sm" data-tour="next">Next</button></div></div>';
  document.body.appendChild(el);
  let i = 0;
  const show = () => {
    if (!el) return; const [sel, h, p] = steps[i]; const t = document.querySelector(sel); if (!t) return;
    t.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = t.getBoundingClientRect(); const pad = 6; const ring = el.querySelector('.tour-ring');
    ring.style.setProperty('--x', `${r.left - pad}px`); ring.style.setProperty('--y', `${r.top - pad}px`);
    ring.style.setProperty('--w', `${r.width + pad * 2}px`); ring.style.setProperty('--h', `${r.height + pad * 2}px`);
    const tip = el.querySelector('.tour-tip');
    el.querySelector('.tour-n').textContent = `${i + 1} of ${steps.length}`; el.querySelector('.tour-h').textContent = h; el.querySelector('.tour-p').textContent = p;
    // Put the note below or above the lit-up part, whichever has room, and always keep it on screen.
    const vh = window.innerHeight; const th = tip.offsetHeight || 200; const room = vh - r.bottom; const below = room >= th + 24 || room > r.top;
    const y = below ? Math.min(r.bottom + 14, vh - th - 12) : Math.max(12, r.top - 14 - th);
    tip.style.setProperty('--ty', `${Math.max(12, y)}px`);
    el.querySelector('[data-tour="back"]').hidden = i === 0;
    el.querySelector('[data-tour="next"]').textContent = i === steps.length - 1 ? 'Done' : 'Next';
    el.querySelector('[data-tour="next"]').focus({ preventScroll: true });
  };
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-tour]'); if (!b) return;
    if (b.dataset.tour === 'back' && i > 0) { i--; show(); return; }
    if (b.dataset.tour === 'next' && i < steps.length - 1) { i++; show(); return; }
    endTour(); window.scrollTo(0, 0); if (onEnd) onEnd();
  });
  el.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { endTour(); if (onEnd) onEnd(); } });
  const onResize = () => show(); window.addEventListener('resize', onResize); cleanup = () => window.removeEventListener('resize', onResize);
  show();
}
export function endTour() { if (cleanup) { cleanup(); cleanup = null; } if (el) { el.remove(); el = null; } }
