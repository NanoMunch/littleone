// Builds the PDF report entirely on this phone, using the bundled jsPDF library (vendor/) and the
// app's own fonts. Nothing is uploaded.
import { toB64 } from './sync.js';

const PT = 0.352778; // millimetres per point
const W = 210; const H = 297; const ML = 18; const MR = 18; const MT = 18; const MB = 20;
const CW = W - ML - MR;
const C = {
  deep: [61, 43, 31], muted: [125, 98, 82], terra: [196, 113, 79], terraInk: [168, 90, 59],
  line: [234, 214, 194], warm: [245, 230, 211], sage: [95, 138, 100], gold: [181, 134, 31],
  alert: [191, 74, 73], sky: [93, 154, 182], lav: [127, 113, 176],
};
const TONE = { green: [[234, 243, 235], C.sage], yellow: [[251, 241, 220], C.gold], red: [[251, 232, 231], C.alert] };

let libPromise = null;
function loadLib() {
  if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  if (!libPromise) {
    libPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/jspdf.umd.min.js';
      s.onload = () => (window.jspdf && window.jspdf.jsPDF ? resolve(window.jspdf.jsPDF) : reject(new Error("The PDF tool didn't load. Try again.")));
      s.onerror = () => { libPromise = null; reject(new Error("Couldn't load the PDF tool. Open the app once while online, then try again.")); };
      document.head.appendChild(s);
    });
  }
  return libPromise;
}

async function fetchB64(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('font');
  return toB64(new Uint8Array(await r.arrayBuffer()));
}

// Keep to characters the bundled fonts can draw (Latin, punctuation, °, €). Emoji are dropped.
function clean(s) {
  return String(s ?? '')
    .replace(/\r\n?/g, '\n').replace(/\t/g, ' ')
    .replace(/[^\n -~ -ſ‐-‧‰-›€™←-↓−°]/g, '')
    .replace(/ {2,}/g, ' ')
    .trim();
}

function longDate(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function parse(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d).getTime(); }
function shortDate(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(',', '');
}

export async function buildPdf(data, h) {
  const JsPDF = await loadLib();
  const doc = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
  const F = { sans: 'helvetica', serif: 'times', bold: 'bold', italic: 'italic' };
  try {
    const [r, b, f, fi] = await Promise.all(['fonts/dmsans-400.ttf', 'fonts/dmsans-600.ttf', 'fonts/fraunces-400.ttf', 'fonts/fraunces-italic.ttf'].map(fetchB64));
    doc.addFileToVFS('dms-r.ttf', r); doc.addFont('dms-r.ttf', 'DMSans', 'normal');
    doc.addFileToVFS('dms-b.ttf', b); doc.addFont('dms-b.ttf', 'DMSans', 'bold');
    doc.addFileToVFS('fr-r.ttf', f); doc.addFont('fr-r.ttf', 'Fraunces', 'normal');
    doc.addFileToVFS('fr-i.ttf', fi); doc.addFont('fr-i.ttf', 'Fraunces', 'italic');
    F.sans = 'DMSans'; F.serif = 'Fraunces';
  } catch (e) { /* fall back to built-in PDF fonts */ }
  doc.setProperties({ title: 'Little One report', subject: 'Health and wellbeing log', creator: 'Little One' });

  let y = MT;
  const font = (fam, style, size, color) => { doc.setFont(F[fam] || fam, style); doc.setFontSize(size); doc.setTextColor(...color); };
  const lh = (size, f = 1.4) => size * PT * f;
  const newPage = () => { doc.addPage(); y = MT; };
  const ensure = (need) => { if (y + need > H - MB) { newPage(); return true; } return false; };
  const lines = (text, w) => doc.splitTextToSize(clean(text), w);
  const write = (text, x, w, fam, style, size, color, f = 1.4) => {
    font(fam, style, size, color);
    const L = lines(text, w); const step = lh(size, f);
    for (const ln of L) { if (ensure(step)) font(fam, style, size, color); doc.text(ln, x, y, { baseline: 'top' }); y += step; }
  };
  const h2 = (text) => {
    ensure(22);
    font('serif', 'normal', 16, C.deep); doc.text(clean(text), ML, y, { baseline: 'top' }); y += 9;
  };
  const h3 = (text, keep = 14) => {
    ensure(keep);
    font('sans', 'bold', 10, C.deep); doc.text(clean(text), ML, y, { baseline: 'top' }); y += 6;
  };

  // ---------- header ----------
  try { const ic = await fetchB64('icons/icon-192.png'); doc.addImage(`data:image/png;base64,${ic}`, 'PNG', W - MR - 13, MT - 3, 13, 13); } catch (e) { /* no icon */ }
  font('sans', 'bold', 10, C.terra); doc.text('Little One', ML, y, { baseline: 'top' }); y += 7;
  font('serif', 'normal', 24, C.deep); doc.text(clean(data.single && data.singleLabel ? `${data.singleLabel} report` : 'Health and wellbeing report'), ML, y, { baseline: 'top' }); y += 11.5;
  if (clean(data.child)) { font('serif', 'italic', 13, C.muted); doc.text(clean(`For ${data.child}`), ML, y, { baseline: 'top' }); y += 8; }
  y += 1;
  const metaRows = [
    ...(data.purpose ? [['Prepared for', data.purpose]] : []),
    ['Period', data.period],
    ...(data.areas === 'None' ? [] : [['Areas', data.areas]]),
    ...(data.sources !== 'Everyone' ? [['Seen or reported by', data.sources]] : []),
    ...(data.levels !== 'All levels' ? [['Concern level', data.levels]] : []),
    ['Prepared', `${shortDate(data.created)}${data.author ? ` by ${data.author}` : ''}`],
  ];
  for (const [k, v] of metaRows) {
    font('sans', 'normal', 9, C.deep);
    const L = lines(v, CW - 40); const step = lh(9, 1.45);
    ensure(L.length * step);
    font('sans', 'bold', 9, C.muted); doc.text(k, ML, y, { baseline: 'top' });
    font('sans', 'normal', 9, C.deep); L.forEach((ln, i) => doc.text(ln, ML + 40, y + i * step, { baseline: 'top' }));
    y += L.length * step + 0.8;
  }
  y += 3; doc.setDrawColor(...C.line); doc.setLineWidth(0.3); doc.line(ML, y, W - MR, y); y += 8;

  // ---------- summary ----------
  const st = data.stats;
  if (data.opts.summary && !data.single && (data.sleepSrc || data.entries).length) {
    h2('Summary');
    const bw = (CW - 8) / 3; const bh = 19;
    [[st.total, 'Entries'], [st.days, 'Days with entries'], [st.high, 'High concern']].forEach(([n, label], i) => {
      const x = ML + i * (bw + 4);
      doc.setFillColor(...C.warm); doc.roundedRect(x, y, bw, bh, 2.5, 2.5, 'F');
      font('serif', 'normal', 19, C.terraInk); doc.text(String(n), x + 5, y + 3, { baseline: 'top' });
      font('sans', 'normal', 8, C.muted); doc.text(label, x + 5, y + 12.5, { baseline: 'top' });
    });
    y += bh + 4;
    if (data.badge) {
      const [bg, fg] = TONE[data.badge.tone] || TONE.green;
      font('sans', 'bold', 9, fg);
      const L = lines(data.badge.text, CW - 8); const bhh = L.length * lh(9) + 5;
      doc.setFillColor(...bg); doc.roundedRect(ML, y, CW, bhh, 2.5, 2.5, 'F');
      L.forEach((ln, i) => doc.text(ln, ML + 4, y + 2.6 + i * lh(9), { baseline: 'top' }));
      y += bhh + 7;
    }

    h3('Patterns noticed');
    for (const p of st.patterns) {
      const text = p.text.replace(/\*\*/g, '');
      font('sans', 'normal', 9.5, C.deep);
      const L = lines(text, CW - 5); const step = lh(9.5, 1.45);
      ensure(L.length * step + 1.5);
      doc.setFillColor(...C.terra); doc.circle(ML + 1.2, y + 1.9, 0.75, 'F');
      L.forEach((ln, i) => doc.text(ln, ML + 5, y + i * step, { baseline: 'top' }));
      y += L.length * step + 1.6;
    }
    y += 5;

    const bars = (title, rows, color) => {
      if (!rows.length) return;
      const max = Math.max(...rows.map((r) => r[1]));
      ensure(8 + rows.length * 6.2);
      h3(title, 8 + rows.length * 6.2);
      for (const [label, n] of rows) {
        font('sans', 'normal', 9, C.muted); doc.text(clean(label), ML, y, { baseline: 'top' });
        const tx = ML + 42; const tw = CW - 42 - 12;
        doc.setFillColor(...C.warm); doc.roundedRect(tx, y + 0.8, tw, 2.8, 1.4, 1.4, 'F');
        doc.setFillColor(...color); doc.roundedRect(tx, y + 0.8, Math.max(2.8, (n / max) * tw), 2.8, 1.4, 1.4, 'F');
        font('sans', 'normal', 9, C.deep); doc.text(String(n), W - MR, y, { baseline: 'top', align: 'right' });
        y += 6.2;
      }
      y += 5;
    };
    const catOrder = Object.keys(h.CAT);
    bars('By area', Object.entries(st.byCat).sort((a, b) => b[1] - a[1] || catOrder.indexOf(a[0]) - catOrder.indexOf(b[0])).map(([k, n]) => [(h.CAT[k] || h.CAT.other).label, n]), C.terra);
    bars('Time of day', ['Morning', 'Midday', 'Afternoon', 'Evening', 'Night', 'Overnight'].filter((t) => st.byTod[t]).map((t) => [t, st.byTod[t]]), C.sky);
    bars('Who saw it', Object.keys(h.SRC).filter((k) => st.bySrc[k]).map((k) => [h.SRC[k].label, st.bySrc[k]]), C.lav);
    write("These are simple counts worked out from the log. They can help conversations with a GP, teacher or specialist, but they aren't a diagnosis.", ML, CW, 'serif', 'italic', 9, C.muted, 1.45);
    y += 8;
  }

  // ---------- charts ----------
  const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
  const roll = (vals, k = 7) => vals.map((_, i) => { const w = vals.slice(Math.max(0, i - k + 1), i + 1).filter((v) => v != null); return w.length >= Math.min(3, i + 1) ? w.reduce((s, v) => s + v, 0) / w.length : null; });
  const clk = (m) => h.fmtTime(`${String(Math.floor((((Math.round(m) % 1440) + 1440) % 1440) / 60)).padStart(2, '0')}:${String((((Math.round(m) % 1440) + 1440) % 1440) % 60).padStart(2, '0')}`);
  const chart = ({ vals, kind, line, band, ymin, ymax, step, tfmt, dates, height = 38, colour = C.lav }) => {
    const n = vals.length; if (!n) return;
    ensure(height + 6);
    const x0 = ML + 14; const cw = CW - 14; const top = y + 2; const bot = y + height - 6;
    const py = (v) => top + (1 - (clampTo(v, ymin, ymax) - ymin) / (ymax - ymin)) * (bot - top);
    if (band) { const a = py(band[1]); const b = py(band[0]); if (b > a) { doc.setFillColor(234, 243, 235); doc.rect(x0, a, cw, b - a, 'F'); } }
    doc.setLineWidth(0.15); font('sans', 'normal', 7, C.muted);
    for (let t = ymin; t <= ymax + 0.001; t += step) { doc.setDrawColor(...C.line); doc.line(x0, py(t), x0 + cw, py(t)); doc.text(tfmt(t), x0 - 2, py(t), { baseline: 'middle', align: 'right' }); }
    const sw = cw / n;
    doc.setFillColor(...colour);
    if (kind === 'bar') { const bw = Math.max(0.5, Math.min(5, sw * 0.68)); vals.forEach((v, i) => { if (v == null) return; const yy = py(v); doc.rect(x0 + i * sw + (sw - bw) / 2, yy, bw, Math.max(0.2, bot - yy), 'F'); }); }
    else { const r = Math.min(0.95, Math.max(0.45, sw * 0.32)); vals.forEach((v, i) => { if (v != null) doc.circle(x0 + i * sw + sw / 2, py(v), r, 'F'); }); }
    if (line) { doc.setDrawColor(...C.terra); doc.setLineWidth(0.5); let prev = null; line.forEach((v, i) => { if (v == null) { prev = null; return; } const pt = [x0 + i * sw + sw / 2, py(v)]; if (prev) doc.line(prev[0], prev[1], pt[0], pt[1]); prev = pt; }); }
    doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(x0, bot, x0 + cw, bot);
    font('sans', 'normal', 7, C.muted);
    const marks = n === 1 ? [0] : n < 3 ? [0, n - 1] : [0, Math.floor((n - 1) / 2), n - 1];
    marks.forEach((i) => doc.text(shortDate(dates[i]), i === 0 ? x0 : i === n - 1 ? x0 + cw : x0 + i * sw + sw / 2, bot + 1.6, { baseline: 'top', align: i === 0 ? 'left' : i === n - 1 ? 'right' : 'center' }));
    y += height;
  };
  const caption = (t) => { write(t, ML, CW, 'serif', 'italic', 8.5, C.muted, 1.4); y += 4; };
  const tiles = (items) => {
    const gap = 3; const bw = (CW - gap * (items.length - 1)) / items.length; const bh = 17; ensure(bh + 4);
    items.forEach(([v, label], i) => { const x = ML + i * (bw + gap); doc.setFillColor(...C.warm); doc.roundedRect(x, y, bw, bh, 2.5, 2.5, 'F'); font('serif', 'normal', 14, C.terraInk); doc.text(clean(v), x + 4, y + 3, { baseline: 'top' }); font('sans', 'normal', 7.5, C.muted); doc.text(lines(label, bw - 6), x + 4, y + 10.6, { baseline: 'top' }); });
    y += bh + 5;
  };
  const bullets = (arr) => { for (const t of arr) { font('sans', 'normal', 9.5, C.deep); const L = lines(t, CW - 5); const st2 = lh(9.5, 1.45); ensure(L.length * st2 + 1.5); doc.setFillColor(...C.terra); doc.circle(ML + 1.2, y + 1.9, 0.75, 'F'); L.forEach((ln, k) => doc.text(ln, ML + 5, y + k * st2, { baseline: 'top' })); y += L.length * st2 + 1.4; } y += 3; };

  // ---------- sleep ----------
  const sa = data.opts.sleep ? data.sleepA : null;
  const nights = data.opts.sleep ? h.sleepNights(data.sleepSrc || data.entries) : [];
  if (sa) {
    const sm = sa.sm;
    h2('Sleep');
    tiles([[h.fmtDur(Math.round(sm.avg)), 'Average sleep a night'], [h.fmtTime(sm.bed), 'Usually asleep'], [h.fmtTime(sm.wake), 'Usually awake'], [`${sm.woke} of ${sm.n}`, 'Nights with a wake-up']]);
    write(`${sm.n} night${sm.n === 1 ? '' : 's'} logged with a bedtime and a wake-up. Time asleep leaves out time awake in the night${sm.woke && Math.round(sm.awake / sm.woke) > 0 ? ` (about ${Math.round(sm.awake / sm.woke)} min on nights they woke)` : ''}.`, ML, CW, 'sans', 'normal', 9.5, C.deep, 1.45);
    if (data.uwNote) write(data.uwNote, ML, CW, 'serif', 'italic', 9, C.muted, 1.45);
    if (data.guide) write(`Guideline: ${data.guide.text} (Australia's 24-Hour Movement Guidelines).`, ML, CW, 'serif', 'italic', 9, C.muted, 1.45);
    y += 4;
    if (sa.change) {
      h3('How it changed', 30);
      write(`The first ${sa.change.k} nights (${shortDate(sa.change.a.from)} to ${shortDate(sa.change.a.to)}) compared with the last ${sa.change.k} (${shortDate(sa.change.b.from)} to ${shortDate(sa.change.b.to)}):`, ML, CW, 'sans', 'normal', 9, C.muted, 1.45); y += 1.5;
      bullets(data.sleepChange || []);
    }
    const weekly = sa.pts.length > 120;
    const vals = weekly ? sa.weekRows.map((w) => w.mins) : sa.pts.map((q) => q.mins); const dates = weekly ? sa.weekRows.map((w) => w.week) : sa.pts.map((q) => q.date);
    const lo = Math.min(...vals, data.guide ? data.guide.lo : Infinity); const hi = Math.max(...vals, data.guide ? data.guide.hi : 0);
    const ymin = Math.max(0, Math.floor((lo - 45) / 60) * 60); const ymax = Math.ceil((hi + 20) / 60) * 60;
    h3(weekly ? 'Hours asleep, week by week' : 'Hours asleep each night', 50);
    chart({ vals, kind: 'bar', line: weekly ? null : roll(vals), band: data.guide ? [data.guide.lo, data.guide.hi] : null, ymin, ymax, step: ymax - ymin > 360 ? 120 : 60, tfmt: (t) => `${t / 60} h`, dates });
    caption(`${weekly ? 'Bars: average each week.' : 'Bars: each night. Orange line: average of the last 7 nights.'}${data.guide ? ' Shaded: guideline.' : ''}`);
    const timeChart = (title, key, cap) => {
      const v = weekly ? sa.weekRows.map((w) => w[key]) : sa.pts.map((q) => q[key]);
      const a = Math.floor((Math.min(...v) - 15) / 30) * 30; const b = Math.ceil((Math.max(...v) + 15) / 30) * 30;
      h3(title, 48);
      chart({ vals: v, kind: 'dot', line: weekly ? v : roll(v), ymin: a, ymax: Math.max(b, a + 60), step: b - a > 180 ? 60 : 30, tfmt: clk, dates, height: 34, colour: C.sky });
      caption(cap);
    };
    timeChart(weekly ? 'Bedtime, week by week' : 'Bedtime each night', 'bed', weekly ? 'Average time they fell asleep each week. Higher is later.' : 'Dots: when they fell asleep. Orange line: average of the last 7 nights. Higher is later.');
    timeChart(weekly ? 'Wake time, week by week' : 'Wake time each night', 'wake', weekly ? 'Average wake time each week. Higher is later.' : 'Dots: when they woke for the day. Orange line: average of the last 7 nights. Higher is later.');
    // week-by-week table
    h3('Week by week', 24);
    const wc = [ML, ML + 34, ML + 54, ML + 84, ML + 112, ML + 140];
    const whead = () => { font('sans', 'bold', 8, C.muted); ['Week of', 'Nights', 'Asleep', 'Usually asleep', 'Usually awake', 'Woke in the night'].forEach((t, i) => doc.text(t, wc[i], y, { baseline: 'top' })); y += 4.6; doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(ML, y - 0.8, W - MR, y - 0.8); };
    whead();
    for (const w of sa.weekRows) {
      if (ensure(5.4)) whead();
      font('sans', 'normal', 9, C.deep);
      doc.text(shortDate(w.week), wc[0], y, { baseline: 'top' }); doc.text(String(w.n), wc[1], y, { baseline: 'top' });
      font('sans', 'bold', 9, data.guide && w.mins < data.guide.lo ? C.alert : C.deep); doc.text(h.fmtDur(Math.round(w.mins)), wc[2], y, { baseline: 'top' });
      font('sans', 'normal', 9, C.deep); doc.text(clk(w.bed), wc[3], y, { baseline: 'top' }); doc.text(clk(w.wake), wc[4], y, { baseline: 'top' });
      doc.text(w.woke ? `${w.woke} night${w.woke === 1 ? '' : 's'}` : '-', wc[5], y, { baseline: 'top' });
      y += 5.4;
    }
    y += 6;
    if (data.opts.style === 'full' && nights.length) {
      h3('Each night', 24);
      if (data.guide) { write(`Nights shorter than ${h.fmtDur(data.guide.lo)} are shown in red.`, ML, CW, 'serif', 'italic', 8.5, C.muted, 1.4); y += 2; }
    const cols = [ML, ML + 46, ML + 76, ML + 106, ML + 140];
    ensure(12);
    font('sans', 'bold', 8, C.muted);
    ['Night of', 'Asleep', 'Woke', 'Time asleep', 'Night wakings'].forEach((t, i) => doc.text(t, cols[i], y, { baseline: 'top' }));
    y += 4.6; doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(ML, y - 0.8, W - MR, y - 0.8);
    for (const n of nights) {
      ensure(5.4);
      font('sans', 'normal', 9, C.deep);
      doc.text(shortDate(n.date), cols[0], y, { baseline: 'top' });
      doc.text(h.fmtTime(n.bed), cols[1], y, { baseline: 'top' });
      doc.text(h.fmtTime(n.wake), cols[2], y, { baseline: 'top' });
      font('sans', 'bold', 9, data.guide && n.mins < data.guide.lo ? C.alert : C.deep);
      doc.text(h.fmtDur(n.mins), cols[3], y, { baseline: 'top' });
      font('sans', 'normal', 9, C.deep);
      doc.text(n.wakings ? `${n.wakings}${n.awake ? ` (${Math.round(n.awake)} min)` : ''}` : '-', cols[4], y, { baseline: 'top' });
      y += 5.4;
    }
      y += 6;
    }
    y += 4;
  }

  const labBlock = (s) => {
    const cols = [ML, ML + 42, ML + 86, ML + 136];
    const pts = s.points; const numeric = pts.filter((p) => isFinite(p.num));
    const chartH = numeric.length >= 2 ? 36 : 0;
    const need = 8 + 6 + pts.length * 5.4 + chartH + 8;
    ensure(need <= H - MB - MT ? need : 30);
    font('sans', 'bold', 10.5, C.deep); doc.text(clean(`${s.name}${s.unit ? ` (${s.unit})` : ''}`), ML, y, { baseline: 'top' }); y += 6.5;
    font('sans', 'bold', 8, C.muted);
    ['Date', 'Result', 'Normal range', ''].forEach((t, i) => doc.text(t, cols[i], y, { baseline: 'top' }));
    y += 4.6; doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(ML, y - 0.8, W - MR, y - 0.8);
    for (const p of pts) {
      if (ensure(5.4)) { font('sans', 'bold', 8, C.muted); }
      font('sans', 'normal', 9, C.deep);
      doc.text(shortDate(p.date), cols[0], y, { baseline: 'top' });
      doc.text(clean(`${p.value} ${p.unit || ''}`), cols[1], y, { baseline: 'top' });
      doc.text(clean(h.labRange(p) || '-'), cols[2], y, { baseline: 'top' });
      if (p.flag) { font('sans', 'bold', 9, p.flag === 'ok' ? C.sage : C.alert); doc.text(p.flag === 'low' ? '↓ Low' : p.flag === 'high' ? '↑ High' : 'In range', cols[3], y, { baseline: 'top' }); }
      y += 5.4;
    }
    if (chartH) {
      y += 2; ensure(chartH);
      const cx0 = ML; const cw = CW - 16; const top = y + 4; const bot = y + chartH - 8;
      const lo = h.labNum(s.latest.low); const hi = h.labNum(s.latest.high);
      const { vmin, vmax, showLo, showHi } = h.labDomain(numeric.map((p) => p.num), lo, hi);
      const t0 = parse(numeric[0].date); const t1 = parse(numeric[numeric.length - 1].date);
      const px = (d) => (t1 === t0 ? cx0 + cw / 2 : cx0 + ((parse(d) - t0) / (t1 - t0)) * cw);
      const py = (v) => top + (1 - (v - vmin) / (vmax - vmin)) * (bot - top);
      const bandShown = (isFinite(lo) && (showLo || lo < vmin)) || (isFinite(hi) && (showHi || hi > vmax));
      if (bandShown && !(isFinite(lo) && lo > vmax) && !(isFinite(hi) && hi < vmin)) {
        const yt = isFinite(hi) && showHi ? py(hi) : top - 3; const yb = isFinite(lo) && showLo ? py(lo) : bot;
        doc.setFillColor(234, 243, 235); doc.rect(cx0, yt, cw, Math.max(0.5, yb - yt), 'F');
      }
      font('sans', 'normal', 7.5, C.muted);
      if (isFinite(hi)) { if (showHi) doc.text(clean(s.latest.high), cx0 + cw + 2, py(hi), { baseline: 'middle' }); else if (hi > vmax) doc.text(clean(`↑ ${s.latest.high}`), cx0 + cw + 2, top - 1, { baseline: 'middle' }); }
      if (isFinite(lo)) { if (showLo) doc.text(clean(s.latest.low), cx0 + cw + 2, py(lo), { baseline: 'middle' }); else if (lo < vmin) doc.text(clean(`↓ ${s.latest.low}`), cx0 + cw + 2, bot - 1, { baseline: 'middle' }); }
      doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(cx0, bot, cx0 + cw, bot);
      doc.setDrawColor(...C.terra); doc.setLineWidth(0.6);
      for (let i = 1; i < numeric.length; i++) doc.line(px(numeric[i - 1].date), py(numeric[i - 1].num), px(numeric[i].date), py(numeric[i].num));
      numeric.forEach((p) => {
        doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.5);
        doc.setFillColor(...(p.flag === 'low' || p.flag === 'high' ? C.alert : C.terra));
        doc.circle(px(p.date), py(p.num), 1.2, 'FD');
      });
      const last = numeric[numeric.length - 1];
      font('sans', 'bold', 8, C.deep); doc.text(clean(last.value), px(last.date) - 1.5, py(last.num) - 2.2, { align: 'right' });
      font('sans', 'normal', 7.5, C.muted);
      doc.text(shortDate(numeric[0].date), cx0, bot + 2, { baseline: 'top' });
      doc.text(shortDate(last.date), cx0 + cw, bot + 2, { baseline: 'top', align: 'right' });
      y += chartH;
    }
    y += 6;
  
  };

  // ---------- iron ----------
  const ia = data.ironA;
  if (ia && ia.days.length) {
    const s = ia.sum; const f1 = (v) => String(Math.round(v * 10) / 10); const FOOD = [217, 164, 65];
    h2('Iron');
    tiles([[`${f1(s.avg)} mg`, 'Average a day, all sources'], s.due ? [`${s.given} of ${s.due}`, 'Iron doses given'] : [`${f1(s.medAvg)} mg`, 'From medicines a day'], [ia.food ? `~${f1(s.foodAvg)} mg` : 'Not counted', 'From food a day (estimate)'], s.doses ? [`${s.withC} of ${s.doses}`, 'Doses with vitamin C'] : [String(s.n), 'Days counted']]);
    const planTxt = ia.plans.length ? ` Iron in each dose: ${ia.plans.map((x) => `${x.name}${x.dose ? ` (${x.dose})` : ''} ${x.mg == null ? 'not set' : `${f1(x.mg)} mg`}`).join('; ')}.` : '';
    write(`${s.n} day${s.n === 1 ? '' : 's'} from ${shortDate(ia.days[0].date)} to ${shortDate(ia.days[ia.days.length - 1].date)}: on average ${f1(s.medAvg)} mg from medicines and supplements${ia.food ? ` and about ${f1(s.foodAvg)} mg from food` : ''}.${planTxt}`, ML, CW, 'sans', 'normal', 9.5, C.deep, 1.45);
    write(`Reference: ${ia.refText}. That's for everyday eating. A dose prescribed for low iron is worked out by the doctor and is usually higher, on purpose.`, ML, CW, 'serif', 'italic', 9, C.muted, 1.45);
    y += 4;
    // Stacked bars: medicines and supplements, then food; dashed reference; dark line for the prescribed amount.
    const weekly = ia.days.length > 120;
    const rows = weekly ? s.weeks.map((w) => ({ date: w.week, a: w.medAvg, b: w.foodAvg, pr: null })) : ia.days.map((d) => ({ date: d.date, a: d.medMg, b: d.foodMg, pr: d.prescribed }));
    const hasPr = rows.some((r) => r.pr > 0);
    const hi = Math.max(ia.ref, ...rows.map((r) => r.a + r.b), ...rows.map((r) => r.pr || 0));
    const stepV = hi > 40 ? 10 : hi > 16 ? 5 : 2; const ymax = Math.ceil((hi * 1.08) / stepV) * stepV;
    h3(weekly ? 'Iron, week by week (average a day)' : 'Iron each day', 52);
    { const height = 42; ensure(height + 6); const x0 = ML + 12; const cw = CW - 12; const top = y + 2; const bot = y + height - 6; const n = rows.length; const sw = cw / n;
      const py = (v) => top + (1 - Math.min(v, ymax) / ymax) * (bot - top);
      doc.setLineWidth(0.15); font('sans', 'normal', 7, C.muted);
      for (let t = 0; t <= ymax + 0.001; t += stepV) { doc.setDrawColor(...C.line); doc.line(x0, py(t), x0 + cw, py(t)); doc.text(`${t}`, x0 - 2, py(t), { baseline: 'middle', align: 'right' }); }
      doc.text('mg', x0 - 2, top - 3, { baseline: 'middle', align: 'right' });
      const bw = Math.max(0.6, Math.min(5.5, sw * 0.7));
      rows.forEach((r, k) => { const xx = x0 + k * sw + (sw - bw) / 2; const ya = py(r.a); doc.setFillColor(...C.terra); if (r.a > 0) doc.rect(xx, ya, bw, bot - ya, 'F'); const yb = py(r.a + r.b); doc.setFillColor(...FOOD); if (r.b > 0) doc.rect(xx, yb, bw, ya - yb, 'F'); });
      if (hasPr) { doc.setDrawColor(...C.deep); doc.setLineWidth(0.45); let prev = null; rows.forEach((r, k) => { if (r.pr == null) { prev = null; return; } const pt = [x0 + k * sw, py(r.pr)]; const pt2 = [x0 + (k + 1) * sw, py(r.pr)]; if (prev && Math.abs(prev[1] - pt[1]) > 0.01) doc.line(prev[0], prev[1], pt[0], pt[1]); doc.line(pt[0], pt[1], pt2[0], pt2[1]); prev = pt2; }); }
      doc.setDrawColor(...C.deep); doc.setLineWidth(0.35); doc.setLineDashPattern([1.4, 1.1], 0); doc.line(x0, py(ia.ref), x0 + cw, py(ia.ref)); doc.setLineDashPattern([], 0);
      doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(x0, bot, x0 + cw, bot);
      font('sans', 'normal', 7, C.muted); const marks = n === 1 ? [0] : n < 3 ? [0, n - 1] : [0, Math.floor((n - 1) / 2), n - 1];
      marks.forEach((k) => doc.text(shortDate(rows[k].date), k === 0 ? x0 : k === n - 1 ? x0 + cw : x0 + k * sw + sw / 2, bot + 1.6, { baseline: 'top', align: k === 0 ? 'left' : k === n - 1 ? 'right' : 'center' }));
      y += height; }
    { ensure(6); const items = [[C.terra, 'Medicines and supplements'], [FOOD, 'Food (estimate)']]; let xx = ML; font('sans', 'normal', 8, C.muted);
      items.forEach(([c, t]) => { doc.setFillColor(...c); doc.rect(xx, y + 0.6, 3, 3, 'F'); doc.text(t, xx + 4.5, y, { baseline: 'top' }); xx += 9 + doc.getTextWidth(t); });
      doc.setDrawColor(...C.deep); doc.setLineWidth(0.35); doc.setLineDashPattern([1.4, 1.1], 0); doc.line(xx, y + 2, xx + 6, y + 2); doc.setLineDashPattern([], 0); doc.text('Reference', xx + 8, y, { baseline: 'top' }); xx += 14 + doc.getTextWidth('Reference');
      if (hasPr) { doc.setLineWidth(0.45); doc.line(xx, y + 2, xx + 6, y + 2); doc.text('Prescribed amount', xx + 8, y, { baseline: 'top' }); }
      y += 9; }
    // Where it came from
    if (s.sources.length) {
      h3('Where it came from', 30);
      const top = s.sources.slice(0, 7); const rest = s.sources.slice(7); if (rest.length) top.push({ kind: 'food', src: `${rest.length} other${rest.length === 1 ? '' : 's'}`, mg: rest.reduce((t, x) => t + x.mg, 0), pct: rest.reduce((t, x) => t + x.pct, 0) });
      const lw = 52; const bmax = CW - lw - 34; const mx = Math.max(...top.map((x) => x.mg), 0.001);
      for (const x of top) { ensure(6); font('sans', 'normal', 9, C.deep); doc.text(clean(x.src).slice(0, 30), ML, y, { baseline: 'top' }); doc.setFillColor(...(x.kind === 'med' ? C.terra : FOOD)); doc.roundedRect(ML + lw, y + 0.6, Math.max(0.8, (x.mg / mx) * bmax), 3.2, 1, 1, 'F'); font('sans', 'normal', 8.5, C.muted); doc.text(`${x.pct}%  ·  ${f1(x.mg)} mg`, ML + lw + Math.max(0.8, (x.mg / mx) * bmax) + 2.5, y + 0.2, { baseline: 'top' }); y += 5.6; }
      y += 4;
    }
    // Week by week
    if (s.weeks.length > 1) {
      h3('Week by week', 24);
      const wc = [ML, ML + 32, ML + 50, ML + 82, ML + 116, ML + 146];
      const whead = () => { font('sans', 'bold', 8, C.muted); ['Week of', 'Days', 'Average a day', 'Medicines', 'Food (about)', 'Doses given'].forEach((t, k) => doc.text(t, wc[k], y, { baseline: 'top' })); y += 4.6; doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(ML, y - 0.8, W - MR, y - 0.8); };
      whead();
      for (const w of s.weeks) { if (ensure(5.4)) whead(); font('sans', 'normal', 9, C.deep); doc.text(shortDate(w.week), wc[0], y, { baseline: 'top' }); doc.text(String(w.days), wc[1], y, { baseline: 'top' }); font('sans', 'bold', 9, C.deep); doc.text(`${f1(w.avg)} mg`, wc[2], y, { baseline: 'top' }); font('sans', 'normal', 9, C.deep); doc.text(`${f1(w.medAvg)} mg`, wc[3], y, { baseline: 'top' }); doc.text(ia.food ? `${f1(w.foodAvg)} mg` : '-', wc[4], y, { baseline: 'top' }); doc.text(w.due ? `${w.given} of ${w.due}` : '-', wc[5], y, { baseline: 'top' }); y += 5.4; }
      y += 6;
    }
    if (ia.labs.length) { h3('Iron blood tests', 40); write('Normal ranges are the ones entered from each report.', ML, CW, 'serif', 'italic', 9, C.muted, 1.45); y += 3; for (const ls of ia.labs) labBlock(ls); }
    const notes = [];
    if (s.missedDays.length) notes.push(`Doses not given or not ticked off on ${s.missedDays.length} day${s.missedDays.length === 1 ? '' : 's'}: ${s.missedDays.slice(0, 10).map(shortDate).join(', ')}${s.missedDays.length > 10 ? ` and ${s.missedDays.length - 10} more` : ''}.`);
    if (s.doses) notes.push(`Milk or dairy within 2 hours of an iron dose on ${s.milkDays.length} day${s.milkDays.length === 1 ? '' : 's'}. Iron medicine is best given 2 hours apart from milk.`);
    if (s.doses) notes.push(`${s.withC} of ${s.doses} doses were given within an hour of a vitamin C supplement or fruit, which helps iron be absorbed.`);
    if (ia.food) notes.push(`Food iron is an estimate from typical small child serves${s.unsure ? `; ${s.unsure} food${s.unsure === 1 ? '' : 's'} marked "not sure how much" counted as half a serve` : ''}. Only food logged in the app is counted.`);
    if (s.unknown) notes.push('Some iron doses have no amount per dose set, so they count as 0 mg in the totals.');
    if (notes.length) { h3('Good to know', 20); bullets(notes); }
    y += 4;
  }

  // ---------- other areas, as charts (Overview) ----------
  for (const ar of data.areaCharts || []) {
    ensure(62); h2(ar.label);
    write(ar.text, ML, CW, 'sans', 'normal', 9.5, C.deep, 1.45); y += 2;
    if (ar.chart) {
      const mx = Math.max(1, ...ar.counts); const top2 = mx <= 4 ? mx : Math.ceil(mx / 2) * 2;
      chart({ vals: ar.counts, kind: 'bar', ymin: 0, ymax: top2, step: top2 <= 4 ? 1 : top2 / 2, tfmt: (t) => String(Math.round(t)), dates: ar.weeks, height: 30, colour: C.terra });
      caption('Bars: entries each week, by the Monday the week starts.');
    } else y += 4;
    if (ar.notable && ar.notable.length) {
      h3('High concern', 14);
      for (const nb of ar.notable) {
        const L = lines(clean(nb.text), CW - 40); const st3 = lh(9.5, 1.42); ensure(L.length * st3 + 1.5);
        font('sans', 'bold', 9, C.alert); doc.text(clean(`${shortDate(nb.date)}${nb.time ? ` ${nb.time}` : ''}`), ML, y, { baseline: 'top' });
        font('sans', 'normal', 9.5, C.deep); L.forEach((ln, k) => doc.text(ln, ML + 40, y + k * st3, { baseline: 'top' }));
        y += L.length * st3 + 1.4;
      }
      y += 4;
    }
  }

  // ---------- more sections: sick days, medicines and supplements, eating, school and care, appointments ----------
  for (const sec of data.sections || []) {
    ensure(34); h2(sec.title);
    if (sec.intro) { write(sec.intro, ML, CW, 'sans', 'normal', 9.5, C.deep, 1.45); y += 2.5; }
    if (sec.table) {
      const ws = sec.table.w.map((f) => f * CW); const xs = ws.map((_, i) => ML + ws.slice(0, i).reduce((p, q) => p + q, 0));
      const head = () => { font('sans', 'bold', 8, C.muted); sec.table.head.forEach((t, i) => doc.text(clean(t), xs[i], y, { baseline: 'top' })); y += 4.6; doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(ML, y - 0.8, W - MR, y - 0.8); };
      ensure(14); head();
      const step = lh(9, 1.4);
      for (const row of sec.table.rows) {
        font('sans', 'normal', 9, C.deep);
        const cells = row.map((c, i) => lines(String(c == null ? '' : c), ws[i] - 3));
        const hgt = Math.max(1, ...cells.map((L) => L.length)) * step + 1.6;
        if (ensure(hgt)) head();
        cells.forEach((L, i) => { font('sans', i === 0 ? 'bold' : 'normal', 9, C.deep); L.forEach((ln, j) => doc.text(ln, xs[i], y + j * step, { baseline: 'top' })); });
        y += hgt;
      }
      y += 2;
    }
    if (sec.items && !(sec.long && data.opts.style !== 'full')) {
      const lw = 36; const step = lh(9.5, 1.42);
      for (const it of sec.items) {
        font('sans', 'normal', 9.5, C.deep); const L = lines(it.text, CW - lw);
        font('sans', 'bold', 9.5, C.deep); const LL = lines(it.lead || '', lw - 3);
        ensure(Math.min(Math.max(L.length, LL.length) * step + 1.6, 40));
        LL.forEach((ln, j) => doc.text(ln, ML, y + j * step, { baseline: 'top' }));
        font('sans', 'normal', 9.5, C.deep); let yy = y;
        for (const ln of L) { if (yy + step > H - MB) { newPage(); yy = y; font('sans', 'normal', 9.5, C.deep); } doc.text(ln, ML + lw, yy, { baseline: 'top' }); yy += step; }
        y = Math.max(yy, y + LL.length * step) + 1.8;
      }
    }
    if (sec.foot) { y += 1; write(sec.foot, ML, CW, 'serif', 'italic', 9, C.muted, 1.45); }
    y += 7;
  }

  // ---------- blood tests ----------
  const ironLabNames = new Set(((data.ironA && data.ironA.labs) || []).map((s) => s.name.toLowerCase()));
  const series = h.labSeries(data.labSrc || data.entries).filter((s) => !ironLabNames.has(s.name.toLowerCase()));
  if (data.opts.labs && series.length) {
    ensure(60);
    h2('Blood test results');
    write('Normal ranges are the ones entered from each report. Results outside them are marked.', ML, CW, 'serif', 'italic', 9, C.muted, 1.45);
    y += 4;
    const cols = [ML, ML + 42, ML + 86, ML + 136];
    for (const s of series) labBlock(s);
    y += 2;
  }

  // ---------- entries ----------
  const nothingElse = !(data.sections || []).length && !sa && !(data.areaCharts || []).length && !(ia && ia.days.length);
  if (data.entries.length || nothingElse) h2(data.entries.length < (data.sleepSrc || data.entries).length ? `Other log entries (${data.entries.length})` : `Log entries (${data.entries.length})`);
  const flaggedLab = (e) => Array.isArray(e.results) && e.results.some((r) => /low|high/.test(h.labFlag(r)));
  const sevColor = (e) => (e.cat === 'win' ? C.terra : e.cat === 'sleep' && !e.sev ? C.lav : !e.sev && !h.noConcern({ cat: e.cat, sev: 1 }) ? [232, 197, 168] : e.cat === 'bloodtest' ? (flaggedLab(e) ? C.alert : C.sage) : e.cat === 'supplement' ? C.sky : e.sev === 3 ? C.alert : e.sev === 2 ? C.gold : C.sage);
  const SLEEPK = ['bed', 'wake', 'waking'];
  const block = (e, showDate, showArea) => {
    const x0 = ML + 4.5; const w = CW - 4.5;
    const cat = h.CAT[e.cat] || h.CAT.other;
    const metaBits = [
      showDate ? shortDate(e.date) : '',
      e.cat === 'sleep' && SLEEPK.includes(e.sleep) ? '' : e.time ? h.fmtTime(e.time) : e.tod,
      showArea ? cat.label : '',
      h.noConcern(e) ? '' : `${h.SEV[e.sev] || 'Mild'} concern`,
      `Seen by ${h.srcLabel(e)}`,
      data.opts.by && e.by && e.by !== h.srcLabel(e) ? `Logged by ${e.by}` : '',
    ].filter(Boolean);
    const hl = h.headline(e, data.opts.notes);
    const extra = [];
    if (e.temp && hl.from !== 'temp') extra.push(`Temperature: ${h.fmtTemp(e.temp)}`);
    if (e.cat === 'growth' && hl.from !== 'growth' && h.growthText(e)) extra.push(h.growthText(e));
    if ((e.med || e.dose) && hl.from !== 'med') extra.push(`${h.ITEM_LABEL[e.cat] || 'Medicine'}: ${[e.med, e.dose].filter(Boolean).join(', ')}`);
    const parts = [];
    font('sans', 'bold', 10.5, C.deep); parts.push({ L: lines(hl.text, w), fam: 'sans', style: 'bold', size: 10.5, color: C.deep, step: lh(10.5, 1.35), gap: 0.6 });
    font('sans', 'normal', 8.5, C.muted); parts.push({ L: lines(metaBits.join('  ·  '), w), fam: 'sans', style: 'normal', size: 8.5, color: C.muted, step: lh(8.5, 1.45), gap: 0.8 });
    if (hl.from === 'sleep' && clean(e.title)) extra.unshift(e.title);
    if (e.cat === 'sleep' && e.sleep === 'waking' && e.awake) extra.push(`Awake ${e.awake} min`);
    if (h.contentsText(e)) extra.push(`Contains: ${h.contentsText(e)}`);
    if (extra.length) { font('sans', 'normal', 9, C.deep); parts.push({ L: lines(extra.join('     '), w), fam: 'sans', style: 'normal', size: 9, color: C.deep, step: lh(9, 1.45), gap: 0.6 }); }
    if (Array.isArray(e.results) && e.results.length) {
      font('sans', 'normal', 9, C.deep);
      const L = [];
      e.results.forEach((r) => { const f = h.labFlag(r); L.push(...lines(`${r.name}: ${r.value} ${r.unit || ''}${h.labRange(r) ? `   (normal ${h.labRange(r)})` : ''}${f === 'low' ? '   ↓ LOW' : f === 'high' ? '   ↑ HIGH' : ''}`, w)); });
      parts.push({ L, fam: 'sans', style: 'normal', size: 9, color: C.deep, step: lh(9, 1.45), gap: 0.6 });
    }
    if (data.opts.notes && clean(e.notes) && hl.from !== 'notes-all') {
      font('sans', 'normal', 9.5, C.deep);
      const L = []; clean(e.notes).split('\n').forEach((para) => { if (para.trim()) L.push(...lines(para, w)); else L.push(''); });
      parts.push({ L, fam: 'sans', style: 'normal', size: 9.5, color: C.deep, step: lh(9.5, 1.5), gap: 0, top: 0.8 });
    }
    const total = parts.reduce((s, p) => s + (p.top || 0) + p.L.length * p.step + p.gap, 0);
    if (total <= H - MB - MT) ensure(total); else ensure(parts[0].step * 3);
    let segTop = y;
    const stripe = (top, bottom) => { doc.setFillColor(...sevColor(e)); doc.rect(ML, top, 1.3, Math.max(1, bottom - top - 0.8), 'F'); };
    for (const p of parts) {
      y += p.top || 0;
      font(p.fam, p.style, p.size, p.color);
      for (const ln of p.L) {
        if (y + p.step > H - MB) { stripe(segTop, y); newPage(); segTop = y; font(p.fam, p.style, p.size, p.color); }
        if (ln) doc.text(ln, x0, y, { baseline: 'top' });
        y += p.step;
      }
      y += p.gap;
    }
    stripe(segTop, y);
    y += 5;
  };

  if (!data.entries.length) {
    if (nothingElse) write('No entries match the choices for this report.', ML, CW, 'serif', 'italic', 11, C.muted);
  } else if (data.opts.order === 'area') {
    for (const k of Object.keys(h.CAT)) {
      const group = data.entries.filter((e) => (h.CAT[e.cat] ? e.cat : 'other') === k);
      if (!group.length) continue;
      ensure(24);
      font('serif', 'normal', 13, C.terraInk); doc.text(`${h.CAT[k].label} (${group.length})`, ML, y, { baseline: 'top' }); y += 8;
      group.forEach((e) => block(e, true, false));
      y += 3;
    }
  } else {
    let last = '';
    for (const e of data.entries) {
      if (e.date !== last) {
        last = e.date;
        ensure(22);
        font('serif', 'italic', 11.5, C.muted); doc.text(longDate(e.date), ML, y, { baseline: 'top' }); y += 7;
      }
      block(e, false, true);
    }
  }

  // ---------- footer on every page ----------
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(ML, H - 13, W - MR, H - 13);
    font('sans', 'normal', 7.5, C.muted);
    doc.text('Private: contains health information about your child', ML, H - 11, { baseline: 'top' });
    doc.text(`Page ${i} of ${n}`, W - MR, H - 11, { baseline: 'top', align: 'right' });
  }
  return { blob: doc.output('blob'), pages: n };
}
