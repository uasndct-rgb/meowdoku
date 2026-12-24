import { db, EndpointError } from 'sdk';

const PAR = { 6: 40, 7: 75, 8: 120, 9: 200, 10: 300 }; // эталонное время, секунды

export const fail = (code) => { throw new EndpointError(code, { code }); };

// очки: размер поля, скорость, минус за ошибки и подсказки
export function score(n, ms, miss, hints) {
  const base = n * n * 10;
  const speed = Math.max(0, 1 - ms / (PAR[n] * 3000));
  const penalty = Math.min(0.75, miss * 0.1 + hints * 0.15);
  return Math.round(base * (1 + speed) * (1 - penalty));
}
export const tooFast = (n, ms) => ms < n * 700;

export function board(input) {
  const { n, level, rnd } = input || {};
  if (!Number.isInteger(n) || n < 6 || n > 10) fail('BAD_INPUT');
  if (rnd) {
    if (!Number.isInteger(rnd) || rnd < 1e9 || rnd > 4e9) fail('BAD_INPUT');
    return { n, seed: rnd };
  }
  if (!Number.isInteger(level) || level < 1 || level > 50000) fail('BAD_INPUT');
  return { n, seed: n * 100003 + level * 7919 };
}

export async function player(ctx) {
  const u = ctx.initData && ctx.initData.user;
  if (!u) fail('NO_USER');
  const clean = String(u.first_name || '').replace(/[\p{C}\u2028\u2029]/gu, '').trim();
  const name = [...clean].slice(0, 24).join('') || 'Кот без имени';
  await db.run(
    'INSERT INTO players (id, name, hidden) VALUES (:id, :name, 0) ON CONFLICT (id) DO UPDATE SET name = excluded.name',
    { ':id': u.id, ':name': name });
  return u.id;
}

// начало недели: понедельник 00:00 UTC
export function weekStart(now = Date.now()) {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7);
}
