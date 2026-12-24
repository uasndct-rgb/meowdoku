import { db } from 'sdk';
import { sql } from 'sdk/db';
import { player, fail, weekStart } from '../lib/game.js';
import { byPoints, byTime } from '../lib/top.js';

// input: { tab: 'week' | 'all' | 'time', n?, hidden? }
export default async function (input, ctx) {
  const uid = await player(ctx);
  if (typeof input.hidden === 'boolean')
    await db.run('UPDATE players SET hidden = :h WHERE id = :id', { ':h': input.hidden ? 1 : 0, ':id': uid });
  let res;
  if (input.tab === 'time') {
    if (!Number.isInteger(input.n) || input.n < 6 || input.n > 10) fail('BAD_INPUT');
    res = await byTime(uid, input.n);
  } else res = await byPoints(uid, input.tab === 'all' ? 0 : weekStart());
  const p = await db.get(sql`SELECT hidden FROM players WHERE id = ${uid}`);
  return { ...res, hidden: !!p.hidden };
}
