// The day ribbon: today from midnight to midnight, drawn from what's already logged. Pure functions, read only.
const W = 1440;
const min = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
const pc = (m) => `${(Math.max(0, Math.min(W, m)) / W * 100).toFixed(2)}%`;
const LANE = { eat: 'food', act: 'food', scr: 'sleep', rt: 'sleep', med: 'health', temp: 'health', sick: 'health', with: 'people' };

// rows: the day breakdown's rows ({ time, to, kind }). sleeps: [{ from, to }] in minutes of today. now: minutes of today.
export function ribbonParts(rows, sleeps, now) {
  const blocks = sleeps.filter((s) => s.to > s.from).map((s) => ({ from: s.from, to: s.to, lane: 'sleep' })); const points = [];
  for (const r of rows) {
    const a = min(r.time); if (a == null) continue; const b = min(r.to); const lane = r.lane || LANE[r.kind] || 'people';
    if (b != null && b > a) blocks.push({ from: a, to: b, lane }); else points.push({ at: a, lane, kind: r.kind });
  }
  return { blocks, points: points.sort((x, y) => x.at - y.at), now };
}
export function ribbonSVG({ blocks, points, now }) {
  const block = (b) => {
    const seg = (x, y, cls) => (y > x ? `<rect class="rb-block ${cls}" x="${pc(x)}" y="22" width="${pc(y - x)}" height="26" rx="3"/>` : '');
    return `<g class="tg-${b.lane}">${seg(b.from, Math.min(b.to, now), '')}${seg(Math.max(b.from, now), b.to, 'ahead')}</g>`;
  };
  const point = (p) => (p.lane === 'health'
    ? `<svg class="tg-health" x="${pc(p.at)}" y="35" overflow="visible"><rect class="rb-pt" x="-4" y="-9" width="8" height="18" rx="4"/></svg>`
    : `<circle class="rb-pt tg-${p.lane}" cx="${pc(p.at)}" cy="35" r="6"/>`);
  const day = now >= 360 && now < 1200;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map((d) => `<path d="M0-8.5V-11" transform="rotate(${d})"/>`).join('');
  const mark = day ? `<circle r="5.5"/><g class="rb-rays">${rays}</g>` : '<path d="M3.4 6.9A7.4 7.4 0 1 1 3.4-6.9 5.9 5.9 0 0 0 3.4 6.9Z"/>';
  const at = Math.max(18, Math.min(W - 18, now));
  return `<svg class="rb" width="100%" height="68" aria-hidden="true">
    <rect class="rb-rail" x="0" y="22" width="100%" height="26" rx="6"/><rect class="rb-past" x="0" y="22" width="${pc(now)}" height="26" rx="6"/>
    ${blocks.map(block).join('')}
    ${[360, 720, 1080].map((m) => `<line class="rb-tick" x1="${pc(m)}" x2="${pc(m)}" y1="48" y2="52"/>`).join('')}
    ${[[360, '6am'], [720, 'Noon'], [1080, '6pm']].map(([m, l]) => `<text x="${pc(m)}" y="64" text-anchor="middle">${l}</text>`).join('')}
    ${points.map(point).join('')}
    <svg x="${pc(at)}" y="9" overflow="visible" class="rb-now"><line x1="0" x2="0" y1="12" y2="39"/>${mark}</svg></svg>`;
}
