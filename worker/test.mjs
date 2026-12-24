// проверка сервера на локальной базе: node worker/test.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
import worker from './src/index.js';

const raw = new DatabaseSync(':memory:');
raw.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
const DB = { prepare: (q) => ({ bind: (...v) => {
  const st = raw.prepare(q), p = Object.fromEntries(v.map((x, i) => ['?' + (i + 1), x]));
  return { run: async () => st.run(p), all: async () => ({ results: st.all(p) }),
    first: async (c) => { const x = st.get(p); return x ? (c ? x[c] : x) : null; } };
} }) };
const keys = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
const env = { DB, BOT_ID: '777', ORIGIN: 'https://x', TG_KEY: Buffer.from(await crypto.subtle.exportKey('raw', keys.publicKey)).toString('hex') };
let now = Date.UTC(2026, 11, 24, 12); Date.now = () => now;

async function sign(id, first_name, bot = '777') {
  const f = { auth_date: String(Math.floor(now / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name }) };
  const text = `${bot}:WebAppData\n` + Object.keys(f).sort().map((k) => `${k}=${f[k]}`).join('\n');
  const signature = Buffer.from(await crypto.subtle.sign('Ed25519', keys.privateKey, new TextEncoder().encode(text))).toString('base64url');
  return new URLSearchParams({ ...f, signature, hash: 'abc' }).toString();
}
const call = async (name, initData, input) => {
  const r = await worker.fetch(new Request('https://s/' + name, { method: 'POST', body: JSON.stringify({ initData, input }) }), env);
  const v = await r.json(); return r.ok ? v : v.error;
};
const A = await sign(1, 'Аня'), B = await sign(7e9, 'Боря\u202e'), C = await sign(3, 'Кот');
const b = { n: 8, level: 1 }, done = { ...b, miss: 0, hints: 0 };

assert.equal(await call('start', A.replace('%22id%22%3A1', '%22id%22%3A2'), b), 'AUTH');
assert.equal(await call('start', await sign(1, 'Аня', '888'), b), 'AUTH');
assert.equal(await call('start', '', b), 'AUTH');
assert.equal(await call('toString', A, b), 'NOT_FOUND');
await call('start', A, b); await call('start', B, b);
assert.equal(await call('finish', A, done), 'TOO_FAST');
assert.equal(await call('finish', C, done), 'NO_RUN');
now += 60000; await call('start', A, b);
let r = await call('finish', A, done);
assert.deepEqual(r, { ms: 60000, points: 1173, fresh: true, week: { v: 1173, rank: 1 } });
now += 90000; r = await call('finish', A, done);
assert.equal(r.fresh, false); assert.equal(r.week.v, 1173);
r = await call('finish', B, { ...b, miss: 2, hints: 1 }); assert.equal(r.week.rank, 2);
r = await call('top', B, { tab: 'week' });
assert.deepEqual(r.rows.map((x) => [x.rank, x.name, x.me]), [[1, 'Аня', false], [2, 'Боря', true]]);
r = await call('top', B, { tab: 'time', n: 8 }); assert.equal(r.rows.length, 1); assert.equal(r.me, null);
r = await call('top', A, { tab: 'week', hidden: true }); assert.equal(r.hidden, true); assert.equal(r.rows.length, 1);
r = await call('top', A, { tab: 'all', hidden: false }); assert.equal(r.rows.length, 2);
for (const x of [{ n: 5, level: 1 }, { n: 8, level: 0 }, { n: 8, rnd: 5 }, { n: '8', level: 1 }, null]) assert.equal(await call('start', A, x), 'BAD_INPUT');
now += 7 * 864e5;
assert.equal(await call('top', A, {}), 'AUTH_OLD');
assert.equal((await call('top', await sign(1, 'Аня'), { tab: 'week' })).rows.length, 0);
console.log('сервер: все проверки прошли');
