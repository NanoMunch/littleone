// Phone notifications for the family board. Nothing readable leaves the phone.
//
// - Each message is locked on this phone for the one phone it's going to (RFC 8291), so nobody on the way can read it.
// - Browsers aren't allowed to hand a message straight to Apple or Google, so a small relay does only that. It can't read
//   messages and keeps nothing. One parent sets it up once, on their own free account, and it only answers to this family's key.
// - The relay's address, the family's signing key and each phone's notification address sync with the board, locked with the
//   family passphrase like everything else.
import { kvGet, kvSet } from './db.js';
import { toB64, fromB64 } from './sync.js';

const te = new TextEncoder();
const url64 = (b) => toB64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const un64 = (s) => { let t = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return fromB64(t); };
const join = (...l) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; l.forEach((x) => { o.set(x, i); i += x.length; }); return o; };
const P256 = (name) => ({ name, namedCurve: 'P-256' });

// The family's signing key. Apple and Google only accept messages signed with the key a phone signed up with.
export async function newKeys() {
  const k = await crypto.subtle.generateKey(P256('ECDSA'), true, ['sign', 'verify']);
  return { pub: url64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))), d: (await crypto.subtle.exportKey('jwk', k.privateKey)).d };
}
// A signed pass for one push service. It's kept and reused for hours, because Apple asks not to be sent a new one more than hourly.
export async function pass(r, aud) {
  const had = (await kvGet('boardPass')) || {}; const at = Math.floor(Date.now() / 1000); const h = had[aud]; if (h && h.pub === r.pub && h.exp - at > 3600 && h.exp - at < 43300) return h.t;
  const raw = un64(r.pub); const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: url64(raw.slice(1, 33)), y: url64(raw.slice(33)), d: r.d }, P256('ECDSA'), false, ['sign']);
  const exp = at + 43200; const body = [{ typ: 'JWT', alg: 'ES256' }, { aud, exp, sub: `${location.origin}/` }].map((x) => url64(te.encode(JSON.stringify(x)))).join('.');
  const t = `${body}.${url64(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(body))))}`;
  await kvSet('boardPass', { ...had, [aud]: { t, exp, pub: r.pub } }); return t;
}
// Lock a message for one phone. k and a are that phone's public key and shared secret. `fix` pins the random parts, for checking against the standard's own example.
export async function lock(text, k, a, fix) {
  const theirs = un64(k); const salt = fix ? fix.salt : crypto.getRandomValues(new Uint8Array(16)); const pair = fix ? fix.pair : await crypto.subtle.generateKey(P256('ECDH'), true, ['deriveBits']);
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, P256('ECDH'), false, []) }, pair.privateKey, 256));
  const grow = async (ikm, slt, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: slt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
  const ikm = await grow(shared, un64(a), join(te.encode('WebPush: info\0'), theirs, ours), 32);
  const key = await grow(ikm, salt, te.encode('Content-Encoding: aes128gcm\0'), 16); const iv = await grow(ikm, salt, te.encode('Content-Encoding: nonce\0'), 12);
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']), join(te.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), ours, box);
}
// Send one message to one phone. Gives back the push service's answer: 201 means it's on its way, 404 or 410 that the phone has stopped listening.
export async function post(r, phone, m) {
  let res; const headers = { 'x-key': r.key, 'x-to': phone.ep, 'x-auth': `vapid t=${await pass(r, new URL(phone.ep).origin)}, k=${r.pub}` };
  try { res = await fetch(r.url, { method: 'POST', body: await lock(JSON.stringify(m), phone.k, phone.a), headers, referrerPolicy: 'no-referrer', credentials: 'omit', cache: 'no-store', keepalive: document.visibilityState === 'hidden' }); } catch { return 0; }
  const t = await res.text(); return res.ok ? +t.slice(0, 3) || 0 : 1000 + res.status;
}
// Is this address the family's relay, and does it know the key?
export async function check(url, key) {
  let res; try { res = await fetch(url, { headers: { 'x-key': key }, referrerPolicy: 'no-referrer', credentials: 'omit', cache: 'no-store' }); } catch { return 'none'; }
  return res.ok && /^Little One/.test(await res.text()) ? 'ok' : res.status === 403 ? 'key' : 'none';
}
// What the parent pastes into their own relay. Everything it does is here.
export const relayCode = (key, site) => `// Little One: hands notifications on to Apple and Google.
// The messages arrive locked, so this can't read them, and it keeps nothing.
const KEY = '${key}';
const SITE = '${site}';
const PUSH = /(^|\\.)(push\\.apple\\.com|fcm\\.googleapis\\.com|jmt17\\.google\\.com|push\\.services\\.mozilla\\.com|notify\\.windows\\.com)$/;

export default {
  async fetch(req) {
    const headers = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'x-key, x-to, x-auth', 'Access-Control-Max-Age': '86400' };
    const say = (status, text) => new Response(text, { status, headers });
    if (req.method === 'OPTIONS') return say(200, '');
    if (req.headers.get('x-key') !== KEY) return say(403, 'Wrong key');
    if (req.method !== 'POST') return say(200, 'Little One relay is working');
    let to;
    try { to = new URL(req.headers.get('x-to')); } catch { return say(400, 'No address'); }
    if (to.protocol !== 'https:' || !PUSH.test(to.hostname)) return say(400, 'Not a push service');
    const res = await fetch(to, {
      method: 'POST',
      body: await req.arrayBuffer(),
      headers: {
        Authorization: req.headers.get('x-auth') || '',
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '259200',
        Urgency: 'high',
      },
    });
    return say(200, res.status + ' ' + (await res.text()).slice(0, 200));
  },
};
`;
