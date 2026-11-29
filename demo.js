// Demo mode: open the app with ?demo to look around with a made-up family.
// The demo keeps everything apart from a real log: its own IndexedDB database and its own copies of the
// "lo-" settings in localStorage. Sync is never set up in the demo, so nothing leaves the phone.
export const DEMO = (() => { try { return new URLSearchParams(location.search).has('demo'); } catch { return false; } })();

if (DEMO) {
  // Every "lo-" key gets a "demo:" prefix, so changing tiles or the look in the demo doesn't touch the real app.
  const P = Storage.prototype; const wrap = (k) => (typeof k === 'string' && k.startsWith('lo-') ? `demo:${k}` : k);
  const g = P.getItem; const s = P.setItem; const r = P.removeItem;
  P.getItem = function (k) { return g.call(this, wrap(k)); };
  P.setItem = function (k, v) { return s.call(this, wrap(k), v); };
  P.removeItem = function (k) { return r.call(this, wrap(k)); };
}

// The "Start your own" request goes to a private relay address. It's put together here rather than written out,
// and it is never shown on screen.
const RELAY = ['puppets_maths.3z', 'icloud.com'];
export function startOwnLink() {
  const subject = 'Little One: please set me up';
  const body = "Hi,\n\nI've had a look at the Little One demo and I'd like to use it for my family.\n\nMy name:\nMy child's first name or initial (optional):\nAnything you should know:\n\nThanks!";
  return `mailto:${RELAY.join('@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
export const demoUrl = () => `${location.pathname}?demo`;
export const realUrl = () => location.pathname;
